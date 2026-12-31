#!/usr/bin/env python3
"""
Construye un circuito para el juego a partir de los datos de descargar.py.

  python construir.py almeria.json --cache cache/almeria --salida ../../datos

Genera <id>.json (eje de la pista, altura, peralte, trazada, edificios...),
y dos texturas de color real del terreno (<id>-cerca.jpg y <id>-lejos.jpg).
Requiere: numpy scipy shapely pyproj pillow
"""
import argparse, base64, collections, heapq, json, math
import numpy as np
import pyproj
import scipy.sparse as sp
import scipy.sparse.linalg as sla
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

DS = 2.0  # metros entre muestras del eje


def num2deg(x, y, z):
    n = 2 ** z
    return math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / n)))), x / n * 360 - 180


class Mapa:
    """Proyección local en metros: x = este, y = norte."""

    def __init__(s, cfg, cache):
        s.crs = pyproj.CRS.from_proj4(
            f"+proj=tmerc +lat_0={cfg['lat']} +lon_0={cfg['lon']} +k=1 +x_0=0 +y_0=0 +ellps=WGS84")
        s.T = pyproj.Transformer.from_crs("EPSG:4326", s.crs, always_xy=True)
        s.I = pyproj.Transformer.from_crs(s.crs, "EPSG:4326", always_xy=True)
        s.osm = json.load(open(f"{cache}/osm.json"))
        d = np.load(f"{cache}/dem.npz")
        s.dem, s.dt = d["a"].astype(float), d["t"]
        d = np.load(f"{cache}/s2.npz")
        s.s2, s.st = d["a"], d["t"]
        s.U = pyproj.Transformer.from_crs(s.crs, f"EPSG:{int(d['epsg'])}", always_xy=True)

    def xy(s, c):
        return s.T.transform(c[1], c[0])

    def altura(s, x, y, orden=3):
        lo, la = s.I.transform(x, y)
        c = (np.asarray(lo) - s.dt[2]) / s.dt[0] - .5
        r = (np.asarray(la) - s.dt[5]) / s.dt[4] - .5
        return map_coordinates(s.dem, [r, c], order=orden, mode="nearest")

    def lineas(s, c):
        if isinstance(c[0][0], (int, float)):
            return [c]
        return [q for z in c for q in s.lineas(z)]


def grafo(m):
    """Une los tramos 'raceway' de las teselas en un grafo."""
    segs, pit = [], []
    for f in m.osm["roads"]:
        if f["props"].get("kind_detail") != "raceway":
            continue
        x, y = f["tile"]
        la1, lo0 = num2deg(x, y, f["z"])
        la0, lo1 = num2deg(x + 1, y + 1, f["z"])
        (bx0, by1), (bx1, by0) = m.xy((la1, lo0)), m.xy((la0, lo1))
        B = box(bx0, by0, bx1, by1)
        for l in m.lineas(f["coords"]):
            L = LineString([m.xy(c) for c in l])
            if "pit" in (f["props"].get("name") or "").lower():
                pit.append([list(map(float, p)) for p in L.coords])
                continue
            L = L.intersection(B)
            for g in (L.geoms if hasattr(L, "geoms") else [L]):
                if g.length > .5:
                    segs.append(list(g.coords))
    nodos = []

    def nodo(p):
        for i, q in enumerate(nodos):
            if math.dist(p, q) < 1.5:
                return i
        nodos.append(p)
        return len(nodos) - 1

    ady = collections.defaultdict(list)
    # Cada vértice es un nodo: así se resuelven los cruces a mitad de un tramo.
    for s in segs:
        ids = [nodo(p) for p in s]
        for a, b in zip(ids, ids[1:]):
            if a != b:
                w = math.dist(nodos[a], nodos[b])
                ady[a].append((b, w))
                ady[b].append((a, w))
    return nodos, ady, max(pit, key=len) if pit else []


def cerrada(m, meta):
    """La vuelta entera, cuando el mapa la trae en una sola vía cerrada: la que pasa junto a la meta."""
    L = [np.array([m.xy(c) for c in l]) for f in m.osm["roads"] if f["props"].get("kind_detail") == "raceway" for l in m.lineas(f["coords"])]
    L = [l for l in L if len(l) > 20 and math.dist(l[0], l[-1]) < 1 and LineString(l).distance(Point(meta)) < 12]
    return max(L, key=lambda l: LineString(l).length)[:-1]


