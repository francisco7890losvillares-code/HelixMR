"""Suzuki GSX-R1000 (2007) de carreras: morro de escudo con sus dos tomas, costado de paneles solapados, chasis de doble viga y dos silenciosos.

Medidas sacadas de fotografías de la moto real, con la cámara resuelta a partir de las ruedas. La parte ciclo (ejes, lanzamiento,
pivote, piñón, puños, estriberas y asiento) es la de la Suzuki del mod «Superbikes v0.4» de Javiliyors para GP Bikes; su modelo 3D no se
usa. Lo que comparten las Superbikes está en superbikes.py.
"""
import functools
from superbikes import *
from superbikes import Cotas

PRINCIPAL, SEGUNDO, FILETE, ROTULO, ROTULO2, ACENTO, LLANTA = (Tinta(h, i + 1) for i, h in enumerate(('#1348b0', '#f2f3f3', '#0f1114', '#1348b0', '#f6f7f7', '#d3a44b', '#17191d')))
PLACA, CIFRA, NEGRO, VIGA = '#f1f2ef', '#111213', '#141517', '#1b1d20'
D = np.array([-.012, 0, -.007])      # de las cotas de la foto a las de la moto de carreras
G = Cotas(23.82, (1.395, .2887), .315, (1.1531, .8015), (1.0801, .263, .8379), (-.3756, .8384, -.3949), (.540, .393), (.0505, 0, -.015), (.535, .410), (.630, .408), (1.208, .957))
HORQUILLA, TIJA, PINZA = '#b8923c', .020, ORO

# ------------------------------------------------------------------ carenado: plantas de arriba abajo (alto, proa, medio ancho, largo del morro, caída, forma)
CASCO = cortes([(1.122, 1.186, .140, .100, .085, 2.2), (1.085, 1.238, .152, .160, .075, 2.1), (1.030, 1.306, .160, .230, .060, 2.0), (.974, 1.377, .166, .290, .045, 1.95), (.909, 1.446, .176, .345, .030, 1.9), (.850, 1.489, .187, .380, .018, 1.85),
                (.800, 1.515, .197, .400, .008, 1.85), (.755, 1.533, .206, .405, 0, 1.85), (.715, 1.541, .213, .400, 0, 1.9), (.690, 1.536, .216, .390, 0, 1.95), (.640, 1.500, .219, .360, 0, 2.1), (.560, 1.410, .220, .320, 0, 2.2), (.460, 1.315, .214, .270, 0, 2.3),
                (.360, 1.250, .203, .235, 0, 2.3), (.275, 1.225, .186, .205, 0, 2.3), (.215, 1.205, .160, .180, 0, 2.3), (.168, 1.185, .115, .160, 0, 2.3), (.140, 1.170, 0, .150, 0, 2.3)], .25)
