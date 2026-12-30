"""Núcleo de modelado por código: triángulos sueltos con normal, color y material por esquina.

Las piezas se describen con cotas reales (metros) y se construyen con unas pocas operaciones:
tornos, tubos, chapas extruidas con bisel, superficies regladas y paneles recortados sobre un
«casco» suave. Los colores se cortan sobre la propia malla, así que no hacen falta texturas.
"""
import json, struct
import numpy as np
import bpy  # noqa: F401  (hace visible mathutils)
import shapely
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import delaunay_2d_cdt
from scipy.interpolate import CubicSpline, PchipInterpolator
from shapely import affinity
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box
from shapely.ops import unary_union

# Materiales: (rugosidad, metal, barniz)
PINTURA = (0.42, 0.0, 1.0)
PLASTICO = (0.62, 0.0, 0.0)
PLASTICO_BRILLO = (0.30, 0.0, 0.35)
GOMA = (0.88, 0.0, 0.0)
ALUMINIO = (0.38, 1.0, 0.0)
ACERO = (0.26, 1.0, 0.0)
CROMO = (0.12, 1.0, 0.0)
FUNDIDO = (0.58, 0.75, 0.0)      # pieza metálica pintada o arenada
CUERO = (0.55, 0.0, 0.12)
TELA = (0.9, 0.0, 0.0)


def hexa(h):
    h = h.lstrip('#'); h = h if len(h) == 6 else ''.join(c * 2 for c in h)
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])


def norm(v):
    v = np.asarray(v, float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


class Malla:
    """P, N: (T,3,3) · C: (T,3,3) color sRGB · M: (T,3) rugosidad, metal, barniz · U: (T,3,2)"""

    def __init__(self, P=None, N=None, C=None, M=None, U=None):
        z = np.zeros((0, 3, 3))
        self.P = z if P is None else P
        self.N = z if N is None else N
        self.C = z if C is None else C
        self.M = np.zeros((0, 3)) if M is None else M
        self.U = np.zeros((len(self.P), 3, 2)) if U is None else U

    def __len__(self): return len(self.P)

    def __add__(self, o): return unir(self, o)

    def __iadd__(self, o): return unir(self, o)

    def copia(self): return Malla(self.P.copy(), self.N.copy(), self.C.copy(), self.M.copy(), self.U.copy())

    def filtra(self, k): return Malla(self.P[k], self.N[k], self.C[k], self.M[k], self.U[k])

    def aplica(self, A, t=(0, 0, 0)):
        """Transformación afín x → A x + t; corrige el sentido si A refleja."""
        A = np.asarray(A, float); m = self.copia()
        m.P = m.P @ A.T + np.asarray(t, float); m.N = norm(m.N @ np.linalg.inv(A))
        if np.linalg.det(A) < 0:
            for k in 'PNCU': setattr(m, k, getattr(m, k)[:, ::-1])
        return m

    def mueve(self, x=0, y=0, z=0): return self.aplica(np.eye(3), (x, y, z))

    def gira(self, eje, grados, c=(0, 0, 0)):
        R = giro(eje, grados); c = np.asarray(c, float); return self.aplica(R, c - R @ c)

    def espejo(self): return self.aplica(np.diag([1, -1, 1]))

    def doble(self): return self + self.espejo()

    def pinta(self, color=None, mat=None, donde=None):
        k = slice(None) if donde is None else donde
        if color is not None: self.C[k] = hexa(color) if isinstance(color, str) else color
        if mat is not None: self.M[k] = mat
        return self


def unir(*ms):
    ms = [m for m in ms if m is not None and len(m)]
    if not ms: return Malla()
    return Malla(*[np.concatenate([getattr(m, k) for m in ms]) for k in 'PNCMU'])


def giro(eje, grados):
    a = np.radians(grados); c, s = np.cos(a), np.sin(a)
    if isinstance(eje, str): eje = {'x': (1, 0, 0), 'y': (0, 1, 0), 'z': (0, 0, 1)}[eje]
    x, y, z = norm(eje); C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])


