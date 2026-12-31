"""Ducati 999RS (2006): carenado estrecho con aletas, faros uno encima del otro, chasis de tubos, motor en L y escape bajo el asiento.

Medidas sacadas de fotografías de la moto real, con la cámara resuelta a partir de las ruedas. La parte ciclo (ejes, lanzamiento,
pivote, piñón, puños, estriberas y asiento) es la de la Ducati del mod «Superbikes v0.4» de Javiliyors para GP Bikes; su modelo 3D no se
usa. Lo que comparten las Superbikes está en superbikes.py.
"""
import functools
from superbikes import *
from superbikes import Cotas

PRINCIPAL, SEGUNDO, FILETE, ROTULO, ROTULO2, ACENTO, LLANTA = (Tinta(h, i + 1) for i, h in enumerate(('#c40d10', '#f2f2f0', '#f2f2f0', '#c40d10', '#f4f5f5', '#d3a44b', '#b98c42')))
PLACA, CIFRA, NEGRO, TUBO = '#f1f2ef', '#111213', '#141517', '#8c9196'
D = np.array([.003, 0, -.005])      # de las cotas de la foto a las de la moto de carreras
G = Cotas(24.04, (1.407, .2887), .3149, (1.1649, .7809), (1.095, .281, .8177), (-.374, .838, -.397), (.432, .420), (.035, 0, .001), (.461, .399), (.544, .405), (1.222, .938))
HORQUILLA, TIJA, PINZA = '#b8923c', .020, ORO

# ------------------------------------------------------------------ carenado: plantas de arriba abajo (alto, proa, medio ancho, largo del morro, caída, forma)
CASCO = cortes([(1.128, 1.190, .150, .110, .090, 2.2), (1.071, 1.262, .164, .180, .075, 2.1), (1.025, 1.326, .172, .250, .060, 2.0), (.975, 1.393, .178, .310, .045, 1.9), (.923, 1.449, .184, .360, .030, 1.85), (.871, 1.505, .190, .400, .015, 1.8),
                (.830, 1.536, .196, .420, .005, 1.8), (.788, 1.555, .202, .430, 0, 1.8), (.739, 1.563, .208, .430, 0, 1.8), (.700, 1.558, .212, .420, 0, 1.85), (.655, 1.530, .215, .360, 0, 2.1), (.580, 1.460, .216, .320, 0, 2.2), (.480, 1.370, .211, .270, 0, 2.3),
                (.380, 1.270, .200, .220, 0, 2.3), (.290, 1.195, .185, .180, 0, 2.3), (.220, 1.165, .158, .150, 0, 2.3), (.175, 1.145, .112, .130, 0, 2.3), (.155, 1.135, 0, .120, 0, 2.3)], .25)
CUPULA = [(1.449, .923), (1.425, .932), (1.365, .953), (1.290, .976), (1.200, 1.003), (1.085, 1.040)]
CABINA = [(1.080, 1.045), (1.096, 1.004), (1.190, .962), (1.290, .938), (1.338, .922), (1.356, .895), (1.372, .855), (1.388, .790), (1.378, .771), (1.292, .775), (1.201, .779), (1.126, .743), (1.070, .731), (1.014, .736), (.915, .751)]
ESPALDA = [(.915, .751), (.861, .719), (.797, .684), (.732, .648), (.655, .606), (.612, .576), (.619, .541), (.644, .481), (.665, .438), (.629, .399), (.608, .368), (.575, .335), (.529, .318), (.450, .320), (.373, .338), (.300, .322), (.272, .304), (.300, .250), (.335, .200), (.345, .153)]
FRENTE_ = [(1.546, .672), (1.500, .676), (1.452, .682), (1.416, .627), (1.334, .541), (1.283, .479), (1.231, .416), (1.196, .367), (1.165, .352), (1.128, .346), (1.114, .325), (1.113, .250), (1.110, .200), (1.095, .172), (1.080, .153)]
COSTURA = [(1.312, .503), (1.070, .512), (.900, .520), (.730, .528), (.625, .534)]
ALA = [(1.452, .700), (1.424, .696), (1.363, .677), (1.255, .623), (1.168, .574), (1.103, .537), (1.075, .515), (1.066, .488), (1.071, .420), (1.077, .368), (1.120, .356), (1.175, .357), (1.198, .372), (1.234, .420), (1.285, .482), (1.336, .544), (1.414, .629), (1.446, .668)]
RANURA = [(.905, .695), (.840, .671), (.753, .630), (.688, .600), (.652, .566), (.659, .536), (.689, .568), (.754, .604), (.841, .646)]
FAROS = (.866, .036), (.757, .028)      # alto y radio de cada uno