CUPULA = [(1.384, .974), (1.360, .985), (1.318, 1.003), (1.262, 1.027), (1.208, 1.052), (1.150, 1.066), (1.112, 1.062)]
CABINA = [(1.112, 1.062), (1.134, 1.030), (1.160, .998), (1.180, .977), (1.232, .964), (1.296, .945), (1.308, .925), (1.290, .890), (1.293, .862), (1.318, .840), (1.300, .816), (1.262, .800), (1.183, .784), (1.060, .779), (1.022, .760)]
ESPALDA = [(1.022, .760), (.996, .732), (.965, .713), (.930, .704), (.886, .687), (.807, .660), (.743, .634), (.672, .605), (.654, .588), (.668, .559), (.688, .520), (.693, .454), (.692, .367), (.680, .332), (.652, .290), (.618, .278), (.507, .291), (.422, .289), (.398, .278), (.374, .248), (.345, .200), (.352, .165), (.390, .139)]
FRENTE_ = [(1.541, .690), (1.500, .692), (1.452, .694), (1.420, .678), (1.373, .648), (1.326, .619), (1.286, .590), (1.226, .541), (1.176, .489), (1.124, .441), (1.109, .400), (1.109, .332), (1.118, .260), (1.124, .200), (1.128, .165), (1.130, .139)]
# líneas de los paneles: morro, costado y solape de los dos paneles bajos
MORRO = [(1.545, .728), (1.505, .775), (1.448, .826), (1.384, .869), (1.330, .898), (1.300, .911)]
HOMBRO = [(1.470, .694), (1.420, .709), (1.368, .724), (1.247, .747), (1.170, .757), (1.090, .762), (1.022, .757)]
SOLAPE = [(1.124, .441), (1.069, .412), (1.029, .398), (.959, .417), (.896, .462), (.817, .504), (.745, .545), (.665, .600)]
TOMA = [(1.528, .722), (1.516, .741), (1.488, .768), (1.458, .786), (1.434, .790), (1.424, .781), (1.427, .765), (1.446, .740), (1.466, .720), (1.488, .712)]
NERVIO = [(1.075, .700), (1.000, .686), (.900, .655), (.800, .618), (.700, .588)]
HUECO = [(1.077, .647), (1.006, .633), (.935, .617), (.896, .597), (.850, .562), (.866, .541), (.904, .521), (.974, .508), (.998, .521), (1.037, .556), (1.065, .593)]
RENDIJA = [(.995, .248), (.968, .276), (.917, .315), (.881, .316), (.800, .283), (.840, .268), (.928, .256)]


@functools.lru_cache(None)
def casco(fuera=0.0):
    """La hoja del carenado. fuera = 1: los paneles de arriba, que van montados sobre el costado; fuera = 2: el costado, sobre el bajo."""
    c = Carena(CASCO, 'pb', (.9, 0, .55)); hom, sol = c.lado(HOMBRO), c.lado(SOLAPE)
    c.relieve = {0: arista(sol, 0, 1), 1: suma(desvan(hom, .0065, 90), arista(c.lado([(1.545, .728), *MORRO[1:]]), .003, 30)), 2: suma(desvan(sol, .0065, 80), arista(c.lado(NERVIO), .0045, 38))}[int(fuera)]; return c