def base(eje_z, x=None):
    """Matriz cuyas columnas son un triedro con z en la dirección dada."""
    z = norm(eje_z); a = np.array([0, 0, 1.0]) if x is None else np.asarray(x, float)
    if abs(z @ norm(a)) > 0.98: a = np.array([1.0, 0, 0])
    X = norm(a - z * (a @ z)); return np.stack([X, np.cross(z, X), z], 1)


def de_indices(V, F, color, mat, ang=38, U=None, N=None):
    """Triangula, calcula normales suavizadas por ángulo y devuelve la malla."""
    V = np.asarray(V, float); T = []
    for f in (F if isinstance(F, (list, tuple)) else [F]):
        f = np.asarray(f, int)
        if not len(f): continue
        T += [f] if f.shape[1] == 3 else [f[:, [0, 1, 2]], f[:, [0, 2, 3]]]
    T = np.concatenate(T); P = V[T]; c = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); a = np.linalg.norm(c, axis=1); ok = a > 1e-11
    T, P, c, a = T[ok], P[ok], c[ok], a[ok]; n = c / a[:, None]
    if N is not None: Nc = N[T]
    elif ang <= 0: Nc = np.repeat(n[:, None], 3, 1)
    else: Nc = normales(P, n, ang)
    col = hexa(color) if isinstance(color, str) else np.asarray(color, float)
    return Malla(P, Nc, np.broadcast_to(col, P.shape).copy(), np.broadcast_to(np.array(mat, float), (len(P), 3)).copy(), None if U is None else np.asarray(U, float)[T])


def normales(P, n, ang):
    """Normal de cada esquina: media (ponderada por ángulo) de las caras vecinas con pliegue menor que ang."""
    T = len(P); q = np.round(P.reshape(-1, 3) * 2e5).astype(np.int64)
    _, v = np.unique(q, axis=0, return_inverse=True); v = v.ravel()
    e1 = norm(np.roll(P, -1, 1) - P).reshape(-1, 3); e2 = norm(np.roll(P, 1, 1) - P).reshape(-1, 3); w = np.arccos(np.clip((e1 * e2).sum(1), -1, 1))
    o = np.argsort(v, kind='stable'); vs = v[o]; ini = np.searchsorted(vs, np.arange(vs[-1] + 2)); g = np.diff(ini); G = g[v]; cor = np.repeat(np.arange(3 * T), G)
    off = np.arange(len(cor)) - np.repeat(np.cumsum(G) - G, G); vec = o[np.repeat(ini[v], G) + off]
    nf = np.repeat(n, 3, 0); k = (nf[cor] * nf[vec]).sum(1) > np.cos(np.radians(ang)); cor, vec = cor[k], vec[k]; S = np.zeros((3 * T, 3))
    for d in range(3): S[:, d] = np.bincount(cor, nf[vec, d] * w[vec], 3 * T)
    return norm(S).reshape(T, 3, 3)


# ---------------------------------------------------------------- curvas
def curva(pts, n, cerrada=False, tenso=False):
    """Curva suave que pasa por los puntos, muestreada en n posiciones a distancia regular."""
    p = np.asarray(pts, float)
    if cerrada: p = np.vstack([p, p[:1]])
    t = np.r_[0, np.cumsum(np.sqrt(np.linalg.norm(np.diff(p, axis=0), axis=1)))]
    f = PchipInterpolator(t, p) if tenso else CubicSpline(t, p, bc_type='periodic' if cerrada else 'natural')
    q = f(np.linspace(0, t[-1], max(200, 8 * n))); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
    u = np.linspace(0, s[-1], n + (1 if cerrada else 0)); r = np.stack([np.interp(u, s, q[:, k]) for k in range(q.shape[1])], 1)
    return r[:-1] if cerrada else r


def contorno(*tramos, paso=0.006):
    """Polígono con tramos curvos: cada tramo es una lista de puntos; ('l', ...) recto, ('c', ...) suave."""
    out = []
    for tipo, *p in tramos:
        p = np.asarray(p, float)
        if tipo == 'l': out += list(p)
        else: L = np.linalg.norm(np.diff(p, axis=0), axis=1).sum(); out += list(curva(p, max(3, int(L / paso))))
    P = Polygon(out); return P if P.is_valid else P.buffer(0)


