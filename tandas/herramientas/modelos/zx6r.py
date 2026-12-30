"""Kawasaki Ninja ZX-6R (636), modelada por código a partir de cotas reales y vistas laterales.

Uso: python zx6r.py <salida.bin> [grupo ...]     (con nombres de grupo solo se construyen esos)
Coordenadas: origen en el suelo bajo el eje trasero, x adelante, y izquierda, z arriba (metros).
"""
import sys, time
from carenado import *

VERDE, NEGRO, GRIS, BLANCO = '#4fb81c', '#0d0e0f', '#5d6266', '#e8eaea'
MATE = '#17181a'
t0 = time.time()

# ------------------------------------------------------------------ casco del carenado
CASCO = Casco(
    punta=[(.10, 1.05), (.20, 1.10), (.30, 1.19), (.40, 1.28), (.50, 1.36), (.60, 1.425), (.68, 1.47), (.74, 1.506), (.79, 1.534), (.83, 1.538), (.87, 1.505), (.91, 1.437), (.95, 1.370), (1.0, 1.297), (1.05, 1.233), (1.10, 1.172), (1.13, 1.136)],
    fondo=[(.2, .22), (.45, .200), (.60, .152), (.75, .136), (.90, .142), (1.0, .165), (1.1, .180), (1.7, .180)],
    puntos=[
        (1.50, .79, .066), (1.50, .83, .068), (1.45, .75, .094), (1.45, .80, .108), (1.45, .845, .104), (1.45, .88, .080), (1.40, .70, .108), (1.40, .76, .136), (1.40, .81, .145), (1.40, .86, .132), (1.40, .90, .098),
        (1.33, .66, .146), (1.33, .74, .170), (1.33, .81, .176), (1.33, .87, .164), (1.33, .925, .118), (1.25, .58, .178), (1.25, .70, .202), (1.25, .80, .204), (1.25, .88, .186), (1.25, .94, .146), (1.25, .99, .092),
        (1.15, .48, .204), (1.15, .62, .224), (1.15, .74, .227), (1.15, .84, .214), (1.15, .92, .190), (1.15, .985, .154), (1.15, 1.04, .114), (1.15, 1.085, .070), (1.10, .985, .164), (1.10, 1.04, .134), (1.10, 1.10, .086),
        (1.05, .30, .160), (1.05, .40, .200), (1.05, .60, .228), (1.05, .75, .228), (1.05, .88, .208), (.95, .20, .118), (.95, .28, .180), (.95, .40, .214), (.95, .55, .227), (.95, .70, .224), (.95, .82, .202),
        (.85, .16, .062), (.85, .22, .142), (.85, .32, .196), (.85, .45, .217), (.85, .60, .217), (.85, .72, .202), (.72, .16, .072), (.72, .22, .140), (.72, .32, .190), (.72, .45, .206), (.72, .58, .199), (.72, .68, .186),
        (.60, .18, .066), (.60, .22, .115), (.60, .32, .168), (.60, .45, .186), (.60, .58, .182), (.52, .24, .088), (.52, .32, .136), (.52, .42, .158)],
    crestas=[([(1.375, .748), (1.25, .765), (1.10, .755), (.95, .720), (.80, .668), (.66, .612)], .011, (.10, .055))])

# contornos en vista lateral
CARETA = contorno(('l', (1.62, .745)), ('l', (1.62, .925), (1.437, .911)), ('c', (1.42, .914), (1.33, .935), (1.22, .962), (1.105, .990)), ('c', (1.095, .985), (1.072, .955), (1.058, .915)),
                  ('c', (1.075, .900), (1.17, .868), (1.27, .832), (1.345, .800)), ('c', (1.36, .790), (1.40, .772), (1.46, .757), (1.50, .750)))
FARO = contorno(('c', (1.507, .786), (1.45, .7935), (1.40, .805), (1.352, .822)), ('c', (1.330, .842), (1.38, .8405), (1.44, .834), (1.500, .819)), paso=.004)
TOMA = contorno(('l', (1.62, .808), (1.62, .868), (1.4870, .868)), ('c', (1.4850, .866), (1.4960, .838), (1.5130, .810)), ('l', (1.5150, .808)), paso=.004)
ALA = contorno(('c', (1.485, .738), (1.44, .748), (1.38, .768), (1.33, .792), (1.26, .824), (1.16, .860), (1.052, .900)), ('c', (1.035, .895), (.985, .845), (.90, .765), (.80, .695), (.70, .640), (.632, .604)),
               ('c', (.640, .594), (.74, .598), (.86, .612), (.98, .616), (1.08, .596), (1.17, .548), (1.214, .512)), ('c', (1.222, .518), (1.262, .578), (1.33, .648), (1.41, .703), (1.485, .732)))
BAJO = contorno(('c', (1.198, .492), (1.14, .520), (1.06, .553), (.96, .566), (.86, .558), (.77, .537), (.700, .508)), ('c', (.692, .492), (.700, .440), (.704, .385), (.688, .325), (.640, .268), (.565, .224), (.485, .200)),
                ('l', (.485, .10), (.990, .10)), ('c', (.996, .176), (1.040, .240), (1.085, .315), (1.135, .395), (1.194, .480)))
VENTANA = contorno(('c', (.68, .62), (.80, .64), (.95, .645), (1.10, .625), (1.235, .555)), ('c', (1.215, .47), (1.10, .50), (.95, .52), (.80, .50), (.66, .46)))
CUPULA = contorno(('l', (1.62, .906), (1.62, 1.16)), ('c', (1.139, 1.128), (1.118, 1.122), (1.095, 1.082), (1.085, 1.030), (1.094, .982)), ('c', (1.11, .981), (1.22, .955), (1.33, .928), (1.42, .907), (1.44, .904)))


def carenado():
    M = Malla(); hueco = unary_union([FARO.buffer(.0015), TOMA])
    raya = lambda a, b, g: LineString([a, b]).buffer(g, cap_style=2)
    # careta superior con faros y toma de aire
    M += CASCO.panel(CARETA.difference(hueco), VERDE, zonas=[(contorno(('c', (1.425, .935), (1.390, .906), (1.345, .888), (1.29, .879), (1.20, .888), (1.05, .925)), ('l', (1.05, 1.02), (1.425, 1.02))), NEGRO, PLASTICO_BRILLO),
                                                                (Polygon([(1.62, .74), (1.62, .806), (1.515, .800), (1.44, .784), (1.36, .800), (1.30, .800), (1.30, .74)]), NEGRO, PLASTICO)], forro=(MATE, PLASTICO), r=.0035)
    M += CASCO.panel(FARO.buffer(.004), '#0b0c0d', PLASTICO, despl=-.022, vuelta=0, r=.002, paso=.014)
    for s in (1, -1):
        for x, z in ((1.448, .8110), (1.405, .8185)): p, n = CASCO.sobre(x, z, -.012, s); f = norm(n * [1, .35, 1] + np.array([1.2, 0, 0])); M += cilindro(p - f * .010, p + f * .007, .0105, '#1c1e21', FUNDIDO, 22, bisel=.001, hueco=.0072)
    # ala lateral
    letras = affinity.translate(affinity.rotate(texto('ZX-6R', .058, inclina=14, ancho=1.18, espacio=-.02), 0), 0, 0)
    filo = contorno(('c', (1.50, .705), (1.38, .716), (1.25, .716), (1.10, .700), (.95, .668), (.80, .628), (.60, .585)), ('l', (.60, .50), (1.50, .50)))
    finos = contorno(('c', (1.50, .715), (1.38, .7265), (1.25, .7270), (1.10, .7115), (.95, .6790), (.80, .6370), (.60, .5915)), ('c', (.60, .5895), (.80, .6340), (.95, .6750), (1.10, .7070), (1.25, .7225), (1.38, .7225), (1.50, .712)))
    M += CASCO.panel(ALA, VERDE, zonas=[(filo, NEGRO, PINTURA), (finos, BLANCO, PINTURA)])
    # paño interior negro, rejilla y bajo carenado
    M += CASCO.panel(VENTANA, MATE, PLASTICO, despl=-.030, vuelta=.02)
    corte = contorno(('c', (1.30, .60), (1.12, .47), (.98, .36), (.80, .27), (.60, .215), (.40, .19)), ('l', (.40, .10), (1.30, .10)))
    fino2 = contorno(('c', (1.30, .612), (1.12, .482), (.98, .372), (.80, .2815), (.60, .2245), (.40, .198)), ('c', (.40, .194), (.60, .2195), (.80, .2755), (.98, .366), (1.12, .476), (1.30, .606)))
    M += CASCO.panel(BAJO, VERDE, zonas=[(corte, NEGRO, PINTURA), (fino2, BLANCO, PINTURA)])
    # letras, por estampado en cada lado
    for s in (1, -1):
        for g, x, z, inc, col in ((texto('ZX-6R', .050, inclina=16, ancho=1.25, espacio=-.02), .905, .458, 6, NEGRO), (texto('636', .040, inclina=16, ancho=1.2), .845, .205, 9, BLANCO)):
            p, n = CASCO.sobre(x, z, 0, s); u = np.array([-s, 0, 0.0]); g = affinity.rotate(g, -inc * 1, origin=(0, 0)) if s > 0 else affinity.rotate(g, inc, origin=(0, 0))
            M = estampa(M, g, ((x, 0, z), u, (0, 0, 1)), col, PINTURA, cos_min=.25, prof=(.06, .4))
    return M