@functools.lru_cache(None)
def casco(fuera=0.0):
    c = Carena(CASCO, 'pb', (.9, 0, .55))
    if fuera: c.relieve = lambda q: np.full(len(q), fuera)
    else: h = [c.zona(circulo(0, z, r), 'frente', dens=0) for z, r in FAROS]; bulto = c.zona([(.955, .428), (.900, .440), (.845, .430), (.840, .418), (.900, .410), (.950, .416)]); c.relieve = suma(*[hundido(g, .006, 5) for g in h], hundido(bulto, -.012, 20))
    return c


def circulo(y, z, r, n=40, k=1.0): a = np.linspace(0, 2 * np.pi, n, endpoint=False); return np.stack([y + r * np.cos(a), z + r * k * np.sin(a)], 1)


def carenado():
    c = casco(); punto = lambda x, z: c.lado([(x, z)])[0]; L = {k: c.lado(v) for k, v in dict(cup=CUPULA, cab=CABINA, esp=ESPALDA, fre=FRENTE_, cos=COSTURA).items()}; eje = c.eje(.14, 1.13); fino = c.zona([(1.60, .70), (1.50, .70), (1.44, .92), (1.60, .92)]).buffer(0); q = dict(sin=(eje,), paso=15, finos=[(fino, 9)])
    borde = [L['cup'], np.vstack([L['cab'], L['esp'][1:]]), L['cos'], L['fre']]; alto = c.celda(borde, punto(1.0, .65)); bajo = c.celda(borde, punto(.80, .30)); ran = c.zona(RANURA); reja = c.zona([(.078, .700), (.102, .708), (.120, .778), (.092, .772)], 'frente'); h = [c.zona(circulo(0, z, r), 'frente', dens=0) for z, r in FAROS]; respira = c.zona([(.815, .405), (.806, .405), (.808, .372), (.818, .372)])
    a = pieza(c, alto.difference(unary_union([ran, reja])), PRINCIPAL, hondo=.012, **q); b = pieza(c, bajo.difference(respira), PRINCIPAL, **q)
    # el morro, blanco con su filete, y los dos faros tapados
    mor = c.zona([(1.470, .925), (1.400, .938), (1.300, .966), (1.262, .980), (1.300, .930), (1.380, .850), (1.440, .790), (1.490, .752), (1.600, .735), (1.600, .93)]); a = pinta(a, (mor.buffer(7), FILETE), (mor.buffer(4), PRINCIPAL), (mor, PLACA))
    for g in h: a = pinta(a, (g.buffer(3.5), '#2a2c2f', PLASTICO_LISO), (g, '#0f1214', (.05, 0, .6, LISO)), (g.buffer(-7), '#4a5056', (.12, .8, .8, LISO)), (g.buffer(-10), '#14181c', (.05, .2, .8, LISO)))
    s0, t0 = punto(1.418, .868); s1, t1 = punto(1.010, .628); s2, t2 = punto(.840, .3075); s3, t3 = punto(.965, .612); banda = c.zona([(1.13, .352), (.660, .352), (.600, .335), (.30, .318), (.27, .262), (.60, .262), (1.13, .262)])
    b = pinta(b, (banda.buffer(3), FILETE), (banda, SEGUNDO)); M = simetrica_con(a, rotulo('52', 36, s0, t0, nivel(c, s0, t0) - 6, CIFRA, inclina=8, ancho=.92), rotulo('999RS', 40, s1, t1, nivel(c, s1, t1), ROTULO2, inclina=8, ancho=.98, espacio=.02))
    M += simetrica_con(b, rotulo('DUCATI', 45, s2, t2, nivel(c, s2, t2), ROTULO, ancho=1.5, espacio=.07))
    # aletas, encima del carenado
    w = casco(.019); g = w.zona(ALA); M += simetrica(pieza(w, g, PRINCIPAL, paso=14, esp=.004, labio=.003, hondo=.012))
    dentro = c.zona([(1.400, .750), (1.385, .800), (1.300, .822), (1.180, .815), (1.080, .770), (.98, .72), (1.10, .70), (1.30, .74)])
    M += (forro(c, unary_union([alto, bajo]).buffer(-1.2).difference(unary_union([ran, reja, respira]).buffer(4)), NEGRO, paso=30) + fondo(c, ran, .030) + fondo(c, reja, .012, 6, '#5c6064') + fondo(c, respira, .02, 6) + forro(c, dentro, '#101113', FIBRA, 22, .030)).doble()
    return M + cierres(c, [punto(*p) for p in ((.880, .722), (.700, .622), (.655, .470), (1.215, .762), (1.000, .722), (.560, .312), (.330, .305), (1.090, .240), (1.085, .335))]) + cierres(w, [w.lado([p])[0] for p in ((1.385, .665), (1.250, .590), (1.090, .500), (1.100, .385), (1.250, .455))])


