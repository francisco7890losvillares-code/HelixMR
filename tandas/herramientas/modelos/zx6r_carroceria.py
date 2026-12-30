"""Carrocería de la ZX-6R: paneles con arista viva, grosor y huecos entre capas.

Cada panel sale de una «jaula» de puntos de control (filas de abajo arriba o del centro hacia fuera, columnas de
delante atrás), siempre en el lado izquierdo (y > 0). Cotas en metros: x adelante, y izquierda, z arriba.
"""
from scipy.ndimage import map_coordinates
from malla3d import *

# Ranuras de color: el juego puede repintarlas (ver src/vista/decoraciones.js)
PRINCIPAL, SEGUNDO, FILETE, ROTULO, ROTULO2, ACENTO, LLANTA = Tinta('#5cc018', 1), Tinta('#0d0e10', 2), Tinta('#eef1f1', 3), Tinta('#f4f6f6', 4), Tinta('#0c0d0e', 5), Tinta('#5cc018', 6), Tinta('#141517', 7)
NEGRO, MATE, HONDO = '#0e0f10', '#141517', '#08090a'


def muestra(P, U, V):
    """Puntos de una rejilla (v, u, 3) en coordenadas 0..1."""
    m, n = P.shape[:2]; U, V = np.broadcast_arrays(U, V); return np.stack([map_coordinates(P[..., d], [np.clip(V, 0, 1) * (m - 1), np.clip(U, 0, 1) * (n - 1)], order=1) for d in range(3)], -1)


def sobre(P, U, v0, v1, alza, nv, color, mat, centro=False, fuera=None, **o):
    """Pieza superpuesta que copia la forma de otra: región entre v0(u) y v1(u) de la rejilla, levantada «alza» metros."""
    du, dv = np.gradient(P, axis=1), np.gradient(P, axis=0); N = norm(np.cross(du, dv)); c = np.array([P[..., 0].mean(), 0, P[..., 2].mean()]) if fuera is None else np.asarray(fuera, float); N = N if ((P - c) * N).sum() > 0 else -N
    U = np.asarray(U, float); t = np.linspace(0, 1, nv)[:, None]; V = np.asarray(v0) + (np.asarray(v1) - np.asarray(v0)) * t; Q = muestra(P, U[None], V) + norm(muestra(N, U[None], V)) * alza
    if centro: Q[0, :, 1] = 0
    return panel(Q, color, mat, centro=centro, fuera=c, esp=alza + .0015, **o)


def fijaciones(M, puntos, r=.0062, color='#2a2d31'):
    """Tornillos de carenado apoyados en la chapa, en los dos lados. puntos = [(x, z)]."""
    T = Malla()
    for x, z in puntos:
        for s in (1, -1): p, n = apoya(M, (x, s * .6, z), (0, -s, 0)); T += cilindro(p - n * .001, p + n * .0008, r * 1.35, '#0f1011', PLASTICO, 14) + tornillo(p + n * .0006, n, r, .0016, color, (.32, .8, 0, LISO), 10)
    return T


def rotula(M, g, x, z, grados, color, mat=PINTURA, cos_min=.2):
    """Rótulo en los dos costados: se lee de izquierda a derecha en ambos. grados > 0 = sube hacia delante."""
    for s in (1, -1): M = estampa(M, affinity.rotate(g, -grados * s, origin=(0, 0)), ((x, 0, z), (-s, 0, 0), (0, 0, 1)), color, mat, cos_min)
    return M


def trazos(x, z, ancho, alto, paso, n, inclina=32, mengua=.0):
    """Barras inclinadas en paralelo, cada una más corta que la anterior."""
    k = np.tan(np.radians(inclina)); return unary_union([Polygon([(x + i * paso + k * -h / 2, z - h / 2), (x + i * paso + ancho + k * -h / 2, z - h / 2), (x + i * paso + ancho + k * h / 2, z + h / 2), (x + i * paso + k * h / 2, z + h / 2)]) for i in range(n) for h in (alto * (1 - mengua * i),)])

# ------------------------------------------------------------------ morro
CRESTA = [(1.538, .040, .8435), (1.495, .055, .872), (1.445, .068, .897), (1.392, .081, .915)]          # arista que sube de la toma a la cúpula
BORDE_C = [(1.315, .108, .936), (1.235, .129, .960), (1.160, .145, .992)]                              # borde de la cúpula hacia atrás
CEJA = [(1.524, .053, .835), (1.470, .090, .853), (1.412, .128, .870), (1.350, .158, .883), (1.285, .180, .893), (1.225, .192, .899), (1.172, .198, .903)]
VUELTA = [(1.517, .051, .828), (1.461, .088, .845), (1.403, .126, .861), (1.341, .158, .872), (1.278, .182, .874), (1.222, .1965, .872), (1.176, .2025, .868)]