def cristales():
    return CASCO.panel(CUPULA, '#22282c', PLASTICO, r=.002, vuelta=.0, paso=.020, despl=.0030) + CASCO.panel(FARO, '#c8d2d8', PLASTICO, despl=-.0012, vuelta=0, r=.001, paso=.014)




def seccion(x, medio): return [(x, y, z) for y, z in medio] + [(x, -y, z) for y, z in medio[-2::-1]] if medio[-1][0] == 0 and medio[0][0] == 0 else [(x, y, z) for y, z in medio[::-1]] + [(x, -y, z) for y, z in medio[1:]]


def orienta(m, c):
    """Normales hacia fuera respecto a un punto interior."""
    if ((m.P.mean(1) - np.asarray(c, float)) * m.N.mean(1)).sum() < 0: m = Malla(m.P[:, ::-1], -m.N[:, ::-1], m.C[:, ::-1], m.M, m.U[:, ::-1])
    return m


def deposito():
    S = [(1.088, [(0, .944), (.035, .943), (.066, .934), (.090, .915), (.102, .890), (.104, .868), (.100, .850)]),
         (1.045, [(0, .984), (.055, .982), (.102, .968), (.136, .938), (.150, .900), (.150, .868), (.144, .835)]),
         (.965, [(0, 1.017), (.065, 1.014), (.122, .998), (.165, .962), (.183, .912), (.178, .866), (.166, .822)]),
         (.880, [(0, 1.030), (.070, 1.026), (.128, 1.008), (.170, .968), (.186, .914), (.172, .855), (.160, .800)]),
         (.790, [(0, 1.022), (.064, 1.017), (.114, .996), (.147, .955), (.156, .902), (.146, .842), (.144, .782)]),
         (.700, [(0, .988), (.054, .983), (.094, .962), (.118, .922), (.124, .874), (.122, .818), (.126, .762)]),
         (.620, [(0, .938), (.044, .933), (.076, .914), (.097, .880), (.104, .840), (.108, .795), (.116, .748)]),
         (.555, [(0, .888), (.034, .884), (.060, .870), (.080, .845), (.092, .812), (.102, .775), (.112, .735)])]
    M = orienta(seccionada([seccion(x, m) for x, m in S], 46, 57, VERDE, PINTURA), (.8, 0, .85))
    # tapa negra superior con filo blanco, y rótulo lateral
    lom = contorno(('c', (1.13, -.052), (1.02, -.082), (.90, -.092), (.78, -.080), (.66, -.052), (.53, -.030)), ('c', (.53, .030), (.66, .052), (.78, .080), (.90, .092), (1.02, .082), (1.13, .052)))
    M = estampa(M, lom.buffer(.0035), ((0, 0, 0), (1, 0, 0), (0, 1, 0)), BLANCO, PINTURA, cos_min=.05); M = estampa(M, lom, ((0, 0, 0), (1, 0, 0), (0, 1, 0)), NEGRO, PLASTICO_BRILLO, cos_min=.05)
    for s in (1, -1): M = estampa(M, texto('NINJA', .034, inclina=16, ancho=1.35), ((.925, 0, .905), (-s, 0, 0), (0, 0, 1)), NEGRO, PINTURA, cos_min=.2)
    # tapón de llenado
    e = norm((.02, 0, 1)); c = np.array([.905, 0, 1.0285])
    M += cilindro(c - e * .006, c + e * .003, .044, '#1b1c1e', PLASTICO, 40, bisel=.0015) + cilindro(c + e * .003, c + e * .009, .036, '#2a2c2f', FUNDIDO, 40, bisel=.002) + cilindro(c + e * .009, c + e * .0105, .012, '#9da1a5', ACERO, 24, bisel=.0005)
    for k in range(6): a = k * np.pi / 3 + .3; M += tornillo(c + e * .003 + np.array([np.cos(a) * .040, np.sin(a) * .040, 0]), e, .0026, .002)
    # almohadillas de rodilla
    return M


def colin():
    S = [(.470, [(0, .792), (.052, .792), (.088, .787), (.108, .772), (.116, .752), (.111, .734), (.092, .721), (.05, .715), (0, .714)]),
         (.300, [(0, .806), (.066, .806), (.108, .801), (.130, .786), (.136, .766), (.128, .748), (.104, .737), (.05, .731), (0, .730)]),
         (.190, [(0, .884), (.060, .880), (.100, .866), (.126, .842), (.135, .812), (.125, .785), (.100, .768), (.05, .760), (0, .758)]),
         (.080, [(0, .940), (.050, .936), (.086, .922), (.112, .897), (.121, .866), (.107, .835), (.082, .815), (.04, .806), (0, .804)]),
         (-.060, [(0, .965), (.040, .961), (.070, .950), (.091, .930), (.097, .906), (.080, .880), (.058, .865), (.03, .858), (0, .856)]),
         (-.180, [(0, .966), (.028, .963), (.049, .956), (.064, .944), (.067, .930), (.051, .914), (.034, .906), (.016, .902), (0, .901)]),
         (-.268, [(0, .957), (.012, .956), (.022, .953), (.029, .949), (.030, .945), (.024, .940), (.016, .937), (.008, .936), (0, .936)])]
    M = orienta(seccionada([seccion(x, m) for x, m in S], 44, 61, VERDE, PINTURA, tapa=(True, True)), (.1, 0, .86))
    bajo = contorno(('c', (.60, .770), (.40, .772), (.20, .800), (.05, .852), (-.08, .894), (-.20, .926), (-.30, .945)), ('l', (-.30, .60), (.60, .60)))
    filo = contorno(('c', (.60, .776), (.40, .778), (.20, .806), (.05, .858), (-.08, .900), (-.20, .931), (-.30, .949)), ('l', (-.30, .60), (.60, .60)))
    lomo = contorno(('c', (.22, -.060), (.10, -.062), (-.05, -.046), (-.18, -.026), (-.29, -.012)), ('c', (-.29, .012), (-.18, .026), (-.05, .046), (.10, .062), (.22, .060)))
    M = estampa(M, lomo, ((0, 0, 0), (1, 0, 0), (0, 1, 0)), NEGRO, PLASTICO_BRILLO, cos_min=.05)
    for s in (1, -1):
        mar = ((0, 0, 0), (-s, 0, 0), (0, 0, 1)); f = lambda g: affinity.scale(g, -s, 1, origin=(0, 0))
        M = estampa(M, f(filo), mar, BLANCO, PINTURA, cos_min=-.05, prof=(.0, .3)); M = estampa(M, f(bajo), mar, NEGRO, PLASTICO, cos_min=-.3, prof=(0, .3))
        M = estampa(M, affinity.rotate(texto('636', .030, inclina=16, ancho=1.2), -16 * s, origin=(0, 0)), ((.085, 0, .892), (-s, 0, 0), (0, 0, 1)), NEGRO, PINTURA, cos_min=.2)
    # asiento
    A = [(.600, [(0, .905), (.024, .902), (.042, .892), (.056, .874), (.064, .850), (.068, .824)]), (.560, [(0, .872), (.030, .869), (.052, .859), (.068, .842), (.076, .820), (.080, .795)]),
         (.490, [(0, .841), (.042, .839), (.070, .831), (.088, .815), (.096, .792), (.098, .768)]), (.400, [(0, .831), (.060, .830), (.098, .823), (.119, .807), (.126, .786), (.124, .764)]),
         (.300, [(0, .836), (.070, .835), (.112, .829), (.134, .814), (.141, .793), (.138, .772)]), (.225, [(0, .851), (.070, .850), (.110, .843), (.131, .828), (.138, .806), (.135, .784)]),
         (.196, [(0, .884), (.060, .880), (.099, .867), (.124, .845), (.132, .820), (.130, .794)])]
    B = orienta(seccionada([seccion(x, m) for x, m in A], 34, 41, '#141516', (.80, 0, .05)), (.4, 0, .74)); M += B
    return M


