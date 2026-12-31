"""Piloto con mono de cuero, casco, guantes y botas, modelado como campo de distancias.

Se genera en la postura de conducción (manos en los puños, pies en las estriberas) con pesos
para animarlo por huesos.  Uso: python piloto.py <salida.bin>
"""
import sys, time
from skimage.measure import marching_cubes
import bpy, bmesh
from zx6r_puesto import *
t0 = time.time()
VERDE, NEGRO, BLANCO, GRIS = PRINCIPAL, '#121315', FILETE, '#3a3d41'      # mono y casco siguen los colores de la decoración de la moto
V = lambda *a: np.array(a, float)

# ------------------------------------------------------------------ esqueleto (lado izquierdo; el derecho es su reflejo)
def dos_huesos(a, c, l1, l2, polo):
    """Articulación intermedia de una cadena de dos huesos que va de a hasta c."""
    d = c - a; L = min(np.linalg.norm(d), (l1 + l2) * .9995); d = d / np.linalg.norm(d); k = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L); p = norm(polo - d * (polo @ d)); return a + l1 * (k * d + np.sqrt(max(0, 1 - k * k)) * p)

PELVIS, LUMBAR, TORAX, CUELLO = V(.345, 0, .945), V(.412, 0, 1.045), V(.540, 0, 1.146), V(.752, 0, 1.252)
CADERA, TOBILLO, PLANTA = V(.375, .092, .930), V(.452, .226, .458), V(.548, .246, .392)
HOMBRO = V(.700, .180, 1.190); BT = triedro(1); PU = PUNO(1, .322); en_puno = lambda f, u, w: PU + BT @ V(f, u, w)
MUNECA = en_puno(-.088, -.006, .044); L_MUSLO, L_PIERNA, L_BRAZO, L_ANTE = .445, .425, .285, .255
RODILLA = dos_huesos(CADERA, TOBILLO, L_MUSLO, L_PIERNA, V(1, .13, .1)); CODO = dos_huesos(HOMBRO, MUNECA, L_BRAZO, L_ANTE, V(-.2, 1, -.35)); CABEZA = CUELLO + V(.092, 0, .128)
HUESOS = ['pelvis', 'lumbar', 'torax', 'cabeza', 'brazoI', 'anteI', 'manoI', 'musloI', 'piernaI', 'pieI', 'brazoD', 'anteD', 'manoD', 'musloD', 'piernaD', 'pieD']
VECINOS = {0: (0, 1, 7), 1: (0, 1, 2), 2: (1, 2, 4), 4: (2, 4, 5), 5: (4, 5, 6), 6: (5, 6), 7: (0, 7, 8), 8: (7, 8, 9), 9: (8, 9)}

# ------------------------------------------------------------------ primitivas de distancia
def cono(p, a, b, ra, rb):
    ab = b - a; t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(p - a - t[:, None] * ab, axis=1) - (ra + (rb - ra) * t)

def elipsoide(p, c, s, R=None):
    q = (p - c) @ (np.eye(3) if R is None else R); k0 = np.linalg.norm(q / s, axis=1); k1 = np.linalg.norm(q / (np.asarray(s) ** 2), axis=1); return k0 * (k0 - 1) / np.maximum(k1, 1e-9)

def bloque(p, c, s, r, R=None):
    q = np.abs((p - c) @ (np.eye(3) if R is None else R)) - np.asarray(s) + r; return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r

def une(ds, k):
    d = ds[0]
    for e in ds[1:]: h = np.maximum(k - np.abs(d - e), 0) / k; d = np.minimum(d, e) - h * h * k * .25
    return d

def arrugas(p, a, b, donde, ancho, amp, onda, giro_=0.0):
    """Pliegues del cuero, transversales al segmento a-b, concentrados alrededor de `donde` (0..1)."""
    d = norm(b - a); s = (p - a) @ d; L = np.linalg.norm(b - a); q = p - a - s[:, None] * d; x = s + giro_ * q[:, 2] + .25 * np.sin(q[:, 1] * 40 + 1) * .02; return amp * np.sin(x * 6.283 / onda + 1.3 * np.sin(q[:, 1] * 33) + q[:, 2] * 21) * np.exp(-((s / L - donde) / ancho) ** 2)

