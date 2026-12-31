"""Carrocerías por medidas: pocas hojas suaves que pasan por puntos medidos en la moto y, sobre ellas, los paneles, las bocas y la
pintura, dibujados tal como se ven de lado (x, z), de frente (y, z) o desde arriba (x, y), en metros.

Las usan las motos que no tienen plantilla de pintura de la que tomar el patrón (para eso está hojas.py, de donde salen las piezas).
"""
from scipy.interpolate import RectBivariateSpline
from shapely.ops import polygonize
from hojas import *


class Lona:
    """Superficie suave por una rejilla de puntos del costado izquierdo: filas[i][j] = (x, y, z).
    espejo = bordes que están en el plano medio y lo cruzan sin arista: 'p' y 'f', el primer y el último punto de cada fila; 'a' y 'b',
    la primera y la última fila. Las coordenadas del patrón van en milímetros: s a lo largo de las filas y t de la primera a la última."""

    def __init__(self, filas, espejo='p'):
        P = np.asarray(filas, float); s, t = (np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=a), axis=2).mean(1 - a))] * 1000 for a in (1, 0)); self.pol = box(0, 0, s[-1], t[-1]); r = np.array([1, -1, 1])
        if 'p' in espejo: P = np.concatenate([P[:, :0:-1] * r, P], 1); s = np.r_[-s[:0:-1], s]
        if 'f' in espejo: P = np.concatenate([P, P[:, -2::-1] * r], 1); s = np.r_[s, 2 * s[-1] - s[-2::-1]]
        if 'a' in espejo: P = np.concatenate([P[:0:-1] * r, P]); t = np.r_[-t[:0:-1], t]
        if 'b' in espejo: P = np.concatenate([P, P[-2::-1] * r]); t = np.r_[t, 2 * t[-1] - t[-2::-1]]
        self.f = [RectBivariateSpline(t, s, P[:, :, k], kx=min(3, len(t) - 1), ky=min(3, len(s) - 1), s=0) for k in range(3)]

    def __call__(self, q, ds=0, dt=0): q = np.atleast_2d(np.asarray(q, float)); return np.stack([f.ev(q[:, 1], q[:, 0], dx=dt, dy=ds) for f in self.f], 1) * 1000 ** (ds + dt)
    def normal(self, q): return norm(np.cross(self(q, 1, 0), self(q, 0, 1)))
    def malla(self, paso): _, _, c, d = self.pol.bounds; X, Y = np.meshgrid(np.arange(paso / 2, c, paso), np.arange(paso / 2, d, paso), indexing='ij'); return np.stack([X.ravel(), Y.ravel()], 1)