def chasis():
    M = Malla(); pf = rect(.104, .030, .010)
    for s in (1, -1):
        c = curva([(1.118, .036, .872), (1.065, .080, .852), (.985, .134, .806), (.885, .166, .744), (.785, .171, .672), (.690, .160, .585), (.615, .145, .490), (.572, .135, .395), (.556, .130, .335)], 40)
        M += tubo(c * [1, s, 1], np.interp(np.linspace(0, 1, 40), [0, .12, .45, .75, 1], [.80, .92, 1.06, 1.0, .72]), '#1a1b1d', FUNDIDO, perfil=pf if s > 0 else pf * [1, -1])
        pl = redondea(Polygon([(.640, .520), (.575, .540), (.520, .455), (.522, .345), (.548, .285), (.610, .290), (.648, .380)]), .018)
        M += chapa(pl, s * .118, s * .146, '#1a1b1d', FUNDIDO, bisel=.004)
        M += cilindro((.568, s * .144, .395), (.568, s * .156, .395), .021, '#a9adb1', ALUMINIO, 24, bisel=.003, hueco=.010)
        # subchasis
        M += tubo(curva([(.635, s * .135, .600), (.50, s * .105, .690), (.32, s * .095, .752), (.12, s * .07, .815)], 14), .013, '#1d1e20', FUNDIDO, n=8)
        M += chapa(redondea(Polygon([(.690, .775), (.560, .752), (.430, .752), (.395, .735), (.470, .690), (.600, .600), (.660, .610), (.720, .672)]), .010), s * .122, s * .127, '#141516', PLASTICO, .002)
    M += cilindro((1.158, 0, .790), (1.106, 0, .906), .036, '#1a1b1d', FUNDIDO, 28, bisel=.004)
    # amortiguador y depósito de expansión
    a, b = np.array([.470, 0, .445]), np.array([.545, 0, .690]); M += cilindro(a, b, .020, '#8f9397', ACERO, 18, bisel=.002); t = np.linspace(0, 1, 170); w = t * 7.5 * 2 * np.pi; B = base(b - a); L = np.linalg.norm(b - a)
    M += tubo(a + np.stack([np.cos(w) * .034, np.sin(w) * .034, (.16 + .66 * t) * L], 1) @ B.T, .0055, '#c9a21a', PLASTICO_BRILLO, n=7)
    return M


def motor():
    M = Malla(); G2, G3 = '#26282b', '#34373a'; h = lambda *p, r=.02: redondea(Polygon(p), r)
    M += chapa(h((.560, .470), (.580, .345), (.700, .315), (.960, .315), (1.000, .350), (1.010, .440), (.900, .520), (.660, .540)), -.165, .165, G2, FUNDIDO, bisel=.012)
    M += chapa(h((.600, .360), (.640, .250), (.720, .215), (.900, .222), (.960, .300), (.960, .360)), -.105, .105, G2, FUNDIDO, bisel=.012)
    M += chapa(h((.830, .480), (1.000, .420), (1.090, .640), (.985, .730), (.900, .720)), -.158, .158, G3, FUNDIDO, bisel=.008)
    M += chapa(h((.880, .690), (1.070, .610), (1.090, .650), (.985, .755), (.900, .745)), -.150, .150, '#141517', FUNDIDO, bisel=.010)
    M += chapa(h((.560, .705), (.700, .650), (1.040, .820), (1.050, .900), (.940, .960), (.690, .920), (.560, .845), r=.03), -.088, .088, '#0f1011', PLASTICO, bisel=.01)
    for k in range(5): z = .455 + k * .030; M += caja((.915 + k * .012, 0, z), (.205, .325, .006), G3, FUNDIDO, .001, giro('y', -24))
    # tapas: embrague a la derecha, alternador y piñón a la izquierda
    def tapa(c, r, s, fondo, borde=8, col=G3):
        y0 = s * .160; N = cilindro((c[0], y0, c[1]), (c[0], y0 + s * fondo, c[1]), r, col, FUNDIDO, 40, bisel=.010) + cilindro((c[0], y0 + s * (fondo - .001), c[1]), (c[0], y0 + s * (fondo + .004), c[1]), r * .62, G2, FUNDIDO, 36, bisel=.003)
        for k in range(borde): a = k / borde * 6.283 + .2; N += cilindro((c[0] + np.cos(a) * r * .98, y0, c[1] + np.sin(a) * r * .98), (c[0] + np.cos(a) * r * .98, y0 + s * fondo * .62, c[1] + np.sin(a) * r * .98), .008, col, FUNDIDO, 10, bisel=.002) + tornillo((c[0] + np.cos(a) * r * .98, y0 + s * fondo * .62, c[1] + np.sin(a) * r * .98), (0, s, 0), .0045, .003)
        return N
    M += tapa((.672, .402), .078, -1, .028, 9) + tapa((.845, .385), .052, -1, .018, 6) + tapa((.845, .385), .062, 1, .028, 8) + tapa((.648, .405), .060, 1, .024, 6)
    # radiador y codos de escape
    R = giro('y', 10); M += caja((1.088, 0, .545), (.030, .335, .300), '#0e0f10', (.8, .3, 0), .003, R)
    for k in range(22): M += caja(np.array([1.088, 0, .545]) + R @ np.array([.0158, 0, -.138 + k * .0131]), (.002, .325, .0045), '#34373a', FUNDIDO, 0, R)
    for y in (.116, .040, -.040, -.116):
        c = curva([(1.030, y, .560), (1.066, y, .525), (1.078, y * .95, .430), (1.045, y * .82, .300), (.965, y * .60, .215), (.850, y * .42, .188), (.740, y * .30, .190)], 34); M += tubo(c, .0195, '#8b7a68', (.30, 1, 0), n=14)
    M += tubo(curva([(.770, 0, .190), (.690, 0, .188), (.600, -.030, .192), (.520, -.085, .215), (.455, -.140, .262), (.410, -.176, .312)], 30), np.interp(np.linspace(0, 1, 30), [0, .1, .45, .6, 1], [.040, .055, .055, .030, .028]), '#857a70', (.32, 1, 0), n=20)
    # silencioso
    a, b = np.array([.425, -.180, .300]), np.array([.095, -.222, .478]); u = norm(b - a); L = np.linalg.norm(b - a); lat = norm(np.cross((0, 0, 1), u)); up = np.cross(u, lat)
    def sec(t, k, d=0): p = rect(.112 * k, .086 * k, .030 * k, 6); return a + u * t * L + (p[:, :1] * up + p[:, 1:] * lat)
    M += orienta(seccionada([sec(0, .50), sec(.06, .80), sec(.16, .98), sec(.45, 1.04), sec(.80, 1.0), sec(.93, .94)], 30, 41, '#3b3d40', (.42, .85, 0), cierra=True, tapa=(True, False)), a + u * L * .5)
    M += orienta(seccionada([sec(.925, .945), sec(.945, .97), sec(.985, .93), sec(1.0, .84), sec(.985, .74), sec(.93, .70)], 16, 41, '#121314', PLASTICO, cierra=True), a + u * L * .94) + chapa(Polygon(rect(.078, .06, .02)), -.001, .001, '#0a0a0b', PLASTICO, 0, marco=(a + u * L * .94, up, lat)) + cilindro(a + u * L * .90, a + u * L * .985, .021, '#77797c', ACERO, 24, hueco=.0185, bisel=.001)
    M += chapa(redondea(Polygon([(.06, -.030), (.20, -.036), (.235, 0), (.20, .036), (.06, .030)]), .012), .0405, .0440, '#1a1b1d', FUNDIDO, .0015, marco=(a, u, up))
    # estriberas
    for s in (1, -1):
        M += chapa(redondea(Polygon([(.640, .470), (.590, .480), (.520, .410), (.505, .335), (.545, .315), (.585, .345), (.650, .420)]), .010).difference(unary_union([Point(.555, .385).buffer(.014), Point(.600, .428).buffer(.011)])), s * .150, s * .162, '#1d1e20', FUNDIDO, .002)
        M += cilindro((.545, s * .160, .352), (.545, s * .200, .352), .013, '#26282a', FUNDIDO, 16, bisel=.002) + cilindro((.545, s * .200, .352), (.545, s * .292, .352), .0115, '#9a9da1', ALUMINIO, 14, bisel=.002)
        for k in range(8): y = .206 + k * .0112; M += cilindro((.545, s * y, .352), (.545, s * (y + .004), .352), .0135, '#6f7377', ALUMINIO, 14, bisel=.0008)
        M += chapa(redondea(Polygon([(.560, .465), (.505, .455), (.475, .385), (.500, .372), (.545, .420)]), .008), s * .163, s * .167, '#101112', PLASTICO, .001)
        q = [(.610, s * .172, .392), (.680, s * .176, .372), (.728, s * .188, .356)]; M += tubo(curva(q, 10), .0065, '#2b2d30', FUNDIDO, n=8) + cilindro((.728, s * .182, .356), (.728, s * .222, .356), .0085, '#8d9195', ALUMINIO, 12, bisel=.0015)
    return M