eje_t = lambda a, b: base(norm(np.cross(b - a, (0, 1, 0))), b - a)      # x a lo largo, z hacia fuera (dorsal)
RT = np.stack([norm(CUELLO - TORAX), V(0, 1, 0), np.cross(norm(CUELLO - TORAX), V(0, 1, 0))], 1); RL = np.stack([norm(TORAX - LUMBAR), V(0, 1, 0), np.cross(norm(TORAX - LUMBAR), V(0, 1, 0))], 1)
DORSO = RT[:, 2]; ESP = lambda t, z=0.0, y=0.0: TORAX + (CUELLO - TORAX) * t + DORSO * z + V(0, y, 0)


def partes(p):
    """{hueso: lista de distancias} para puntos con y ≥ 0."""
    m = np.abs(p[:, 1]); q = np.stack([p[:, 0], m, p[:, 2]], 1); D = {}
    D[0] = [elipsoide(q, PELVIS + V(-.005, 0, .012), V(.128, .165, .112), RL), cono(q, V(.292, .078, .940), V(.330, .086, .925), .092, .096)]
    D[1] = [elipsoide(q, (LUMBAR + PELVIS) / 2 + V(.030, 0, .032), V(.135, .148, .102), RL), elipsoide(q, LUMBAR + V(.055, 0, .030), V(.120, .146, .102), RL)]
    D[2] = [elipsoide(q, ESP(.36, .000), V(.200, .170, .118), RT), elipsoide(q, ESP(.70, .008), V(.120, .178, .098), RT), cono(q, ESP(.78, .0, .06), HOMBRO + V(-.004, -.012, .004), .078, .066), cono(q, ESP(.10, .010, .110), ESP(.75, .0, .135), .062, .058), cono(q, CUELLO + V(-.03, 0, -.03), CUELLO + V(.026, 0, .030), .080, .064)]
    D[20] = [elipsoide(q, ESP(.66, .098), V(.150, .064, .050), RT)]
    D[4] = [cono(q, HOMBRO, CODO, .064, .051), elipsoide(q, HOMBRO + V(.0, .012, .012), V(.074, .062, .064)), cono(q, HOMBRO + (CODO - HOMBRO) * .35 + V(.010, .004, .010), HOMBRO + (CODO - HOMBRO) * .65 + V(.010, .004, .010), .056, .053)]
    D[5] = [cono(q, CODO, MUNECA, .0515, .036), cono(q, CODO + (MUNECA - CODO) * .12, CODO + (MUNECA - CODO) * .45, .0535, .049)]
    D[7] = [cono(q, CADERA, RODILLA, .094, .063), cono(q, CADERA + (RODILLA - CADERA) * .22 + V(0, .004, .014), CADERA + (RODILLA - CADERA) * .66 + V(0, .004, .012), .088, .073)]
    D[8] = [cono(q, RODILLA, TOBILLO, .063, .047), cono(q, RODILLA + (TOBILLO - RODILLA) * .16 + V(-.016, 0, -.006), RODILLA + (TOBILLO - RODILLA) * .50 + V(-.016, 0, -.004), .061, .056)]
    return D


def mono(p):
    D = partes(p); m = np.abs(p[:, 1]); q = np.stack([p[:, 0], m, p[:, 2]], 1); tronco = une(D[0] + D[1] + D[2], .055); tronco = une([tronco, *D[20]], .030); brazo = une(D[4] + D[5], .030); pierna = une([une(D[0], .05)] + D[7] + D[8], .035)
    d = np.minimum(une([tronco, brazo], .040), pierna)
    d += arrugas(q, HOMBRO, CODO, .98, .22, .0022, .030) + arrugas(q, CODO, MUNECA, .10, .20, .0020, .026) + arrugas(q, CADERA, RODILLA, .12, .22, .0034, .052, .4) + arrugas(q, CADERA, RODILLA, .97, .12, .0022, .034) + arrugas(q, RODILLA, TOBILLO, .10, .12, .0020, .030) + arrugas(q, PELVIS, TORAX, .55, .32, .0034, .058) + arrugas(q, TORAX, HOMBRO, .8, .3, .0016, .045)
    return d