def morro():
    M = Malla()
    # pico central, un poco hundido entre las dos aristas
    N1 = jaula([[(1.546, 0, .846), (1.522, 0, .862), (1.488, 0, .883), (1.450, 0, .902), (1.415, 0, .918)],
                [(1.544, .020, .8455), (1.520, .026, .8610), (1.485, .031, .8815), (1.446, .036, .9005), (1.409, .040, .9165)],
                [(1.541, .034, .8455), (1.515, .044, .8640), (1.478, .053, .8855), (1.436, .061, .9045), (1.399, .069, .9180)],
                CRESTA[:1] + [(1.512, .0505, .8610), (1.475, .061, .8830), (1.433, .071, .9015), (1.392, .081, .9150)]], 26, 12)
    m1 = panel(N1, PRINCIPAL, centro=True, fuera=(1.40, 0, .80)); zona = lambda a: Polygon([(a + .16, -.01), (a, .5), (a + .16, 1.01), (1.01, 1.01), (1.01, -.01)]); M += estampa(estampa(m1, zona(.60), 'uv', FILETE, PINTURA), zona(.625), 'uv', SEGUNDO, PINTURA)
    # lomo lateral: de la arista a la ceja del faro, y vuelta por debajo
    N2 = jaula([CRESTA + BORDE_C,
                [(1.5335, .046, .8425), (1.486, .072, .8680), (1.432, .098, .8895), (1.373, .121, .9060), (1.300, .146, .9215), (1.228, .163, .9375), (1.163, .173, .9570)],
                [(1.5285, .050, .8390), (1.477, .084, .8595), (1.420, .117, .8785), (1.358, .146, .8930), (1.291, .170, .9055), (1.226, .184, .9150), (1.168, .190, .9240)],
                CEJA, VUELTA], 44, 22, quiebros=(3,), r=.0035)
    lim = lambda k: Polygon([(.13, -.02), (.26, .085 + k), (.45, .150 + k), (.70, .200 + k), (1.02, .235 + k), (1.02, -.02)]); m2 = panel(N2, PRINCIPAL, fuera=(1.30, 0, .85)); M += estampa(estampa(m2, lim(.018), 'uv', FILETE, PINTURA), lim(0), 'uv', SEGUNDO, PINTURA).doble()
    return rotula(M, texto('ZX-6R', .0165, inclina=14, ancho=1.25), 1.272, .9155, 4, ROTULO2, cos_min=.12)


# mentón y ojeras: plástico negro por dentro y por debajo de los faros
FARO_A = [(1.5165, .0505, .8265), (1.4605, .0875, .8435), (1.4025, .1255, .8595), (1.3405, .1575, .8705)]
FARO_C = [(1.5080, .0470, .7970), (1.4510, .0885, .8060), (1.3950, .1285, .8200), (1.3380, .1605, .8395)]


def _ojera(): return jaula([FARO_A, [(1.496, .048, .8210), (1.437, .083, .8330), (1.380, .119, .8465), (1.325, .150, .8590)], [(1.492, .046, .8060), (1.434, .084, .8150), (1.379, .121, .8290), (1.325, .152, .8450)], FARO_C], 26, 12)


def menton():
    M = panel(_ojera(), HONDO, PLASTICO_LISO, esp=0, fuera=(1.30, 0, .83)).doble()
    ch = jaula([[(1.5310, 0, .7895), (1.5300, .026, .7900), (1.5110, .0465, .7945), (1.4525, .0895, .8035), (1.3965, .1295, .8175), (1.3390, .1615, .8370)],
                [(1.5335, 0, .7810), (1.5315, .029, .7815), (1.5115, .0520, .7850), (1.4515, .0960, .7935), (1.3950, .1360, .8070), (1.3375, .1670, .8270)],
                [(1.5150, 0, .7650), (1.5120, .032, .7655), (1.4910, .0570, .7690), (1.4350, .1010, .7780), (1.3800, .1400, .7910), (1.3260, .1690, .8110)],
                [(1.4500, 0, .7560), (1.4460, .034, .7565), (1.4280, .0600, .7600), (1.3830, .1010, .7700), (1.3370, .1360, .7840), (1.2930, .1620, .8040)]], 40, 14, quiebros=(1,), r=.004)
    return M + panel(ch, MATE, PLASTICO, centro=True, fuera=(1.30, 0, .82))


def _en(P, u, v):
    """Punto de una rejilla en coordenadas 0..1."""
    m, n = P.shape[:2]; a, b = v * (m - 1), u * (n - 1); i, j = min(int(a), m - 2), min(int(b), n - 2); f, g = a - i, b - j; return (P[i, j] * (1 - f) + P[i + 1, j] * f) * (1 - g) + (P[i, j + 1] * (1 - f) + P[i + 1, j + 1] * f) * g


def _modulos():
    """Centro y ejes (hacia delante, hacia fuera, arriba) de los dos módulos led de cada faro."""
    P = _ojera(); return [(_en(P, u, .52), np.stack([norm((1, .22, -.05)), *(lambda f: (norm(np.cross((0, 0, 1), f)), norm(np.cross(f, np.cross((0, 0, 1), f)))))(norm((1, .22, -.05)))], 1)) for u in (.25, .60)]


