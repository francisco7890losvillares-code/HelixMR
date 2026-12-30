"""Casco: superficie envolvente y = f(x, z) de un carenado, y paneles recortados sobre ella."""
from scipy.interpolate import RBFInterpolator
from malla3d import *


class Casco:
    """Semianchura definida por puntos (x, z, y). `punta(z)` es el perfil en el plano de simetría y
    `fondo(x)` la quilla; ahí la superficie se cierra redonda en vez de acabar en filo."""

    def __init__(self, punta, fondo, puntos, crestas=(), suaviza=2e-5):
        a = np.asarray(punta, float); self.punta = CubicSpline(a[:, 0], a[:, 1], bc_type='natural'); b = np.asarray(fondo, float); self.fondo = PchipInterpolator(b[:, 0], b[:, 1])
        p = np.asarray(puntos, float); g = p[:, 2] / self._cierre(p[:, 0], p[:, 1]); self.g = RBFInterpolator(p[:, :2], g, kernel='thin_plate_spline', smoothing=suaviza); self.crestas = [(LineString(l), h, an) for l, h, an in crestas]

    def _cierre(self, x, z): return np.sqrt(np.maximum(self.punta(z) - x, 0)) * np.sqrt(np.maximum(z - self.fondo(np.clip(x, 0.2, 1.7)), 0))

    def y(self, x, z):
        x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float)); s = x.shape; q = np.stack([x.ravel(), z.ravel()], 1); r = (self.g(q) * self._cierre(q[:, 0], q[:, 1]))
        if self.crestas:
            P = shapely.points(q)
            for l, h, an in self.crestas:
                an = an if isinstance(an, tuple) else (an, an); d = shapely.distance(l, P); c = np.asarray(l.coords); k = np.searchsorted(-c[:, 0], -q[:, 0]).clip(1, len(c) - 1); zl = c[k - 1, 1] + (c[k, 1] - c[k - 1, 1]) * (q[:, 0] - c[k - 1, 0]) / (c[k, 0] - c[k - 1, 0])
                w = np.where(q[:, 1] > zl, an[0], an[1]); e0 = shapely.line_locate_point(l, P, normalized=True); r += h * np.maximum(0, 1 - d / w) ** 1.5 * np.minimum(1, 5 * np.minimum(e0 + .02, 1.02 - e0)) * np.minimum(1, r / 0.05)
        return r.reshape(s)

    # dominio casi isométrico (w, v) para triangular sin estirar cerca de la punta y la quilla
    def a_dom(self, q):
        d = np.maximum(self.punta(q[:, 1]) - q[:, 0], 0); e = np.maximum(q[:, 1] - self.fondo(np.clip(q[:, 0], .2, 1.7)), 0); return np.stack([np.sqrt(d * d + .10 * d), np.sqrt(e * e + .12 * e)], 1)

    def de_dom(self, u):
        d = -.05 + np.sqrt(.0025 + u[:, 0] ** 2); e = -.06 + np.sqrt(.0036 + u[:, 1] ** 2); x = 1.4 - d; z = e + .16
        for _ in range(40): x = .5 * x + .5 * (self.punta(z) - d); z = .5 * z + .5 * (e + self.fondo(np.clip(x, .2, 1.7)))
        return np.stack([x, z], 1)

    def panel(self, pol, color, mat=PINTURA, zonas=(), despl=0.0, r=0.004, vuelta=0.012, paso=0.022, forro=None, abomba=0.0, simetrico=True, uv=None):
        """Panel de carenado. zonas = [(polígono, color, material)] se cortan exactas sobre la superficie."""
        M = Malla()
        for g in poligonos(pol):
            dens = lambda c, p=0.009: densifica(np.asarray(c), p); T = lambda c: self.a_dom(dens(np.asarray(c.coords)[:-1])); D = Polygon(T(g.exterior), [T(i) for i in g.interiors]).buffer(0)
            if D.geom_type != 'Polygon': D = max(D.geoms, key=lambda q: q.area)
            eje = shapely.MultiLineString([[(0, -1), (0, 5)], [(-1, 0), (9, 0)]]); refleja = lambda G: unary_union([G, affinity.scale(G, -1, 1, origin=(0, 0)), affinity.scale(G, 1, -1, origin=(0, 0)), affinity.scale(G, -1, -1, origin=(0, 0))]).buffer(1e-6).buffer(-1e-6); borde = D.boundary.difference(eje.buffer(2e-4)); en_eje = D.boundary.intersects(eje.buffer(1e-4)) and D.boundary.intersection(eje.buffer(2e-4)).length > .01
            ab, li = anillos(D), []
            for f in (.18, 1.0):
                b = (refleja(D) if en_eje else D).buffer(-r * f, join_style=2, mitre_limit=2).intersection(box(0, 0, 9, 9))
                for p in poligonos(b): li += [np.asarray(l.coords) for l in _lineas(p.boundary.difference(eje.buffer(1e-4)).simplify(8e-5))]
            for l, *_ in self.crestas:
                for o in (.0018, -.0018):
                    c = np.asarray((l.offset_curve(o) if o else l).coords); c = densifica_abierta(c, .013); li += [np.asarray(q.coords) for q in _lineas(LineString(self.a_dom(c)).intersection(D.buffer(-r * 1.05)))]
            Z = []
            for zp, zc, zm in zonas:
                zz = [Polygon(self.a_dom(dens(np.asarray(k.exterior.coords)[:-1], .008)), [self.a_dom(dens(np.asarray(i.coords)[:-1], .008)) for i in k.interiors]).buffer(0) for k in poligonos(zp.intersection(g.buffer(.02)))]
                zz = unary_union(zz) if zz else Polygon(); Z.append((zz, zc, zm)); li += [np.asarray(q.coords) for q in _lineas(zz.boundary.intersection(D))]
            a, b, c, d = D.bounds; gx, gz = np.meshgrid(np.arange(a, c + paso, paso), np.arange(b, d + paso, paso * .87)); gx = gx + (np.arange(gx.shape[0]) % 2)[:, None] * paso / 2; s = np.stack([gx.ravel(), gz.ravel()], 1); s = s[shapely.contains_xy((refleja(D) if en_eje else D).buffer(-max(r, .003) * 1.5).intersection(box(paso * .3, paso * .3, 9, 9)), s[:, 0], s[:, 1])]
            if len(li) and len(s): cerca = shapely.distance(shapely.MultiLineString([LineString(q) for q in li if len(q) > 1]), shapely.points(s)); s = s[cerca > paso * .33]
            v, f = triangula(ab, li, s, dentro=D.buffer(1e-7)); q = self.de_dom(v); t = shapely.distance(borde, shapely.points(v)); k = np.clip(t / r, 0, 1); hund = r * (1 - np.sqrt(np.maximum(0, 1 - (1 - k) ** 2)))
            cen = (v[:, 0] < 1e-5) | (v[:, 1] < 1e-5)
            if en_eje: q[v[:, 0] < 1e-5, 0] = self.punta(q[v[:, 0] < 1e-5, 1])
            B, n = self._punto(q); inf = abomba * np.minimum(1, t / .05) ** .8 if abomba else 0; V = B + n * (despl + inf - hund)[:, None] if not np.isscalar(despl + inf) or True else B
            if en_eje: V[cen, 1] = 0
            m0 = len(V); F = [f]
            if vuelta > 0:
                ar = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1); u, cu = np.unique(ar, axis=0, return_counts=True); bd = u[cu == 1]; bd = bd[(t[bd] < 1e-5).all(1)] if len(bd) else bd
                if len(bd): h = np.unique(bd); mp = np.full(m0, -1); mp[h] = m0 + np.arange(len(h)); V = np.vstack([V, V[h] - n[h] * vuelta]); d2 = {(a, b) for a, b in np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])}; bd = np.array([(a, b) if (a, b) in d2 else (b, a) for a, b in bd]); F.append(np.stack([bd[:, 1], bd[:, 0], mp[bd[:, 0]], mp[bd[:, 1]]], 1))
            nz = np.cross(V[f[:, 1]] - V[f[:, 0]], V[f[:, 2]] - V[f[:, 0]]); gira = (nz * n[f[:, 0]]).sum(1).sum() < 0
            if gira: F = [k[:, ::-1] for k in F]
            Vd = np.vstack([V, V * [1, -1, 1]]) if simetrico else V; Fd = [np.vstack([k, k[:, ::-1] + len(V)]) for k in F] if simetrico else F; m = de_indices(Vd, Fd, color, mat, ang=52)
            if Z:
                ce = m.P.mean(1); ce[:, 1] = np.abs(ce[:, 1]); # color por zona según el centro de cada triángulo
                m = self._colorea(m, len(f), v, F[0], Z, simetrico, sum(len(k) * (2 if k.shape[1] == 4 else 1) for k in F))
            if forro is not None: c0, mt = forro; W = B - n * .003; Wd = np.vstack([W, W * [1, -1, 1]]) if simetrico else W; ff = F[0][:, ::-1]; fd = np.vstack([ff, ff[:, ::-1] + len(W)]) if simetrico else ff; m += de_indices(Wd, fd, c0, mt, ang=52)
            M += m
        return M

    def _colorea(self, m, nf, v, f, Z, sim, por_lado):
        c = v[f].mean(1); rep = 2 if sim else 1; base_ = np.arange(nf)
        for zz, zc, zm in Z:
            if zz.is_empty: continue
            k = shapely.contains_xy(zz, c[:, 0], c[:, 1])
            for lado in range(rep): m.pinta(zc, zm, base_[k] + lado * nf)
        return m

    def _punto(self, q):
        """Punto 3D y normal exterior."""
        d = self.a_dom(q); h = 1.5e-3
        def P(u): u = u.copy(); s = np.where(u[:, 0] < 0, -1, 1) * np.where(u[:, 1] < 0, -1, 1); u = np.abs(u); r = self.de_dom(u); return np.stack([r[:, 0], s * self.y(np.minimum(r[:, 0], self.punta(r[:, 1])), r[:, 1]), r[:, 1]], 1)
        dw = P(d + [h, 0]) - P(d - [h, 0]); dv = P(d + [0, h]) - P(d - [0, h]); n = norm(np.cross(dv, dw)); B = np.stack([q[:, 0], self.y(q[:, 0], q[:, 1]), q[:, 1]], 1); s = np.where(n[:, 1] < -1e-6, -1, 1); return B, n * s[:, None]

    def sobre(self, x, z, despl=0.0, lado=1):
        B, n = self._punto(np.array([[x, z]], float)); p = B[0] + n[0] * despl; return p * [1, lado, 1], n[0] * [1, lado, 1]


def _lineas(g):
    if g.is_empty: return []
    if g.geom_type in ('LineString', 'LinearRing'): return [g] if g.length > 1e-5 else []
    return [q for p in getattr(g, 'geoms', []) for q in _lineas(p)]


def densifica_abierta(c, paso):
    out = [c[:1]]
    for a, b in zip(c[:-1], c[1:]): k = max(1, int(np.ceil(np.linalg.norm(b - a) / paso))); out.append(a + (b - a) * np.arange(1, k + 1)[:, None] / k)
    return np.concatenate(out)
