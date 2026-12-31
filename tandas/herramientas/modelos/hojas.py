"""Paneles de carrocería a partir de su patrón plano, como quien cose una prenda.

Cada panel se mide extendido (en milímetros) y se le da volumen buscando la superficie suave que respeta esas medidas, une las
costuras con los paneles vecinos y pasa por unas cuantas cotas conocidas de la moto. El resultado es una función de las
coordenadas del patrón al espacio, así que los contornos, los huecos y la pintura se dibujan en plano y salen ya colocados.
"""
import numpy as np
import scipy.sparse as sp
from scipy.sparse.csgraph import connected_components
from scipy.sparse.linalg import splu
from scipy.spatial import cKDTree
from malla3d import *


def _cub(f, d):
    """Pesos de la spline cúbica uniforme (o de su derivada d) para la fracción f."""
    if d == 0: return np.stack([(1 - f) ** 3, 3 * f ** 3 - 6 * f * f + 4, -3 * f ** 3 + 3 * f * f + 3 * f + 1, f ** 3], -1) / 6
    if d == 1: return np.stack([-(1 - f) ** 2, 3 * f * f - 4 * f, -3 * f * f + 2 * f + 1, f * f], -1) / 2
    return np.stack([1 - f, 3 * f - 2, 1 - 3 * f, f], -1)


class Hoja:
    """Superficie suave sobre el plano del patrón: X(s, t) en metros, con s y t en milímetros."""

    def __init__(self, borde, paso=40, margen=1.0):
        self.pol = Polygon(borde).buffer(0); a, b, c, d = self.pol.bounds; self.h = paso; self.o = np.array([a, b]) - paso * margen
        self.n = [int(np.ceil((q + paso * margen - o) / paso)) + 3 for q, o in zip((c, d), self.o)]; self.nc = self.n[0] * self.n[1]; self.C = None

    def filas(self, q, ds=0, dt=0):
        """Matriz que da X (o su derivada, por metro) en los puntos q del patrón."""
        q = np.atleast_2d(np.asarray(q, float)); u = (q - self.o) / self.h; i = np.clip(np.floor(u).astype(int), 0, np.array(self.n) - 4); f = u - i
        a, b = _cub(f[:, 0], ds), _cub(f[:, 1], dt); w = (a[:, :, None] * b[:, None, :]).reshape(len(q), 16) * (1000 / self.h) ** (ds + dt)
        k = ((i[:, 0, None] + np.arange(4))[:, :, None] * self.n[1] + (i[:, 1, None] + np.arange(4))[:, None, :]).reshape(len(q), 16)
        return sp.csr_matrix((w.ravel(), (np.repeat(np.arange(len(q)), 16), k.ravel())), (len(q), self.nc))

    def __call__(self, q, ds=0, dt=0): return self.filas(q, ds, dt) @ self.C

    def normal(self, q):
        n = np.cross(self(q, 1, 0), self(q, 0, 1)); return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)

    def malla(self, paso):
        """Puntos interiores regulares, separados `paso` milímetros."""
        a, b, c, d = self.pol.bounds; X, Y = np.meshgrid(np.arange(a + paso / 2, c, paso), np.arange(b + paso / 2, d, paso), indexing='ij'); q = np.stack([X.ravel(), Y.ravel()], 1); return q[shapely.contains_xy(self.pol, q[:, 0], q[:, 1])]