def faro_interior():
    """Parte apagada de los faros: marcos de los módulos y aletas."""
    M = Malla()
    for c, R in _modulos():
        g = affinity.skew(Polygon(rect(.0300, .0170, .004, 4)), 20, 0, origin=(0, 0)); h = affinity.skew(Polygon(rect(.0235, .0110, .003, 4)), 20, 0, origin=(0, 0)); mar = (c + R[:, 0] * .010, R[:, 1], R[:, 2])
        M += chapa(g.difference(h), -.012, .004, '#1b1d20', PLASTICO_BRILLO, .0012, marco=mar) + chapa(h, -.004, -.0035, '#8f979d', CROMO, 0, marco=mar)
    P = _ojera()
    for u in np.linspace(.76, .93, 5): a, b = _en(P, u, .12), _en(P, u, .88); M += tubo([a + [.004, .001, 0], b + [.004, .001, 0]], .0011, '#24272a', PLASTICO_BRILLO, n=5, tapas=False)
    return M.doble()


def luces():
    """Lo que brilla: lentes y luz diurna en forma de ceja."""
    M = Malla(); P = _ojera()
    for c, R in _modulos():
        for q in (-.0058, .0058): M += orienta_(esfera(c + R[:, 0] * .0095 + R[:, 1] * q, (.0028, .0044, .0040), '#eef4ff', PLASTICO_LISO, 12, 8), c)
    lin = [_en(P, u, .93) + [.0085, .001, .0015] for u in np.linspace(.03, .72, 18)] + [_en(P, u, v) + [.0085, .001, 0] for u, v in ((.77, .80), (.81, .60), (.845, .40), (.88, .20))]
    M += tubo(curva(lin, 40), .00165, '#f2f7ff', PLASTICO_LISO, n=6); return M.doble()


def orienta_(m, c):
    if ((m.P.mean(1) - np.asarray(c, float)) * m.N.mean(1)).sum() < 0: m = Malla(m.P[:, ::-1], -m.N[:, ::-1], m.C[:, ::-1], m.M, m.U[:, ::-1])
    return m


def faros():
    """Cristal exterior de cada faro."""
    G = jaula([FARO_A, [(1.5185, .0510, .8165), (1.4610, .0895, .8320), (1.4025, .1285, .8475), (1.3405, .1600, .8605)], [(1.5150, .0495, .8060), (1.4570, .0900, .8185), (1.3995, .1295, .8335), (1.3395, .1610, .8495)], FARO_C], 26, 9)
    return panel(G, '#c8d2d8', PLASTICO_LISO, esp=0, fuera=(1.30, 0, .83)).doble()


def _cupula():
    a = [(1.4135, 0, .9215), (1.4075, .040, .9200), (1.3905, .0805, .9185), (1.314, .1075, .9395), (1.234, .1285, .9635), (1.160, .1445, .9955)]
    b = [(1.352, 0, .9735), (1.348, .038, .9715), (1.333, .0745, .9625), (1.272, .1015, .9750), (1.207, .1225, .9900), (1.150, .1405, 1.0095)]
    c = [(1.272, 0, 1.0380), (1.268, .036, 1.0350), (1.252, .0660, 1.0155), (1.209, .0935, 1.0170), (1.166, .1150, 1.0215), (1.132, .1335, 1.0270)]
    d = [(1.188, 0, 1.0890), (1.185, .032, 1.0855), (1.174, .0590, 1.0640), (1.150, .0830, 1.0580), (1.128, .1040, 1.0525), (1.112, .1240, 1.0475)]
    e = [(1.112, 0, 1.1130), (1.111, .027, 1.1100), (1.109, .0510, 1.0945), (1.102, .0720, 1.0820), (1.097, .0930, 1.0695), (1.095, .1140, 1.0590)]
    return jaula([a, b, c, d, e], 36, 26)


def cupula(): return panel(_cupula().transpose(1, 0, 2), '#22282c', PLASTICO_LISO, centro=True, esp=.0030, labio=.0012, fuera=(1.15, 0, .85))


def junta_cupula():
    """Perfil de goma en el borde inferior de la cúpula y sus tornillos."""
    P = _cupula(); b = P[0]; M = tubo(np.concatenate([(b[1:] * [1, -1, 1])[::-1], b]), .0021, '#0b0c0d', GOMA, n=7)
    for u in (.30, .55, .78, .95):
        p = _en(P, u, .045); q = _en(P, u, .12); t = _en(P, min(u + .03, 1), .045) - p; n = norm(np.cross(t, q - p)); n = n if n[2] > 0 else -n
        for s in (1, -1): M += tornillo(p * [1, s, 1] + n * [1, s, 1] * .001, n * [1, s, 1], .0050, .0026, '#1f2124', PLASTICO_BRILLO, 14)
    return M


