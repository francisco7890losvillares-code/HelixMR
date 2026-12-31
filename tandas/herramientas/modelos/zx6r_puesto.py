"""Puesto de conducción de la ZX-6R: tijas, semimanillares, bombas, manetas, mandos, cuadro y paños interiores."""
from zx6r_mecanica import *


def PUNO(s, y):
    """Punto del eje del semimanillar a distancia lateral y del plano medio."""
    a, b = np.array([1.128, .125, .8760]), np.array([1.032, .345, .8560]); return (a + (b - a) * (y - .125) / .220) * [1, s, 1]


def triedro(s):
    """Triedro del puño: columnas delante, hacia fuera y arriba."""
    u = norm(PUNO(s, .345) - PUNO(s, .125)); f = norm(np.cross(u, (0, 0, 1)) * s); f = f if f[0] > 0 else -f; w = np.cross(f, u); return np.stack([f, u, w if w[2] > 0 else -w], 1)


def direccion(tubo_h='#2e3135', ds=0, llave=True):
    """Todo lo que gira con el manillar menos puños y manetas. ds = cuánto suben o bajan los semimanillares por la botella."""
    M = Malla(); C, S = '#1d1f22', (.40, .75, 0, FUNDICION)
    for s in (1, -1):
        M += cilindro(barra(.243, s * YB), barra(.262, s * YB), .0290, '#0f1011', GOMA, 32, bisel=.003) + cilindro(barra(.262, s * YB), barra(.655, s * YB), .0268, tubo_h, (.34, .85, 0, LISO), 40, bisel=.001) + cilindro(barra(.270, s * YB), barra(.284, s * YB), .0282, GRAFITO, ANODIZADO, 32, bisel=.002)
        M += cilindro(barra(.655, s * YB), barra(.667, s * YB), .0262, '#17181a', ANODIZADO, 36, bisel=.002) + cilindro(barra(.667, s * YB), barra(.6735, s * YB), .0175, '#2659b8' if s > 0 else ORO, ANODIZADO, 6, bisel=.0012) + cilindro(barra(.6735, s * YB), barra(.6790, s * YB), .0072, '#c9ccd0', INOX, 18, bisel=.0008) + caja(barra(.6791, s * YB), (.0100, .0016, .0004), '#101112', PLASTICO_LISO, 0, np.stack([FRENTE, LADO, EJE], 1))
        for k in range(3): M += cilindro(barra(.642 + k * .004, s * YB), barra(.6426 + k * .004, s * YB), .02695, '#c8ccd0', LISO and PINTURA or PINTURA, 40)
    # tija superior con rebajes mecanizados
    mar = (O_D, LADO, FRENTE); L = [Point(s * YB, 0).buffer(.0365, quad_segs=14) for s in (1, -1)]; cen = Point(0, -.027).buffer(.034, quad_segs=14)
    T = redondea(unary_union([*L, cen, Polygon([(-YB, .030), (-.045, .012), (0, .020), (.045, .012), (YB, .030), (YB, -.033), (.05, -.052), (0, -.058), (-.05, -.052), (-YB, -.033)])]), .006); al = unary_union([redondea(Polygon([(s * .030, .002), (s * .070, .004), (s * .066, -.028), (s * .040, -.036)]), .004) for s in (1, -1)])
    M += chapa(T.difference(unary_union([Point(s * YB, 0).buffer(.0269, quad_segs=12) for s in (1, -1)])).difference(al), .606, .634, C, S, .0032, marco=mar) + chapa(al.buffer(.001), .606, .622, '#111214', S, 0, marco=mar)
    M += chapa(T.buffer(-.0036).difference(T.buffer(-.0052)).difference(unary_union([Point(s * YB, 0).buffer(.031) for s in (1, -1)])), .6338, .6342, '#7f858a', INOX, 0, marco=mar)
    M += chapa(T, .430, .464, '#1b1c1e', FUNDIDO, .004, marco=mar)
    M += cilindro(barra(.634, 0, -.027), barra(.6445, 0, -.027), .0200, '#a4a8ac', INOX, 6, bisel=.002) + cilindro(barra(.6445, 0, -.027), barra(.6530, 0, -.027), .0140, '#5b5f63', INOX, 28, bisel=.002, hueco=.0095)
    # contacto y llave
    if llave:
        k = barra(.60, 0, .036); M += cilindro(k, k + EJE * .050, .0220, '#101112', PLASTICO, 32, bisel=.003) + cilindro(k + EJE * .050, k + EJE * .0515, .0140, '#a9adb1', INOX, 28) + caja(k + EJE * .064, (.0026, .0100, .026), '#c2c6c9', ACERO, .0006, np.stack([FRENTE, LADO, EJE], 1)) + caja(k + EJE * .086, (.0070, .0230, .026), '#141517', PLASTICO, .0024, np.stack([FRENTE, LADO, EJE], 1), .004)
        M += tubo(curva([k + EJE * .096, k + EJE * .098 - FRENTE * .010 + LADO * .006, k + EJE * .076 - FRENTE * .022 + LADO * .012, k + EJE * .052 - FRENTE * .026 + LADO * .013], 12), .0014, '#9a9ea2', ACERO, n=6)
        M += chapa(redondea(box(-.006, -.017, .006, .017), .003), -.0012, .0012, ACENTO, TELA, 0, marco=(k + EJE * .038 - FRENTE * .026 + LADO * .013, LADO, EJE))
    # amortiguador de dirección, por delante de la tija
    a, b = barra(.600, .075, .066), barra(.600, -.082, .066); u = norm(b - a); M += cilindro(a, a + u * .092, .0115, ORO, ANODIZADO, 28, bisel=.0015) + cilindro(a + u * .092, b, .0045, '#c9ccd0', CROMO, 14) + cilindro(a - u * .010, a, .0085, '#17181a', ANODIZADO, 20, bisel=.001) + cilindro(a + u * .090, a + u * .097, .0122, '#17181a', ANODIZADO, 24, bisel=.001)
    for p in (a + u * .010, b): M += chapa(redondea(Polygon([(-.012, -.010), (.012, -.010), (.012, .040), (-.012, .040)]), .005), -.004, .004, '#1d1f22', ANODIZADO, .001, marco=(p - EJE * .012 - FRENTE * .030, LADO, FRENTE)) + tornillo(p + EJE * .012, EJE, .0055, .005)
    for s in (1, -1):
        for d in (.621, .612): M += tornillo(barra(d, s * YB, -.0365), -FRENTE, .0048, .005)
        # semimanillar: abrazadera, barra y tornillos
        M += cilindro(barra(.566 + ds, s * YB), barra(.603 + ds, s * YB), .0375, C, S, 36, bisel=.004, hueco=.0268); p0, p1 = PUNO(s, .118), PUNO(s, .388); u = norm(p1 - p0); M += cilindro(p0, p1, .0111, '#1f2123', ANODIZADO, 20) + viga([barra(.585 + ds, s * YB, -.018), PUNO(s, .128), PUNO(s, .150)], (.036, .034, .028), (.034, .030, .026), C, S, n=10)
        for d in (.577 + ds, .592 + ds): M += tornillo(barra(d, s * (YB + .024), -.030), norm(np.array([-.3, s * .5, 0]) - FRENTE * .8), .0048, .005)
        # contrapeso
        M += cilindro(p1 - u * .001, p1 + u * .004, .0170, '#17181a', ANODIZADO, 28, bisel=.001) + cilindro(p1 + u * .004, p1 + u * .034, .0158, ACENTO, ANODIZADO, 28, r2=.0140, bisel=.003) + cilindro(p1 + u * .034, p1 + u * .0345, .0058, '#0c0c0d', PLASTICO_LISO, 6)
        M += pina(s) + bomba(s)
    return M