def reparte(p, n, a=0.0, b=1.0):
    """n puntos a distancia regular entre las fracciones a y b de una poligonal."""
    p = np.asarray(p, float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; u = np.linspace(a, b, n) * s[-1]; return np.stack([np.interp(u, s, p[:, k]) for k in range(p.shape[1])], 1)


def cose(hojas, anclas, costuras=(), simetrias=(), iso=30.0, flexion=.10, vueltas=40, muestra=16, detalle=False):
    """Da volumen a todas las hojas a la vez.
    anclas    = [(hoja, (s, t), (x, y, z), tolerancia en m)], con None en las coordenadas que no se conocen
    costuras  = [(hoja, poligonal, hoja, poligonal, tolerancia[, (a, b, c, d) fracciones])]
    simetrias = [(hoja, poligonal, liso)]: esa línea va en el plano medio; liso = sin arista al unirse con su reflejo"""
    N = list(hojas); ini, tot = {}, 0
    for n in N: ini[n] = tot; tot += hojas[n].nc
    L, D = [], []      # parte lineal: filas sobre los puntos de control, por ejes
    def pon(n, A, w, d): B = sp.hstack([sp.csr_matrix((A.shape[0], ini[n])), A, sp.csr_matrix((A.shape[0], tot - ini[n] - A.shape[1]))]).tocsr(); L.append((sp.diags(np.asarray(w, float)) @ B, d))
    for n, q, p, tol in anclas:
        A = hojas[n].filas([q])
        for k, v in enumerate(p):
            if v is not None: pon(n, A, [1 / tol], (k, np.array([v / tol])))
    for c in costuras:
        a, pa, b, pb, tol = c[:5]; f = c[5] if len(c) > 5 else (0, 1, 0, 1); m = max(4, int(np.linalg.norm(np.diff(np.asarray(pa, float), axis=0), axis=1).sum() / 18)); A, B = hojas[a].filas(reparte(pa, m, *f[:2])), hojas[b].filas(reparte(pb, m, *f[2:])); w = 1 / tol / np.sqrt(m / 6)
        Z = lambda n, M: sp.hstack([sp.csr_matrix((m, ini[n])), M, sp.csr_matrix((m, tot - ini[n] - M.shape[1]))]); Q = ((Z(a, A) - Z(b, B)) * w).tocsr()
        for k in range(3): L.append((Q, (k, np.zeros(m))))
    for n, p, liso in simetrias:
        m = max(3, int(np.linalg.norm(np.diff(np.asarray(p, float), axis=0), axis=1).sum() / 18)); q = reparte(p, m); pon(n, hojas[n].filas(q), np.full(m, 1 / .001), (1, np.zeros(m)))
        if liso:
            for k in (0, 2): pon(n, hojas[n].filas(q, 1, 0), np.full(m, liso), (k, np.zeros(m)))
    H = sp.csr_matrix((tot, tot)); H = [H, H.copy(), H.copy()]; g = np.zeros((tot, 3))
    for A, (k, d) in L: H[k] = H[k] + A.T @ A; g[:, k] += A.T @ d
    G = []
    for n in N:
        h = hojas[n]; q = h.malla(muestra); w = muestra / 100      # cada muestra pesa según su superficie
        a, b, c, d = h.pol.bounds; X, Y = np.meshgrid(np.arange(h.o[0] + h.h * .5, h.o[0] + (h.n[0] - 3) * h.h, h.h * .5), np.arange(h.o[1] + h.h * .5, h.o[1] + (h.n[1] - 3) * h.h, h.h * .5), indexing='ij'); r = np.stack([X.ravel(), Y.ravel()], 1); wb = np.where(shapely.contains_xy(h.pol.buffer(h.h * .5), r[:, 0], r[:, 1]), 1.0, .25) * h.h * .5 / 100
        for ds, dt, e in ((2, 0, 1), (0, 2, 1), (1, 1, 1.4142)):
            A = h.filas(r, ds, dt) * (flexion * e); A = sp.diags(wb) @ A; Z = sp.hstack([sp.csr_matrix((len(r), ini[n])), A, sp.csr_matrix((len(r), tot - ini[n] - h.nc))]).tocsr(); K = Z.T @ Z
            for k in range(3): H[k] = H[k] + K
        Z = lambda M: sp.hstack([sp.csr_matrix((len(q), ini[n])), M, sp.csr_matrix((len(q), tot - ini[n] - h.nc))]).tocsr(); G.append((Z(h.filas(q, 1, 0)), Z(h.filas(q, 0, 1)), w * iso))
    H3 = sp.block_diag(H).tocsr(); X = np.stack([splu((H[k] + 1e-7 * sp.identity(tot)).tocsc()).solve(g[:, k]) for k in range(3)], 1); mu = 1e-2
    def coste(X): return sum((((s := A @ X) ** 2).sum(1) - 1) @ (((s) ** 2).sum(1) - 1) * w * w / 4 + (((t := B @ X) ** 2).sum(1) - 1) @ ((t ** 2).sum(1) - 1) * w * w / 4 + ((s * t).sum(1) ** 2).sum() * w * w / 2 for A, B, w in G) + sum(X[:, k] @ (H[k] @ X[:, k]) - 2 * g[:, k] @ X[:, k] for k in range(3))
    c0 = coste(X)
    for it in range(vueltas):
        J, R = [], []
        for A, B, w in G:
            s, t = A @ X, B @ X; J += [sp.hstack([sp.diags(s[:, k] * w) @ A for k in range(3)]), sp.hstack([sp.diags(t[:, k] * w) @ B for k in range(3)]), sp.hstack([(sp.diags(t[:, k] * w * .7071) @ A + sp.diags(s[:, k] * w * .7071) @ B) for k in range(3)])]; R += [((s * s).sum(1) - 1) * w / 2, ((t * t).sum(1) - 1) * w / 2, (s * t).sum(1) * w * .7071]
        J = sp.vstack(J).tocsr(); R = np.concatenate(R); x = X.T.ravel(); gr = J.T @ R + H3 @ x - g.T.ravel(); K = (J.T @ J + H3).tocsc(); dg = sp.diags(K.diagonal() + 1e-6)
        for _ in range(8):
            dx = splu((K + mu * dg).tocsc()).solve(-gr); Y = X + dx.reshape(3, -1).T; c1 = coste(Y)
            if c1 < c0: mu = max(mu * .35, 1e-7); break
            mu *= 5
        else: break
        mejora = c0 - c1; X, c0 = Y, c1
        if mejora < 1e-5 * abs(c1) + 1e-7: break
    for n in N: hojas[n].C = X[ini[n]:ini[n] + hojas[n].nc]
    if detalle:
        print(f'  {it + 1} vueltas')
        for n in N:
            q = hojas[n].malla(muestra); s, t = hojas[n](q, 1, 0), hojas[n](q, 0, 1); a, b = np.linalg.norm(s, axis=1), np.linalg.norm(t, axis=1); print(f'  {n:4s} estira s {a.mean():.3f} ({np.percentile(a, 5):.2f}…{np.percentile(a, 95):.2f}) · t {b.mean():.3f} ({np.percentile(b, 5):.2f}…{np.percentile(b, 95):.2f}) · sesgo {np.abs((s * t).sum(1)).mean():.3f}')
        for n, q, p, tol in anclas:
            v = hojas[n]([q])[0]; e = [f'{(a - b) * 1000:+.0f}' if b is not None else '·' for a, b in zip(v, p)]
            if any(b is not None and abs(a - b) > 1.2 * tol for a, b in zip(v, p)): print(f'    ancla {n}{q}: {" ".join(e)} mm (tolerancia {tol * 1000:.0f})')
        for c in costuras:
            f = c[5] if len(c) > 5 else (0, 1, 0, 1); d = np.linalg.norm(hojas[c[0]](reparte(c[1], 30, *f[:2])) - hojas[c[2]](reparte(c[3], 30, *f[2:])), axis=1); print(f'    costura {c[0]}-{c[2]}: {d.mean() * 1000:.1f} mm de media, {d.max() * 1000:.1f} como mucho')
    return hojas


# ---------------------------------------------------------------- de la hoja a la malla
def suave(p, paso=6.0, ang=34, cerrada=False):
    """Línea suave por los puntos dados, que deja como esquinas los giros de más de `ang` grados."""
    p = np.asarray(p, float); n = len(p); a, b = (p - np.roll(p, 1, 0), np.roll(p, -1, 0) - p); g = np.degrees(np.abs(np.arctan2(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0], (a * b).sum(1)))) > ang
    if cerrada:
        k = np.flatnonzero(g)
        if not len(k): return curva(p, max(8, int(np.linalg.norm(b, axis=1).sum() / paso)), cerrada=True)
        p = np.roll(p, -k[0], 0); p = np.vstack([p, p[:1]]); e = np.r_[k - k[0], n]
    else: e = np.r_[0, np.flatnonzero(g[1:-1]) + 1, n - 1]
    S = []
    for i, j in zip(e[:-1], e[1:]): q = p[i:j + 1]; m = max(2, int(np.ceil(np.linalg.norm(np.diff(q, axis=0), axis=1).sum() / paso)) + 1); S.append((curva(q, m) if len(q) > 2 else np.linspace(q[0], q[1], m))[:-1])
    return np.concatenate(S + ([] if cerrada else [p[-1:]]))