def toma():
    """Boca de la admisión dinámica: marco, conducto y rejilla."""
    M = Malla(); b = np.array([(1.5445, 0, .8435), (1.5420, .022, .8430), (1.5365, .0385, .8405), (1.5330, .0375, .8260), (1.5305, .0320, .8060), (1.5295, .0255, .7925), (1.5300, 0, .7920)]); lz = np.concatenate([b, (b * [1, -1, 1])[-2:0:-1]])
    enc = lambda k, dx, z0=.817: np.stack([lz[:, 0] - dx, lz[:, 1] * k, z0 + (lz[:, 2] - z0) * k], 1)
    M += rejilla(np.stack([lz, enc(.97, .004), enc(.86, .020), enc(.78, .060), enc(.72, .16)]), '#0b0c0d', PLASTICO_LISO, cierra_v=True, ang=60); r = enc(.86, .030); pol = Polygon(np.stack([r[:, 1], r[:, 2]], 1))
    for k in range(-5, 6):
        for i in (1, -1): l = LineString([(k * .012 - .03 * i, .78), (k * .012 + .03 * i, .86)]).intersection(pol.buffer(.001)); M += tubo([(1.503, *l.coords[0]), (1.503, *l.coords[-1])], .0009, '#3a3d40', FUNDIDO, n=5, tapas=False) if l.length > .004 and l.geom_type == 'LineString' else Malla()
    if ((M.P.mean(1) - [1.45, 0, .817]) * M.N.mean(1)).sum() > 0: M = Malla(M.P[:, ::-1], -M.N[:, ::-1], M.C[:, ::-1], M.M, M.U[:, ::-1])
    return M


# ------------------------------------------------------------------ costados
def alas():
    """Ala superior: hoja con arista de lado a lado que vuela sobre la salida de aire."""
    A = jaula([ALA_BAJO,
               [(1.402, .139, .7250), (1.326, .186, .7190), (1.240, .212, .7150), (1.145, .222, .708), (1.050, .220, .697), (.955, .207, .684), (.872, .192, .672), (.795, .1770, .661)],
               [(1.446, .137, .755), (1.352, .192, .764), (1.255, .221, .767), (1.150, .2305, .757), (1.055, .2275, .735), (.960, .2125, .708), (.875, .1950, .684), (.795, .1780, .664)],
               [(1.453, .131, .775), (1.358, .184, .801), (1.262, .211, .820), (1.160, .220, .803), (1.065, .2185, .762), (.968, .2060, .723), (.880, .1915, .692), (.795, .1770, .666)],
               [(1.455, .121, .7935), (1.362, .170, .8335), (1.262, .197, .8660), (1.170, .2045, .8400), (1.072, .2060, .7880), (.975, .1965, .7380), (.884, .1860, .6995), (.795, .1755, .668)]], 60, 26, quiebros=(2,), r=.0035)
    m = panel(A, PRINCIPAL, fuera=(1.10, 0, .70), esp=.005, labio=.0022)
    # franja oscura que nace en punta y abraza el borde inferior, con dos filetes
    f = lambda a, b: contorno(('c', (.10, -.02 + a * .2), (.34, .10 + a), (.62, .27 + a), (1.02, .60 + a)), ('l', (1.02, .60 + b)), ('c', (1.02, .60 + b), (.62, .27 + b), (.34, .10 + b), (.10, -.02 + b * .2)), paso=.02)
    baja = Polygon([(.10, -.02), *[(x, .10 + (x - .34) * (.27 - .10) / .28 if x < .62 else .27 + (x - .62) * .33 / .40) for x in np.linspace(.34, 1.02, 12)], (1.02, -.05), (.10, -.05)])
    m = estampa(m, baja, 'uv', SEGUNDO, PINTURA); m = estampa(m, f(.030, .058), 'uv', FILETE, PINTURA); M = m.doble()
    M = rotula(M, texto('636', .034, inclina=16, ancho=1.25), 1.205, .7935, 9, ROTULO2)
    return M + fijaciones(M, ((1.318, .700), (1.085, .684), (.880, .672))) + aletas()


def aletas():
    """Alerones de carbono, con la punta doblada hacia abajo."""
    A = jaula([[(1.392, .164, .7480), (1.346, .193, .7500), (1.296, .211, .7480), (1.246, .2205, .7440)], [(1.360, .206, .7420), (1.322, .222, .7440), (1.282, .234, .7420), (1.242, .241, .7390)],
               [(1.322, .243, .7350), (1.296, .250, .7360), (1.267, .255, .7350), (1.236, .258, .7320)], [(1.304, .254, .7240), (1.283, .258, .7245), (1.260, .261, .7230), (1.232, .263, .7200)],
               [(1.290, .256, .7060), (1.272, .259, .7040), (1.252, .261, .7020), (1.230, .262, .6990)]], 20, 20)
    return panel(A, '#17181a', FIBRA, fuera=(1.30, .20, .60), esp=.0034, labio=.0017).doble()