def vuelta(nodos, ady, paso):
    P = np.array(nodos)
    ids = [int(np.argmin(np.hypot(P[:, 0] - x, P[:, 1] - y))) for x, y in paso]
    ruta, vetados = [ids[0]], set()
    for a, b in zip(ids, ids[1:] + ids[:1]):
        dist, prev, h = {a: 0}, {}, [(0, a)]
        while h:
            d, u = heapq.heappop(h)
            if u == b:
                break
            if d > dist[u]:
                continue
            for v, w in ady[u]:
                e = tuple(sorted((u, v)))
                nd = d + w + (1e5 if e in vetados else 0)
                if nd < dist.get(v, 1e18):
                    dist[v], prev[v] = nd, u
                    heapq.heappush(h, (nd, v))
        tramo = [b]
        while tramo[-1] != a:
            tramo.append(prev[tramo[-1]])
        tramo.reverse()
        vetados |= {tuple(sorted(e)) for e in zip(tramo, tramo[1:])}
        ruta += tramo[1:]
    return P[ruta[:-1]]


def suavizar(V, cfg):
    """Curva cerrada que pasa por los vértices minimizando el cambio de curvatura."""
    keep = [0]
    for i in range(1, len(V)):
        if math.dist(V[i], V[keep[-1]]) > 1:
            keep.append(i)
    V = V[keep]
    n = len(V)
    seg = np.array([math.dist(V[i], V[(i + 1) % n]) for i in range(n)])
    s = np.concatenate([[0], np.cumsum(seg)])
    N = int(round(s[-1] / DS))
    h = s[-1] / N
    D, S, W = [], [], []
    for i in range(n):
        D.append(V[i]); S.append(s[i]); W.append(1.)
        if seg[i] > 24:  # las cuerdas largas son rectas de verdad
            m = int(seg[i] // 6)
            for k in range(1, m):
                t = k / m
                if min(t, 1 - t) * seg[i] > 9:
                    D.append(V[i] * (1 - t) + V[(i + 1) % n] * t)
                    S.append(s[i] + t * seg[i]); W.append(.6)
    D, S, W = map(np.array, (D, S, W))
    u = S / h
    I = sp.identity(N, format="csr")
    sh = lambda k: sp.csr_matrix((np.ones(N), (np.arange(N), (np.arange(N) + k) % N)), shape=(N, N))
    D3 = (sh(2) - 3 * sh(1) + 3 * I - sh(-1)) / h ** 3
    base = np.array([np.interp(np.arange(N) * h, s, np.append(V[:, j], V[0, j])) for j in (0, 1)]).T
    lam = np.full(N, float(cfg["suavizado"]))
    for q in cfg.get("suavizado_local", []):
        d = np.hypot(*(base - q["centro"]).T)
        w = np.clip(2 - 2 * d / q["radio"], 0, 1)
        lam = np.exp(np.log(lam) * (1 - w) + math.log(q["valor"]) * w)
    for _ in range(6):
        k = np.floor(u).astype(int); f = u - k; q = np.arange(len(u))
        A = sp.csr_matrix((np.r_[1 - f, f], (np.r_[q, q], np.r_[k % N, (k + 1) % N])), shape=(len(u), N))
        M = (A.T @ sp.diags(W) @ A + h * D3.T @ sp.diags(lam) @ D3).tocsc()
        X = np.column_stack([sla.spsolve(M, A.T @ (W * D[:, j])) for j in (0, 1)])
        for q in range(len(u)):
            best = (1e9, u[q])
            for kk in range(int(u[q]) - 4, int(u[q]) + 5):
                a, b = X[kk % N], X[(kk + 1) % N]
                t = np.clip(np.dot(D[q] - a, b - a) / np.dot(b - a, b - a), 0, 1)
                best = min(best, (float(np.sum((a + t * (b - a) - D[q]) ** 2)), kk + t))
            u[q] = best[1] % N
    err = [min(np.hypot(*(X - v).T)) for v in V]
    print(f"  eje: {N} puntos, desviación máx. respecto a OSM {max(err):.2f} m, media {np.mean(err):.2f} m")
    return X


def remuestrear(X, inicio):
    """Mismo paso en toda la vuelta y con el punto 0 en la línea de meta."""
    i0 = int(np.argmin(np.hypot(*(X - inicio).T)))
    X = np.roll(X, -i0, 0)
    for _ in range(3):
        c = np.vstack([X, X[:1]])
        s = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]
        N = int(round(s[-1] / DS))
        q = np.linspace(0, s[-1], N, endpoint=False)
        X = np.array([np.interp(q, s, c[:, j]) for j in (0, 1)]).T
    return X, s[-1]