def cristales():
    c = casco(); g = c.celda([c.lado(CUPULA), c.lado([(1.205, 1.150), (1.150, 1.090), (1.096, 1.042), (1.070, 1.020)])], c.lado([(1.28, 1.01)])[0]); return simetrica(pieza(c, g, '#14181b', (.05, 0, 0, LISO), paso=14, sin=(c.eje(.90, 1.13),), esp=.003, labio=.001))


# ------------------------------------------------------------------ depósito
TANQUE = [(1.034, .893, .872, .055), (1.012, .910, .850, .096), (.961, .930, .816, .130), (.877, .951, .768, .150), (.807, .966, .760, .156), (.737, .971, .770, .152), (.669, .963, .770, .140, RODILLA), (.601, .946, .762, .122, RODILLA), (.548, .908, .756, .106, RODILLA), (.508, .855, .748, .097, RODILLA), (.476, .812, .746, .093, RODILLA)]


@functools.lru_cache(None)
def tanque(): c = Carena(secciones(TANQUE), 'a', (.80, 0, .85)); c.relieve = arista(c.lado([(1.015, .895), (.960, .894), (.862, .915), (.772, .930), (.690, .938)]), .005, 45); return c


def deposito():
    c = tanque(); nervio = c.lado([(1.015, .895), (.960, .894), (.862, .915), (.772, .930), (.690, .938)]); eje = np.array([(0, 0), (c.S, 0)]); g = box(0, 0, c.S, c.T); p0 = c.planta([(.880, 0)])[0]; boca = Point(p0[0], 0).buffer(47, 24); m = pieza(c, g.difference(boca), PRINCIPAL, paso=10, sin=(eje, [(0, 0), (0, c.T)]), lineas=(nervio,), esp=.010, labio=.003)
    m = pinta(m, (c.zona([(.660, .975), (.640, .940), (.600, .905), (.545, .872), (.500, .870), (.500, .98)]), '#17181a', GOMA)); s, t = c.lado([(.840, .872)])[0]
    M = simetrica_con(m, rotulo('DUCATI', 27, s, t, -3, ROTULO2, ancho=1.45, espacio=.06)) + tapa(c, [(0, t) for t in np.linspace(0, c.T, 24)], NEGRO, dentro=(.012, 0, 0)); n = c.normal([(p0[0], 0)])[0]; return M + tapon(c.punto([(p0[0], 0)])[0] - n * .0015, n, .048)


# ------------------------------------------------------------------ colín: asiento y tapa del monoplaza
CUERPO = [
    [(.482, 0, .806), (.403, 0, .826), (.340, 0, .842), (.272, 0, .862), (.193, 0, .890), (.106, 0, .930), (.018, 0, .955), (-.070, 0, .968), (-.140, 0, .974)],
    [(.482, .050, .805), (.403, .062, .824), (.340, .066, .839), (.272, .066, .858), (.193, .060, .886), (.106, .052, .927), (.018, .046, .953), (-.070, .040, .966), (-.140, .036, .973)],
    [(.482, .080, .799), (.403, .100, .814), (.340, .108, .828), (.272, .110, .846), (.193, .104, .872), (.106, .092, .914), (.018, .082, .943), (-.070, .073, .960), (-.140, .064, .970)],
    [(.482, .092, .785), (.403, .115, .795), (.340, .125, .806), (.272, .128, .820), (.193, .121, .844), (.106, .107, .885), (.018, .094, .922), (-.070, .082, .950), (-.140, .070, .966)],
    [(.482, .092, .768), (.403, .115, .772), (.340, .126, .778), (.272, .129, .782), (.193, .122, .795), (.106, .108, .840), (.018, .095, .892), (-.070, .082, .936), (-.140, .070, .962)],
    [(.482, .088, .752), (.403, .108, .756), (.340, .118, .764), (.272, .120, .762), (.193, .112, .776), (.106, .098, .828), (.018, .086, .882), (-.070, .074, .930), (-.140, .064, .959)]]
