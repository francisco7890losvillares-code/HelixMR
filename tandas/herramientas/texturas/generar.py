"""Texturas de suelo procedurales y repetibles (sin costuras) para el juego.

Cada una sale de una simulación sencilla de áridos: piedras en un dominio periódico (Voronoi),
con su altura, su color y su sombra. Uso: python generar.py ../../datos/tex
"""
import sys, numpy as np
from pathlib import Path
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
S = Path(sys.argv[1]); S.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(7)

def ruido(n, oct0, octs, pers=0.5):
    """Ruido fractal periódico por suma de rejillas interpoladas con spline (0 de media, ~1 de desviación)."""
    from scipy.ndimage import map_coordinates
    y, x = np.mgrid[0:n, 0:n] / n; o = np.zeros((n, n)); a = 1.0
    for k in range(octs):
        f = oct0 * 2 ** k; g = rng.standard_normal((f, f)); o += a * map_coordinates(g, [y * f, x * f], order=3, mode='grid-wrap'); a *= pers
    return (o - o.mean()) / o.std()

def piedras(n, num, r0, r1, irr=0.25):
    """Capa de piedras: devuelve altura 0..1 (cúpula), índice de piedra y máscara."""
    p = rng.random((num, 2)); r = r0 * (r1 / r0) ** (rng.random(num) ** 1.6)
    ang = rng.random(num) * np.pi; ex = 1 + rng.random(num) * 0.6
    y, x = np.mgrid[0:n, 0:n] / n; q = np.stack([x, y], -1).reshape(-1, 2)
    t = cKDTree(p, boxsize=1.0); _, idx = t.query(q, k=6)
    d = q[:, None, :] - p[idx]; d -= np.round(d)
    c, s = np.cos(ang[idx]), np.sin(ang[idx]); u = (d[..., 0] * c + d[..., 1] * s) * ex[idx]; v = (-d[..., 0] * s + d[..., 1] * c)
    w = irr * ruido(n, 48, 2).reshape(-1)[:, None] * 0.12
    rho = np.sqrt(u * u + v * v) / r[idx] * (1 + w); h = np.where(rho < 1, np.sqrt(np.clip(1 - rho ** 2.6, 0, 1)) * r[idx], 0)
    m = h.argmax(1); k = np.arange(len(q)); hh = h[k, m]
    return (hh / r1).reshape(n, n), np.where(hh > 0, idx[k, m], -1).reshape(n, n), (hh > 0).reshape(n, n), num

def normal(h, esc):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * esc; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * esc
    nz = 1 / np.sqrt(1 + gx * gx + gy * gy); return np.stack([-gx * nz, gy * nz, nz], -1)   # y de la imagen hacia abajo

def ao(h, s, k): return np.clip(1 - k * np.clip(gaussian_filter(h, s, mode='wrap') - h, 0, 1), 0.25, 1)
def guardar(nombre, rgb, q=86): Image.fromarray((np.clip(rgb, 0, 1) * 255 + 0.5).astype(np.uint8)).save(S / nombre, quality=q, subsampling=0 if nombre.endswith('_n.jpg') else 2, optimize=True)
def guardar_n(nombre, n, rug): # normal en RG, rugosidad en B
    if nombre != 'asfalto_n.jpg': n, rug = [a.reshape(512, 2, 512, 2, *a.shape[2:]).mean((1, 3)) for a in (n, rug)]
    guardar(nombre, np.stack([n[..., 0] * 0.5 + 0.5, n[..., 1] * 0.5 + 0.5, rug], -1), 88)

# ---------------------------------------------------------------- asfalto (mosaico de 2 m)
n = 1024
h1, i1, m1, k1 = piedras(n, 9000, 0.0030, 0.0068); h2, i2, m2, k2 = piedras(n, 16000, 0.0014, 0.0032)
tono = np.clip(rng.normal(0.30, 0.085, k1 + 1), 0.14, 0.62); tono2 = np.clip(rng.normal(0.27, 0.06, k2 + 1), 0.12, 0.5)
f = ruido(n, 128, 3); g = ruido(n, 4, 4)
base = 0.165 + 0.018 * f + 0.010 * g
a = np.where(m1, tono[i1] * (0.80 + 0.2 * h1), np.where(m2, tono2[i2] * 0.92, base))
H = np.where(m1, 0.35 + 0.65 * h1, np.where(m2, 0.25 + 0.4 * h2, 0.10)) + 0.05 * f; H = gaussian_filter(H, 0.8, mode='wrap')
a = a * ao(H, 3, 1.3) * (1 + 0.05 * g); tinte = np.stack([1.0 + 0.02 * f, np.ones_like(f), 0.985 - 0.02 * f], -1)
guardar('asfalto.jpg', np.clip(a, 0, 1)[..., None] * tinte); guardar_n('asfalto_n.jpg', normal(H, 1.5), np.clip(0.86 - 0.12 * H + 0.03 * g, 0, 1))

# ---------------------------------------------------------------- grava de escapatoria (mosaico de 2,2 m)
h = np.zeros((n, n)); col = np.zeros((n, n, 3)); 
for num, r0, r1, z in [(5200, .006, .011, 0.0), (3000, .008, .015, .25), (900, .010, .021, .45)]:
    hh, ii, mm, kk = piedras(n, num, r0, r1); t = np.clip(rng.normal(0.62, 0.12, kk + 1), 0.3, 0.95)[:, None] * (np.array([1.0, 0.94, 0.85]) + rng.normal(0, 0.014, (kk + 1, 3)))
    nz = z + hh * 0.6; m = mm & (nz > h); h = np.where(m, nz, h); col[m] = t[ii[m]]
v = ~(col.sum(-1) > 0); col[v] = np.array([.40, .36, .30]); h = h + 0.02 * ruido(n, 128, 2); hs = gaussian_filter(h, 0.9, mode='wrap')
guardar('grava.jpg', col * ao(hs, 6, 1.5)[..., None] * (1 + 0.04 * ruido(n, 4, 3))[..., None], 82); guardar_n('grava_n.jpg', normal(hs, 5.0), np.clip(0.95 - 0.06 * hs, 0, 1))

# ---------------------------------------------------------------- tierra seca con piedrecillas (mosaico de 4 m)
g1, g2, g3 = ruido(n, 6, 6, .6), ruido(n, 40, 4, .6), ruido(n, 160, 2)
H = 0.30 + 0.05 * g1 + 0.035 * g2 + 0.018 * g3; col = np.array([.60, .50, .385]) * (1 + 0.045 * g1 + 0.055 * g2 + 0.035 * g3)[..., None]
for num, r0, r1 in [(5200, .0016, .0036), (900, .003, .0075), (110, .006, .014)]:
    hh, ii, mm, kk = piedras(n, num, r0, r1); t = np.clip(rng.normal(0.60, 0.10, kk + 1), .3, .9)[:, None] * (np.array([1.0, .90, .76]) + rng.normal(0, .018, (kk + 1, 3)))
    nz = H + hh * r1 * 26; sel = mm & (hh > 0.12); H = np.where(sel, nz, H); col[sel] = t[ii[sel]]
Hs = gaussian_filter(H, 0.9, mode='wrap'); guardar('tierra.jpg', col * ao(Hs, 5, 1.8)[..., None], 82); guardar_n('tierra_n.jpg', normal(Hs, 6.0), np.clip(0.93 + 0.02 * g2, 0, 1))
for f in sorted(S.iterdir()): print(f.name, f.stat().st_size // 1024, 'KB')