def curvatura(X, h, sig=0):
    t = np.roll(X, -1, 0) - np.roll(X, 1, 0)
    a = np.unwrap(np.arctan2(t[:, 1], t[:, 0]))
    k = (np.roll(a, -1) - np.roll(a, 1))
    k = (k + np.pi) % (2 * np.pi) - np.pi
    k = k / (2 * h)
    return filtro(k, sig, h) if sig else k


def en_pista(X, h, s, d):
    """Punto a s metros de la meta y d metros a la izquierda del eje."""
    i = s / h; k = int(math.floor(i)); f = i - k; N = len(X); a, b = X[k % N], X[(k + 1) % N]
    t = (b - a) / math.dist(a, b)
    return a + (b - a) * f + d * np.array([-t[1], t[0]])


def filtro(a, sig, h):
    f = np.fft.rfft(a); w = np.fft.rfftfreq(len(a), h) * 2 * np.pi
    return np.fft.irfft(f * np.exp(-.5 * (w * sig) ** 2), len(a))


def trazada(X, h, ancho, margen=1.0, paso=2):
    """Trazada de mínima curvatura dentro de la pista (desplazamiento lateral, + = izquierda).

    Problema cuadrático con límites resuelto con ADMM: una factorización por vuelta externa.
    """
    Xb = X[::paso]; N = len(Xb)
    d = np.zeros(N)
    t = np.roll(Xb, -1, 0) - np.roll(Xb, 1, 0); t /= np.hypot(*t.T)[:, None]
    nrm = np.column_stack([-t[:, 1], t[:, 0]])
    lim = ancho / 2 - margen
    I = sp.identity(N, format="csr")
    sh = lambda k: sp.csr_matrix((np.ones(N), (np.arange(N), (np.arange(N) + k) % N)), shape=(N, N))
    y = np.zeros(N)
    for _ in range(6):
        P = Xb + nrm * d[:, None]
        l1 = np.hypot(*(np.roll(P, -1, 0) - P).T); l0 = np.roll(l1, 1)
        a0, a1 = 2 / (l0 * (l0 + l1)), 2 / (l1 * (l0 + l1))
        D2 = sp.diags(a0) @ sh(-1) - sp.diags(a0 + a1) @ I + sp.diags(a1) @ sh(1)
        A = sp.vstack([D2 @ sp.diags(nrm[:, 0]), D2 @ sp.diags(nrm[:, 1]), 6e-5 * I]).tocsr()
        b = -np.r_[D2 @ Xb[:, 0], D2 @ Xb[:, 1], np.zeros(N)]
        H, q = (A.T @ A).tocsc(), A.T @ b
        rho = 3e-6
        lu = sla.splu((H + rho * I).tocsc())
        zc = np.clip(d, -lim, lim)
        for _ in range(1500):
            x = lu.solve(q + rho * (zc - y))
            zc = np.clip(x + y, -lim, lim)
            y += x - zc
        d = .4 * d + .6 * zc
    s = np.arange(N + 1) * paso
    return np.interp(np.arange(len(X)), s, np.append(d, d[0]))


def b64(a):
    return base64.b64encode(a.tobytes()).decode()