def cierra(*tramos):
    """Polígono con varios tramos ya muestreados, uno a continuación de otro."""
    P = np.concatenate([np.asarray(t, float) for t in tramos]); return Polygon(P[np.r_[True, np.linalg.norm(np.diff(P, axis=0), axis=1) > 1e-6]]).buffer(0)


def cerca(l, q):
    """Distancia de cada punto a la poligonal y lugar (en índices de sus vértices) del punto más próximo."""
    a, d = l[:-1], np.diff(l, axis=0); L = np.maximum((d * d).sum(1), 1e-12); D, U = np.full(len(q), 1e9), np.zeros(len(q))
    for i in range(0, len(q), 20000): r = q[i:i + 20000, None] - a[None]; t = np.clip((r * d).sum(2) / L, 0, 1); e = np.linalg.norm(r - t[:, :, None] * d, axis=2); k = e.argmin(1); j = np.arange(len(k)); D[i:i + 20000], U[i:i + 20000] = e[j, k], k + t[j, k]
    return D, U


def partes(g): return [p for p in getattr(g, 'geoms', [g]) if not p.is_empty]
def escalon(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def en(l, pares):
    """Valores a lo largo de una línea, dados en unos cuantos puntos de ella: [((s, t), valor), ...]."""
    u = cerca(l, np.array([p for p, _ in pares], float))[1]; o = np.argsort(u); return np.interp(np.arange(len(l)), u[o], np.array([v for _, v in pares], float)[o])


class Piel:
    """Hoja lista para hacerse malla: su cara buena, su relieve (metros hacia fuera) y los remiendos de sus costuras."""

    def __init__(self, h, dentro, relieve=None):
        self.h, self.relieve, self.remiendos = h, relieve, []; q = h.malla(24); self.sg = np.sign(((h(q) - np.asarray(dentro, float)) * h.normal(q)).sum())

    def punto(self, q):
        q = np.atleast_2d(np.asarray(q, float)); P = self.h(q)
        if self.relieve is not None: P = P + self.sg * self.h.normal(q) * self.relieve(q)[:, None]
        for l, dp, _, D in self.remiendos: P = P + self._peso(l, dp, D, q)
        return P

    def normal(self, q, e=.02):
        q = np.atleast_2d(np.asarray(q, float)); a, b = np.array([e, 0]), np.array([0, e]); n = self.sg * norm(np.cross(self.punto(q + a) - self.punto(q - a), self.punto(q + b) - self.punto(q - b)))
        for l, _, dn, D in self.remiendos:
            if dn is not None: n = n + self._peso(l, dn, D, q)
        return norm(n)

    def _peso(self, l, v, D, q):
        S = np.zeros((len(q), 3)); k = shapely.distance(LineString(l), shapely.points(q)) < D
        if k.any(): d, u = cerca(l, q[k]); S[k] = np.stack([np.interp(u, np.arange(len(l)), v[:, c]) for c in range(3)], 1) * (1 - escalon(d / D))[:, None]
        return S

    def centra(self, l, D=26.0):
        """La línea va en el plano medio de la moto y la superficie lo cruza sin arista."""
        P, n = self.punto(l), self.normal(l); self.remiendos.append((np.asarray(l, float), P * [0, -1, 0], norm(n * [1, 0, 1]) - n, D))


def zurce(A, la, B, lb, D=26.0, normales=True):
    """Junta del todo dos pieles por una costura (mismas posiciones y, si se quiere, misma normal)."""
    P, Q = A.punto(la), B.punto(lb); n, m = A.normal(la), B.normal(lb); c, w = (P + Q) / 2, norm(n + m); A.remiendos.append((la, c - P, w - n if normales else None, D)); B.remiendos.append((lb, c - Q, w - m if normales else None, D))


def trama(g, paso):
    """Puntos al tresbolillo dentro de un polígono, sin acercarse a su borde."""
    if g.is_empty: return np.zeros((0, 2))
    a, b, c, d = g.bounds; h = paso * .866; y = np.arange(b + h * .5, d, h); q = np.concatenate([np.stack([np.arange(a + paso * (.25 + .5 * (i % 2)), c, paso), 0 * np.arange(a + paso * (.25 + .5 * (i % 2)), c, paso) + v], 1) for i, v in enumerate(y)] or [np.zeros((0, 2))]); return q[shapely.contains_xy(g.buffer(-.42 * paso), q[:, 0], q[:, 1])]


def railes(a, ancho, partes_=(0, .18, .42, .70, 1), paso=5.0):
    """Líneas paralelas al contorno de un hundido, pared abajo, con los puntos alineados de una a otra: así la malla no hace dientes."""
    c = reparte(a.exterior.coords, int(a.exterior.length / paso) + 1); R = []
    for k in partes_:
        for r in poligonos(a.buffer(-ancho * k)):
            l = r.exterior; q = shapely.get_coordinates(shapely.line_interpolate_point(l, shapely.line_locate_point(l, shapely.points(c)))) if k else c; q = q[np.r_[True, np.linalg.norm(np.diff(q, axis=0), axis=1) > paso * .3]]; R.append(np.vstack([q, q[:1]]))
    return R


def _malla(piel, g, paso, lineas, finos):
    """Triángulos del polígono g del patrón: (puntos, caras, bordes)."""
    R = [densifica(c, paso) for c in anillos(shapely.geometry.polygon.orient(g))]; L = [np.asarray(x.coords) for l in lineas for x in partes(LineString(l).intersection(g.buffer(-.3))) if x.geom_type == 'LineString' and x.length > 2]
    q = trama(g, paso); veto = unary_union([LineString(l).buffer(paso * .42) for l in L]) if L else Polygon(); Z = unary_union([z for z, _ in finos]) if finos else Polygon(); q = q[~shapely.contains_xy(veto.union(Z), q[:, 0], q[:, 1])]; q = [q]
    for z, p in finos: r = trama(z.intersection(g), p) if z.intersection(g).geom_type == 'Polygon' else np.concatenate([trama(k, p) for k in poligonos(z.intersection(g))] or [np.zeros((0, 2))]); r = r[~shapely.contains_xy(unary_union([LineString(l).buffer(p * .42) for l in L]) if L else Polygon(), r[:, 0], r[:, 1])]; q.append(r)
    v, f = triangula(R, L, np.concatenate(q), dentro=g); return v, f, R


def _corrige(N, f):
    """Si la normal de una esquina no se parece a las demás de su punto, y ellas sí entre sí, es un fallo de la derivada: toma la suya."""
    i = f.ravel(); n = N.reshape(-1, 3); k = np.bincount(i)[i][:, None]; S = np.stack([np.bincount(i, n[:, j]) for j in range(3)], 1)[i] - n; m = S / np.maximum(k - 1, 1); l = np.linalg.norm(m, axis=1, keepdims=True); u = m / np.maximum(l, 1e-9)
    mal = (k[:, 0] > 3) & (l[:, 0] > .994) & ((n * u).sum(1) < .985); return np.where(mal[:, None], u, n).reshape(N.shape)


def pieza(piel, pol, color, mat=PINTURA, paso=9.0, lineas=(), finos=(), sin=(), esp=.0035, labio=.0018, canto=True, hondo=None):
    """Parte de una piel que cubre el polígono pol (mm), con su canto redondeado en los bordes libres.
    lineas = pliegues que la malla respeta · finos = [(zona, paso)] · sin = tramos del borde sin canto · hondo = grueso del canto en
    los huecos. Las coordenadas U son las del patrón, así que la pintura se dibuja encima tal cual. Los puntos del plano medio van
    justo en él, para que las dos mitades cierren sin rendija, y se quitan las caras que son sólo una raya sobre el borde."""
    M = Malla()
    for g in poligonos(pol):
        v, f, R = _malla(piel, g, paso, lineas, finos); P = piel.punto(v)[f]; P[np.abs(P[:, :, 1]) < .001, 1] = 0; T = v[f]; c = T.mean(1, keepdims=True); N = piel.normal((T + (c - T) * .05).reshape(-1, 2)).reshape(-1, 3, 3); N = _corrige(N, f); n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); o = (n * N.sum(1)).sum(1) < 0
        for A in (P, N, T): A[o] = A[o][:, ::-1]
        l = np.roll(T, -1, 1) - T; k = (np.linalg.norm(n, axis=1) > 1e-11) & (np.abs(l[:, 0, 0] * l[:, 1, 1] - l[:, 0, 1] * l[:, 1, 0]) > .05 * np.linalg.norm(l, axis=2).max(1)); M += Malla(P[k], N[k], np.zeros((k.sum(), 3, 3)), np.zeros((k.sum(), 5)), T[k]).pinta(color, mat)
        if canto:
            for i, r in enumerate(R): M += _canto(piel, r, hondo if i and hondo else esp, labio, sin, color, mat)
    return M