def bota(p):
    q = np.stack([p[:, 0], np.abs(p[:, 1]), p[:, 2]], 1); ca = lambda t: RODILLA + (TOBILLO - RODILLA) * t; e = norm(PLANTA - TOBILLO); punta = V(.640, .262, .392); tacon = V(.416, .222, .402)
    d = une([cono(q, ca(.48) + V(-.008, 0, -.002), ca(1.0), .0715, .0515), elipsoide(q, TOBILLO + V(.004, .0, -.010), V(.056, .047, .056))], .03); pie = une([cono(q, tacon + V(.012, 0, .012), V(.500, .236, .414), .0390, .0415), cono(q, V(.500, .236, .414), punta, .0425, .0295)], .03)
    d = une([d, pie], .035); suela = norm(V(.045, 0, 1)); zs = (q - V(.545, 0, .3672)) @ suela; d = np.maximum(d, -zs); d = np.minimum(d, np.maximum(np.maximum(une([cono(q, tacon + V(.010, 0, 0), V(.500, .236, .402), .0410, .0435), cono(q, V(.500, .236, .402), punta, .0445, .0320)], .02), zs - .012), -zs))
    corte = (q - ca(.52)) @ norm(TOBILLO - RODILLA); d = np.maximum(d, -corte) + 0
    lat = norm(np.cross(TOBILLO - RODILLA, V(1, 0, 0))); lat = lat if lat[1] > 0 else -lat; d = une([d, bloque(q, TOBILLO + V(.0, .046, .004), V(.026, .010, .032), .009)], .008); esp = norm(V(1, 0, .25)); d = une([d, bloque(q, ca(.74) + esp * .050, V(.014, .026, .075), .012, base(norm(RODILLA - TOBILLO), (1, 0, 0)))], .012)
    return d


def guante(p, freno=True):
    """Mano izquierda (la derecha es su reflejo): dedos cerrados sobre el puño, dos en la maneta."""
    q = (np.stack([p[:, 0], np.abs(p[:, 1]), p[:, 2]], 1) - PU) @ BT; mu = V(-.088, -.006, .044); S = []; pal = []
    for k, (u, r) in enumerate(((-.034, .0118), (-.0115, .0122), (.0115, .0118), (.033, .0108))):
        nud = V(-.004 - .002 * k, u, .0400 - .0018 * k)
        if freno and k < 2: f = [nud, V(.036, u - .004, .0335), V(.0605, u - .005, .0120), V(.0590, u - .004, -.0080)]
        else: f = [nud, V(.0335, u + .002, .0225), V(.0275, u + .003, -.0145), V(.0040, u + .003, -.0270)]
        S.append(une([cono(q, f[0], f[1], r + .0014, r), cono(q, f[1], f[2], r + .0004, r - .0008), cono(q, f[2], f[3], r - .0006, r - .0022)], .006)); pal.append(cono(q, mu + V(.010, u * .55, -.002), nud, .0225, r + .0050))
    palma = une(pal, .012); palma = une([palma, cono(q, V(-.052, -.030, .012), V(-.030, -.046, .000), .020, .0165), cono(q, V(-.030, .034, .012), V(-.060, .020, .022), .017, .021)], .016); pulgar = une([cono(q, V(-.030, -.046, .000), V(-.010, -.056, -.024), .0165, .0130), cono(q, V(-.010, -.056, -.024), V(.016, -.050, -.0290), .0130, .0112)], .008)
    d = une([palma, *[s for s in S]], .007); d = une([d, pulgar], .010); d = np.maximum(d, .0172 - np.linalg.norm(q[:, [0, 2]], axis=1))
    A = BT.T @ (CODO - MUNECA); A = A / np.linalg.norm(A); d = une([d, cono(q, mu + V(.012, 0, -.002), mu + A * .030, .0300, .0335)], .014); d = une([d, cono(q, mu + A * .026, mu + A * .105, .0400, .0500)], .008); d = np.maximum(d, (q - mu) @ A - .098)
    prot = np.maximum(elipsoide(q, V(-.006, -.0005, .0440), V(.027, .0520, .0165)), -(q[:, 2] - .040)); return np.minimum(d, prot + 0), prot