def color(m, cfg, eje, half, res, quitar_pista):
    """Textura de color del suelo (sRGB) a partir de la reflectancia de Sentinel-2."""
    g = (np.arange(res) + .5) / res * 2 * half - half
    XX, YY = np.meshgrid(g + cfg.get("_cx", 0), -g + cfg.get("_cy", 0))
    E, Nn = m.U.transform(XX, YY)
    c = (E - m.st[2]) / m.st[0] - .5
    r = (Nn - m.st[5]) / m.st[4] - .5
    A = m.s2.astype(float) / 10000
    if quitar_pista:  # borra el asfalto de la foto: la pista ya va modelada en 3D
        E, Nn = m.U.transform(eje[:, 0], eje[:, 1])
        cc, rr = (E - m.st[2]) / m.st[0] - .5, (Nn - m.st[5]) / m.st[4] - .5
        mask = np.ones(A.shape[1:], bool)
        mask[np.round(rr).astype(int), np.round(cc).astype(int)] = False
        dist = distance_transform_edt(mask)
        bueno = dist >= 1.6
        w = gaussian_filter(bueno.astype(float), 1.6)
        A = np.stack([np.where(bueno, b, gaussian_filter(b * bueno, 1.6) / np.maximum(w, 1e-3)) for b in A])
    img = np.stack([map_coordinates(b, [r, c], order=3, mode="nearest") for b in A], -1)
    img = np.clip(img, .003, 1)
    s = np.where(img <= .0031308, img * 12.92, 1.055 * img ** (1 / 2.4) - .055)
    return Image.fromarray((np.clip(s, 0, 1) * 255 + .5).astype(np.uint8)), img