class Carena(Piel):
    """Una lona con su cara buena y con las herramientas para dibujar encima desde fuera."""

    def __init__(self, filas, espejo, dentro, relieve=None):
        super().__init__(Lona(filas, espejo), dentro, relieve); self.espejo = espejo; self.S, self.T = self.h.pol.bounds[2:]; X, Y = np.meshgrid(np.linspace(0, self.S, int(self.S / 5) + 2), np.linspace(0, self.T, int(self.T / 5) + 2), indexing='ij')
        self.q = np.stack([X.ravel(), Y.ravel()], 1); self.X, self.n = self.h(self.q), self.sg * self.h.normal(self.q); self.arboles = {}

    def _busca(self, p, ejes, cara, dens=5.0, ang=34):
        """Lugar del patrón de cada punto de una línea dada en dos de sus coordenadas; fuera de la silueta, el del borde más próximo, que
        es el plano medio si anda cerca."""
        p = np.asarray(p, float); p = suave(p * 1000, dens, ang) / 1000 if len(p) > 1 and dens else p; e = list(ejes)
        k = (*e, cara); a = self.arboles.get(k)
        if a is None: i = np.flatnonzero(self.n[:, 3 - sum(e)] * cara > .02); a = self.arboles[k] = (cKDTree(self.X[i][:, e]), i)
        d0, j = a[0].query(p); q0 = self.q[a[1][j]]; q = q0.copy()
        for _ in range(12):
            r = self.h(q)[:, e] - p; A, B = self.h(q, 1, 0)[:, e] / 1000, self.h(q, 0, 1)[:, e] / 1000; D = A[:, 0] * B[:, 1] - A[:, 1] * B[:, 0]; D = np.where(np.abs(D) < 1e-10, 1e-10, D)
            dq = -np.stack([(r[:, 0] * B[:, 1] - r[:, 1] * B[:, 0]) / D, (A[:, 0] * r[:, 1] - A[:, 1] * r[:, 0]) / D], 1); q = np.clip(q + dq * np.minimum(1, 12 / np.maximum(np.linalg.norm(dq, axis=1), 1e-9))[:, None], 0, [self.S, self.T])
        mal = np.linalg.norm(self.h(q)[:, e] - p, axis=1) > np.maximum(.0008, .98 * np.minimum(d0, .02)); q[mal] = q0[mal]
        for k, i, v in (('p', 0, 0), ('f', 0, self.S), ('a', 1, 0), ('b', 1, self.T)):
            if k in self.espejo: q[mal & (np.abs(q[:, i] - v) < 30), i] = v
        return q

    def lado(self, p, **k): return self._busca(p, (0, 2), 1, **k)
    def frente(self, p, **k): return self._busca(p, (1, 2), k.pop('cara', 1), **k)
    def planta(self, p, **k): return self._busca(p, (0, 1), k.pop('cara', 1), **k)
    def eje(self, z0, z1, n=30):
        """Tramo del plano medio (primer punto de las filas) entre dos alturas."""
        t = np.linspace(0, self.T, 400); z = self.h(np.stack([0 * t, t], 1))[:, 2]; o = np.argsort(z); return np.stack([np.zeros(n), np.interp(np.linspace(z0, z1, n), z[o], t[o])], 1)

    def celda(self, lineas, *dentro, hueco=.7):
        """Paneles: el patrón se parte por las líneas dadas y se queda la parte (o partes) donde cae cada punto de `dentro`, con la rendija de la junta."""
        b = self.h.pol.exterior; L = [b]
        for l in lineas:
            l = np.asarray(l, float); e = alarga(l, 7)
            for i in (0, -1):      # la línea que acaba cerca del borde llega hasta él; las demás, un poco más allá, hasta la que las corta
                if b.distance(Point(l[i])) < 35: k = np.asarray(b.interpolate(b.project(Point(l[i]))).coords[0]); e[i] = k + (k - l[i]) / max(np.linalg.norm(k - l[i]), 1e-6) * 2
            L.append(LineString(e))
        c = [p for p in polygonize(unary_union(L)) if any(p.contains(Point(q)) for q in dentro)]
        if len(c) < 1: raise ValueError('ningún panel contiene ese punto')
        g = unary_union(c); b = box(-50, 0, self.S, self.T); return g.union(affinity.scale(g, -1, 1, origin=(0, 0))).buffer(-hueco).intersection(box(0, -1, self.S, self.T)) if hueco and g.bounds[0] < 1e-6 else g.buffer(-hueco).intersection(b)

    def zona(self, p, vista='lado', **k):
        """Polígono cerrado dibujado desde fuera, llevado al patrón."""
        p = np.asarray(p, float); return Polygon(getattr(self, vista)(np.vstack([p, p[:1]]), **k)).buffer(0)

    def dibujo(self, g, vista='lado', **k):
        """Lo mismo con un dibujo entero (letras, números), punto por punto y sin suavizar."""
        f = lambda r: getattr(self, vista)(densifica(np.asarray(r.coords)[:-1], .006), dens=0, **k); return unary_union([Polygon(f(p.exterior), [f(i) for i in p.interiors]).buffer(0) for p in poligonos(g)])


def alarga(l, d):
    """La línea, prolongada d por los dos extremos."""
    l = np.asarray(l, float); a, b = l[0] - l[min(2, len(l) - 1)], l[-1] - l[max(-3, -len(l))]; return np.vstack([l[0] + a / max(np.linalg.norm(a), 1e-9) * d, l, l[-1] + b / max(np.linalg.norm(b), 1e-9) * d])


def pinta(m, *zonas):
    """Pinta sobre las coordenadas del patrón: (polígono, color[, material]), uno encima de otro."""
    for g, color, *mat in zonas:
        if not g.is_empty: m = estampa(m, g, 'uv', color, *mat)
    return m


def simetrica_con(m, *dibujos):
    """Las dos mitades, cada una con sus rótulos: el dibujo de la derecha se da la vuelta para que se lea desde fuera."""
    return pinta(m, *[d(1) for d in dibujos]) + pinta(m, *[d(-1) for d in dibujos]).espejo()


def rotulo(cad, alto, s, t, grados=0.0, color='#f4f5f5', mat=None, **k):
    """Rótulo en milímetros del patrón, centrado en (s, t), para simetrica_con. grados > 0: baja hacia popa."""
    g = affinity.scale(texto(cad, alto, **k), 1, -1, origin=(0, 0)); return lambda e: (coloca(affinity.scale(g, e, 1, origin=(0, 0)), s, t, grados), color, *([mat] if mat else []))


def nivel(c, s, t):
    """Grados para que un rótulo quede a nivel en la moto, por mucho que ahí se incline el patrón."""
    a, b = c.punto([(s + 3, t), (s, t + 3)]) - c.punto([(s, t)])[0]; return float(np.degrees(np.arctan(-a[2] / b[2])))


def coloca(g, x, z, grados=0.0, escala=1.0): return affinity.translate(affinity.rotate(affinity.scale(g, escala, escala, origin=(0, 0)), grados, origin=(0, 0)), x, z)


# ---------------------------------------------------------------- relieves (metros hacia fuera en cada punto del patrón)
def lado_de(l, q):
    """Distancia a la línea con signo: positiva a la izquierda de su sentido."""
    d, u = cerca(l, q); i = np.clip(u.astype(int), 0, len(l) - 2); e = l[i + 1] - l[i]; v = q - l[i]; return d * np.sign(e[:, 0] * v[:, 1] - e[:, 1] * v[:, 0])