def redondea(pol, r):
    """Redondea esquinas (convexas y cóncavas) con radio r."""
    return pol.buffer(-r, quad_segs=5).buffer(2 * r, quad_segs=5).buffer(-r, quad_segs=5)


def poligonos(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for p in getattr(g, 'geoms', []) if p.geom_type == 'Polygon' and p.area > 1e-10] + [q for p in getattr(g, 'geoms', []) if p.geom_type in ('MultiPolygon', 'GeometryCollection') for q in poligonos(p)]


def anillos(g): return [np.asarray(r.coords)[:-1] for p in poligonos(g) for r in (p.exterior, *p.interiors)]


def densifica(c, paso):
    """Puntos de un contorno cerrado con separación máxima."""
    out = []
    for a, b in zip(c, np.roll(c, -1, 0)):
        k = max(1, int(np.ceil(np.linalg.norm(b - a) / paso))); out.append(a + (b - a) * np.arange(k)[:, None] / k)
    return np.concatenate(out)


def triangula(cerrados, abiertos=(), sueltos=None, dentro=None):
    """Delaunay restringido. Devuelve puntos 2D y triángulos (antihorarios) dentro del polígono dado."""
    V, E = [], []
    for c, cierra in [(c, True) for c in cerrados] + [(a, False) for a in abiertos]:
        k = len(V); n = len(c); V += [tuple(p) for p in c]; E += [(k + i, k + (i + 1) % n) for i in range(n if cierra else n - 1)]
    if sueltos is not None: V += [tuple(p) for p in sueltos]
    v, _, f, *_ = delaunay_2d_cdt([Vector(p) for p in V], E, [], 0, 1e-7)
    v = np.array([tuple(p) for p in v]); f = np.array([tuple(t) for t in f], int)
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; ar = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0]); f[ar < 0] = f[ar < 0][:, ::-1]
    k = np.abs(ar) > 1e-13
    if dentro is not None: m = (a + b + c) / 3; k &= shapely.contains_xy(dentro, m[:, 0], m[:, 1])
    return v, f[k]


# ---------------------------------------------------------------- volúmenes
def rejilla(P, color, mat, cierra_u=False, cierra_v=False, ang=38, U=None):
    """Superficie sobre una rejilla de puntos (m, n, 3)."""
    m, n = P.shape[:2]; I = np.arange(m * n).reshape(m, n)
    if cierra_u: I = np.vstack([I, I[:1]])
    if cierra_v: I = np.hstack([I, I[:, :1]])
    q = np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 4)
    return de_indices(P.reshape(-1, 3), q, color, mat, ang, None if U is None else U.reshape(-1, 2))


def torno(perfil, n, color, mat, ang=30, fase=0.0, uv=None):
    """Revolución alrededor del eje y. perfil = [(radio, y)], recorrido con el exterior a la izquierda."""
    p = np.asarray(perfil, float); a = np.arange(n) / n * 2 * np.pi + fase
    P = np.stack([np.outer(np.cos(a), p[:, 0]), np.broadcast_to(p[:, 1], (n, len(p))), np.outer(np.sin(a), p[:, 0])], -1)
    if uv is None: return rejilla(P, color, mat, cierra_u=True, ang=ang)
    a = np.arange(n + 1) / n * 2 * np.pi + fase; P = np.concatenate([P, P[:1]]); U = np.stack([np.broadcast_to((np.arange(n + 1) / n)[:, None], P.shape[:2]), np.broadcast_to(np.asarray(uv), P.shape[:2])], -1)
    return rejilla(P, color, mat, ang=ang, U=U)