ALA_BAJO = [(1.352, .134, .6985), (1.296, .176, .6830), (1.224, .200, .6700), (1.140, .212, .662), (1.045, .211, .660), (.950, .201, .659), (.870, .188, .658), (.795, .1755, .657)]
COSTADO_ALTO = [(1.322, .130, .662), (1.254, .163, .632), (1.170, .189, .611), (1.060, .2030, .596), (.950, .2040, .586), (.840, .1940, .578), (.764, .1820, .572)]


def branquia():
    """Fondo negro de la salida de aire y sus lamas, inclinadas hacia atrás."""
    F = jaula([[(1.262, .118, .590), (1.19, .142, .560), (1.10, .160, .540), (1.00, .168, .530), (.87, .165, .525), (.765, .158, .520)],
               [(1.300, .118, .648), (1.22, .146, .622), (1.12, .166, .610), (1.00, .172, .600), (.87, .167, .592), (.765, .159, .585)],
               [(1.330, .124, .712), (1.24, .152, .700), (1.13, .171, .690), (1.00, .175, .680), (.87, .168, .665), (.765, .159, .650)]], 30, 8)
    M = panel(F, HONDO, PLASTICO, esp=0, fuera=(1.0, 0, .6)).doble(); A, B = [np.array(sorted(q)) for q in (ALA_BAJO, COSTADO_ALTO)]; en = lambda Q, x: np.array([x, np.interp(x, Q[:, 0], Q[:, 1]), np.interp(x, Q[:, 0], Q[:, 2])])
    for x in np.arange(.885, 1.27, .062):
        a, b = en(A, x) + [0, -.0045, .004], en(B, x - .040) + [0, -.0045, -.004]; m = (a + b) / 2 + [-.004, .002, 0]; d = np.array([.034, -.024, .004]); L = jaula([[a + d, m + d, b + d], [a + d * .45 + [0, .003, 0], m + d * .45 + [0, .003, 0], b + d * .45 + [0, .003, 0]], [a, m, b]], 8, 6); M += panel(L, SEGUNDO, PINTURA, esp=.0026, labio=.0012, fuera=(x + .2, .16, .62)).doble()
    return M


def costados():
    """Panel inferior del costado, con la segunda arista."""
    C = jaula([[(1.135, .115, .392), (1.085, .137, .338), (1.025, .154, .308), (.950, .164, .290), (.850, .166, .277), (.735, .160, .270), (.612, .150, .268)],
               [(1.180, .128, .465), (1.125, .156, .405), (1.060, .179, .372), (.985, .191, .354), (.885, .193, .341), (.770, .185, .333), (.655, .173, .328)],
               [(1.235, .137, .540), (1.170, .172, .478), (1.095, .199, .445), (1.015, .211, .428), (.915, .2125, .416), (.800, .203, .408), (.695, .189, .402)],
               [(1.273, .1395, .594), (1.205, .180, .546), (1.125, .2105, .520), (1.035, .2245, .503), (.935, .2250, .492), (.825, .2140, .484), (.728, .199, .478)],
               [(1.303, .134, .634), (1.232, .173, .594), (1.150, .202, .571), (1.050, .2150, .554), (.945, .2155, .544), (.835, .2045, .536), (.748, .1910, .530)],
               COSTADO_ALTO], 56, 34, quiebros=(3,), r=.0035)
    M = panel(C, SEGUNDO, fuera=(.95, 0, .45), esp=.005, labio=.0022).doble(); M = rotula(M, texto('NINJA', .0680, inclina=16, ancho=1.42, espacio=.02), .968, .4385, 6, ROTULO)
    for s in (1, -1):
        mar = ((0, 0, 0), (-s, 0, 0), (0, 0, 1)); q = lambda g: affinity.scale(g, -s, 1, origin=(0, 0)) if s > 0 else g      # dibujo en x-z reales
        M = estampa(M, q(trazos(.690, .4010, .0140, .150, .0270, 3, -30, .16)), mar, PRINCIPAL, PINTURA, .2)
        M = estampa(M, affinity.rotate(texto('SUPERSPORT', .0120, inclina=16, ancho=1.35, espacio=.10), -6 * s, origin=(0, 0)), ((1.010, 0, .3790), (-s, 0, 0), (0, 0, 1)), ACENTO, PINTURA, .2)
    return M + fijaciones(M, ((1.272, .606), (1.020, .528), (.782, .505), (.690, .352), (1.080, .372)))