def rejilla_sdf(f, a, b, h):
    ax = [np.arange(a[k], b[k] + h, h) for k in range(3)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3); d = np.concatenate([f(G[i:i + 400000]) for i in range(0, len(G), 400000)]).reshape([len(x) for x in ax]); v, t, *_ = marching_cubes(d.astype(np.float32), 0, spacing=(h, h, h)); return v + np.array([x[0] for x in ax]), t[:, ::-1]


def reduce(v, t, n):
    """Diezmado de Blender conservando la forma."""
    if len(t) <= n: return v, t
    me = bpy.data.meshes.new('m'); me.from_pydata(v.tolist(), [], t.tolist()); ob = bpy.data.objects.new('m', me); bpy.context.collection.objects.link(ob); md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = n / len(t); dg = bpy.context.evaluated_depsgraph_get(); e = ob.evaluated_get(dg).to_mesh(); e.calc_loop_triangles()
    V_ = np.array([x.co[:] for x in e.vertices]); T = np.array([x.vertices[:] for x in e.loop_triangles]); bpy.data.objects.remove(ob); return V_, T


def malla_sdf(f, a, b, h, n, color, mat, eps=.0025):
    v, t = reduce(*rejilla_sdf(f, a, b, h), n)
    def grad(v): return norm(np.stack([f(v + np.eye(3)[k] * eps) - f(v - np.eye(3)[k] * eps) for k in range(3)], 1))
    for _ in range(2): v = v - grad(v) * np.clip(f(v), -h, h)[:, None]
    g = grad(v); c = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); t = t[:, ::-1] if (c * g[t[:, 0]]).sum() < 0 else t; return de_indices(v, t, color, mat, N=g)


# ------------------------------------------------------------------ pesos
def pesos(P):
    """Cuatro huesos por punto y pesos 0-255 (suman 255), a partir de la cercanía a cada parte."""
    D = partes(P); q = np.stack([P[:, 0], np.abs(P[:, 1]), P[:, 2]], 1); D[2] = D[2] + D.pop(20); D[6] = [guante(P)[0]]; D[9] = [np.minimum(cono(q, TOBILLO + V(0, 0, -.02), PLANTA, .04, .04), cono(q, PLANTA, V(.64, .262, .392), .04, .03))]
    H = sorted(D); d = np.stack([np.min(D[h], 0) for h in H], 1)
    # cortes nítidos en las articulaciones: cada hueso sólo pesa cerca de su propio tramo
    seg = {0: (PELVIS, LUMBAR), 1: (LUMBAR, TORAX), 2: (TORAX, CUELLO), 4: (HOMBRO, CODO), 5: (CODO, MUNECA), 6: (MUNECA, PU), 7: (CADERA, RODILLA), 8: (RODILLA, TOBILLO), 9: (TOBILLO, PLANTA)}
    for j, h in enumerate(H): a, b = seg[h]; ab = b - a; L = np.linalg.norm(ab); s = ((q - a) @ ab) / L; d[:, j] += np.maximum(0, -s) * .55 + np.maximum(0, s - L) * .55
    prox = np.argmin(d, 1); W = np.zeros((len(P), len(H)))
    for j, h in enumerate(H):
        k = prox == j; ok = [H.index(x) for x in VECINOS[h]]
        if k.any(): e = d[k][:, ok] - d[k].min(1, keepdims=True); w = np.exp(-(np.maximum(e, 0) / .020) ** 1.3); W[np.ix_(k, ok)] = w / w.sum(1, keepdims=True)
    der = P[:, 1] < 0; ids = np.array(H); I = np.broadcast_to(ids, W.shape).copy(); lat = I >= 4; I = np.where(der[:, None] & lat, I + 6, I); o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w /= w.sum(1, keepdims=True); i = np.take_along_axis(I, o, 1); b = np.floor(w * 255).astype(int); b[:, 0] += 255 - b.sum(1); return np.concatenate([i, b], 1).astype(np.uint8)