def main():
    p = argparse.ArgumentParser()
    p.add_argument("config"); p.add_argument("--cache", required=True); p.add_argument("--salida", required=True)
    a = p.parse_args()
    cfg = json.load(open(a.config))
    m = Mapa(cfg, a.cache)
    nodos, ady, pit = grafo(m)
    V = vuelta(nodos, ady, cfg["paso"]) if "paso" in cfg else cerrada(m, cfg["meta"])
    X = suavizar(V, cfg)
    X, L = remuestrear(X, cfg["meta"])
    N = len(X); h = L / N
    k = curvatura(X, h, 4)
    print(f"  longitud {L:.1f} m, {N} puntos, radio mínimo {1 / abs(k).max():.1f} m")
    # Altura
    z = m.altura(X[:, 0], X[:, 1])
    for q in cfg.get("altura_limpiar", []):  # edificios colados en el modelo de superficie
        i0 = int(np.argmin(np.hypot(*(X - q["desde"]).T))); i1 = int(np.argmin(np.hypot(*(X - q["hasta"]).T)))
        n = (i1 - i0) % N; idx = (i0 + np.arange(n + 1)) % N
        t = np.linspace(0, 1, n + 1)
        g0 = (z[i0] - z[i0 - 8]) / 8 * n; g1 = (z[(i1 + 8) % N] - z[i1]) / 8 * n
        z[idx] = ((2 * t ** 3 - 3 * t ** 2 + 1) * z[i0] + (t ** 3 - 2 * t ** 2 + t) * g0
                  + (-2 * t ** 3 + 3 * t ** 2) * z[i1] + (t ** 3 - t ** 2) * g1)
    z = filtro(z, cfg["suavizado_altura"], h)
    z0 = float(z.min())
    pend = np.gradient(np.r_[z[-2:], z, z[:2]], h)[2:-2]
    print(f"  desnivel {z.max() - z.min():.1f} m, pendiente máx. {100 * pend.max():.1f} % / {100 * pend.min():.1f} %")
    bank = -cfg["peralte_max"] * np.tanh(curvatura(X, h, 12) * 55)  # >0 = baja hacia la derecha
    race = trazada(X, h, cfg["ancho"], cfg.get("margen", 1.0))
    xr = X + race[:, None] * np.column_stack([-np.gradient(X[:, 1]), np.gradient(X[:, 0])]) / h
    kr = curvatura(xr, h, 4)
    print(f"  trazada: radio mínimo {1 / abs(kr).max():.1f} m")
    if "carril" in cfg["boxes"]:  # calle de boxes dada en metros de vuelta y separación del eje
        pit = [en_pista(X, h, *q) for q in cfg["boxes"]["carril"]]
    # Edificios, carreteras, agua
    edif = []
    polys = []
    for f in m.osm.get("buildings", []):
        for g in ([f["coords"]] if f["type"] == "Polygon" else f["coords"]):
            q = Polygon([m.xy(c) for c in g[0]])
            if q.is_valid and q.area > 20:
                polys.append(q)
    cam = cfg.get("edificios", {})
    polys = [q for q in polys if not any(q.contains(Point(p)) for p in cam.get("quita", []))] + [Polygon(p) for p in cam.get("pon", [])]
    cerca = (lambda g: True) if "radio" not in cfg else (lambda g: g.distance(Point((X.max(0) + X.min(0)) / 2)) < cfg["radio"])
    for q in (lambda u: list(u.geoms) if hasattr(u, "geoms") else [u])(unary_union([q.buffer(.05) for q in polys if cerca(q)])):
        q = q.simplify(.6)
        edif.append([[round(x, 1), round(y, 1)] for x, y in list(q.exterior.coords)[:-1]])
    vias = []
    for f in m.osm.get("roads", []):
        kd = f["props"].get("kind_detail")
        if kd in ("raceway",):
            continue
        for l in m.lineas(f["coords"]):
            if cerca(LineString([m.xy(c) for c in l])):
                vias.append(dict(t=kd, p=[[round(v, 1) for v in m.xy(c)] for c in l]))
    agua = []
    for f in m.osm.get("water", []):
        if f["type"] in ("Polygon", "MultiPolygon"):
            for g in ([f["coords"]] if f["type"] == "Polygon" else f["coords"]):
                if cerca(LineString([m.xy(c) for c in g[0]])):
                    agua.append([[round(v, 1) for v in m.xy(c)] for c in g[0][:-1]])
    otras = []  # otras pistas de asfalto que se ven desde la nuestra
    eje = LineString(np.vstack([X, X[:1]]))
    for u in ady:
        for v, _ in ady[u]:
            if u < v and LineString([nodos[u], nodos[v]]).interpolate(.5, normalized=True).distance(eje) > 2.5:
                otras.append([[round(float(c), 1) for c in nodos[u]], [round(float(c), 1) for c in nodos[v]]])
    # Relieve en dos escalas
    cx, cy = [round(float(v)) for v in (X.max(0) + X.min(0)) / 2]
    rel = []
    for half, n in ((3200, 214), (13000, 218)):
        g = np.linspace(-half, half, n)
        XX, YY = np.meshgrid(g + cx, g + cy)
        H = m.altura(XX, YY, 1 if half > 5000 else 3)
        if half > 5000:
            H = map_coordinates(gaussian_filter(H, .6), np.indices(H.shape), order=1)
        rel.append(dict(mitad=half, n=n, z=b64(np.round((H - z0) * 10).astype("<i2"))))
    out = dict(
        id=cfg["id"], nombre=cfg["nombre"], lugar=cfg["lugar"], lat=cfg["lat"], lon=cfg["lon"],
        longitud=round(L, 1), ancho=cfg["ancho"], cota=round(z0, 1), centro=[cx, cy],
        eje=dict(n=N, x=b64(np.round(X[:, 0] * 100).astype("<i4")), y=b64(np.round(X[:, 1] * 100).astype("<i4")),
                 z=b64(np.round((z - z0) * 1000).astype("<i4")), peralte=b64(np.round(bank * 1e5).astype("<i2")),
                 trazada=b64(np.round(race * 1000).astype("<i2"))),
        pit=[[round(float(v), 1) for v in q] for q in pit], edificios=edif, vias=vias, agua=agua, otras_pistas=otras, relieve=rel,
        pavimento=cfg.get("pavimento", []), llanos=cfg.get("llanos", []), garaje=cfg.get("garaje"),
        boxes={k: v for k, v in cfg["boxes"].items() if k != "carril"}, bordes=cfg.get("bordes"),
        atribucion="Trazado: © colaboradores de OpenStreetMap (ODbL). Relieve: Copernicus DEM GLO-30, "
                   "© DLR e.V. 2010-2014 y © Airbus Defence and Space GmbH 2014-2018, proporcionado en el marco de COPERNICUS "
                   "por la Unión Europea y la ESA. Color del terreno: contiene datos modificados de Copernicus Sentinel 2024.")
    with open(f"{a.salida}/{cfg['id']}.json", "w") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    cfg["_cx"], cfg["_cy"] = cx, cy
    im, _ = color(m, cfg, X, 1600, 768, True); im.save(f"{a.salida}/{cfg['id']}-cerca.jpg", quality=88)
    im, _ = color(m, cfg, X, 11000, 1400, True); im.save(f"{a.salida}/{cfg['id']}-lejos.jpg", quality=82)
    np.savez(f"{a.cache}/eje.npz", X=X, z=z, bank=bank, race=race, k=k)


if __name__ == "__main__":
    main()