# ------------------------------------------------------------------ ruedas (centradas en su eje)
def llanta(ancho, r_llanta=.2285, radios=6, buje=.050, col='#131416'):
    """Llanta de fundición: aro con garganta, radios de sección variable y buje."""
    a = ancho; rl = r_llanta; M = torno([(rl - .004, a - .010), (rl, a - .006), (rl, a - .002), (rl - .003, a), (rl - .012, a - .001), (rl - .022, a - .008), (rl - .030, a * .62), (rl - .034, 0), (rl - .030, -a * .62), (rl - .022, -a + .008), (rl - .012, -a + .001), (rl - .003, -a), (rl, -a + .002), (rl, -a + .006), (rl - .004, -a + .010)][::-1], 96, col, PINTURA, ang=28)
    M = Malla(M.P[:, ::-1], -M.N[:, ::-1], M.C[:, ::-1], M.M, M.U[:, ::-1])
    M += torno([(rl - .010, a - .012), (rl - .022, a * .55), (rl - .024, 0), (rl - .022, -a * .55), (rl - .010, -a + .012)][::1], 72, col, PLASTICO, ang=60)
    M += torno([(rl - .0025, a + .0004), (rl - .0065, a + .0002)], 96, VERDE, PINTURA, ang=60) + torno([(rl - .0065, -a - .0002), (rl - .0025, -a - .0004)], 96, VERDE, PINTURA, ang=60)
    r0, r1 = buje * .80, rl - .027
    for k in range(radios):
        t = np.linspace(0, 1, 9); w = np.interp(t, [0, .25, .7, 1], [.040, .026, .022, .040]); h = np.interp(t, [0, .3, .75, 1], [.052, .036, .030, min(.050, a * .9)]); S = []
        for i in range(9): p = rect(w[i], h[i], .008, 4); r = r0 + (r1 - r0) * t[i]; S.append(np.stack([np.full(len(p), r), p[:, 1], p[:, 0]], 1))
        R = seccionada(S, 14, 25, col, PINTURA, cierra=True, ang=50); M += orienta(R, (.13, 0, 0)).gira('y', k * 360 / radios)
    M += orienta(torno([(.012, .064), (buje * .78, .064), (buje, .056), (buje, .030), (buje * .86, .020), (buje * .86, -.020), (buje, -.030), (buje, -.056), (buje * .78, -.064), (.012, -.064)], 40, col, PINTURA, ang=30), (0, 0, 0))
    M += tubo([(rl - .030, .012, 0), (rl - .060, .016, .002)], .0032, '#a9adb0', ACERO, n=8)
    return M


def disco(r, ri, y, esp=.005, petalos=10, col='#8d9093', arana=True, agujeros=3, nudo='#1c1d1f'):
    a = np.linspace(0, 2 * np.pi, petalos * 16 + 1)[:-1]; R = r - .0045 * (.5 + .5 * np.cos(petalos * a)) ** 2; Ri = ri + .003 * (.5 + .5 * np.cos(petalos * a)); P = Polygon(np.stack([R * np.cos(a), R * np.sin(a)], 1), [np.stack([Ri * np.cos(a), Ri * np.sin(a)], 1)])
    H = []
    for k in range(petalos * 2):
        for j in range(agujeros): q = (k + (j - (agujeros - 1) / 2) * .30) / (petalos * 2) * 2 * np.pi; rr = ri + .008 + (r - ri - .014) * (j + .5) / agujeros; H.append(Point(rr * np.cos(q), rr * np.sin(q)).buffer(.0036, quad_segs=2))
    M = chapa(P.difference(unary_union(H)), y - esp / 2, y + esp / 2, col, (.24, 1, 0), 0)
    if arana:
        rb = ri + .004; brazos = [affinity.rotate(Polygon([(.040, -.016), (rb, -.010), (rb, .010), (.040, .016)]), k * 360 / petalos, origin=(0, 0)) for k in range(petalos)]; A = unary_union([Point(0, 0).buffer(.062, quad_segs=16), *brazos]).difference(Point(0, 0).buffer(.034, quad_segs=12)); M += chapa(redondea(A, .004), y - .004, y + .004, nudo, FUNDIDO, .001)
        for k in range(petalos): q = k / petalos * 2 * np.pi; c = np.array([rb * np.cos(q), y, rb * np.sin(q)]); M += cilindro(c - [0, .0052, 0], c + [0, .0052, 0], .0075, '#a7abae', ACERO, 12, bisel=.001)
    return M


