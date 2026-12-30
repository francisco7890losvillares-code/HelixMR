#!/usr/bin/env python3
"""
Descarga los datos abiertos con los que se construye un circuito real.

  - Trazado, edificios, carreteras y agua: OpenStreetMap (teselas vectoriales de
    Protomaps publicadas en Source Cooperative, licencia ODbL).
  - Relieve: Copernicus DEM GLO-30 (AWS Open Data).
  - Color del terreno: Sentinel-2 L2A (AWS Open Data).

Uso:
  python descargar.py --lat 37.0897 --lon -2.2705 --radio 1700 --salida cache/almeria

Requiere: numpy requests pmtiles mapbox-vector-tile rasterio pyproj
"""
import argparse, collections, gzip, json, math, os
import numpy as np
import requests
from pmtiles.reader import Reader
import mapbox_vector_tile as mvt

PMTILES = ("https://s3.us-west-2.amazonaws.com/us-west-2.opendata.source.coop/"
           "protomaps/openstreetmap/v4.pmtiles")
S2 = "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/"


def deg2num(lat, lon, z):
    n = 2 ** z
    return ((lon + 180) / 360 * n,
            (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)


def num2deg(x, y, z):
    n = 2 ** z
    return (math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / n)))),
            x / n * 360 - 180)


def osm(lat, lon, radio, z=15):
    ses = requests.Session()
    cache = {}

    def get(off, length):
        if (off, length) not in cache:
            r = ses.get(PMTILES, headers={"Range": f"bytes={off}-{off + length - 1}"}, timeout=60)
            r.raise_for_status()
            cache[(off, length)] = r.content
        return cache[(off, length)]

    reader = Reader(get)
    dlat = radio / 111000
    dlon = radio / (111320 * math.cos(math.radians(lat)))
    x0, y0 = deg2num(lat + dlat, lon - dlon, z)
    x1, y1 = deg2num(lat - dlat, lon + dlon, z)
    out = collections.defaultdict(list)
    for y in range(int(y0), int(y1) + 1):
        for x in range(int(x0), int(x1) + 1):
            data = reader.get(z, x, y)
            if data is None:
                continue
            if data[:2] == b"\x1f\x8b":
                data = gzip.decompress(data)
            for capa, L in mvt.decode(data, default_options={"y_coord_down": True}).items():
                ext = L["extent"]

                def conv(c):
                    if isinstance(c[0], (int, float)):
                        return list(num2deg(x + c[0] / ext, y + c[1] / ext, z))
                    return [conv(q) for q in c]

                for f in L["features"]:
                    out[capa].append(dict(tile=[x, y], z=z, props=f["properties"],
                                          type=f["geometry"]["type"],
                                          coords=conv(f["geometry"]["coordinates"])))
    return out


def raster(lat, lon, salida, escena):
    os.environ["GDAL_DISABLE_READDIR_ON_OPEN"] = "EMPTY_DIR"
    import rasterio
    from pyproj import Transformer
    from rasterio.windows import from_bounds
    ns, ew = ("N" if lat >= 0 else "S"), ("E" if lon >= 0 else "W")
    la, lo = abs(math.floor(lat)), abs(math.floor(lon))
    n = f"Copernicus_DSM_COG_10_{ns}{la:02d}_00_{ew}{lo:03d}_00_DEM"
    with rasterio.open(f"/vsicurl/https://copernicus-dem-30m.s3.eu-central-1.amazonaws.com/{n}/{n}.tif") as ds:
        w = from_bounds(lon - .16, lat - .13, lon + .16, lat + .13, ds.transform)
        w = w.round_offsets().round_lengths()
        np.savez_compressed(f"{salida}/dem.npz", a=ds.read(1, window=w),
                            t=np.array(ds.window_transform(w))[:6])
    bandas = []
    for b in ("B04", "B03", "B02"):
        with rasterio.open(f"/vsicurl/{S2}{escena}/{b}.tif") as ds:
            X, Y = Transformer.from_crs("EPSG:4326", ds.crs, always_xy=True).transform(lon, lat)
            w = from_bounds(X - 12000, Y - 12000, X + 12000, Y + 12000, ds.transform)
            w = w.round_offsets().round_lengths()
            bandas.append(ds.read(1, window=w, boundless=True))
            t, crs = np.array(ds.window_transform(w))[:6], ds.crs.to_epsg()
    np.savez_compressed(f"{salida}/s2.npz", a=np.stack(bandas), t=t, epsg=crs)


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--lat", type=float, default=37.0897)
    p.add_argument("--lon", type=float, default=-2.2705)
    p.add_argument("--radio", type=float, default=2600, help="metros alrededor del centro")
    p.add_argument("--escena", default="30/S/WG/2024/7/S2B_30SWG_20240723_0_L2A")
    p.add_argument("--salida", default="cache/almeria")
    a = p.parse_args()
    os.makedirs(a.salida, exist_ok=True)
    with open(f"{a.salida}/osm.json", "w") as f:
        json.dump(osm(a.lat, a.lon, a.radio), f, ensure_ascii=False)
    raster(a.lat, a.lon, a.salida, a.escena)
    print("Listo:", os.listdir(a.salida))