JOROBA = [
    [(.236, 0, .862), (.214, 0, .892), (.184, 0, .926), (.150, 0, .956), (.106, 0, .986), (.060, 0, .996), (.000, 0, .995), (-.070, 0, .988), (-.143, 0, .976)],
    [(.237, .034, .861), (.215, .034, .890), (.185, .035, .922), (.151, .036, .950), (.107, .037, .979), (.061, .038, .989), (.000, .038, .990), (-.070, .037, .985), (-.142, .034, .975)],
    [(.242, .066, .858), (.221, .067, .880), (.192, .068, .906), (.158, .069, .930), (.114, .069, .955), (.066, .068, .968), (.003, .066, .974), (-.069, .062, .976), (-.141, .056, .972)],
    [(.252, .092, .851), (.232, .093, .866), (.204, .094, .884), (.170, .094, .902), (.124, .092, .922), (.072, .088, .938), (.006, .082, .953), (-.067, .075, .964), (-.140, .066, .969)],
    [(.262, .112, .840), (.243, .114, .848), (.216, .115, .858), (.182, .114, .872), (.134, .109, .892), (.079, .103, .912), (.010, .093, .935), (-.065, .082, .954), (-.140, .070, .966)]]


@functools.lru_cache(None)
def cola(): return Carena(CUERPO, 'a', (.15, 0, .82)), Carena(JOROBA, 'a', (.05, 0, .90))


def colin():
    c, j = cola(); b = pieza(c, box(0, 0, c.S, c.T), PRINCIPAL, paso=11, sin=([(0, 0), (c.S, 0)],), esp=.006, labio=.0025); a = pieza(j, box(0, 0, j.S, j.T), PRINCIPAL, paso=10, sin=([(0, 0), (j.S, 0)],), esp=.004, labio=.002); s = lambda x, y: c.planta([(x, y)])[0]
    cojin = Polygon(suave([s(.470, 0), s(.470, .062), s(.420, .092), s(.340, .100), s(.285, .098), s(.262, .062), s(.256, 0)], 8, 80)).buffer(0); pl = c.zona([(.205, .858), (.120, .895), (.030, .932), (-.060, .952), (-.120, .966), (-.080, .938), (.000, .900), (.090, .846), (.160, .806), (.205, .806)])
    b = pinta(b, (pl.buffer(3), FILETE), (pl, PLACA), (c.zona([(.49, .800), (.42, .800), (.36, .776), (.30, .745), (.49, .740)]), '#17181a', PLASTICO)); s0, t0 = c.lado([(.105, .872)])[0]; M = simetrica_con(b, rotulo('52', 38, s0, t0, 24, CIFRA, inclina=8, ancho=1.0)) + simetrica(pinta(a, (j.zona([(.20, .872), (.08, .918), (-.06, .957), (-.15, .974), (-.15, .955), (.20, .840)]), PLACA)))
    e = Carena(CUERPO, 'a', (.15, 0, .82), lambda q: .010 * escalon(shapely.distance(shapely.points(q), cojin.exterior) * shapely.contains_xy(cojin, q[:, 0], q[:, 1]) / 9)); return M + simetrica(pieza(e, cojin, '#17181a', (.92, 0, 0, TEJIDO), paso=10, sin=([(0, 0), (c.S, 0)],), esp=.002, labio=.001) + forro(c, box(0, 6, c.S - 14, c.T - 3), NEGRO, paso=26))


GUARDA = [(1.578, .566), (1.529, .560), (1.485, .532), (1.453, .478), (1.450, .438), (1.467, .353), (1.442, .339), (1.414, .419), (1.381, .477), (1.330, .505), (1.260, .505), (1.160, .455), (1.100, .540), (1.300, .700), (1.570, .680)]