def pina(s):
    """Piña de mandos: carcasa en dos mitades, botones y rótulos."""
    M = Malla(); B = triedro(s); c = PUNO(s, .230); mz = lambda f, u, w: c + B @ np.array([f, u, w]); caja_ = lambda f, u, w, t, col, mat=PLASTICO, b=.0012, r=.0: caja(mz(f, u, w), t, col, mat, b, B, r)
    M += viga([mz(0, -.027, 0), mz(0, -.022, 0), mz(0, .022, 0), mz(0, .027, 0)], (.036, .044, .044, .036), (.034, .041, .041, .034), '#131416', PLASTICO, seccion=rect(2, 2, .55, 5), n=12) + caja_(0, 0, 0, (.0420, .0500, .0010), '#070708', PLASTICO_LISO, 0)
    for u in (-.016, .016): M += tornillo(mz(.003, u, .0215), B[:, 2], .0026, .0012, '#1f2124', PLASTICO_LISO)
    M += caja_(-.013, 0, .0165, (.020, .040, .018), '#17181b', PLASTICO, .003, .003)
    if s > 0:   # izquierda: selector de la electrónica, luces, intermitentes y claxon
        M += caja_(-.0235, .000, .0205, (.004, .013, .013), '#25282c', PLASTICO_LISO, .0015, .002) + caja_(-.0262, .000, .0245, (.0012, .0040, .0032), '#e9ecee', PLASTICO_LISO, 0) + caja_(-.0262, .000, .0165, (.0012, .0040, .0032), '#e9ecee', PLASTICO_LISO, 0)
        M += caja_(-.0235, .0145, .0205, (.004, .0085, .012), '#2f6fd0', PLASTICO_LISO, .0012, .002) + caja_(-.0235, -.0145, .0205, (.004, .0085, .012), '#d8a51e', PLASTICO_LISO, .0012, .002) + caja_(-.0215, .006, -.004, (.0055, .020, .0085), '#101113', PLASTICO, .002, .002) + caja_(-.0215, -.012, -.004, (.0055, .010, .0100), '#1b1d20', PLASTICO, .002, .002) + caja_(.0215, .006, .006, (.006, .018, .012), '#101113', PLASTICO, .002, .003)
    else:       # derecha: paro, arranque y modo de carrera
        M += caja_(-.0238, .004, .0205, (.0055, .022, .0130), '#d2261f', PLASTICO_LISO, .0018, .003) + caja_(-.0270, .004, .0205, (.0010, .0130, .0018), '#f3f4f4', PLASTICO_LISO, 0) + cilindro(mz(-.018, .004, -.004), mz(-.0240, .004, -.004), .0065, '#1b1d20', PLASTICO, 18, bisel=.001) + cilindro(mz(-.0240, .004, -.004), mz(-.0246, .004, -.004), .0030, '#e9ecee', PLASTICO_LISO, 14) + caja_(-.0230, -.0140, .0205, (.004, .0090, .012), '#3faf2a', PLASTICO_LISO, .0012, .002)
    return M