def carenado():
    c, ca, cb = casco(), casco(1), casco(2); punto = lambda x, z: c.lado([(x, z)])[0]; L = {k: c.lado(v) for k, v in dict(cup=CUPULA, cab=CABINA, esp=ESPALDA, fre=FRENTE_, mor=MORRO, hom=HOMBRO, sol=SOLAPE).items()}; eje = c.eje(.14, 1.12); q = dict(sin=(eje,), paso=14)
    borde = [L['cup'], np.vstack([L['cab'], L['esp'][1:]]), L['fre'], L['mor'], L['hom'], L['sol']]; morro = c.celda(borde, punto(1.40, .92)); banda = c.celda(borde, punto(1.25, .78)); costado = c.celda(borde, punto(1.15, .60)); bajo = c.celda(borde, punto(.80, .38))
    toma, hueco, rend = c.zona(TOMA), c.zona(HUECO), c.zona(RENDIJA); boca = c.zona([(0, .7035), (.030, .7045), (.052, .7120), (.046, .7200), (.026, .7215), (0, .7215)], 'frente')
    a = pieza(ca, morro.difference(boca), PRINCIPAL, hondo=.012, **q); b = pieza(ca, banda.difference(unary_union([toma, boca])), PRINCIPAL, hondo=.016, esp=.008, **q); k = pieza(cb, costado.difference(hueco), PRINCIPAL, hondo=.016, esp=.008, lineas=(c.lado(NERVIO),), **q); d = pieza(c, bajo.difference(rend), PRINCIPAL, hondo=.012, **q)
    # el morro, blanco, con el número; los faros van tapados
    a = pinta(a, (c.zona([(1.60, .700), (1.505, .782), (1.448, .834), (1.384, .877), (1.330, .906), (1.20, .955), (1.10, .985), (1.10, 1.10), (1.60, 1.10)]), SEGUNDO), (c.zona([(1.30, .938), (1.18, .985), (1.10, 1.03), (1.10, 1.048), (1.18, 1.008), (1.32, .950)]), PRINCIPAL))
    # costado: relámpago blanco hacia la rueda y rótulo; quilla blanca con la marca
    r1 = c.zona([(1.190, .762), (1.115, .764), (1.010, .652), (.900, .592), (.852, .562), (.700, .590), (.655, .600), (.745, .548), (.852, .500), (1.000, .515), (1.075, .600)]); q1 = c.zona([(1.20, .330), (1.120, .318), (1.010, .240), (.840, .236), (.690, .262), (.560, .282), (.30, .290), (.30, .12), (1.20, .12)])
    k = pinta(k, (r1.buffer(3.5), FILETE), (r1, SEGUNDO)); d = pinta(d, (q1.buffer(3.5), FILETE), (q1, SEGUNDO)); s0, t0 = punto(1.412, .893); s2, t2 = punto(.735, .205); s3, t3 = punto(.830, .396); s4, t4 = punto(.784, .350)
    M = simetrica_con(a, rotulo('33', 62, s0, t0, nivel(c, s0, t0) - 14, CIFRA, inclina=8, ancho=.90)) + simetrica(b) + simetrica(k)
    M += simetrica_con(d, rotulo('SUZUKI', 36, s2, t2, nivel(c, s2, t2), ROTULO, ancho=1.42, espacio=.07), rotulo('GSX-R', 43, s3, t3, nivel(c, s3, t3), ROTULO2, inclina=12, ancho=1.12, espacio=.01), rotulo('1000', 18, s4, t4, nivel(c, s4, t4), ROTULO2, inclina=12, ancho=1.25, espacio=.05))
    # por dentro: forro, fondo de las bocas y rejilla de las tomas
    M += (forro(c, unary_union([morro, banda, costado, bajo]).buffer(-1.2).difference(unary_union([toma, hueco, rend, boca]).buffer(4)), NEGRO, paso=30) + fondo(ca, toma, .034) + fondo(c, hueco, .036) + fondo(c, rend, .026) + fondo(ca, boca, .020, 6)).doble()
    return M + cierres(ca, [punto(*p) for p in ((1.350, .752), (1.110, .772), (1.330, .870))]) + cierres(cb, [punto(*p) for p in ((1.330, .690), (1.085, .735), (.715, .600), (1.140, .490))]) + cierres(c, [punto(*p) for p in ((.720, .520), (.700, .345), (1.085, .300), (1.090, .200), (.560, .270), (.395, .235))])


def cristales():
    c = casco(); g = c.celda([c.lado(CUPULA), c.lado([(1.196, 1.150), (1.165, 1.100), (1.128, 1.066), (1.100, 1.050)])], c.lado([(1.27, 1.045)])[0]); return simetrica(pieza(c, g, '#14181b', (.05, 0, 0, LISO), paso=14, sin=(c.eje(.90, 1.12),), esp=.003, labio=.001))


# ------------------------------------------------------------------ depósito: ancho y chato por delante, con el hueco de las rodillas muy marcado
TANQUE = [(1.056, .880, .846, .070), (1.030, .902, .840, .112), (.980, .926, .822, .142), (.910, .949, .796, .160), (.835, .966, .772, .168), (.765, .971, .764, .160, RODILLA), (.700, .967, .762, .144, RODILLA), (.640, .944, .760, .126, RODILLA), (.588, .902, .758, .110, RODILLA), (.545, .852, .756, .100, RODILLA), (.515, .812, .754, .094, RODILLA)]


@functools.lru_cache(None)
def tanque(): c = Carena(secciones(TANQUE), 'a', (.80, 0, .85)); c.relieve = arista(c.lado([(1.040, .872), (.970, .880), (.880, .905), (.790, .925), (.710, .930)]), .0055, 45); return c