# ------------------------------------------------------------------ piezas y decoración
NUMEROS = ('63', '29', '52', '33', '68', '15', '24', '47', '86', '17', '35', '74')      # dorsales que puede llevar: el de cada moto

def dorsal(M, alto, ancho, inclina, marco, mat, cos_min, prof):
    """Aparta de la malla el trozo donde va el dorsal y lo devuelve pintado con cada número: (resto, {número: trozo})."""
    G = {n: texto(n, alto, ancho=ancho, inclina=inclina) for n in NUMEROS}; z = shapely.box(*unary_union(list(G.values())).bounds).buffer(.006); M = estampa(M, z, marco, None, None, cos_min, prof)
    o, u, v = [np.asarray(q, float) for q in marco]; u, v = norm(u), norm(v); w = np.cross(u, v); X = M.P.mean(1) - o; g = norm(np.cross(M.P[:, 1] - M.P[:, 0], M.P[:, 2] - M.P[:, 0])); k = shapely.contains_xy(z, X @ u, X @ v) & (g @ w > cos_min) & (X @ w > prof[0] - .01) & (X @ w < prof[1] + .01)
    return M.filtra(~k), {n: estampa(M.filtra(k), G[n], marco, BLANCO, mat, cos_min, prof) for n in G}


def viste():
    M = malla_sdf(mono, V(.14, -.47, .50), V(1.06, .47, 1.36), .0092, 26000, NEGRO, CUERO); y = lambda P: np.abs(P[:, 1]); q = lambda P: np.stack([P[:, 0], y(P), P[:, 2]], 1)
    def eje(P, a, b): d = norm(b - a); s = (q(P) - a) @ d; return s / np.linalg.norm(b - a), q(P) - a - s[:, None] * d
    fu = norm(np.cross(CODO - HOMBRO, MUNECA - HOMBRO)); fu = fu if fu[2] > 0 else -fu
    # fuera del mono: lo que tapan botas, guantes y casco
    M = corta(M, lambda P: eje(P, RODILLA, TOBILLO)[0] - .64 - 90 * ((eje(P, RODILLA, TOBILLO)[1] ** 2).sum(1) - .010).clip(0, None), '#010203'); M = corta(M, lambda P: eje(P, CODO, MUNECA)[0] - .78 - 90 * ((eje(P, CODO, MUNECA)[1] ** 2).sum(1) - .006).clip(0, None), '#010203'); M = M.filtra(np.abs(M.C[:, 0] - hexa('#010203')).max(1) > 1e-6)
    s = lambda P: (P - TORAX) @ RT[:, 0] / np.linalg.norm(CUELLO - TORAX); dors = lambda P: (P - TORAX) @ DORSO
    tron = lambda P: np.minimum(.205 - y(P), dors(P) + .035)      # sólo espalda y costados del tronco
    # canesú verde con filo blanco y costadillos
    f = lambda P: np.minimum(tron(P), s(P) - .56 + 1.9 * (y(P) - .02).clip(0, .12)); M = corta(M, lambda P: np.minimum(f(P) + .055, tron(P)), BLANCO); M = corta(M, f, VERDE)
    M = corta(M, lambda P: np.minimum.reduce([.018 - np.abs(y(P) - .128 + .10 * (P[:, 2] - 1.05)), 1.12 - P[:, 2] + .35 * (P[:, 0] - .5) * 0, dors(P) + .11, P[:, 2] - .90]), VERDE)
    # mangas: franja exterior verde entre filos blancos
    def manga(P, a, b, w): t, r = eje(P, a, b); e = norm(r); n = norm(np.cross(b - a, (0, 0, 1))); n = n if n[1] > 0 else -n; return e @ norm(n + V(0, .35, .55)) - w
    br = lambda P: np.minimum(eje(P, HOMBRO, CODO)[0] + .30, .13 - np.linalg.norm(eje(P, HOMBRO, CODO)[1], axis=1)); z1 = lambda P: np.minimum.reduce([manga(P, HOMBRO, CODO, .30), .86 - eje(P, HOMBRO, CODO)[0], br(P) * 9, (y(P) - .185) * 20])
    M = corta(M, lambda P: np.minimum.reduce([z1(P) + .12, .90 - eje(P, HOMBRO, CODO)[0], br(P) * 9, (y(P) - .180) * 20]), BLANCO); M = corta(M, z1, VERDE)
    z2 = lambda P: np.minimum.reduce([manga(P, CODO, MUNECA, .45), eje(P, CODO, MUNECA)[0] - .30, (.09 - np.linalg.norm(eje(P, CODO, MUNECA)[1], axis=1)) * 20, (y(P) - .25) * 20]); M = corta(M, z2, BLANCO)
    # perneras
    def pern(P, a, b, w, t0, t1, rm): t, r = eje(P, a, b); return np.minimum.reduce([norm(r) @ norm(V(0, 1, .42)) - w, t - t0, t1 - t, (rm - np.linalg.norm(r, axis=1)) * 20])
    M = corta(M, lambda P: pern(P, CADERA, RODILLA, .42, .16, .84, .125), BLANCO); M = corta(M, lambda P: pern(P, CADERA, RODILLA, .55, .13, .87, .125), VERDE); M = corta(M, lambda P: pern(P, RODILLA, TOBILLO, .50, .20, .60, .10), VERDE)
    # paneles elásticos detrás de rodillas y codos, y costuras
    cost = lambda g, w=.0011: (lambda P: w - np.abs(g(P)))
    for g in (lambda P: y(P) - .0, lambda P: np.where(tron(P) > -.02, (s(P) - .10) * .23, 1), lambda P: np.where(y(P) < .22, (s(P) + 1.02) * .23, 1)): M = corta(M, cost(g), '#050506', TELA)
    # deslizaderas de rodilla y hombreras
    dr = norm(V(.25, 1, -.12)); c = RODILLA + dr * .058; R = base(dr, (0, 0, 1)); placa_ = lambda col, h0, h1, r: orienta_(cilindro(c + dr * h0, c + dr * h1, r, col, PLASTICO_BRILLO, 32, bisel=.007), c + dr * (h0 + h1) / 2)
    X = placa_(GRIS, -.012, .006, .060) + placa_(BLANCO, .005, .022, .050); X = estampa(X, texto('TANDAS', .012, ancho=1.1), (c, R[:, 1], R[:, 0]), VERDE, None, .5)
    h = norm(CODO - (HOMBRO + MUNECA) / 2); X += orienta_(esfera_ov(CODO + h * .036, h, .030, .045, GRIS, PLASTICO_BRILLO), CODO); ho = norm(V(0, .62, .78)); X += orienta_(esfera_ov(HOMBRO + ho * .052 + V(-.004, 0, 0), ho, .024, .050, '#1b1d20', PLASTICO_BRILLO), HOMBRO)
    M += X.doble()
    # rótulos en la espalda y la joroba
    xv = V(0, -1, 0); up = norm(CUELLO - TORAX); M = estampa(M, texto('TANDAS', .046, ancho=1.12, inclina=8), (ESP(.13), xv, up), BLANCO, CUERO, .25, (.03, .4))
    return dorsal(M, .074, 1.0, 8, (LUMBAR + V(-.045, 0, 0), xv, norm(TORAX - LUMBAR + V(-.05, 0, 0))), CUERO, .25, (.02, .4))


