"""Atlas de vegetación seca de Almería pintado hoja a hoja: esparto, retama, olivo, pino, eucalipto y ciprés.
Uso: python vegetacion.py ../../datos/tex"""
import sys, numpy as np
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
S = Path(sys.argv[1]); N = 512; K = 2; M = N * K; rng = np.random.default_rng(11)
SOL = np.array([-0.45, 0.80, 0.40]); SOL /= np.linalg.norm(SOL)
def lienzo(fondo): return Image.new('RGBA', (M, M), (*fondo, 0))
def rgb(c, l): return tuple(int(np.clip(v * l, 0, 1) * 255) for v in c)

def esparto(hojas, alto, ancho, seco):
    im = lienzo((150, 130, 85)); d = ImageDraw.Draw(im); o = []
    for _ in range(hojas):
        a = rng.normal(0, 0.55); L = alto * (0.45 + 0.55 * rng.random()) * (1 - 0.25 * abs(a)); z = rng.random(); x0 = 0.5 + rng.normal(0, 0.035 * ancho)
        o.append((z, a * ancho, L, x0, rng.random()))
    for z, a, L, x0, r in sorted(o):
        p = []; cae = rng.uniform(0.15, 0.75) * np.sign(a)
        for t in np.linspace(0, 1, 9): p.append(((x0 + a * L * t + cae * 0.18 * L * t ** 3) * M, (1 - 0.012 - L * (t - 0.16 * abs(a) * t ** 2 - 0.16 * t ** 3)) * M))
        c = np.array([.62, .56, .33]) * (1 - seco * r * .5) + np.array([.80, .70, .45]) * seco * r * .5
        for i in range(8): d.line([p[i], p[i + 1]], fill=(*rgb(c, (0.38 + 0.42 * z) * (0.45 + 0.7 * i / 7)), 255), width=max(1, int((5.2 - 4.2 * i / 7) * K / 2)))
    return im

def planta(copa, tronco, hojas, tam, color, larga, fondo, esc=1.0):
    """copa: lista de (x, y, z, r) en fracciones; las hojas se reparten por la superficie y el interior."""
    im = lienzo(fondo); d = ImageDraw.Draw(im); B = np.array(copa); pes = B[:, 3] ** 2; pes = pes / pes.sum()
    for (x0, y0, x1, y1, w0, w1) in tronco:
        n = 14
        for i in range(n):
            t0, t1 = i / n, (i + 1) / n; w = w0 + (w1 - w0) * t0; a, b = (x0 + (x1 - x0) * t0) * M, (1 - y0 - (y1 - y0) * t0) * M; e, f = (x0 + (x1 - x0) * t1) * M, (1 - y0 - (y1 - y0) * t1) * M
            for s, l in ((0, .30), (-.28, .46), (-.42, .60)): d.line([(a + s * w * M, b), (e + s * w * M, f)], fill=(*rgb((.62, .52, .42), l), 255), width=max(1, int(w * M * (1 if s == 0 else .3))))
    k = rng.choice(len(B), hojas, p=pes); v = rng.standard_normal((hojas, 3)); v /= np.linalg.norm(v, axis=1)[:, None]; rr = rng.random(hojas) ** 0.35
    P = B[k, :3] + v * (B[k, 3] * rr)[:, None]; cy = B[:, 1].min(); h = (P[:, 1] - cy) / (B[:, 1].max() - cy + .001)
    luz = np.clip(v @ SOL, -0.3, 1); L = (0.34 + 0.55 * np.clip(luz, 0, 1)) * (0.55 + 0.45 * rr) * (0.72 + 0.38 * np.clip(h, 0, 1)) * rng.uniform(0.78, 1.18, hojas)
    for i in np.argsort(P[:, 2]):
        x, y = P[i, 0] * M, (1 - P[i, 1]) * M; a = rng.uniform(0, np.pi) if larga < 3 else rng.normal(np.pi / 2, 0.5); s = tam * M * rng.uniform(.7, 1.3); c = color[rng.integers(len(color))]
        dx, dy = np.cos(a) * s * larga, np.sin(a) * s * larga; nx, ny = -np.sin(a) * s * .5, np.cos(a) * s * .5
        d.polygon([(x - dx, y - dy), (x + nx, y + ny), (x + dx, y + dy), (x - nx, y - ny)], fill=(*rgb(c, L[i] * esc), 255))
    return im