def afuera(r):
    """Dirección del patrón que sale del material en cada vértice de un anillo bien orientado."""
    e = norm(norm(np.roll(r, -1, 0) - r) + norm(r - np.roll(r, 1, 0))); return np.stack([e[:, 1], -e[:, 0]], 1)


def marco(piel, l, o):
    """Punto, normal y dirección de salida en el espacio de unos puntos del patrón."""
    P, N = piel.punto(l), piel.normal(l); t = piel.punto(l + o * .2) - piel.punto(l - o * .2); return P, N, norm(t - N * (t * N).sum(1, keepdims=True))


def _tira(F, Nr, Ur, color, mat, cerrada=False, quita=None):
    """Malla de una tira por filas de puntos, con sus normales y sus coordenadas del patrón."""
    F, Nr, Ur = map(np.asarray, (F, Nr, Ur)); m, n = F.shape[:2]; i = np.arange(n if cerrada else n - 1); j = (i + 1) % n
    if quita is not None: i, j = i[~quita[i]], j[~quita[i]]
    q = np.concatenate([np.stack([i + a * n, j + a * n, j + (a + 1) * n, i + (a + 1) * n], 1) for a in range(m - 1)]); f = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); V, N, U = F.reshape(-1, 3), Nr.reshape(-1, 3), Ur.reshape(-1, 2)
    nf = np.cross(V[f[:, 1]] - V[f[:, 0]], V[f[:, 2]] - V[f[:, 0]]); o = (nf * N[f].sum(1)).sum(1) < 0; f[o] = f[o][:, ::-1]; return de_indices(V, f, color, mat, N=N, U=U)