def orienta_(m, c):
    if ((m.P.mean(1) - np.asarray(c, float)) * m.N.mean(1)).sum() < 0: m = Malla(m.P[:, ::-1], -m.N[:, ::-1], m.C[:, ::-1], m.M, m.U[:, ::-1])
    return m
def esfera_ov(c, n, alto, r, col, mat): B = base(n, (1, 0, 0)); m = esfera((0, 0, 0), 1, col, mat, 24, 13); return m.aplica(B @ np.diag([r, r * .86, alto]), c)


def botas():
    M = malla_sdf(bota, V(.34, .13, .355), V(.80, .36, .66), .0056, 7000, '#141517', CUERO); suela = norm(V(.045, 0, 1)); zs = lambda P: (P - V(.545, 0, .3672)) @ suela; M = corta(M, lambda P: .0125 - zs(P), '#08090a', GOMA)
    t = lambda P: (P - RODILLA) @ norm(TOBILLO - RODILLA) / L_PIERNA; M = corta(M, lambda P: np.minimum(.628 - t(P), P[:, 2] - .47), BLANCO); M = corta(M, lambda P: np.minimum(.605 - t(P), P[:, 2] - .47), VERDE); M = corta(M, lambda P: np.minimum.reduce([P[:, 0] - .575 - .8 * (P[:, 2] - .40), zs(P) - .0135]), GRIS, PLASTICO)
    M = corta(M, lambda P: np.minimum.reduce([.0015 - np.abs(t(P) - .80) * .42, P[:, 2] - .47]), '#050506', TELA)
    return M.doble()