def cilindro(a, b, r, color, mat, n=16, r2=None, bisel=0.0, ang=30, hueco=0.0):
    """Cilindro (o cono) de a hasta b con tapas y bisel; hueco = radio interior."""
    a, b = np.asarray(a, float), np.asarray(b, float); L = np.linalg.norm(b - a); r2 = r if r2 is None else r2; e = min(bisel, L / 2.01)
    pf = [(hueco, 0), (r - e, 0), (r, e), (r2, L - e), (r2 - e, L), (hueco, L)] if e > 0 else [(hueco, 0), (r, 0), (r2, L), (hueco, L)]
    if hueco > 0: pf += [(hueco, 0)]
    t = np.arange(n) / n * 2 * np.pi; p = np.asarray(pf); B = base(b - a)
    P = np.stack([np.outer(np.cos(t), p[:, 0]), np.outer(np.sin(t), p[:, 0]), np.broadcast_to(p[:, 1], (n, len(p)))], -1) @ B.T + a
    return rejilla(P, color, mat, cierra_u=True, ang=ang)


def tubo(camino, r, color, mat, n=10, tapas=True, ang=40, arriba=(0, 0, 1), perfil=None):
    """Barrido de una sección (circular o perfil 2D) por un camino ya muestreado, sin torsión."""
    c = np.asarray(camino, float); m = len(c); t = norm(np.gradient(c, axis=0)); r = np.broadcast_to(np.asarray(r, float), (m,))
    X = np.zeros((m, 3)); x = np.asarray(arriba, float); x = x - t[0] * (x @ t[0]); x = np.array([1.0, 0, 0]) - t[0] * t[0][0] if np.linalg.norm(x) < 1e-3 else x; X[0] = norm(x)
    for i in range(1, m): x = X[i - 1] - t[i] * (X[i - 1] @ t[i]); X[i] = norm(x)
    Y = np.cross(t, X)
    if perfil is None: a = np.arange(n) / n * 2 * np.pi; perfil = np.stack([np.cos(a), np.sin(a)], 1)
    p = np.asarray(perfil, float); n = len(p); P = c[:, None] + (X[:, None] * p[None, :, :1] + Y[:, None] * p[None, :, 1:]) * r[:, None, None]
    M = rejilla(P, color, mat, cierra_v=True, ang=ang)
    M.P = M.P[:, ::-1]; M.N = -M.N[:, ::-1]
    if tapas:
        for i, s in ((0, -1), (m - 1, 1)):
            V = np.vstack([P[i], c[i]]); k = np.arange(n); F = np.stack([k, (k + 1) % n, np.full(n, n)], 1); M += de_indices(V, F if s > 0 else F[:, ::-1], color, mat, ang=5)
    return M


def rect(w, h, r=0.0, seg=4):
    p = box(-w / 2, -h / 2, w / 2, h / 2)
    return np.asarray((p.buffer(-r).buffer(r, quad_segs=seg) if r > 0 else p).exterior.coords)[:-1]


def chapa(pol, y0, y1, color, mat, bisel=0.0015, ang=30, paso=None, marco=None, dos=True):
    """Chapa: polígono en (x, z) extruido de y0 a y1 con las aristas biseladas.
    marco = (origen, eje_x, eje_z): coloca el plano del dibujo; el espesor va según eje_z × eje_x."""
    sg = 1 if y1 > y0 else -1; M = Malla()
    for g in poligonos(pol):
        if paso: g = Polygon(densifica(np.asarray(g.exterior.coords)[:-1], paso), [densifica(np.asarray(i.coords)[:-1], paso) for i in g.interiors])
        ins = g.buffer(-bisel, join_style=2, mitre_limit=2.5) if bisel > 0 else g; ins = ins if poligonos(ins) else g
        v, f = triangula(anillos(g) + (anillos(ins) if ins is not g else []), dentro=g)
        bor = shapely.distance(shapely.points(v), g.boundary) < bisel * 0.35 if ins is not g else np.zeros(len(v), bool)
        for y, s in ((y1, sg), (y0, -sg)) if dos else ((y1, sg),):
            V = np.stack([v[:, 0], np.where(bor, y - s * bisel, y), v[:, 1]], 1); M += de_indices(V, f if s < 0 else f[:, ::-1], color, mat, ang)
        a, b = (y0 + sg * bisel, y1 - sg * bisel) if ins is not g else (y0, y1)
        for r in anillos(shapely.geometry.polygon.orient(g)):
            n = len(r); V = np.vstack([np.stack([r[:, 0], np.full(n, y), r[:, 1]], 1) for y in (a, b)]); k = np.arange(n); j = (k + 1) % n; F = np.stack([k, j, j + n, k + n], 1); M += de_indices(V, F[:, ::-1] if sg > 0 else F, color, mat, ang)
    if marco is not None:
        o, x, z = [np.asarray(q, float) for q in marco]; x = norm(x); z = norm(z - x * (z @ x)); M = M.aplica(np.stack([x, np.cross(z, x), z], 1), o)
    return M