def bomba(s):
    """Soporte de la maneta; a la derecha, bomba radial con su depósito, protector y latiguillo."""
    M = Malla(); B = triedro(s); o = PUNO(s, .195); m = o + B[:, 0] * .030; G = '#1b1d20'; mz = lambda f, u, w: m + B @ np.array([f, u, w])
    M += caja(o + B[:, 0] * .012, (.050, .024, .025), G, ANODIZADO, .004, B, .006) + tornillo(o + B @ np.array([-.004, 0, .0125]), B[:, 2], .0040, .004) + tornillo(o + B @ np.array([-.004, 0, -.0125]), -B[:, 2], .0040, .004)
    if s < 0:
        M += viga([mz(0, .008, 0), mz(.002, -.020, .002), mz(.002, -.052, .005), mz(0, -.080, .006)], (.022, .028, .027, .020), (.024, .029, .027, .020), G, ANODIZADO, seccion=rect(2, 2, .6, 5), n=22) + cilindro(mz(0, -.080, .006), mz(0, -.092, .006), .0085, ALU, INOX, 6, bisel=.001) + cilindro(mz(.0, -.034, .018), mz(.0, -.034, .030), .0078, G, ANODIZADO, 20, bisel=.001)
        q = mz(.034, -.034, .050); e = norm((.05, 0, 1)); M += cilindro(q, q + e * .036, .0215, '#c7b98a', (.22, 0, .8, LISO), 34, bisel=.003, r2=.0225) + cilindro(q + e * .035, q + e * .046, .0245, '#141517', PLASTICO, 34, bisel=.003) + cilindro(q + e * .046, q + e * .0465, .0165, '#c9ccd0', PLASTICO_LISO, 28) + cilindro(q - e * .006, q, .0130, '#17181a', PLASTICO, 20)
        for k in range(12): a = k * np.pi / 6; f, g = norm(np.cross(e, (0, 1, 0))), norm(np.cross(e, np.cross(e, (0, 1, 0)))); M += caja(q + e * .0405 + (f * np.cos(a) + g * np.sin(a)) * .0245, (.0022, .0022, .0085), '#0f1011', PLASTICO, .0004)
        M += tubo(curva([q - e * .004, q - e * .020 - B[:, 0] * .010, mz(.004, -.034, .036), mz(0, -.034, .028)], 12), .0052, '#1a1a1c', GOMA, n=10) + viga([q + e * .012 - B[:, 0] * .020, mz(.004, -.010, .030), mz(-.002, .002, .012)], .004, .012, '#26282b', ANODIZADO, n=10)
        L = curva([mz(0, -.090, .006), mz(.012, -.118, -.004), barra(.545, -.052, .058), barra(.450, 0, .046)], 26); M += tubo(L, .0040, '#3b3e42', (.40, .7, 0, TEJIDO), n=9) + tubo(L[:3], .0058, ACENTO, ANODIZADO, n=9)
        # protector de maneta
        p1 = PUNO(s, .388); u = B[:, 1]; M += viga([p1 + u * .020, p1 + u * .034 + B[:, 0] * .020, p1 + u * .018 + B[:, 0] * .070, p1 - u * .030 + B[:, 0] * .088, p1 - u * .070 + B[:, 0] * .092], (.016, .018, .018, .016, .012), (.012, .010, .008, .007, .006), '#141517', FIBRA, lateral=B[:, 0], n=26)
    else:
        M += tubo(curva([mz(.010, -.006, 0), mz(.026, -.050, .010), barra(.605, .066, .085), barra(.510, .078, .066), barra(.38, .090, .040)], 30), .0040, '#151617', GOMA, n=9) + cilindro(mz(.004, .000, 0), mz(.016, -.022, .003), .0070, ACENTO, ANODIZADO, 16, bisel=.001) + tubo(curva([PUNO(s, .222) + B[:, 2] * -.020, PUNO(s, .180) + B @ np.array([.010, 0, -.030]), barra(.560, .070, .044), barra(.47, .040, .050)], 20), .0048, '#101112', TELA, n=9)
    return M