def guardabarros():
    c = aleta((1.410, 0, .2987)); s = [(0, 0), (c.S, 0)]; g = c.zona(GUARDA).intersection(box(0, 0, c.S, c.T)); m = pieza(c, g, PRINCIPAL, paso=11, sin=(s,), esp=.003, labio=.0015); return simetrica(pinta(m, (box(0, -1, c.S, 17), FILETE), (box(0, -1, c.S, 14), SEGUNDO)))


# ------------------------------------------------------------------ chasis de tubos, basculante, motor y escape (en las cotas de carreras)
def celosia(tubos, r=.0145, color=TUBO, mat=FUNDIDO):
    """Tubos soldados, los mismos a cada lado; cada uno, por sus puntos."""
    return espejada(lambda s: unir(*[tubo(curva(np.asarray(t) * [1, s, 1], 6 * len(t)) if len(t) > 2 else np.asarray(t) * [1, s, 1], r, color, mat, n=12) for t in tubos]))


def chasis():
    h = lambda z, y: (*G.pipa(z)[[0]] - .012, y, z); n1, n2, n3, n4, n5 = (.986, .118, .775), (.871, .158, .714), (.762, .165, .654), (.651, .160, .606), (.472, .145, .505); a, b, c = (.468, .132, .714), (.968, .120, .640), (.835, .150, .560)
    M = celosia([[h(.885, .040), n1, n2, n3, n4, (.562, .152, .551), n5], [h(.790, .040), (1.060, .090, .700), b, c, (.760, .150, .505)], [n1, b], [n2, b], [n2, c], [n3, c], [n4, (.559, .146, .664), a], [a, (.470, .138, .600), n5, (.466, .135, .420)]])
    M += celosia([[(.468, .126, .714), (.379, .118, .731), (.279, .105, .752), (.203, .095, .762), (.090, .080, .800)], [(.448, .126, .608), (.323, .115, .694), (.203, .095, .762)], [(.468, .128, .708), (.447, .128, .600), (.395, .125, .455)]], .0115)
    for p, y in ((a, .132), (n5, .145), ((.203, 0, .762), .095)): M += cilindro((p[0], -y, p[2]), (p[0], y, p[2]), .0115, TUBO, FUNDIDO, 12)
    M += cilindro(G.pipa(.772), G.pipa(.905), .036, TUBO, FUNDIDO, 32, bisel=.004)
    px, pz = G.pivote; M += espejada(lambda s: chapa(redondea(Polygon([(.500, .455), (.440, .470), (.385, .478), (.372, .455), (.415, .420), (.418, .360), (.440, .330), (.490, .330), (.512, .390)]), .012), s * .118, s * .134, '#6f747a', ALUMINIO, .003) + cilindro((px, s * .130, pz), (px, s * .144, pz), .0225, ALU, INOX, 30, bisel=.002, hueco=.012) + cilindro((px, s * .130, pz), (px, s * .139, pz), .012, '#1a1b1d', PLASTICO, 6))
    return M + amortiguador((.380, .415), (.392, .665), '#e0a512', ((-.070, .640), (-.070, .700))) + caja((.420, 0, .742), (.150, .120, .040), '#101112', PLASTICO, .006, giro('y', 6), .012)


def basculante():
    perfil = [(.500, .385), (.496, .425), (.470, .462), (.420, .474), (.367, .476), (.309, .474), (.218, .440), (.160, .390), (.060, .374), (.010, .366), (-.036, .345), (-.052, .315), (-.045, .275), (.076, .260), (.204, .267), (.297, .312), (.350, .340), (.430, .345), (.480, .355)]; C = '#24272b'
    M = espejada(lambda s: brazo_calado(perfil, None, s * .124, .036, C) + puntas(s * .1435, G.EJE_T[2], C, ORO)) + viga([(.415, -.112, .412), (.415, .112, .412)], .095, .110, C, lateral=(1, 0, 0), n=10)
    M += panel(jaula([[(.420, .100, .482), (.330, .100, .520), (.215, .100, .500), (.115, .100, .435)], [(.420, .114, .482), (.330, .116, .520), (.215, .116, .500), (.115, .114, .435)], [(.420, .120, .470), (.330, .122, .500), (.215, .122, .478), (.115, .120, .415)]], 24, 7, quiebros=(1,)), NEGRO, FIBRA, esp=.002, fuera=(.3, .100, .42))
    return M + freno_tras(G.EJE_T[2], [(.160, -.118, .440), (.260, -.114, .478), (.360, -.108, .486), (.440, -.100, .475)])