def cubierta(R, rc, media, rl=.2285, ab=.052):
    """Neumático: corona de radio rc y flanco hasta la llanta. uv = (vuelta, desarrollo transversal)."""
    y = np.linspace(0, media, 15); r = R - (rc - np.sqrt(np.maximum(rc * rc - y * y, 0))); h = r[-1]; fl = curva([(h, media), (h - .010, media + .0012), ((h + rl) / 2 + .002, media - .001), (rl + .006, ab + .010), (rl + .001, ab + .001), (rl - .006, ab - .004)], 9)[1:]
    L = [(a, b) for a, b in zip(r, y)] + [tuple(q) for q in fl]; P = [(a, b) for a, b in L[::-1]] + [(a, -b) for a, b in L[1:]]; p = np.array(P); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    return torno(p, 96, '#1b1b1c', GOMA, ang=60, uv=d / d[-1])


def flanco(cad, r, y, alto, veces=2, col='#8d8f90'):
    """Rótulo en arco sobre el flanco del neumático, en los dos lados."""
    M = Malla(); g = texto(cad, alto, ancho=1.3, espacio=.05)
    for q in poligonos(g):
        q = Polygon(densifica(np.asarray(q.exterior.coords)[:-1], .006), [np.asarray(i.coords)[:-1] for i in q.interiors]); v, f = triangula(anillos(q), dentro=q)
        for s in (1, -1):
            for k in range(veces): a = -s * v[:, 0] / r * -1 + k * 2 * np.pi / veces + np.pi / 2; R = r + v[:, 1]; V = np.stack([-np.cos(a) * R * -1, np.full(len(v), s * y), np.sin(a) * R], 1); m = de_indices(V, f, col, GOMA, 0); M += m if m.N[0, 0, 1] * s > 0 else Malla(m.P[:, ::-1], -m.N[:, ::-1], m.C, m.M, m.U[:, ::-1])
    return M


EJE_D, EJE_T = (1.400, 0, .2912), (0, 0, .3064)
def rueda_del(): return rotulos_del() + llanta(.0515) + disco(.155, .121, .0665) + disco(.155, .121, -.0665)
def rueda_tras():
    M = rotulos_tras() + llanta(.0775, buje=.055) + disco(.110, .080, -.090, petalos=8, agujeros=2, arana=False) + cilindro((0, -.086, 0), (0, -.092, 0), .082, '#1c1d1f', FUNDIDO, 40, bisel=.001) + cilindro((0, .058, 0), (0, .096, 0), .060, '#1c1d1f', FUNDIDO, 40, bisel=.004)
    n = 43; a = np.arange(n * 6) / (n * 6) * 2 * np.pi; r = np.tile([.1035, .1045, .1090, .1118, .1090, .1045], n); C = Polygon(np.stack([r * np.cos(a), r * np.sin(a)], 1)); vent = [affinity.rotate(redondea(Polygon([(.066, -.014), (.092, -.022), (.092, .022), (.066, .014)]), .005), k * 60, origin=(0, 0)) for k in range(6)]
    M += chapa(C.difference(unary_union(vent)).difference(Point(0, 0).buffer(.034)), .1005, .1075, '#2a2c2e', (.4, .9, 0), .0010)
    for k in range(6): q = np.radians(k * 60 + 30); M += tornillo((np.cos(q) * .052, .1075, np.sin(q) * .052), (0, 1, 0), .0065, .006)
    return M
def rotulos_del(): return flanco('TANDAS SC   120/70 ZR17', .2445, .0602, .0085)
def rotulos_tras(): return flanco('TANDAS SC   180/55 ZR17', .2420, .0897, .0100)
def goma_del(): return cubierta(.300, .062, .0585, ab=.0500)
def goma_tras(): return cubierta(.315, .092, .0880, ab=.0760)


# ------------------------------------------------------------------ dirección y horquilla
E = np.radians(23.5); EJE = np.array([-np.sin(E), 0, np.cos(E)]); FRENTE = np.array([np.cos(E), 0, np.sin(E)]); LADO = np.array([0, 1.0, 0]); O_D = np.array(EJE_D)
barra = lambda d, y=0.0, f=0.0: O_D + EJE * d + LADO * y + FRENTE * f      # punto a distancia d del eje a lo largo de la botella
YB = .103


def botella():
    """Parte no suspendida: barras interiores, pies, pinzas y guardabarros."""
    M = Malla()
    for s in (1, -1):
        M += cilindro(barra(.060, s * YB), barra(.330, s * YB), .0205, '#c4c7ca', CROMO, 28)
        pie = redondea(Polygon([(-.030, -.034), (.034, -.034), (.040, .010), (.030, .125), (-.027, .125), (-.070, .100), (-.092, .060), (-.060, .030), (-.036, .010)]), .010).difference(Point(0, 0).buffer(.014))
        M += chapa(pie, s * (YB - .020), s * (YB + .020), '#1c1d1f', FUNDIDO, .005, marco=(O_D, FRENTE, EJE)) + cilindro(barra(.10, s * YB), barra(.150, s * YB), .0275, '#1c1d1f', FUNDIDO, 28, bisel=.004)
        M += cilindro(barra(0, s * (YB - .032)), barra(0, s * (YB + .028)), .0125, '#8d9195', ACERO, 24, bisel=.002, hueco=.008)
        for q in (-.022, .022): M += tornillo(barra(-.030, s * YB + q * .5, -.012), -EJE, .0045, .004)
        # pinza radial de cuatro pistones: dos medias carcasas abrazando el disco
        a0, a1 = 118, 178; an = np.radians(np.linspace(a0, a1, 14)); arco = lambda r, k=1: [(r * np.cos(t), r * np.sin(t)) for t in an[::k]]
        cu = redondea(Polygon(arco(.176) + arco(.112, -1)), .012); pu = redondea(Polygon(arco(.180) + arco(.160, -1)), .006); yd = .0665
        for y0, y1 in ((.0045, .034), (-.0045, -.024)): M += chapa(cu, s * (yd + y0), s * (yd + y1), '#b08a3a', (.42, .85, 0), .006, marco=(O_D, (1, 0, 0), (0, 0, 1)))
        M += chapa(pu, s * (yd - .022), s * (yd + .032), '#b08a3a', (.42, .85, 0), .004, marco=(O_D, (1, 0, 0), (0, 0, 1)))
        for t in (133, 163): c = O_D + np.array([np.cos(np.radians(t)) * .143, 0, np.sin(np.radians(t)) * .143]); M += cilindro(c + LADO * s * (yd + .033), c + LADO * s * (yd + .0365), .0165, '#8e7030', (.4, .85, 0), 24, bisel=.0015) + cilindro(c + LADO * s * (yd + .0365), c + LADO * s * (yd + .0368), .008, '#2a2620', FUNDIDO, 6)
        # latiguillo
        M += tubo(curva([O_D + [np.cos(np.radians(118)) * .172, s * .078, np.sin(np.radians(118)) * .172], barra(.24, s * .072, -.055), barra(.36, s * .060, -.050), barra(.44, s * .045, -.040)], 18), .0042, '#1a1a1b', GOMA, n=7)
    M += cilindro(barra(0, -.10), barra(0, .10), .011, '#8d9195', ACERO, 16)
    # guardabarros
    ang = np.radians(np.linspace(46, 168, 13)); S = []
    for t in ang:
        g = np.degrees(t); w = np.interp(g, [46, 56, 80, 112, 135, 168], [.020, .046, .064, .067, .066, .058]); cae = np.interp(g, [46, 70, 92, 112, 126, 140, 168], [.004, .016, .030, .074, .050, .030, .022]); r0 = .3215 + np.interp(g, [46, 60, 150, 168], [.004, 0, 0, .004])
        q = [(0, 0), (.45, -.0035), (.78, -.012), (1.0, -.030 - cae * .15), (1.10, -.030 - cae * .62), (1.13, -.030 - cae)]; q = [(-a, b) for a, b in q[:0:-1]] + q
        S.append([O_D + np.array([np.cos(t) * (r0 + b), a * w, np.sin(t) * (r0 + b)]) for a, b in q])
    F = orienta(seccionada(S, 60, 45, VERDE, PINTURA, ang=60), O_D)
    F = corta(F, lambda P: .062 + .02 * np.sin((P[:, 0] - 1.2) * 6) - np.abs(P[:, 1]) - .3 * np.maximum(0, .56 - P[:, 2]) * 0, VERDE); F = corta(F, lambda P: .5725 - .22 * (P[:, 0] - 1.40) - P[:, 2] - .0, NEGRO, PLASTICO_BRILLO)
    return M + F