def puno(s):
    u = triedro(s)[:, 1]; a, b = PUNO(s, .262), PUNO(s, .385); M = cilindro(a, b, .0158, '#151516', GOMA, 28, bisel=.002) + cilindro(a - u * .003, a + u * .003, .0235, '#151516', GOMA, 32, bisel=.0012) + cilindro(b - u * .004, b, .0185, '#151516', GOMA, 28, bisel=.001); f, w = triedro(s)[:, 0], triedro(s)[:, 2]
    for k in range(20):                                                                       # tacos en rombo
        for j in range(12):
            g = (j + .5 * (k % 2)) / 12 * 2 * np.pi; c = a + (b - a) * (k + 1.2) / 22; d = f * np.cos(g) + w * np.sin(g); t = np.cross(u, d); p = c + d * .0157; q = [p + u * .0025, p + t * .0036, p - u * .0025, p - t * .0036]; z = p + d * .0011; V = np.array(q + [z + (x - p) * .55 for x in q]); F = np.array([[i, (i + 1) % 4, (i + 1) % 4 + 4, i + 4] for i in range(4)] + [[4, 5, 6, 7]]); m = de_indices(V, F, '#1d1d1f', GOMA, 0); M += m if m.N[-1, 0] @ d > 0 else Malla(m.P[:, ::-1], -m.N[:, ::-1], m.C, m.M, m.U)
    return M