def bola(n, cx, cy, rx, ry, r): 
    o = []
    for _ in range(n):
        a = rng.uniform(0, 2 * np.pi); q = np.sqrt(rng.random()); o.append((cx + rx * q * np.cos(a), cy + ry * q * np.sin(a), rng.uniform(-.5, .5) * rx, r * rng.uniform(.7, 1.25)))
    return o
celdas = [
    esparto(520, 0.94, 0.85, 0.7),
    planta(bola(26, .5, .34, .33, .20, .12), [(.5, 0, .40, .3, .02, .006), (.5, 0, .62, .32, .02, .006), (.5, 0, .5, .36, .02, .006)], 15000, .0052, [(.46, .50, .30), (.55, .56, .34), (.62, .58, .36)], 1.7, (105, 108, 70), 1.05),
    planta(bola(34, .5, .60, .33, .20, .115), [(.5, 0, .47, .30, .075, .05), (.47, .28, .33, .55, .045, .012), (.48, .28, .66, .58, .045, .012), (.47, .28, .5, .66, .04, .012)], 26000, .0050, [(.44, .50, .36), (.52, .57, .43), (.62, .66, .53), (.36, .42, .28)], 1.8, (100, 112, 82)),
    planta(bola(40, .5, .72, .40, .13, .095), [(.5, 0, .52, .62, .050, .030), (.51, .5, .30, .70, .022, .008), (.52, .5, .72, .72, .022, .008), (.52, .55, .5, .80, .022, .008)], 30000, .0046, [(.30, .42, .20), (.38, .50, .25), (.24, .35, .17)], 2.2, (72, 95, 50)),
    planta(bola(20, .5, .70, .22, .22, .085) + bola(12, .46, .45, .20, .12, .06), [(.5, 0, .49, .55, .042, .024), (.49, .45, .36, .68, .02, .007), (.49, .5, .62, .78, .02, .007), (.49, .5, .5, .9, .02, .006)], 22000, .0048, [(.46, .52, .36), (.54, .58, .40), (.40, .45, .30), (.60, .52, .36)], 3.0, (105, 115, 80)),
    planta([(.5, .06 + .86 * t, 0, .085 * np.sin(np.pi * min(1, .16 + .84 * t)) ** .7 + .012) for t in np.linspace(0, 1, 26)], [(.5, 0, .5, .2, .03, .02)], 26000, .0044, [(.24, .34, .18), (.30, .41, .22), (.19, .28, .15)], 2.0, (55, 78, 42)),
]
A = Image.new('RGBA', (N * 3, N * 2))
for i, c in enumerate(celdas): 
    p = np.asarray(c.resize((N, N), Image.BOX)).astype(float)
    # el color de los bordes transparentes se rellena con el de alrededor para que no salgan halos
    al = p[..., 3:] / 255; pm = np.asarray(Image.fromarray((p[..., :3] * al).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))).astype(float); am = np.asarray(Image.fromarray(p[..., 3].astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))).astype(float)[..., None] / 255
    rel = np.where(am > .02, pm / np.maximum(am, .02), p[..., :3]); q = np.concatenate([np.where(al > .5, p[..., :3], rel), p[..., 3:]], -1)
    q[:, :2, 3] = 0; q[:, -2:, 3] = 0; q[:2, :, 3] = 0; A.paste(Image.fromarray(np.clip(q, 0, 255).astype(np.uint8)), ((i % 3) * N, (i // 3) * N))
A.save(S / 'plantas.webp', quality=82, method=6, exact=True); print('plantas.webp', (S / 'plantas.webp').stat().st_size // 1024, 'KB')
F = Image.new('RGBA', A.size, (190, 200, 210, 255)); F.alpha_composite(A); F.convert('RGB').resize((1152, 768)).save('/tmp/claude-0/s/656897898634/scratchpad/work/plantas.png')