def caja(c, t, color, mat, bisel=0.002, R=None, r=0.0):
    """Caja centrada en c de tamaños t con aristas biseladas (r = redondeo de esquinas en el plano x-z)."""
    t = np.asarray(t, float); p = box(-t[0] / 2, -t[2] / 2, t[0] / 2, t[2] / 2); p = p.buffer(-r).buffer(r, quad_segs=4) if r > 0 else p
    M = chapa(p, -t[1] / 2, t[1] / 2, color, mat, bisel); return M.aplica(np.eye(3) if R is None else R, c)


def esfera(c, r, color, mat, n=20, m=12):
    r = np.broadcast_to(np.asarray(r, float), (3,)); a = np.linspace(0, np.pi, m)
    M = torno(np.stack([np.sin(a), np.cos(a)], 1), n, color, mat, ang=80); return M.aplica(np.diag(r), c)


def tornillo(c, eje, r=0.004, h=0.004, color='#8d9095', mat=ACERO, n=10):
    """Cabeza de tornillo allen."""
    c = np.asarray(c, float); e = norm(eje); M = cilindro(c - e * h * 0.4, c + e * h, r, color, mat, n=n, bisel=r * 0.18)
    return M + cilindro(c + e * (h + 1e-5), c + e * (h + 4e-5), r * 0.52, '#0c0c0d', PLASTICO, n=6)


def seccionada(estaciones, nu, nv, color, mat, ang=45, tenso=False, tapa=(False, False), cierra=False):
    """Superficie que pasa por secciones con el mismo número de puntos: [(k,3), ...]. nu a lo largo, nv por sección."""
    E = np.asarray(estaciones, float); m, k = E.shape[:2]
    if cierra: E = np.concatenate([E, E[:, :1]], 1); k += 1
    d = np.linalg.norm(np.diff(E, axis=1), axis=2).mean(0); v = np.r_[0, np.cumsum(np.maximum(d, 1e-4))]; f = CubicSpline(v, E, axis=1, bc_type='periodic' if cierra else 'natural')
    S = f(np.linspace(0, v[-1], nv)); d = np.linalg.norm(np.diff(E, axis=0), axis=2).mean(1); u = np.r_[0, np.cumsum(d)]; g = (PchipInterpolator if tenso else CubicSpline)(u, S, axis=0)
    P = g(np.linspace(0, u[-1], nu)); M = rejilla(P[:, :-1] if cierra else P, color, mat, cierra_v=cierra, ang=ang)
    for i, s in ((0, tapa[0]), (nu - 1, tapa[1])):
        if s:
            q = P[i][:-1] if cierra else P[i]; n = len(q); V = np.vstack([q, q.mean(0)]); a = np.arange(n if cierra else n - 1); F = np.stack([a, (a + 1) % n, np.full(len(a), n)], 1); M += de_indices(V, F if i == 0 else F[:, ::-1], color, mat, ang=20)
    return M