def maneta(s):
    """Maneta corta articulada con regulador."""
    B = triedro(s); o = PUNO(s, .195) + B[:, 0] * .034
    P = contorno(('c', (-.014, .008), (.006, .022), (.030, .026), (.052, .024)), ('l', (.055, .024), (.058, .0045)), ('c', (.050, .004), (.030, .008), (.010, -.006), (-.012, -.006)), paso=.004); D = contorno(('l', (.059, .0040), (.059, .0225)), ('c', (.075, .021), (.105, .0175), (.128, .0195), (.142, .025)), ('c', (.150, .0215), (.149, .0130), (.142, .0090)), ('c', (.128, .0050), (.105, .0035), (.075, .0040)), paso=.004); mar = (o, B[:, 1], B[:, 0])
    M = chapa(P, -.0058, .0058, '#1b1d20', ANODIZADO, .0022, marco=mar) + chapa(D.difference(unary_union([Point(x, .0118 - .02 * (x - .1) ** 2).buffer(.0034) for x in (.092, .106, .120)])), -.0052, .0052, '#b4b8bc', ANODIZADO, .0022, marco=mar)
    M += cilindro(o - B[:, 2] * .0105, o + B[:, 2] * .0105, .0066, ALU, INOX, 18, bisel=.001) + cilindro(o + B @ np.array([.0135, .0575, -.0075]), o + B @ np.array([.0135, .0575, .0075]), .0058, ALU, INOX, 18, bisel=.001) + cilindro(o + B @ np.array([.031, .020, -.0030]), o + B @ np.array([.0400, .0215, -.0030]), .0080, ACENTO, ANODIZADO, 14, bisel=.001) + chapa(redondea(Polygon([(.020, .012), (.044, .017), (.046, .022), (.020, .021)]), .002), .0056, .0062, '#6d7276', INOX, 0, marco=mar)
    return M


# ------------------------------------------------------------------ cuadro y paños interiores
N_P = norm((-.76, 0, .65)); ARR_P = norm(np.array([0, 0, 1.0]) - N_P * N_P[2]); C_P = np.array([1.232, 0, .966])


def caja_cuadro():
    """Pantalla con su carcasa, soportes y mazo de cables."""
    mar = (C_P, (0, -1, 0), ARR_P); T = redondea(Polygon([(-.080, -.040), (-.074, .038), (-.050, .050), (.050, .050), (.074, .038), (.080, -.040), (.052, -.052), (-.052, -.052)]), .008); v = redondea(box(-.0585, -.034, .0585, .038), .003)
    M = chapa(T.buffer(-.006), .030, .008, '#111214', PLASTICO, .004, marco=mar) + chapa(T, .009, .001, '#17191b', PLASTICO, .003, marco=mar) + chapa(T.buffer(-.0045).difference(v), .001, -.0022, '#0d0e0f', PLASTICO_BRILLO, .0008, marco=mar)
    if (M.N.mean(1) @ N_P)[np.argmax(M.P.mean(1) @ N_P)] < 0: raise SystemExit('cuadro del revés')
    for s in (1, -1):
        for k in range(2): c = C_P + N_P * .0024 + np.array([0, s * .0680, 0]) + ARR_P * (-.012 + k * .020); M += cilindro(c, c + N_P * .0022, .0045, '#2b2e32', PLASTICO, 16, bisel=.0008)
        M += tubo(curva([(1.250, s * .058, .925), (1.300, s * .074, .900), (1.340, s * .078, .872), (1.300, s * .062, .840), (1.170, s * .038, .835)], 18), .0062, '#17181a', FUNDIDO, n=10)
    M += tornillo(C_P + N_P * .0024 + ARR_P * .0445, N_P, .0022, .0008, '#3b3e42', PLASTICO_LISO)
    # cables del cuadro y mazo de la instalación
    M += tubo(curva([C_P - N_P * .028 - ARR_P * .02, C_P - N_P * .050 - ARR_P * .06, (1.225, .030, .860), (1.170, .050, .810)], 16), .0058, '#0e0f10', TELA, n=9); return M