def cilindro_v(o, g):
    """Cilindro y culata desmodrómica: o, centro del cigüeñal; g, grados del eje sobre la horizontal."""
    u = np.array([np.cos(np.radians(g)), 0, np.sin(np.radians(g))]); v = np.array([-u[2], 0, u[0]]); p = lambda a, b: (o + u * a + v * b)[[0, 2]]; h = lambda *q, r=.010: redondea(Polygon([p(*k) for k in q]), r); E = lambda a, b, y: o + u * a + v * b + [0, y, 0]
    M = chapa(h((.050, -.066), (.180, -.062), (.180, .062), (.050, .066)), -.072, .072, FUND2, FUNDIDO, .008) + chapa(h((.170, -.070), (.262, -.078), (.262, .078), (.170, .070)), -.088, .088, FUND, FUNDIDO, .008) + chapa(h((.255, -.074), (.300, -.082), (.340, -.066), (.352, -.030), (.352, .030), (.340, .066), (.300, .082), (.255, .074), r=.014), -.098, .098, '#8f9498', FUNDIDO, .008)
    for k in (.085, .105, .125, .145): M += chapa(h((k, -.0675), (k + .006, -.0675), (k + .006, .0675), (k, .0675), r=.001), -.074, .074, FUND, FUNDIDO, .0008)
    for s in (1, -1):
        for b in (.044, -.044): M += cilindro(E(.300, b, s * .094), E(.300, b, s * .108), .0300, '#8f9498', FUNDIDO, 32, bisel=.003, hueco=.0215) + cilindro(E(.300, b, s * .094), E(.300, b, s * .104), .0215, '#17181a', PLASTICO, 28, bisel=.002)
        for a, b in ((.335, 0), (.270, .068), (.270, -.068), (.200, .058), (.200, -.058)): M += tornillo(E(a, b, s * .098 if a > .26 else s * .088), (0, s, 0), .0050, .0045)
    return M


def propulsor():
    """Bicilíndrico en L a 90°: un cilindro casi horizontal hacia la rueda y otro casi vertical."""
    o = np.array([.700, 0, .378]); h = lambda *p, r=.02: redondea(Polygon(p), r); M = cilindro_v(o, 9) + cilindro_v(o, 99); F, N_ = FUND2, '#1b1d20'
    M += chapa(h((.452, .452), (.478, .355), (.520, .322), (.640, .300), (.775, .300), (.800, .345), (.800, .430), (.770, .470), (.640, .480), (.560, .500)), -.112, .112, F, FUNDIDO, .012) + chapa(h((.560, .325), (.590, .235), (.640, .215), (.760, .215), (.785, .260), (.785, .325)), -.070, .070, F, FUNDIDO, .010)
    # izquierda: alternador, piñón y bomba de agua · derecha: embrague en seco, con la tapa abierta, y las correas
    M += tapa_motor([(.785, .385), (.770, .440), (.715, .468), (.650, .455), (.622, .400), (.630, .335), (.685, .305), (.750, .315)], 1, .112, .034, 9, relieve=(.704, .385, .052), color=FUND) + tapa_motor([(.600, .470), (.530, .480), (.478, .440), (.480, .365), (.540, .335), (.605, .350), (.618, .410)], 1, .112, .022, 5, color=N_)
    M += cilindro((.560, -.108, .392), (.560, -.150, .392), .0820, F, FUNDIDO, 48, bisel=.005, hueco=.066) + cilindro((.560, -.110, .392), (.560, -.140, .392), .064, '#6a6e73', ACERO, 40, bisel=.002)
    for k in range(6): t = np.radians(60 * k + 20); q = np.array([.560 + .038 * np.cos(t), 0, .392 + .038 * np.sin(t)]); M += cilindro(q + [0, -.138, 0], q + [0, -.150, 0], .0105, ORO, ANODIZADO, 18, bisel=.0012, hueco=.005) + tornillo(q + [0, -.147, 0], (0, -1, 0), .0045, .004)
    for t in np.arange(0, 360, 30): q = np.array([np.cos(np.radians(t)), 0, np.sin(np.radians(t))]); M += tornillo(np.array([.560, -.150, .392]) + q * .0740, (0, -1, 0), .0038, .003)
    for g in (9, 99):
        u = np.array([np.cos(np.radians(g)), np.sin(np.radians(g))]); v = np.array([-u[1], u[0]]); p = np.array([o[0], o[2]]); P = [p + u * a + v * b for a, b in ((.010, -.040), (.120, -.044), (.235, -.082), (.320, -.080), (.340, -.040), (.340, .040), (.320, .080), (.235, .082), (.120, .044), (.010, .040))]; M += chapa(redondea(Polygon(P), .016), -.090, -.124, '#17181a', FIBRA, .010, ang=50)
    # manguitos y tomas de aire
    M += tubo(curva([(.640, .100, .300), (.760, .110, .262), (.920, .115, .300), (1.040, .130, .420)], 24), .0150, '#141516', GOMA, n=14) + tubo(curva([(.770, .070, .620), (.900, .110, .650), (1.030, .140, .720), (1.082, .148, .715)], 22), .0145, '#141516', GOMA, n=14)
    for y in (0,): M += cilindro((.800, y, .560), (.850, y, .690), .036, '#1d1f22', FUNDIDO, 28, bisel=.003) + cilindro((.735, y, .690), (.830, y, .735), .036, '#1d1f22', FUNDIDO, 28, bisel=.003)
    return M + chapa(h((.700, .745), (.980, .730), (1.020, .800), (.950, .860), (.720, .850), (.640, .800), r=.03), -.085, .085, '#0f1011', PLASTICO, .010) + radiador().mueve(.004, 0, .055)