def guantes():
    f = lambda p: guante(p)[0]; m = lambda P: (np.stack([P[:, 0], np.abs(P[:, 1]), P[:, 2]], 1) - PU) @ BT; M = malla_sdf(f, V(.83, .20, .77), V(1.14, .42, 1.02), .0036, 9000, '#15161a', CUERO, .0016)
    A = BT.T @ (CODO - MUNECA); A = A / np.linalg.norm(A); mu = V(-.088, -.006, .044); L = lambda P: (m(P) - mu) @ A; pr = lambda P: .0012 - np.abs(guante(P)[1])
    M = corta(M, lambda P: np.minimum(L(P) - .030, 1), VERDE); M = corta(M, lambda P: np.minimum(L(P) - .060, .072 - L(P)), BLANCO); M = corta(M, lambda P: np.minimum(L(P) - .088, 1), '#15161a'); M = corta(M, lambda P: np.minimum.reduce([m(P)[:, 2] - .0405, m(P)[:, 0] + .046, .030 - m(P)[:, 0], (.0165 - guante(P)[1]) * 0 + 1, .0016 - guante(P)[1]]), '#1d2024', PLASTICO_BRILLO)
    # refuerzos blancos en las falanges y costuras
    for u in (-.034, -.0115, .0115, .033): M = corta(M, lambda P, u=u: np.minimum.reduce([.0062 - np.abs(m(P)[:, 1] - u + .003), m(P)[:, 0] - .016, .034 - m(P)[:, 0], m(P)[:, 2] - .024]), VERDE)
    return M.doble()


# ------------------------------------------------------------------ casco (origen en CABEZA; x adelante, z arriba)
def casco_sdf(p):
    q = np.stack([p[:, 0], np.abs(p[:, 1]), p[:, 2]], 1); d = une([elipsoide(q, V(-.006, 0, .012), V(.139, .122, .131)), elipsoide(q, V(.052, 0, -.058), V(.112, .091, .076)), elipsoide(q, V(-.040, 0, -.045), V(.098, .110, .090))], .050)
    ala = elipsoide(q, V(-.120, 0, .052), V(.058, .074, .017), giro('y', 14)); d = une([d, ala], .026); d = une([d, elipsoide(q, V(.140, 0, -.074), V(.030, .042, .026))], .03); return np.maximum(d, -(q[:, 2] + .118 - .30 * np.maximum(0, -q[:, 0] - .02)))

def visor_f(P): az_ = np.degrees(np.arctan2(np.abs(P[:, 1]), P[:, 0] + .02)); alto = .060 - .030 * (az_ / 95) ** 2.2; bajo = -.030 + .034 * (az_ / 95) ** 2.0; return np.minimum.reduce([alto - P[:, 2], P[:, 2] - bajo, (100 - az_) * .0022])