def cuadro():
    M = caja_cuadro()
    # repisa bajo la cúpula y paños laterales
    R = jaula([[(1.4060, 0, .9150), (1.3990, .039, .9135), (1.3815, .078, .9120), (1.309, .1045, .9325), (1.231, .1255, .9565), (1.1600, .1415, .9880)], [(1.386, 0, .9010), (1.379, .033, .9000), (1.360, .064, .8990), (1.297, .088, .9150), (1.226, .108, .9330), (1.1655, .1240, .9560)],
               [(1.352, 0, .8915), (1.346, .026, .8905), (1.331, .048, .8895), (1.285, .070, .8960), (1.226, .090, .9050), (1.1750, .1060, .9170)], [(1.300, 0, .8880), (1.297, .020, .8870), (1.288, .037, .8860), (1.258, .054, .8860), (1.218, .072, .8880), (1.1820, .0880, .8900)]], 44, 14, quiebros=(1,), r=.003)
    M += panel(R, '#141517', PLASTICO, esp=0, fuera=(1.28, .03, .80)).doble()
    W = jaula([[(1.1590, .1440, .9900), (1.1630, .1730, .9520), (1.1680, .1915, .9150), (1.1730, .1985, .8720)], [(1.1690, .1260, .9550), (1.1790, .1490, .9260), (1.1880, .1640, .8930), (1.1930, .1700, .8520)], [(1.1820, .0880, .8900), (1.2000, .1060, .8800), (1.2100, .1180, .8560), (1.2120, .1220, .8200)], [(1.1900, .0720, .8500), (1.2100, .0860, .8450), (1.2220, .0960, .8250), (1.2240, .1000, .7900)]], 20, 16, quiebros=(2,), r=.003)
    M += panel(W, '#141517', PLASTICO, esp=0, fuera=(1.45, .14, .85)).doble()
    # relleno oscuro entre el morro y el ala, y conducto de admisión hasta la pipa
    F = jaula([[(1.352, .138, .885), (1.290, .160, .882), (1.225, .174, .880), (1.176, .180, .872)], [(1.345, .142, .850), (1.285, .164, .850), (1.222, .177, .845), (1.176, .184, .835)], [(1.338, .140, .800), (1.280, .162, .800), (1.220, .176, .795), (1.176, .184, .780)]], 16, 8); M += panel(F, HONDO, PLASTICO, esp=0, fuera=(1.25, 0, .84)).doble()
    M += viga([(1.462, 0, .815), (1.380, 0, .822), (1.270, 0, .826), (1.180, 0, .828)], (.050, .058, .064, .064), (.070, .092, .100, .096), '#121315', PLASTICO, seccion=rect(2, 2, .6, 5), n=16)
    for s in (1, -1):
        for x, y, z in ((1.300, .0960, 1.2), (1.215, .1150, 1.2)): p, n = apoya(M, (x, s * y, z), (0, 0, -1)); M += tornillo(p, n, .0045, .0020, '#23262a', PLASTICO_LISO)
    return M


def pantalla():
    v = np.array([(-.0575, -.033), (.0575, -.033), (.0575, .037), (-.0575, .037)]); P = C_P + N_P * .0012 + v[:, :1] * np.array([0, -1.0, 0]) + v[:, 1:] * ARR_P
    return de_indices(P, np.array([[0, 1, 2, 3]]), '#000000', PLASTICO_LISO, 0, U=np.array([(0, 0), (1, 0), (1, 1), (0, 1)], float))