def _canto(piel, r, esp, labio, sin, color, mat, nl=3):
    o = afuera(r); P, N, t = marco(piel, r, o); m = (r + np.roll(r, -1, 0)) / 2; quita = np.zeros(len(r), bool)
    for l in sin: quita |= shapely.distance(LineString(l), shapely.points(m)) < .6
    if quita.all(): return Malla()
    an = np.linspace(0, np.pi / 2, nl + 1); F = [P + t * labio * np.sin(a) - N * labio * (1 - np.cos(a)) for a in an] + [P + t * labio - N * esp]; Nr = [N * np.cos(a) + t * np.sin(a) for a in an] + [t]; return _tira(F, Nr, [r + o * .12 * k for k in range(len(F))], color, mat, True, quita)


def solapa(piel, l, hasta, grados, color, mat=PINTURA, radio=.005, n=4, labio=.0015, lado=None, tope=150):
    """Solapa que sale de la línea l del borde y se dobla hacia dentro; `hasta` es su otro borde en el patrón, o su ancho en mm.
    lado = punto del patrón situado al otro lado del pliegue, para saber hacia dónde sale · tope = ancho máximo creíble."""
    l = np.asarray(l, float); e = norm(np.gradient(l, axis=0)); o = np.stack([e[:, 1], -e[:, 0]], 1)
    if lado is not None: i = np.linalg.norm(l - lado, axis=1).argmin(); o = o if (np.asarray(lado) - l[i]) @ o[i] > 0 else -o
    if np.ndim(hasta) == 2:
        h = LineString(hasta); w = np.array([min([c.distance(Point(q)) for c in partes(LineString([q, q + d * 220]).intersection(h))] or [np.nan]) for q, d in zip(l, o)]); k = ~(w < tope); w[k] = np.interp(np.flatnonzero(k), np.flatnonzero(~k), w[~k])
    else: w = np.broadcast_to(np.asarray(hasta, float), (len(l),)).copy()
    w = np.maximum(w, .4) / 1000; g = np.radians(np.broadcast_to(np.asarray(grados, float), (len(l),))); P, N, t = marco(piel, l, o); R = np.minimum(radio, w * .6 / np.maximum(g, .05)); F, Nr, U = [], [], []
    for s in np.r_[np.linspace(0, 1, 5) * 1j, np.linspace(0, 1, n + 1)[1:]]:
        if np.iscomplex(s) or s == 0: f = g * np.imag(s); x = R * f; F.append(P + (R * np.sin(f))[:, None] * t - (R * (1 - np.cos(f)))[:, None] * N); Nr.append(N * np.cos(f)[:, None] + t * np.sin(f)[:, None])
        else: x = R * g + (w - R * g) * np.real(s); F.append(P + (R * np.sin(g) + (x - R * g) * np.cos(g))[:, None] * t - (R * (1 - np.cos(g)) + (x - R * g) * np.sin(g))[:, None] * N); Nr.append(N * np.cos(g)[:, None] + t * np.sin(g)[:, None])
        U.append(l + o * (x * 1000)[:, None])
    M = _tira(F, Nr, U, color, mat); d = norm(F[-1] - F[-2]); b = F[-1]; q = Nr[-1]; an = np.linspace(0, np.pi / 2, 3); return M + _tira([b + d * labio * np.sin(a) - q * labio * (1 - np.cos(a)) for a in an] + [b + d * labio - q * .0035], [q * np.cos(a) + d * np.sin(a) for a in an] + [d], [U[-1] + o * .1 * k for k in range(4)], color, mat)