def quilla():
    Q = jaula([[(1.050, 0, .262), (.995, 0, .190), (.945, 0, .162), (.885, 0, .145), (.785, 0, .132), (.665, 0, .130), (.500, 0, .156)],
               [(1.055, .045, .268), (1.000, .055, .198), (.950, .060, .170), (.890, .064, .152), (.790, .066, .138), (.670, .065, .135), (.502, .064, .160)],
               [(1.070, .080, .290), (1.020, .095, .226), (.965, .104, .197), (.900, .110, .178), (.800, .112, .163), (.680, .110, .157), (.508, .106, .176)],
               [(1.098, .099, .334), (1.050, .118, .276), (.990, .132, .243), (.920, .1405, .225), (.820, .1430, .212), (.700, .1390, .206), (.525, .1310, .213)],
               [(1.126, .110, .381), (1.078, .131, .328), (1.019, .148, .299), (.946, .1580, .281), (.846, .1600, .268), (.731, .1545, .261), (.548, .1440, .256)]], 48, 22, quiebros=(2,), r=.004)
    M = panel(Q, PRINCIPAL, centro=True, fuera=(.80, 0, .30), esp=.005, labio=.0022)
    # fondo oscuro que sube hacia atrás
    M = estampa(M, Polygon([(.10, .5), (.42, .275), (1.02, .16), (1.02, .84), (.42, .725)]), 'uv', FILETE, PINTURA); M = estampa(M, Polygon([(.14, .5), (.44, .290), (1.02, .178), (1.02, .822), (.44, .710)]), 'uv', SEGUNDO, PINTURA)
    M = rotula(M, texto('TANDAS', .0235, inclina=14, ancho=1.35, espacio=.04), .915, .2560, 7, ROTULO2); return M + fijaciones(M, ((1.030, .285), (.620, .238)))


# ------------------------------------------------------------------ depósito, asiento y colín
def _deposito():
    X = (1.088, 1.035, .955, .865, .770, .685, .615, .560); f = lambda y, z: [(a, b, c) for a, b, c in zip(X, y, z)]
    return jaula([f((0,) * 8, (.936, .981, 1.013, 1.024, 1.011, .975, .925, .884)),
                  f((.030, .036, .042, .042, .036, .028, .024, .020), (.936, .981, 1.0125, 1.0235, 1.0105, .974, .924, .883)),
                  f((.054, .066, .076, .076, .064, .050, .040, .033), (.934, .978, 1.009, 1.0195, 1.006, .969, .919, .878)),
                  f((.098, .136, .161, .164, .139, .105, .083, .071), (.913, .948, .974, .980, .963, .926, .881, .844)),
                  f((.112, .155, .184, .187, .152, .108, .085, .076), (.890, .917, .936, .934, .914, .883, .849, .820)),
                  f((.108, .147, .170, .168, .119, .086, .078, .078), (.866, .886, .897, .891, .872, .847, .817, .796)),
                  f((.102, .139, .160, .157, .124, .102, .094, .090), (.846, .851, .848, .834, .815, .793, .774, .761))], 56, 40, quiebros=(3,), r=.006)


def deposito():
    D = _deposito(); c0 = (.80, 0, .86); m = panel(D[::1], PRINCIPAL, centro=True, fuera=c0, esp=.004)
    # flecha blanca y negra en cada hombro
    for lado in (0, 1):
        q = lambda g: affinity.scale(g, 1, -1, origin=(0, .5)) if lado else g
        m = estampa(m, q(Polygon([(.06, .800), (.52, .735), (.93, .640), (.93, .652), (.52, .757), (.06, .830)])), 'uv', FILETE, PINTURA)
    M = rotula(m, texto('NINJA', .0235, inclina=16, ancho=1.40, espacio=.03), .990, .8985, 2, ROTULO2, cos_min=.12)
    # tapa central superpuesta, con dos nervios, y rodilleras de goma
    U = np.linspace(.015, .800, 44); an = np.interp(U, [.015, .10, .30, .55, .74, .800], [.200, .245, .255, .200, .110, .012]); M += sobre(D, U, 0 * U, an, .0032, 14, SEGUNDO, PINTURA, centro=True, fuera=c0, labio=.0016)
    U = np.linspace(.47, .92, 30); M += sobre(D, U, np.interp(U, [.47, .57, .80, .92], [.800, .705, .690, .770]), np.interp(U, [.47, .57, .80, .92], [.815, .925, .930, .800]), .0022, 12, '#17181a', (.80, 0, 0, FUNDICION), fuera=c0, labio=.0014).doble()
    # tapón de llenado
    e = norm((.02, 0, 1)); c = np.array([.905, 0, 1.0235])
    M += cilindro(c - e * .006, c + e * .003, .045, '#26292c', ANODIZADO, 48, bisel=.0015) + cilindro(c + e * .003, c + e * .009, .036, '#0f1011', ANODIZADO, 48, bisel=.002) + cilindro(c + e * .009, c + e * .0105, .0125, '#9da1a5', INOX, 24, bisel=.0005) + caja(c + e * .0107, (.0085, .0016, .0004), '#0c0d0e', PLASTICO_LISO, 0)
    for k in range(6): a = k * np.pi / 3 + .3; M += tornillo(c + e * .003 + np.array([np.cos(a) * .0405, np.sin(a) * .0405, 0]), e, .0028, .002)
    return M


def tapas_deposito():
    """Tapas negras entre el depósito y el chasis."""
    T = jaula([[(1.045, .128, .790), (.965, .152, .768), (.865, .152, .742), (.765, .128, .715), (.680, .112, .690), (.600, .108, .662)],
               [(1.050, .136, .820), (.965, .160, .806), (.865, .158, .785), (.765, .127, .762), (.680, .107, .738), (.590, .100, .712)],
               [(1.055, .134, .852), (.965, .156, .848), (.865, .154, .833), (.765, .124, .812), (.680, .103, .790), (.575, .092, .762)]], 34, 10)
    return panel(T, MATE, PLASTICO, fuera=(.85, 0, .78)).doble()