def deposito():
    c = tanque(); nervio = c.lado([(1.040, .872), (.970, .880), (.880, .905), (.790, .925), (.710, .930)]); eje = np.array([(0, 0), (c.S, 0)]); g = box(0, 0, c.S, c.T); p0 = c.planta([(.895, 0)])[0]; boca = Point(p0[0], 0).buffer(48, 24); m = pieza(c, g.difference(boca), PRINCIPAL, paso=10, sin=(eje, [(0, 0), (0, c.T)]), lineas=(nervio,), esp=.010, labio=.003)
    z = c.zona([(1.075, .885), (1.030, .872), (.970, .868), (.880, .886), (.790, .896), (.700, .900), (.600, .880), (.560, .835), (.620, .838), (.720, .858), (.820, .850), (.920, .832), (1.010, .846), (1.075, .850)]); m = pinta(m, (z.buffer(3), FILETE), (z, SEGUNDO), (c.zona([(.655, .985), (.635, .935), (.590, .892), (.560, .880), (.500, .870), (.500, .99)]), '#17181a', GOMA))
    s, t = c.lado([(.810, .815)])[0]; M = simetrica_con(m, rotulo('SUZUKI', 24, s, t, nivel(c, s, t), ROTULO2, ancho=1.40, espacio=.07)) + tapa(c, [(0, t) for t in np.linspace(0, c.T, 24)], NEGRO, dentro=(.012, 0, 0)); n = c.normal([(p0[0], 0)])[0]; return M + tapon(c.punto([(p0[0], 0)])[0] - n * .0015, n, .048)


# ------------------------------------------------------------------ colín: asiento, joroba afilada y tapa del monoplaza
CUERPO = [
    [(.545, 0, .796), (.470, 0, .800), (.380, 0, .815), (.300, 0, .846), (.235, 0, .878), (.160, 0, .905), (.070, 0, .934), (-.020, 0, .957), (-.110, 0, .972), (-.180, 0, .980), (-.215, 0, .982)],
    [(.545, .050, .795), (.470, .062, .798), (.380, .068, .812), (.300, .068, .842), (.235, .064, .874), (.160, .058, .902), (.070, .050, .932), (-.020, .041, .955), (-.110, .030, .971), (-.180, .017, .979), (-.215, .007, .982)],
    [(.545, .082, .788), (.470, .102, .787), (.380, .112, .799), (.300, .112, .826), (.235, .108, .855), (.160, .099, .886), (.070, .087, .919), (-.020, .071, .945), (-.110, .051, .964), (-.180, .028, .976), (-.215, .011, .980)],
    [(.545, .094, .772), (.470, .117, .762), (.380, .130, .762), (.300, .131, .785), (.235, .126, .814), (.160, .116, .850), (.070, .101, .889), (-.020, .082, .923), (-.110, .058, .950), (-.180, .031, .971), (-.215, .012, .978)],
    [(.545, .094, .754), (.470, .117, .732), (.380, .131, .720), (.300, .131, .737), (.235, .124, .765), (.160, .112, .804), (.070, .096, .850), (-.020, .076, .895), (-.110, .053, .934), (-.180, .027, .964), (-.215, .009, .975)],
    [(.545, .088, .742), (.470, .110, .712), (.380, .122, .688), (.300, .120, .694), (.235, .111, .716), (.160, .097, .756), (.070, .081, .809), (-.020, .062, .863), (-.110, .042, .915), (-.180, .021, .956), (-.215, .006, .972)]]
JOROBA = [
    [(.262, 0, .866), (.246, 0, .888), (.222, 0, .922), (.190, 0, .955), (.140, 0, .976), (.060, 0, .981), (-.030, 0, .985), (-.115, 0, .988), (-.180, 0, .988), (-.218, 0, .985)],
    [(.263, .034, .865), (.247, .034, .886), (.223, .035, .918), (.191, .036, .949), (.141, .037, .970), (.061, .036, .976), (-.029, .032, .981), (-.114, .024, .985), (-.179, .014, .986), (-.217, .006, .984)],
    [(.267, .068, .862), (.252, .069, .878), (.229, .070, .902), (.197, .070, .928), (.146, .070, .949), (.064, .065, .958), (-.027, .055, .967), (-.112, .041, .975), (-.178, .023, .981), (-.216, .009, .982)],
    [(.275, .094, .852), (.262, .096, .862), (.239, .097, .876), (.207, .097, .892), (.155, .094, .913), (.070, .085, .933), (-.023, .070, .950), (-.110, .050, .965), (-.177, .028, .976), (-.215, .011, .980)],
    [(.283, .112, .838), (.270, .114, .844), (.249, .114, .853), (.217, .113, .866), (.163, .108, .888), (.075, .095, .915), (-.020, .077, .938), (-.108, .055, .958), (-.176, .031, .973), (-.214, .012, .979)]]