def forro(piel, pol, color='#1a1b1d', mat=PLASTICO, paso=21.0, d=.0032):
    """Cara de dentro de un panel, oscura y sin pintura."""
    M = Malla()
    for g in poligonos(pol):
        v, f, _ = _malla(piel, g, paso, (), ()); N = piel.normal(v); P = piel.punto(v) - N * d; c = np.cross(P[f[:, 1]] - P[f[:, 0]], P[f[:, 2]] - P[f[:, 0]]); o = (c * N[f].sum(1)).sum(1) > 0; f[o] = f[o][:, ::-1]; M += de_indices(P, f, color, mat, N=-N, U=np.full((len(v), 2), -9e3))
    return M


def _suelda(m, D=1e-4):
    """A qué punto común corresponde cada esquina, y dónde está: une las que se tocan."""
    P = m.P.reshape(-1, 3); p = cKDTree(P).query_pairs(D, output_type='ndarray'); n, I = connected_components(sp.csr_matrix((np.ones(len(p)), (p[:, 0], p[:, 1])), (len(P),) * 2), directed=False)
    return I, np.stack([np.bincount(I, P[:, k], n) for k in range(3)], 1) / np.bincount(I, minlength=n)[:, None]


def _bordes(F):
    """Aristas de la malla (sin repetir) y cuántas caras comparten cada una."""
    e = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); return np.unique(e[e[:, 0] != e[:, 1]], axis=0, return_counts=True)