def asiento():
    X = (.640, .600, .515, .410, .310, .235, .196); f = lambda y, z: [(a, b, c) for a, b, c in zip(X, y, z)]
    A = jaula([f((0,) * 7, (.872, .858, .842, .833, .838, .853, .890)), f((.016, .022, .044, .060, .070, .070, .060), (.870, .857, .8410, .832, .8375, .852, .888)),
               f((.032, .042, .078, .104, .118, .116, .100), (.862, .850, .8330, .8260, .8315, .846, .876)), f((.046, .058, .096, .126, .134, .122, .104), (.842, .832, .8130, .806, .812, .826, .852)),
               f((.054, .064, .099, .124, .120, .102, .086), (.816, .806, .786, .778, .786, .802, .824)), f((.056, .066, .096, .111, .102, .084, .070), (.794, .784, .766, .762, .774, .790, .808))], 44, 26)
    M = panel(A, '#121314', CUERO, centro=True, fuera=(.42, 0, .74), esp=.006, labio=.003, sin=('v0', 'v1', 'u1'))
    # costura a lo largo del borde
    x = np.linspace(.548, .222, 30); y = np.interp(x, [.222, .31, .41, .515, .560], [.094, .098, .086, .062, .046])
    for s in (1, -1): M += tubo([apoya(M, (a, s * b, 1.2), (0, 0, -1))[0] + [0, 0, .0004] for a, b in zip(x, y)], .0011, PRINCIPAL, TELA, n=5, tapas=False)
    return M


def tapas_lateral():
    """Cubiertas bajo el asiento: cierran el hueco entre el chasis y el colín, con una arista que sube hacia atrás."""
    X = (.705, .622, .542, .458, .370, .285, .206); f = lambda y, z: [(a, b, c) for a, b, c in zip(X, y, z)]
    T = jaula([f((.098, .100, .100, .104, .108, .102, .090), (.770, .775, .780, .785, .785, .790, .802)), f((.106, .113, .122, .129, .128, .116, .095), (.708, .716, .724, .735, .750, .770, .794)),
               f((.112, .117, .121, .123, .119, .108, .091), (.622, .634, .651, .682, .718, .753, .786)), f((.116, .118, .117, .113, .106, .097, .086), (.540, .546, .570, .620, .674, .728, .778))], 46, 18, quiebros=(1,), r=.004)
    M = panel(T, MATE, PLASTICO, fuera=(.46, 0, .69)).doble()
    for s in (1, -1): M = estampa(M, affinity.scale(trazos(.512, .678, .010, .050, -.024, 4, inclina=-38, mengua=.14), -s, 1, origin=(0, 0)), ((0, 0, 0), (-s, 0, 0), (0, 0, 1)), HONDO, PLASTICO_LISO, .2)
    return M + fijaciones(M, ((.585, .655), (.352, .727)), .0050)


def colin():
    X = (.452, .330, .195, .068, -.050, -.150, -.225, -.262); f = lambda y, z: [(a, b, c) for a, b, c in zip(X, y, z)]
    L = jaula([f((.119, .123, .104, .080, .066, .056, .050, .047), (.7930, .786, .8115, .857, .902, .934, .952, .958)),
               f((.1235, .1395, .126, .104, .086, .071, .060, .055), (.7955, .799, .8275, .872, .914, .942, .958, .964)),
               f((.1265, .1480, .138, .118, .099, .081, .067, .061), (.7985, .816, .8520, .892, .928, .952, .966, .972)),
               f((.1255, .1330, .119, .101, .086, .072, .060, .055), (.8010, .828, .8780, .917, .947, .966, .978, .983)),
               f((.1235, .1180, .098, .082, .069, .058, .049, .045), (.8030, .834, .8960, .935, .962, .978, .987, .991))], 52, 26, quiebros=(2,), r=.0030)
    m = panel(L, PRINCIPAL, fuera=(.1, 0, .86), esp=.004)
    m = estampa(m, Polygon([(.30, -.02), (.62, .20), (1.02, .30), (1.02, -.02)]), 'uv', FILETE, PINTURA); M = estampa(m, Polygon([(.335, -.02), (.63, .165), (1.02, .262), (1.02, -.02)]), 'uv', SEGUNDO, PINTURA).doble()
    M = rotula(M, texto('ZX-6R', .0300, inclina=16, ancho=1.32), .158, .8745, -20, ROTULO2, cos_min=.12)
    M += fijaciones(M, ((.350, .806), (-.080, .935)), .0052)
    # tapa del asiento del pasajero, con joroba
    X2 = (.226, .168, .080, -.030, -.130, -.215, -.258); g = lambda y, z: [(a, b, c) for a, b, c in zip(X2, y, z)]
    C = jaula([g((0,) * 7, (.892, .940, .982, 1.006, 1.013, 1.008, 1.000)), g((.038, .040, .038, .034, .030, .026, .023), (.890, .937, .979, 1.003, 1.0105, 1.006, .9985)), g((.074, .072, .066, .057, .049, .043, .039), (.883, .922, .959, .984, .995, .998, .995)), g((.100, .094, .084, .072, .061, .052, .046), (.866, .902, .934, .960, .976, .986, .990))], 40, 18, quiebros=(2,), r=.006)
    M += panel(C, SEGUNDO, centro=True, fuera=(.05, 0, .85), esp=.004)
    # bajo del colín
    B = jaula([f((0,) * 8, (.735, .744, .776, .827, .880, .920, .944, .952)), f((.058, .060, .052, .042, .034, .030, .027, .026), (.737, .746, .777, .828, .881, .920, .944, .952)), f((.112, .118, .099, .076, .062, .053, .047, .044), (.786, .778, .8035, .850, .896, .929, .948, .955))], 34, 10)
    return M + panel(B, MATE, PLASTICO, centro=True, fuera=(.05, 0, .92), esp=0)