@functools.lru_cache(None)
def cola(): return Carena(CUERPO, 'a', (.15, 0, .82)), Carena(JOROBA, 'a', (.05, 0, .90))


def bajos(c, a, b, hueco=.016, n=9, m=26):
    """Tapa de los bajos del colín, de un canto al otro y algo metida, entre las fracciones a y b de su largo."""
    v = np.linspace(-1, 1, n); P = c.punto([(s, c.T) for s in np.linspace(a * c.S, b * c.S, m)]); return orienta(rejilla(np.stack([np.stack([np.full(n, x), w * .985 * v, z + .003 + hueco * (1 - v ** 2)], 1) for x, w, z in P]), '#17181a', PLASTICO, ang=50), (.1, 0, 1.4))


def colin():
    c, j = cola(); b = pieza(c, box(0, 0, c.S, c.T), PRINCIPAL, paso=11, sin=([(0, 0), (c.S, 0)],), esp=.006, labio=.0025); a = pieza(j, box(0, 0, j.S, j.T), PRINCIPAL, paso=10, sin=([(0, 0), (j.S, 0)],), esp=.004, labio=.002); s = lambda x, y: c.planta([(x, y)])[0]
    cojin = Polygon(suave([s(.538, 0), s(.538, .064), s(.480, .094), s(.380, .104), s(.312, .101), s(.285, .064), s(.279, 0)], 8, 80)).buffer(0); pl = c.zona([(.318, .824), (.262, .872), (.160, .900), (.070, .930), (-.020, .953), (-.110, .969), (-.200, .981), (-.130, .944), (-.020, .905), (.080, .858), (.190, .797), (.290, .752), (.380, .730), (.420, .745), (.360, .785)])
    b = pinta(b, (pl.buffer(3), FILETE), (pl, SEGUNDO), (c.zona([(.56, .770), (.47, .748), (.38, .712), (.300, .717), (.235, .740), (.160, .780), (.070, .832), (-.02, .880), (-.10, .92), (-.10, .80), (.10, .66), (.56, .66)]), '#17181a', PLASTICO)); s0, t0 = c.lado([(.105, .872)])[0]
    M = simetrica_con(b, rotulo('33', 42, s0, t0, nivel(c, s0, t0), CIFRA, inclina=8, ancho=1.0)) + simetrica(a)
    e = Carena(CUERPO, 'a', (.15, 0, .82), lambda q: .011 * escalon(shapely.distance(shapely.points(q), cojin.exterior) * shapely.contains_xy(cojin, q[:, 0], q[:, 1]) / 9)); return M + simetrica(pieza(e, cojin, '#17181a', (.92, 0, 0, TEJIDO), paso=10, sin=([(0, 0), (c.S, 0)],), esp=.002, labio=.001) + forro(c, box(0, 6, c.S - 20, c.T - 3), NEGRO, paso=26)) + bajos(c, .10, .97)


# ------------------------------------------------------------------ guardabarros, con las dos orejas que bajan por la botella
GUARDA = [(1.555, .583), (1.500, .566), (1.445, .553), (1.418, .538), (1.411, .505), (1.418, .457), (1.436, .386), (1.450, .328), (1.420, .322), (1.392, .335), (1.362, .374), (1.366, .412), (1.348, .470), (1.326, .520), (1.260, .520), (1.160, .460), (1.10, .54), (1.30, .70), (1.55, .69)]