def lija(m, c, r, vueltas=120):
    """Alisa una zona ya hecha malla: acerca cada punto a la media de sus vecinos, con toda la fuerza en c y nada a la distancia r.
    Los bordes libres no se mueven, para que sigan casando con las piezas de al lado."""
    m = m.copia(); I, X = _suelda(m); n = len(X); w = (1 - escalon(np.linalg.norm(X - np.asarray(c, float), axis=1) / r))[:, None]; F = I.reshape(-1, 3); e, v = _bordes(F); w[np.unique(e[v == 1])] = 0
    A = sp.csr_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)); g = np.maximum(np.asarray(A.sum(1)), 1)
    for _ in range(vueltas): X = X + .6 * w * (A @ X / g - X)
    k = w[F, 0].max(1) > 0; P = X[F]; f = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); N = norm(np.stack([np.bincount(F.ravel(), np.repeat(f[:, j], 3), n) for j in range(3)], 1) + 1e-15); s = np.sign((N[F] * m.N).sum(2, keepdims=True)); u = w[F]
    m.P[k] = P[k]; m.N[k] = norm(m.N * (1 - np.minimum(u * 3, 1)) + N[F] * s * np.minimum(u * 3, 1))[k]; o = (np.cross(m.P[:, 1] - m.P[:, 0], m.P[:, 2] - m.P[:, 0]) * m.N.sum(1)).sum(1) < 0
    for A in (m.P, m.N, m.C, m.U): A[o] = A[o][:, ::-1]
    return m


def simetrica(m):
    """La mitad izquierda y su reflejo, con las coordenadas del patrón centradas en el plano medio."""
    e = m.espejo(); e.U = e.U * [-1, 1]; return m + e