def peldano(l, alto, ancho=6.0, fin=None):
    """Escalón: la chapa sube `alto` al pasar a la izquierda de la línea; con `fin`, se va desvaneciendo hasta esa distancia (mm)."""
    l = np.asarray(l, float); return lambda q: (lambda d: alto * escalon(d / ancho + .5) * (1 - escalon((d - ancho) / fin) if fin else 1))(lado_de(l, q))
def arista(l, alto, ancho=60.0):
    """Nervio: un doblez vivo a lo largo de la línea, que se pierde a los lados."""
    l = np.asarray(l, float); return lambda q: (lambda d: alto * np.maximum(0, 1 - d / ancho) ** 1.6)(cerca(l, q)[0])
def desvan(l, alto, fin): return lambda q: alto * (1 - escalon(cerca(np.asarray(l, float), q)[0] / fin))      # la chapa sube hacia la línea
def hundido(g, hondo, pared=8.0): return lambda q: -hondo * escalon(shapely.distance(shapely.points(q), g.exterior) * shapely.contains_xy(g, q[:, 0], q[:, 1]) / pared)
def suma(*r): return lambda q: sum(f(q) for f in r)


# ---------------------------------------------------------------- piezas sueltas de cualquier carrocería
def cierres(piel, puntos, color='#8d9196', r=.0052, dos=True):
    """Tornillos de cuarto de vuelta con su arandela, en puntos del patrón."""
    M = Malla()
    for q in puntos: c, n = piel.punto([q])[0], piel.normal([q])[0]; M += cilindro(c - n * .001, c + n * .0008, r * 1.35, '#0c0d0e', PLASTICO, 14, bisel=.0004) + cilindro(c + n * .0007, c + n * .0024, r, color, ANODIZADO, 14, bisel=.0007) + cilindro(c + n * .00242, c + n * .0025, r * .45, '#0c0d0e', PLASTICO, 6)
    return M.doble() if dos else M


def fondo(piel, g, hondo=.030, margen=12, color='#0b0c0d', paso=14): return forro(piel, g.buffer(margen), color, PLASTICO, paso, hondo)      # lo que se ve al mirar por un hueco


def tapa(piel, l, color, mat=PLASTICO, dentro=(0, 0, 0)):
    """Cierra una abertura: del borde l (de un punto del plano medio a otro) y su reflejo, a su centro."""
    P = piel.punto(l); P = np.concatenate([P, (P * [1, -1, 1])[::-1][1:-1]]); n = len(P); V = np.vstack([P, P.mean(0) + dentro]); k = np.arange(n); m = de_indices(V, np.stack([k, (k + 1) % n, np.full(n, n)], 1), color, mat, ang=30); fuera = piel.punto([(piel.S / 2, piel.T / 2)])[0] * [1, 0, 1]
    return m if (m.N[:, 0] * (P.mean(0) - fuera)).sum() > 0 else Malla(m.P[:, ::-1], -m.N[:, ::-1], m.C, m.M, m.U)


def tapon(c, n, R=.055, color='#1b1d20', aro='#2a2d30'):
    """Tapón de gasolina de cierre rápido, con su aro atornillado."""
    c, n = np.asarray(c, float), norm(n); B = base(n, (1, 0, 0)); q = lambda x, y, z: c + B @ [x, y, z]; M = cilindro(q(0, 0, -.014), q(0, 0, .0034), R, aro, ALUMINIO, 48, hueco=R * .74, bisel=.0012) + cilindro(q(0, 0, -.010), q(0, 0, .0100), R * .70, color, ANODIZADO, 48, bisel=.0024) + cilindro(q(0, 0, .0099), q(0, 0, .0108), R * .50, aro, ALUMINIO, 40, bisel=.0006)
    M += caja(q(0, 0, .0135), (R * 1.15, .0075, .0062), color, ANODIZADO, .0014, np.stack([B[:, 0], B[:, 2], B[:, 1]], 1), .003)
    for k in range(6): a = np.radians(30 + 60 * k); M += tornillo(q(np.cos(a) * R * .87, np.sin(a) * R * .87, .0034), n, .0036, .0018)
    return M


def cinta(piel, linea, ancho, color='#101112', mat=PLASTICO, alto=.0022):
    """Junquillo de goma o ribete que sigue una línea del patrón."""
    P, N = piel.punto(linea), piel.normal(linea); return orienta_a(tubo(P + N * alto * .2, 1, color, mat, perfil=rect(alto * 1.6, ancho, alto * .6, 3), arriba=N[0]), P)


def orienta_a(m, camino):
    """Caras hacia fuera de un camino."""
    t = cKDTree(camino); c = m.P.mean(1); j = t.query(c)[1]; n = np.cross(m.P[:, 1] - m.P[:, 0], m.P[:, 2] - m.P[:, 0]); mal = ((c - np.asarray(camino)[j]) * n).sum(1) < 0; m.P[mal] = m.P[mal][:, ::-1]; m.N[mal] = -m.N[mal][:, ::-1]; return m