def direccion():
    """Tijas, botellas exteriores, semimanillares, bombas, manetas y mandos."""
    M = Malla(); ar = (barra(.660), LADO, FRENTE); sup = .640
    for s in (1, -1):
        M += cilindro(barra(.245, s * YB), barra(.262, s * YB), .0285, '#0f1011', GOMA, 28, bisel=.003) + cilindro(barra(.262, s * YB), barra(.655, s * YB), .0268, '#2b2d30', (.36, .85, 0), 32, bisel=.001)
        M += cilindro(barra(.655, s * YB), barra(.667, s * YB), .0262, '#17181a', FUNDIDO, 32, bisel=.002) + cilindro(barra(.667, s * YB), barra(.673, s * YB), .017, '#2456a8' if s > 0 else '#b3872b', (.35, .9, 0), 6, bisel=.001) + cilindro(barra(.673, s * YB), barra(.678, s * YB), .007, '#c9ccd0', ACERO, 16, bisel=.0008)
    # tija superior e inferior
    L = [Point(s * YB, 0).buffer(.0365, quad_segs=12) for s in (1, -1)]; cen = Point(0, -.027).buffer(.034, quad_segs=12)
    T = unary_union([*L, cen, Polygon([(-YB, .030), (-.045, .012), (0, .020), (.045, .012), (YB, .030), (YB, -.033), (.05, -.052), (0, -.058), (-.05, -.052), (-YB, -.033)])]); T = redondea(T, .006); al = [Polygon([(s * .034, -.004), (s * .066, -.004), (s * .066, -.030), (s * .040, -.036)]).buffer(-.003).buffer(.003) for s in (1, -1)]
    M += chapa(T.difference(unary_union([Point(s * YB, 0).buffer(.0269, quad_segs=10) for s in (1, -1)])), .608, .634, '#1f2123', FUNDIDO, .0035, marco=(O_D, LADO, FRENTE))
    for q in al: M += chapa(q, .6335, .6342, '#0a0a0b', PLASTICO, 0, marco=(O_D, LADO, FRENTE))
    M += chapa(T, .430, .462, '#1b1c1e', FUNDIDO, .004, marco=(O_D, LADO, FRENTE))
    M += cilindro(barra(.634, 0, -.027), barra(.644, 0, -.027), .0195, '#8d9195', ACERO, 6, bisel=.002) + cilindro(barra(.644, 0, -.027), barra(.652, 0, -.027), .0135, '#5b5f63', ACERO, 24, bisel=.002, hueco=.009)
    M += cilindro(barra(.60, 0, .034), barra(.650, 0, .034), .0215, '#101112', PLASTICO, 28, bisel=.003) + cilindro(barra(.650, 0, .034), barra(.6512, 0, .034), .013, '#a9adb1', ACERO, 24) + caja(barra(.6516, 0, .034), (.0035, .013, .001), '#111111', PLASTICO, 0, np.stack([FRENTE, LADO, EJE], 1))
    for s in (1, -1): M += tornillo(barra(.621, s * YB + s * .000, -.0365), -FRENTE, .005, .005) + tornillo(barra(.614, s * YB, -.0365), -FRENTE, .005, .005)
    for s in (1, -1):
        # semimanillar
        M += cilindro(barra(.570, s * YB), barra(.604, s * YB), .0372, '#1a1b1d', FUNDIDO, 32, bisel=.004, hueco=.0268); p0, p1 = PUNO(s, .118), PUNO(s, .388); u = norm(p1 - p0)
        M += cilindro(p0, p1, .0111, '#1f2123', FUNDIDO, 18) + tornillo(barra(.587, s * (YB + .030), -.026), (0, -s, 0), .005, .004)
        # contrapeso, piña y depósito
        M += cilindro(p1 - u * .001, p1 + u * .034, .0150, '#1c1d1f', FUNDIDO, 24, bisel=.004); c = PUNO(s, .232); B = np.stack([norm(np.cross(u, (0, 0, 1))) * s, u * s, np.cross(u * s, norm(np.cross(u, (0, 0, 1))) * s) * -1], 1)
        B = triedro(s)
        M += caja(c, (.036, .046, .044), '#121314', PLASTICO, .006, B, .006)
        if s > 0:
            for (a, b, col, r) in ((-.0185, .010, '#d9dbdd', .0045), (-.0185, -.010, '#1d1e20', .0055)): M += caja(c + B @ np.array([a, b * .9, .008]), (.004, .012, .010), col, PLASTICO, .001, B)
            M += caja(c + B @ np.array([-.0190, .000, -.010]), (.005, .024, .009), '#c9302c', PLASTICO, .001, B)
        else: M += caja(c + B @ np.array([-.0190, .004, .010]), (.006, .020, .013), '#d32f2a', PLASTICO, .0015, B) + cilindro(c + B @ np.array([-.018, .004, -.010]), c + B @ np.array([-.0225, .004, -.010]), .0065, '#1d1e20', PLASTICO, 16, bisel=.001)
        # soporte de maneta y bomba
        m = PUNO(s, .195) + B[:, 0] * .030; M += caja(PUNO(s, .195) + B[:, 0] * .012, (.050, .026, .024), '#17181a', FUNDIDO, .004, B, .005)
        if s < 0:
            M += cilindro(m + B @ np.array([0, .006, 0]), m + B @ np.array([.0, -.074, .006]), .0125, '#17181a', FUNDIDO, 20, bisel=.003); q = m + B @ np.array([.030, -.030, .052]); M += cilindro(q, q + [0, 0, .040], .0215, '#c9c3a6', (.35, 0, .4), 28, bisel=.003) + cilindro(q + [0, 0, .038], q + [0, 0, .048], .0235, '#141516', PLASTICO, 28, bisel=.003) + tubo(curva([q + [0, 0, 0], q + [-.004, .010, -.025], m + B @ np.array([.004, -.020, .010])], 8), .0055, '#131314', GOMA, n=8) + tubo([q + [-.01, 0, .010], m + B @ np.array([.0, -.02, .014])], .004, '#232527', FUNDIDO, n=6)
            M += tubo(curva([m + B @ np.array([.0, -.074, .006]), m + B @ np.array([.010, -.105, -.010]), barra(.55, -.06, .045), barra(.44, 0, .040)], 22), .0045, '#19191a', GOMA, n=7)
        else: M += tubo(curva([m + B @ np.array([.012, -.004, 0]), m + B @ np.array([.030, -.050, .012]), barra(.60, .060, .075), barra(.50, .070, .060)], 22), .0040, '#141415', GOMA, n=7)
    return M


def PUNO(s, y):
    """Punto del eje del semimanillar a distancia lateral y del plano medio."""
    a, b = np.array([1.128, .125, .8760]), np.array([1.032, .345, .8560]); return (a + (b - a) * (y - .125) / .220) * [1, s, 1]


def triedro(s):
    """Triedro del puño: columnas delante, hacia fuera y arriba."""
    u = norm(PUNO(s, .345) - PUNO(s, .125)); f = norm(np.cross(u, (0, 0, 1)) * s); f = f if f[0] > 0 else -f; w = np.cross(f, u); return np.stack([f, u, w if w[2] > 0 else -w], 1)