BOCA_P = np.array([(-.258, 0, .9995), (-.2600, .022, .9980), (-.2620, .042, .9925), (-.2640, .0560, .9775), (-.2640, .0560, .9690), (-.2630, .0480, .9580), (-.2620, .026, .9530), (-.2620, 0, .9525)])
def piloto_marco():
    """Alojamiento del piloto trasero."""
    b = BOCA_P; lz = np.concatenate([b, (b * [1, -1, 1])[-2:0:-1]]); c = np.array([-.262, 0, .9750]); esc = lambda a, h, dx: c + (lz - c) * [1, a, h] + [dx, 0, 0]
    M = rejilla(np.stack([lz, esc(.93, .88, .004), esc(.90, .82, .016), esc(0, 0, .016)]), HONDO, PLASTICO_LISO, cierra_v=True, ang=30); return M if (M.N.mean(1)[:, 0]).mean() < 0 else Malla(M.P[:, ::-1], -M.N[:, ::-1], M.C[:, ::-1], M.M, M.U[:, ::-1])


def piloto_led():
    """Piloto trasero: dos trazos en ala por lado y tres puntos en el centro."""
    M = Malla()
    for s in (1, -1): M += tubo(curva([(-.2570, s * .009, .9850), (-.2570, s * .026, .9845), (-.2565, s * .0410, .9790), (-.2560, s * .0480, .9720)], 16), .0026, '#ff1a10', PLASTICO_LISO, n=8) + tubo(curva([(-.2570, s * .009, .9655), (-.2570, s * .024, .9660), (-.2565, s * .0365, .9700)], 12), .0021, '#ff1a10', PLASTICO_LISO, n=8)
    for z in (.9675, .9752, .9830): M += esfera((-.2565, 0, z), .0026, '#ff1a10', PLASTICO_LISO, 10, 7)
    return M


def guardabarros(O, frente=1):
    """Guardabarros delantero, en coordenadas del eje de la rueda: lomo con nervio y faldones que llegan a la horquilla."""
    ang = (40, 56, 74, 94, 112, 128, 146, 166); d = lambda t, r, y: O + np.array([np.cos(np.radians(t)) * r, y, np.sin(np.radians(t)) * r])
    y1 = (.006, .012, .015, .016, .016, .015, .013, .010); y2 = (.017, .040, .052, .056, .056, .054, .050, .042); y3 = (.024, .056, .069, .073, .074, .072, .066, .056); y4 = (.025, .059, .072, .078, .082, .078, .069, .058)
    r0 = (.336, .331, .329, .328, .328, .329, .331, .335); caida = (.006, .014, .030, .058, .084, .060, .032, .016)
    J = [[d(t, a, 0) for t, a in zip(ang, r0)], [d(t, a - .0005, y) for t, a, y in zip(ang, r0, y1)], [d(t, a - .009, y) for t, a, y in zip(ang, r0, y2)], [d(t, a - .024, y) for t, a, y in zip(ang, r0, y3)], [d(t, a - .024 - c, y) for t, a, y, c in zip(ang, r0, y4, caida)]]
    m = panel(jaula(J, 48, 22, quiebros=(1, 3), r=.0035), PRINCIPAL, centro=True, fuera=O, esp=.003)
    for e, col in ((.022, FILETE), (0, SEGUNDO)):
        for lado in (0, 1): g = Polygon([(.40 - e * 1.4, -.02), (.58 - e, .300 + e), (1.02, .365 + e), (1.02, -.02)]); m = estampa(m, affinity.scale(g, 1, -1, origin=(0, .5)) if lado else g, 'uv', col, PINTURA)
    return m


def carenado(): return morro() + menton() + faro_interior() + toma() + junta_cupula() + alas() + branquia() + costados() + quilla()
def cristales(): return cupula() + faros()