def guardabarros():
    c = aleta((1.410, 0, .2987), R=(.319, .316, .307, .291, .259, .205, .120), a0=66); s = [(0, 0), (c.S, 0)]; m = pieza(c, c.zona(GUARDA).intersection(box(0, 0, c.S, c.T)), PRINCIPAL, paso=11, sin=(s,), esp=.003, labio=.0015); z = box(0, -1, c.S, 15); return simetrica(pinta(m, (z.buffer(3), FILETE), (z, SEGUNDO)))


# ------------------------------------------------------------------ chasis, basculante y escapes (ya en las cotas de carreras)
def chasis():
    M = doble_viga([(1.118, .038, .838), (1.060, .098, .802), (.970, .142, .765), (.870, .158, .722), (.770, .158, .668), (.690, .150, .610), (.632, .142, .545), (.592, .136, .440)], (.100, .104, .112, .116, .114, .108, .104, .092), (.034, .034, .032, .032, .032, .032, .032, .030),
                   [(.690, .612), (.636, .600), (.580, .572), (.520, .536), (.497, .508), (.498, .440), (.490, .382), (.498, .316), (.526, .284), (.566, .277), (.610, .282), (.646, .320), (.654, .386), (.658, .450), (.690, .530)], G, VIGA, '#26292d', bulones=((.905, .176, .655), (.745, .174, .560)))
    M += amortiguador((.440, .385), (.520, .650), '#e0a512') + subchasis([(.660, .118, .640), (.560, .098, .690), (.400, .092, .722), (.250, .084, .768), (.100, .062, .842), (-.030, .040, .905)], [(.600, .122, .560), (.480, .104, .640), (.360, .094, .690), (.270, .086, .746)], VIGA)
    p = redondea(Polygon([(.395, .704), (.450, .735), (.520, .772), (.640, .776), (.716, .752), (.700, .690), (.610, .640), (.560, .612), (.508, .640), (.462, .672)]), .010)
    return M + espejada(lambda s: chapa(p, s * .118, s * .1225, '#17181a', PLASTICO, .0018)) + caja((.480, 0, .742), (.170, .120, .044), '#101112', PLASTICO, .006, giro('y', 8), .012) + chapa(redondea(Polygon([(.330, .728), (.450, .738), (.640, .738), (.680, .680), (.630, .600), (.560, .580), (.470, .630), (.390, .680)]), .02), -.062, .062, '#0f1011', PLASTICO, .008)


def basculante():
    """Brazo de viga con el tirante por encima: la ventana que queda entre los dos es lo que más se ve de lado."""
    perfil = [(.566, .392), (.560, .432), (.500, .455), (.420, .478), (.345, .510), (.288, .526), (.235, .520), (.170, .497), (.110, .458), (.060, .414), (.010, .370), (-.034, .347), (-.062, .336), (-.068, .288), (-.012, .278), (.060, .283), (.165, .300), (.262, .320), (.336, .330), (.430, .342), (.530, .360)]; ojal = [(.188, .462), (.150, .455), (.122, .434), (.100, .412), (.094, .394), (.104, .382), (.142, .389), (.205, .402), (.285, .413), (.330, .424), (.318, .452), (.270, .478), (.226, .476)]; C = '#202327'
    M = espejada(lambda s: brazo_calado(perfil, ojal, s * .127, .032, C) + puntas(s * .1435, G.EJE_T[2], C, ORO)) + viga([(.450, -.116, .402), (.450, .116, .402)], .082, .120, C, lateral=(1, 0, 0), n=10) + viga([(.346, -.116, .462), (.346, .116, .462)], .044, .060, C, lateral=(1, 0, 0), n=10)
    M += panel(jaula([[(.440, .070, .560), (.350, .076, .572), (.230, .078, .552), (.110, .078, .492)], [(.440, .092, .548), (.350, .096, .560), (.230, .098, .541), (.110, .098, .482)], [(.440, .104, .528), (.350, .107, .541), (.230, .108, .523), (.110, .108, .466)]], 24, 7, quiebros=(1,)), NEGRO, FIBRA, esp=.002, fuera=(.3, .100, .42))
    return M + freno_tras(G.EJE_T[2], [(.160, -.118, .455), (.290, -.112, .500), (.400, -.106, .500), (.490, -.098, .480)])