def escape():
    """Los dos colectores suben por detrás del motor hasta el silencioso, que va dentro del colín."""
    f = curva([(.985, -.020, .335), (1.022, -.032, .292), (.985, -.062, .222), (.860, -.080, .192), (.700, -.088, .194), (.560, -.094, .235), (.455, -.100, .340), (.405, -.100, .480), (.370, -.088, .610), (.290, -.060, .712), (.175, -.040, .765)], 90); r = curva([(.572, .010, .652), (.530, .030, .650), (.470, .050, .662), (.380, .062, .700), (.280, .052, .742), (.175, .040, .772)], 50)
    M = tinta_calor(tubo(f, .0265, TIT, TITANIO, n=18, arriba=(.3, 1, 0)), f, [(0, '#7b6a5a'), (.2, '#7a4f6a'), (.4, '#5a6a92'), (.7, '#8a8680'), (1, '#97928b')]) + tinta_calor(tubo(r, .0265, TIT, TITANIO, n=18, arriba=(.3, 1, 0)), r, [(0, '#7b6a5a'), (.4, '#5a6a92'), (1, '#97928b')])
    # caja del silencioso, de carbono, en cuña
    E = [(.190, .762, .030, .060), (.120, .792, .046, .076), (.030, .834, .058, .084), (-.060, .876, .062, .086), (-.140, .908, .062, .085), (-.205, .926, .054, .082), (-.232, .934, .048, .078)]; an = np.arange(40) / 40 * 2 * np.pi; se = lambda v: np.sign(v) * np.abs(v) ** .62
    S = [np.stack([x + h * se(np.sin(an)) * -.18, w * se(np.cos(an)), z + h * se(np.sin(an))], 1) for x, z, h, w in E]; M += orienta(rejilla(np.stack(S), NEGRO, FIBRA, cierra_v=True, ang=50), (0, 0, .85)); x, z, h, w = E[-1]; M += chapa(Polygon(np.stack([w * .97 * se(np.cos(an)), h * .97 * se(np.sin(an))], 1)), -.001, .001, '#1b1c1e', PLASTICO, 0, marco=((x + .004, 0, z), (0, 1, 0), (-.18, 0, 1)))
    for s in (1, -1): p = np.array([x, s * .038, z]); u = norm((-1, 0, .16)); M += cilindro(p - u * .030, p + u * .014, .0285, '#8a857e', TITANIO, 30, hueco=.0255, bisel=.001) + cilindro(p - u * .012, p - u * .010, .0255, '#0b0b0c', PLASTICO, 24)
    return M