# ---------------------------------------------------------------- texto y calcas
_fuentes = {}
def texto(cad, alto, fuente='/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf', inclina=0.0, ancho=1.0, espacio=0.0):
    """Contorno del texto como geometría 2D, centrado en el origen, con la altura de mayúscula dada."""
    from fontTools.ttLib import TTFont
    from fontTools.pens.recordingPen import DecomposingRecordingPen
    if fuente not in _fuentes: _fuentes[fuente] = TTFont(fuente)
    F = _fuentes[fuente]; gs, cm, hm = F.getGlyphSet(), F.getBestCmap(), F['hmtx']; x = 0; G = []
    for ch in cad:
        nom = cm.get(ord(ch), '.notdef'); pen = DecomposingRecordingPen(gs); gs[nom].draw(pen); cs, act = [], []
        for op, a in pen.value:
            if op == 'moveTo': act = [a[0]]
            elif op == 'lineTo': act.append(a[0])
            elif op == 'curveTo': p0 = np.array(act[-1]); p1, p2, p3 = map(np.array, a); act += [tuple((1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3 * p3) for t in np.linspace(0, 1, 6)[1:]]
            elif op == 'qCurveTo':
                pts = [np.array(p, float) for p in a]; p0 = np.array(act[-1], float)
                for i in range(len(pts) - 1):
                    c = pts[i]; e = pts[i + 1] if i == len(pts) - 2 else (pts[i] + pts[i + 1]) / 2; act += [tuple((1 - t) ** 2 * p0 + 2 * (1 - t) * t * c + t * t * e) for t in np.linspace(0, 1, 5)[1:]]; p0 = e
            elif op in ('closePath', 'endPath') and len(act) > 2: cs.append(act)
        g = Polygon()
        for c in cs:
            p = Polygon(c).buffer(0); g = g.symmetric_difference(p)
        G.append(affinity.translate(g, x)); x += hm[nom][0] * (1 + espacio)
    g = unary_union(G); cap = getattr(F['OS/2'], 'sCapHeight', 0) or 0.72 * F['head'].unitsPerEm; e = alto / cap; g = affinity.scale(g, e * ancho, e, origin=(0, 0)); g = affinity.skew(g, inclina, 0, origin=(0, 0)); a, b, c, d = g.bounds
    return affinity.translate(g, -(a + c) / 2, -alto / 2)


def estampa(m, pol, marco, color, mat=None, cos_min=0.15, prof=None):
    """Corta la malla con un dibujo proyectado y pinta lo que queda dentro. marco = (origen, eje_u, eje_v)."""
    o, u, v = [np.asarray(q, float) for q in marco]; u, v = norm(u), norm(v); w = np.cross(u, v); X = m.P - o; UV = np.stack([X @ u, X @ v], -1); Z = X @ w
    a, b, c, d = pol.bounds; g = np.cross(m.P[:, 1] - m.P[:, 0], m.P[:, 2] - m.P[:, 0]); n = norm(g) @ w
    k = (UV[:, :, 0].max(1) > a) & (UV[:, :, 0].min(1) < c) & (UV[:, :, 1].max(1) > b) & (UV[:, :, 1].min(1) < d) & (n > cos_min)
    if prof is not None: k &= (Z.max(1) > prof[0]) & (Z.min(1) < prof[1])
    T = shapely.polygons(UV); shapely.prepare(pol); toca = np.zeros(len(m), bool); toca[k] = shapely.intersects(pol, T[k]); den = np.zeros(len(m), bool); den[toca] = shapely.contains(pol, T[toca]); par = np.flatnonzero(toca & ~den)
    m.pinta(color, mat, den); L = [m.filtra(~(toca & ~den))]
    for i in par:
        t = UV[i]; A = np.array([[t[0, 0], t[1, 0], t[2, 0]], [t[0, 1], t[1, 1], t[2, 1]], [1, 1, 1]])
        if abs(np.linalg.det(A)) < 1e-14: L.append(m.filtra([i])); continue
        Ai = np.linalg.inv(A); inter = T[i].intersection(pol); rest = T[i].difference(pol)
        for gg, dentro in ((inter, True), (rest, False)):
            for q in poligonos(gg):
                if q.area < 1e-12: continue
                q = shapely.geometry.polygon.orient(q); tr = [np.asarray(z.exterior.coords)[:3] for z in shapely.constrained_delaunay_triangles(q).geoms]
                if not tr: continue
                tr = np.array(tr); s = (tr[:, 1, 0] - tr[:, 0, 0]) * (tr[:, 2, 1] - tr[:, 0, 1]) - (tr[:, 1, 1] - tr[:, 0, 1]) * (tr[:, 2, 0] - tr[:, 0, 0]); tr[s < 0] = tr[s < 0][:, ::-1]
                B = np.concatenate([tr, np.ones((*tr.shape[:2], 1))], -1) @ Ai.T; h = Malla(B @ m.P[i], norm(B @ m.N[i]), B @ m.C[i], np.repeat(m.M[i:i + 1], len(tr), 0), B @ m.U[i])
                if dentro: h.pinta(color, mat)
                L.append(h)
    return unir(*L)


def corta(m, f, color=None, mat=None, eps=1e-6):
    """Divide los triángulos por la curva f(P)=0 y pinta el lado f>0."""
    D = f(m.P.reshape(-1, 3)).reshape(-1, 3); D = np.where(np.abs(D) < eps, eps, D); s = D > 0; n = s.sum(1); L = [m.filtra(n == 0)]; pos = m.filtra(n == 3)
    sel = np.flatnonzero((n == 1) | (n == 2)); P2, P1 = [], []
    if len(sel):
        uno = n[sel] == 1; raro = np.where(uno, np.argmax(s[sel], 1), np.argmin(s[sel], 1)); I = (raro[:, None] + np.arange(3)) % 3; R = np.arange(len(sel))[:, None]
        q = Malla(*[getattr(m, k)[sel][R, I] for k in 'PNC'], m.M[sel], m.U[sel][R, I]); d = D[sel][R, I]; ta = d[:, 0] / (d[:, 0] - d[:, 1]); tb = d[:, 0] / (d[:, 0] - d[:, 2])
        def mz(k, i, j, t): A = getattr(q, k); return A[:, i] + (A[:, j] - A[:, i]) * t[:, None]
        a = {k: mz(k, 0, 1, ta) for k in 'PNCU'}; b = {k: mz(k, 0, 2, tb) for k in 'PNCU'}
        tri = lambda *v: Malla(*[np.stack([x[k] if isinstance(x, dict) else getattr(q, k)[:, x] for x in v], 1) for k in 'PNC'], q.M.copy(), np.stack([x['U'] if isinstance(x, dict) else q.U[:, x] for x in v], 1))
        punta, r1, r2 = tri(0, a, b), tri(a, 1, 2), tri(a, 2, b)
        for h, dentro in ((punta, uno), (r1, ~uno), (r2, ~uno)): h.N = norm(h.N); pos = unir(pos, h.filtra(dentro)); L.append(h.filtra(~dentro))
    pos.pinta(color, mat); return unir(*L, pos)


# ---------------------------------------------------------------- oclusión y exportación
_ao = {}
def _ao_trozo(rg):
    a, b = rg; P, N, D, giros, arbol, alcance, sesgo = (_ao[k] for k in ('P', 'N', 'D', 'g', 'arbol', 'alcance', 'sesgo')); A = np.zeros(b - a)
    for i in range(a, b):
        B = base(N[i]); c, s = np.cos(giros[i]), np.sin(giros[i]); d = np.stack([D[:, 0] * c - D[:, 1] * s, D[:, 0] * s + D[:, 1] * c, D[:, 2]], 1) @ B.T; o = Vector(P[i] + N[i] * sesgo); luz = 0
        for w in d:
            h = arbol.ray_cast(o, Vector(w), alcance); luz += 1 if h[0] is None else h[3] / alcance * 0.9
        A[i - a] = luz / len(D)
    return A


def oclusion(m, estorbos, rayos=40, alcance=0.40, sesgo=0.0015, semilla=3):
    """Luz ambiente (0..1) de cada esquina, lanzando rayos contra el conjunto de estorbos (en 4 procesos)."""
    import multiprocessing as mp
    q = np.concatenate([np.round(m.P.reshape(-1, 3) * 1e3), np.round(m.N.reshape(-1, 3) * 4)], 1).astype(np.int64); _, pri, inv = np.unique(q, axis=0, return_index=True, return_inverse=True); P, N = m.P.reshape(-1, 3)[pri], m.N.reshape(-1, 3)[pri]
    E = unir(*estorbos); arbol = BVHTree.FromPolygons([tuple(p) for p in E.P.reshape(-1, 3)], [tuple(t) for t in np.arange(len(E) * 3).reshape(-1, 3)], all_triangles=True)
    k = np.arange(rayos); r = np.sqrt((k + .5) / rayos); a = k * 2.399963; D = np.stack([r * np.cos(a), r * np.sin(a), np.sqrt(1 - r * r)], 1); _ao.update(P=P, N=N, D=D, g=np.random.default_rng(semilla).random(len(P)) * 6.283, arbol=arbol, alcance=alcance, sesgo=sesgo)
    c = np.linspace(0, len(P), 17).astype(int)
    with mp.get_context('fork').Pool(4) as pool: A = np.concatenate(pool.map(_ao_trozo, list(zip(c[:-1], c[1:]))))
    return A[inv.ravel()].reshape(-1, 3)


def empaqueta(ruta, nodos, meta=None):
    """nodos = [{nombre, malla, ao, grupo, pivote}]. Vértices de 16 bytes (+4 si llevan uv)."""
    cab = {'meta': meta or {}, 'nodos': []}; cuerpo = bytearray()
    for nd in nodos:
        m = nd['malla']; P = m.P.reshape(-1, 3) - np.asarray(nd.get('pivote', (0, 0, 0)), float); N = m.N.reshape(-1, 3); C = np.clip(m.C.reshape(-1, 3), 0, 1); M = np.repeat(m.M, 3, 0); ao = np.ones(len(P)) if nd.get('ao') is None else nd['ao'].reshape(-1)
        c = (P.min(0) + P.max(0)) / 2; e = float(np.abs(P - c).max()) * 1.0001 + 1e-9; uv = nd.get('uv', False)
        A = np.concatenate([np.round((P - c) / e * 32767), np.round(ao[:, None] * 32767)], 1).astype(np.int16); B = np.concatenate([np.round(N * 127), np.round((M[:, 1:2] - M[:, 2:3]) * 127)], 1).astype(np.int8); K = np.concatenate([np.round(C * 255), np.round(M[:, :1] * 255)], 1).astype(np.uint8)
        filas = [A.view(np.uint8).reshape(len(P), 8), B.view(np.uint8).reshape(len(P), 4), K]
        if uv: filas.append(np.round(np.clip(m.U.reshape(-1, 2) / uv, 0, 1) * 65535).astype(np.uint16).view(np.uint8).reshape(len(P), 4))
        if nd.get('extra') is not None: filas.append(nd['extra'].reshape(len(P), -1).astype(np.uint8))
        F = np.concatenate(filas, 1); pri, inv = np.unique(F, axis=0, return_index=True, return_inverse=True)[1:]
        # vértices en el orden en que se usan: mejor caché y mejor compresión
        orden = np.full(len(pri), -1); I = inv.ravel(); _, ap = np.unique(I, return_index=True); rk = np.argsort(ap); orden[rk] = np.arange(len(rk)); I = orden[I]; F = F[pri][rk]
        ancho = F.shape[1]; idx = I.astype(np.uint32 if len(F) > 65535 else np.uint16)
        d = {'nombre': nd['nombre'], 'grupo': nd.get('grupo', 'opaco'), 'padre': nd.get('padre'), 'pivote': [float(x) for x in nd.get('pivote', (0, 0, 0))], 'centro': c.tolist(), 'escala': e, 'nv': len(F), 'ni': len(idx), 'paso': ancho, 'uv': float(uv or 0), 'extra': 0 if nd.get('extra') is None else ancho - 16 - (4 if uv else 0), 'v': len(cuerpo)}
        cuerpo += F.tobytes(); cuerpo += b'\0' * (-len(cuerpo) % 4); d['i'] = len(cuerpo); d['largo'] = idx.itemsize; cuerpo += idx.tobytes(); cuerpo += b'\0' * (-len(cuerpo) % 4); cab['nodos'].append(d)
    j = json.dumps(cab, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4)
    with open(ruta, 'wb') as f: f.write(b'TND1' + struct.pack('<I', len(j)) + j + bytes(cuerpo))
    return sum(d['ni'] for d in cab['nodos']) // 3, sum(d['nv'] for d in cab['nodos']), 8 + len(j) + len(cuerpo)