def silencioso(a, b, s, W=.052, H=.060):
    """Silencioso ovalado de titanio, de a a b (puntos del lado izquierdo; s = lado), con embocadura y salida."""
    a, b = np.asarray(a, float) * [1, s, 1], np.asarray(b, float) * [1, s, 1]; u = norm(b - a); L = np.linalg.norm(b - a); up = norm(np.array([0, .25 * s, 1.0]) - u * (np.array([0, .25 * s, 1.0]) @ u)); lat = np.cross(up, u); an = np.arange(36) / 36 * 2 * np.pi; se = lambda v: np.sign(v) * np.abs(v) ** .84; Q = np.stack([H * se(np.sin(an)), W * se(np.cos(an))], 1)
    sec = lambda t, k: a + u * t * L + (Q[:, :1] * k) * up + (Q[:, 1:] * k) * lat; r = lambda S, col, mat, ang=30: orienta(rejilla(np.stack(S), col, mat, cierra_v=True, ang=ang), a + u * L * .5)
    M = r([sec(-.10, .50), sec(-.04, .58), sec(.04, .84), sec(.095, .985)], '#8d8983', TITANIO, 50) + r([sec(.095, 1.0), sec(.10, 1.02), sec(.125, 1.02), sec(.130, 1.0)], '#2a2c2f', ANODIZADO) + r([sec(.130, 1.0), sec(.48, 1.006), sec(.80, 1.0)], '#a9a59d', TITANIO, 60) + r([sec(.80, 1.0), sec(.805, 1.02), sec(.830, 1.02), sec(.835, 1.0)], '#2a2c2f', ANODIZADO)
    M += r([sec(.835, 1.0), sec(.92, .95), sec(.97, .82), sec(1.0, .64), sec(.985, .56), sec(.93, .54)], NEGRO, FIBRA, 50) + chapa(Polygon(Q * .60), -.001, .001, '#0b0b0c', PLASTICO, 0, marco=(a + u * L * .95, up, lat)); p = a + u * L * .92
    return M + cilindro(p - u * .02, p + u * L * .105, .0235, '#8a857e', TITANIO, 28, hueco=.0205, bisel=.001) + cilindro(p + u * .004, p + u * .006, .0205, '#0b0b0c', PLASTICO, 22) + chapa(redondea(Polygon([(-.012, -.016), (.012, -.016), (.012, .050), (-.012, .050)]), .006), -.0025, .0025, '#2a2c2f', ANODIZADO, .0006, marco=(a + u * L * .115 + up * H, u, up))


def escape():
    """Del colector a una cámara baja y, de ella, a un silencioso por cada lado."""
    f = curva([(.809, 0, .194), (.730, 0, .190), (.655, 0, .192), (.590, 0, .200), (.520, 0, .214)], 40); M = tinta_calor(tubo(f, np.interp(np.linspace(0, 1, 40), [0, .12, .3, .45, .95, 1], [.038, .050, .050, .036, .036, .034]), TIT, TITANIO, n=20, arriba=(.3, 1, 0)), f, [(0, '#7b6a5a'), (.3, '#6a5a78'), (.6, '#5a6a92'), (1, '#8a8680')])
    def lado(s):
        r = curva(np.array([(.560, .012, .206), (.505, .050, .216), (.450, .105, .244), (.400, .150, .284), (.352, .180, .324)]) * [1, s, 1], 44); return tinta_calor(tubo(r, .0245, TIT, TITANIO, n=18, arriba=(.3, 0, 1)), r, [(0, '#8a8680'), (.4, '#5a6a92'), (.7, '#6a5a78'), (1, '#97928b')]) + silencioso((.352, .182, .326), (-.030, .212, .512), s)
    return M + espejada(lado)