def puno(s):
    u = triedro(s)[:, 1]; a, b = PUNO(s, .262), PUNO(s, .385); M = cilindro(a, b, .0162, '#151516', GOMA, 26, bisel=.002) + cilindro(a - u * .003, a + u * .002, .0225, '#151516', GOMA, 28, bisel=.001)
    for k in range(17): c = a + (b - a) * (k + .8) / 18; M += cilindro(c - u * .0013, c + u * .0013, .0170, '#101011', GOMA, 26, bisel=.0006)
    return M


def maneta(s):
    B = triedro(s); o = PUNO(s, .195) + B[:, 0] * .034; f = lambda x, y: (x, y)
    # dibujo en el plano del manillar: eje horizontal hacia fuera, vertical hacia delante
    P = contorno(('c', (-.014, .008), (.010, .022), (.040, .026), (.085, .020), (.130, .017), (.165, .021), (.178, .026)), ('c', (.186, .022), (.186, .012), (.178, .009)), ('c', (.165, .007), (.130, .003), (.085, .005), (.040, .010), (.010, -.006), (-.012, -.006)), paso=.004)
    M = chapa(P, -.0055, .0055, '#a4a8ac', (.35, .95, 0), .0026, marco=(o, B[:, 1], B[:, 0])); M += cilindro(o - B[:, 2] * .010, o + B[:, 2] * .010, .0065, '#1d1e20', FUNDIDO, 16, bisel=.001) + cilindro(o + B @ np.array([.020, .018, -.007]), o + B @ np.array([.020, .018, .009]), .0075, '#26282a', FUNDIDO, 16, bisel=.001)
    return M


# ------------------------------------------------------------------ basculante, cadena y cuadro
def basculante():
    M = Malla(); C = '#1d1e20'
    P = contorno(('c', (.604, .430), (.50, .440), (.38, .428), (.24, .398), (.10, .366), (0, .350), (-.045, .340)), ('l', (-.062, .325), (-.062, .288), (-.045, .272)), ('c', (0, .264), (.10, .272), (.24, .302), (.38, .334), (.50, .350), (.604, .360)))
    P = P.difference(unary_union([redondea(Polygon([(.42, .408), (.26, .380), (.24, .332), (.40, .354)]), .010), redondea(Polygon([(.205, .366), (.095, .345), (.085, .300), (.190, .318)]), .010)]))
    for s in (1, -1):
        y0, y1 = (.119, .150) if s > 0 else (-.112, -.146); M += chapa(P, y0, y1, C, FUNDIDO, .005); L = contorno(('c', (.56, .428), (.38, .4245), (.24, .394), (.10, .362), (-.03, .338)), ('l', (-.05, .300), (.02, .272), (.24, .306), (.40, .342), (.56, .362))); M += chapa(L, y0 + s * .006, y1 - s * .006, '#232527', FUNDIDO, .001)
        ej = np.array([0, y1, EJE_T[2]]); M += caja(ej + [-.012, s * .002, 0], (.074, .010, .044), '#8b8f93', ALUMINIO, .002, None, .006) + cilindro(ej + [0, s * .006, 0], ej + [0, s * .020, 0], .0165, '#7e8286', ACERO, 6, bisel=.0015) + tornillo(ej + [-.055, s * .004, 0], (-1, 0, 0), .005, .012)
        M += cilindro((.568, s * .088, .395), (.568, s * .118, .395), .034, C, FUNDIDO, 28, bisel=.004)
    M += chapa(redondea(Polygon([(.600, .425), (.440, .425), (.400, .400), (.420, .362), (.600, .365)]), .012), -.115, .121, C, FUNDIDO, .006)
    # guardabarros trasero
    S = []
    for g in np.linspace(38, 128, 9):
        t = np.radians(g); r = .338 + .004 * np.cos(np.radians(g - 80) * 3); w = np.interp(g, [38, 60, 110, 128], [.080, .092, .086, .050]); q = [(-1.02, -.055), (-1.0, -.030), (-.72, -.010), (0, 0), (.72, -.010), (1.0, -.030), (1.02, -.055)]; S.append([(np.cos(t) * (r + b), a * w, EJE_T[2] + np.sin(t) * (r + b)) for a, b in q])
    M += orienta(seccionada(S, 30, 31, '#131415', PLASTICO, ang=60), EJE_T)
    for s in (1, -1): M += tubo(curva([(.255, s * .118, .392), (.262, s * .104, .440), (.248, s * .088, .528)], 8), .006, '#131415', PLASTICO, n=8)
    # pinza trasera y protector de cadena
    c = np.array([-.018, -.090, .3064 + .098]); M += caja(c + [.05, -.004, -.012], (.082, .046, .050), '#202224', FUNDIDO, .007, giro('y', 24), .010) + caja((.105, -.104, .345), (.110, .014, .030), '#202224', FUNDIDO, .003, giro('y', -14))
    M += chapa(contorno(('c', (.52, .462), (.38, .462), (.22, .450), (.10, .440)), ('l', (.09, .428), (.22, .436)), ('c', (.38, .448), (.52, .449))), .094, .116, '#121314', PLASTICO, .001)
    return M