def casco():
    M = malla_sdf(casco_sdf, V(-.21, -.15, -.15), V(.20, .15, .16), .0056, 13000, BLANCO, PINTURA); y = lambda P: np.abs(P[:, 1])
    M = corta(M, lambda P: P[:, 2] - .068 + .42 * (P[:, 0] + .02) - .10 * np.cos(P[:, 1] * 16) + .06, VERDE); M = corta(M, lambda P: np.minimum(.030 - y(P) + .10 * (P[:, 0]), P[:, 2] - .02), NEGRO); M = corta(M, lambda P: np.minimum(.016 - np.abs(P[:, 2] + .040 + .32 * P[:, 0]), .05 - P[:, 0]), NEGRO); M = corta(M, lambda P: np.minimum(-.086 - P[:, 2] + .15 * P[:, 0], 1), NEGRO, PLASTICO_BRILLO)
    M = corta(M, lambda P: visor_f(P) + .0045, '#0b0c0d', GOMA); vis = lambda P: visor_f(P) - .000
    H = M.copia(); H = corta(H, vis, '#ff00ff'); k = np.abs(H.C[:, 0] - hexa('#ff00ff')).max(1) < 1e-6; Vz, H = H.filtra(k), H.filtra(~k); Vz.P = Vz.P + Vz.N * .0016; Vz.pinta('#39414f', (.07, .85, 1.0, LISO))
    D = {n: Malla() for n in NUMEROS}
    for s in (1, -1):
        H, d = dorsal(H, .040, 1.1, 10, (V(-.060, 0, -.018), (-s, 0, 0), (0, 0, 1)), PINTURA, .2, (.02, .3)); D = {n: D[n] + d[n] for n in D}; c = V(-.012, s * .1215, .004); H += orienta_(cilindro(c - [0, s * .006, 0], c + [0, s * .0045, 0], .021, '#141517', PLASTICO_BRILLO, 28, bisel=.003), c)
    # entradas de aire
    for s in (1, -1): H = corta(H, lambda P, s=s: 1 - np.hypot((P[:, 1] - s * .034) / .011, (P[:, 2] - .098 - .0 * P[:, 0]) / .006) if False else np.minimum(1 - np.hypot((P[:, 1] - s * .036) / .012, (P[:, 2] - .092) / .0065), P[:, 0] - .02), '#050506', PLASTICO)
    H = corta(H, lambda P: np.minimum(1 - np.hypot(P[:, 1] / .026, (P[:, 2] + .076) / .0075), P[:, 0] - .05), '#050506', PLASTICO)
    return H, Vz, D


if __name__ == '__main__':
    sal = sys.argv[1]; m, dm = viste(); print('mono', len(m), f'{time.time() - t0:.1f} s'); b = botas(); g = guantes(); print('botas', len(b), 'guantes', len(g), f'{time.time() - t0:.1f} s'); T = m + b + g; C, Vz, dc = casco(); print('casco', len(C), len(Vz), f'{time.time() - t0:.1f} s')
    n0 = NUMEROS[0]; TT, CC = T + dm[n0], C + dc[n0]; luz = lambda q: oclusion(q, [TT, CC.mueve(*CABEZA)], alcance=.16); luzc = lambda q: oclusion(q, [CC], alcance=.05); piel = lambda nombre, q: dict(nombre=nombre, malla=q, ao=luz(q), extra=pesos(q.P.reshape(-1, 3)), grupo='piel')
    lados = lambda p: [p.tolist(), (p * [1, -1, 1]).tolist()]; meta = dict(huesos=HUESOS, pelvis=PELVIS.tolist(), lumbar=LUMBAR.tolist(), torax=TORAX.tolist(), cuello=CUELLO.tolist(), cabeza=CABEZA.tolist(), cadera=lados(CADERA), rodilla=lados(RODILLA), tobillo=lados(TOBILLO), planta=lados(PLANTA), hombro=lados(HOMBRO), codo=lados(CODO), muneca=lados(MUNECA), largos=[L_BRAZO, L_ANTE, L_MUSLO, L_PIERNA])
    print(empaqueta(sal, [piel('piloto', T), *(piel('dorsal' + n, dm[n]) for n in NUMEROS), dict(nombre='casco', malla=C, ao=luzc(C)), *(dict(nombre='casco' + n, malla=dc[n], ao=luzc(dc[n])) for n in NUMEROS), dict(nombre='visera', malla=Vz)], meta), f'{time.time() - t0:.1f} s')