def cadena():
    a, ra, b, rb = np.array([.640, .402]), .0382, np.array([0, .3064]), .1087; d = b - a; L = np.linalg.norm(d); f = np.arctan2(d[1], d[0]); g = np.arcsin((rb - ra) / L); ar = []
    n = lambda t: np.array([np.cos(t), np.sin(t)])
    corona = [b + rb * n(t) for t in np.linspace(f - np.pi / 2 - g, f + np.pi / 2 + g, 28)]; pinon = [a + ra * n(t) for t in np.linspace(f + np.pi / 2 + g, f + 1.5 * np.pi - g, 14)]
    q = np.array(corona + pinon); q = np.vstack([q, q[:1]]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; paso = .015875 / 2; N = int(round(s[-1] / paso / 2)) * 2; u = np.linspace(0, s[-1], N + 1)[:-1]; C = np.stack([np.interp(u, s, q[:, k]) for k in (0, 1)], 1); M = Malla(); T = norm(np.roll(C, -1, 0) - C)
    for i in range(N):
        c = (C[i] + C[(i + 1) % N]) / 2; w = (.0165, .0118) if i % 2 else (.0122, .0104); R = base((0, 1, 0), (T[i][0], 0, T[i][1])); M += caja((c[0], .104, c[1]), (paso * 1.02, w[0], w[1]), '#6b6a63' if i % 2 else '#3a3a38', (.38, .9, 0), .0, np.stack([(T[i][0], 0, T[i][1]), (0, 1, 0), (-T[i][1], 0, T[i][0])], 1))
    return M


N_P = norm((-.80, 0, .60)); ARR_P = norm(np.array([0, 0, 1.0]) - N_P * N_P[2]); C_P = np.array([1.236, 0, .972])
def cuadro():
    """Instrumentación TFT y soportes de la cúpula."""
    mar = (C_P, (0, -1, 0), ARR_P); T = redondea(Polygon([(-.082, -.040), (-.072, .046), (-.030, .054), (.030, .054), (.072, .046), (.082, -.040), (.040, -.052), (-.040, -.052)]), .010); v = redondea(box(-.0585, -.034, .0585, .038), .004)
    M = chapa(T, .030, .002, '#121314', PLASTICO, .004, marco=mar) + chapa(T.difference(v), .002, -.0035, '#17181a', PLASTICO, .0015, marco=mar)   # el espesor va hacia -N_P
    if (M.N.mean(1) @ N_P)[np.argmax(M.P.mean(1) @ N_P)] < 0: raise SystemExit('cuadro del revés')
    for s in (1, -1):
        for k in range(2): c = C_P + N_P * .0035 + np.array([0, s * .0695, 0]) + ARR_P * (-.012 + k * .022); M += cilindro(c, c + N_P * .003, .0055, '#26282b', PLASTICO, 14, bisel=.001)
        M += tubo(curva([(1.250, s * .060, .930), (1.30, s * .080, .915), (1.345, s * .088, .890), (1.30, s * .070, .840), (1.17, s * .040, .835)], 16), .006, '#141516', FUNDIDO, n=8)
        # paños interiores
        ex = [CASCO.sobre(x, z, -.008, s)[0] for x, z in ((1.092, .978), (1.16, .966), (1.24, .947), (1.30, .930), (1.36, .912), (1.395, .898))]; en = [(1.105, s * .118, .892), (1.17, s * .096, .912), (1.25, s * .086, .918), (1.30, s * .060, .905), (1.36, s * .030, .888), (1.395, s * .006, .874)]; me = [(np.array(a) * .5 + np.array(b) * .5) - [0, 0, .010] for a, b in zip(ex, en)]
        P = seccionada([[a, m, b] for a, m, b in zip(ex, me, en)], 18, 8, '#131415', PLASTICO); M += P if (P.N[:, :, 2]).mean() > 0 else Malla(P.P[:, ::-1], -P.N[:, ::-1], P.C, P.M, P.U)
        for x, z in ((1.12, .981), (1.21, .961), (1.31, .936)): p, n = CASCO.sobre(x, z, .003, s); M += tornillo(p, n, .0048, .0022, '#2a2c2f')
    # conducto de admisión dinámica: arranca justo del borde del hueco de la careta
    bz = [(CASCO.punta(.808) - .004, .808), (1.523, .808), (1.5150, .808), (1.5130, .810), (1.5040, .824), (1.4960, .838), (1.4900, .852), (1.4850, .866), (1.4870, .868), (1.494, .868), (CASCO.punta(.868) - .010, .866)]
    lado = [CASCO.sobre(float(x), z, -.0080, 1)[0] for x, z in bz]; boca = np.array([p * [1, 0 if k in (0, 10) else 1, 1] for k, p in enumerate(lado)] + [p * [1, -1, 1] for p in lado[9:0:-1]]); an = np.arctan2(boca[:, 2] - .838, boca[:, 1] * .45)
    dentro = lambda x, w, h, z: np.stack([np.full(len(an), x), np.sign(np.cos(an)) * w * np.abs(np.cos(an)) ** .45, z + np.sign(np.sin(an)) * h * np.abs(np.sin(an)) ** .45], 1)
    M += seccionada([boca, dentro(1.462, .058, .025, .838), dentro(1.38, .050, .023, .836), dentro(1.26, .044, .022, .832)], 14, 41, '#0c0d0e', PLASTICO, cierra=True, tenso=True) + chapa(Polygon(rect(.092, .048, .01)), -.001, .001, '#030303', PLASTICO, 0, marco=((1.262, 0, .832), (0, 1, 0), (0, 0, 1)))
    for k in range(4): M += caja((1.468, -.033 + k * .022, .838), (.004, .0025, .052), '#1d1f21', PLASTICO, 0)
    M += caja((1.468, 0, .838), (.004, .116, .0025), '#1d1f21', PLASTICO, 0)
    return M


def pantalla():
    v = np.array([(-.0575, -.033), (.0575, -.033), (.0575, .037), (-.0575, .037)]); P = C_P + N_P * .0008 + v[:, :1] * np.array([0, -1.0, 0]) + v[:, 1:] * ARR_P
    return de_indices(P, np.array([[0, 1, 2, 3]]), '#000000', PLASTICO, 0, U=np.array([(0, 0), (1, 0), (1, 1), (0, 1)], float))


def luces():
    """Tiras led y lentes encendidas (material emisivo)."""
    M = Malla()
    for s in (1, -1):
        for x, z in ((1.448, .8110), (1.405, .8185)): p, n = CASCO.sobre(x, z, -.012, s); f = norm(n * [1, .35, 1] + np.array([1.2, 0, 0])); M += cilindro(p + f * .0055, p + f * .0060, .0058, '#eef5ff', PLASTICO, 18)
        c = [CASCO.sobre(x, z, -.009, s)[0] for x, z in ((1.492, .7920), (1.44, .7985), (1.39, .8095), (1.350, .8255))]; M += tubo(curva(c, 14), .0019, '#eef5ff', PLASTICO, n=6)
    return M


def piloto_led():
    M = Malla()
    for s in (1, -1): M += tubo(curva([(-.2725, s * .008, .946), (-.264, s * .024, .9465), (-.225, s * .0475, .9395), (-.17, s * .0635, .9330)], 16), .0040, '#ff1a10', PLASTICO, n=6)
    return M


if __name__ == '__main__':
    sal, *solo = sys.argv[1:]; N = []; sin_ao = 'sinao' in solo; solo = [q for q in solo if q != 'sinao']
    def pon(nombre, f, **k):
        if not solo or nombre in solo: m = f(); N.append(dict(nombre=nombre, malla=m, **k))
    for n, f in dict(carenado=carenado, deposito=deposito, colin=colin, chasis=chasis, motor=motor, cuadro=cuadro).items(): pon(n, f)
    pon('luces', luces, grupo='luz'); pon('pilotoLed', piloto_led, grupo='luz')
    pon('direccion', direccion, padre='giro'); pon('punoIzq', lambda: puno(1), padre='giro'); pon('punoDer', lambda: puno(-1), padre='giro', pivote=tuple(PUNO(-1, .3))); mz = lambda s: tuple(PUNO(s, .195) + triedro(s)[:, 0] * .034); pon('manetaIzq', lambda: maneta(1), padre='giro', pivote=mz(1)); pon('manetaDer', lambda: maneta(-1), padre='giro', pivote=mz(-1))
    pon('botella', botella, padre='desliza'); pon('basculante', basculante, padre='brazo'); pon('cadena', cadena, padre='brazo')
    pon('ruedaDel', lambda: rueda_del().mueve(*EJE_D), pivote=EJE_D, padre='desliza'); pon('gomaDel', lambda: goma_del().mueve(*EJE_D), pivote=EJE_D, uv=1.0, grupo='goma', padre='desliza'); pon('ruedaTras', lambda: rueda_tras().mueve(*EJE_T), pivote=EJE_T, padre='brazo'); pon('gomaTras', lambda: goma_tras().mueve(*EJE_T), pivote=EJE_T, uv=1.0, grupo='goma', padre='brazo')
    pon('pantalla', pantalla, uv=1.0, grupo='pantalla'); pon('cristales', cristales, grupo='cristal')
    if not sin_ao:
        giran = {'ruedaDel': ['ruedaDel', 'gomaDel'], 'gomaDel': ['ruedaDel', 'gomaDel'], 'ruedaTras': ['ruedaTras', 'gomaTras'], 'gomaTras': ['ruedaTras', 'gomaTras']}; no = ('cristales', 'pantalla', 'luces', 'pilotoLed')
        for d in N:
            if d['nombre'] in no: continue
            est = [e['malla'] for e in N if (e['nombre'] in giran[d['nombre']] if d['nombre'] in giran else e['nombre'] not in no)]
            d['ao'] = oclusion(d['malla'], est, alcance=.12 if d['nombre'] in giran else .38)
    grados = lambda a: float(np.degrees(a)); meta = dict(ejeDel=list(EJE_D), ejeTras=list(EJE_T), ejeDir=EJE.tolist(), pivDir=[1.501 - .4348 * .80, 0, .80], pivBasc=[.568, 0, .395], punos=[[PUNO(s, .322).tolist(), triedro(s).T.tolist()] for s in (1, -1)], pantalla=[C_P.tolist(), N_P.tolist()])
    for d in N: print(f"{d['nombre']:12s} {len(d['malla']):6d}")
    print(empaqueta(sal, N, meta), f'{time.time() - t0:.1f} s')
