"""Mecánica de la ZX-6R: chasis, motor, radiador, escape, basculante, cadena, ruedas, frenos y horquilla."""
from zx6r_carroceria import *

ALU, TIT, ORO, GRAFITO, FUND, FUND2, BRAZO = '#a6aaae', '#8f8a83', '#c39a4e', '#383c41', '#474c52', '#2e3135', '#7d848b'
E = np.radians(23.5); EJE = np.array([-np.sin(E), 0, np.cos(E)]); FRENTE = np.array([np.cos(E), 0, np.sin(E)]); LADO = np.array([0, 1.0, 0])
EJE_D, EJE_T = (1.400, 0, .2912), (0, 0, .3064); O_D = np.array(EJE_D); YB = .103
barra = lambda d, y=0.0, f=0.0: O_D + EJE * d + LADO * y + FRENTE * f      # punto a distancia d del eje a lo largo de la botella


def orienta(m, c):
    """Normales hacia fuera respecto a un punto interior."""
    if ((m.P.mean(1) - np.asarray(c, float)) * m.N.mean(1)).sum() < 0: m = Malla(m.P[:, ::-1], -m.N[:, ::-1], m.C[:, ::-1], m.M, m.U[:, ::-1])
    return m


def viga(camino, alto, ancho, color, mat=FUNDIDO, seccion=None, n=60, lateral=(0, 1, 0), tapas=True, ang=40):
    """Barra de sección variable por un camino. alto y ancho: valores en los puntos del camino; sección en -1..1 (ancho, alto)."""
    P = np.asarray(camino, float); C = curva(P, n); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.linspace(0, s[-1], n); h, w = [np.interp(t, s, np.broadcast_to(q, len(P))) / 2 for q in (alto, ancho)]
    T = norm(np.gradient(C, axis=0)); L = np.asarray(lateral, float); L = norm(L - T * (T @ L)[:, None]); U = np.cross(T, L); U = np.where(U[:, 2:3] < 0, -U, U) if abs(U[:, 2]).min() > .05 else U
    q = np.asarray(rect(2, 2, .35, 4) if seccion is None else seccion, float); G = C[:, None] + L[:, None] * (q[None, :, :1] * w[:, None, None]) + U[:, None] * (q[None, :, 1:] * h[:, None, None]); M = orienta_tubo(rejilla(G, color, mat, cierra_v=True, ang=ang), C)
    if tapas:
        for i, d in ((0, -1), (-1, 1)): V = np.vstack([G[i], C[i]]); k = np.arange(len(q)); f = np.stack([k, (k + 1) % len(q), np.full(len(q), len(q))], 1); m = de_indices(V, f, color, mat, ang=5); M += m if (m.N[:, 0] @ T[i]).mean() * d > 0 else Malla(m.P[:, ::-1], -m.N[:, ::-1], m.C, m.M, m.U)
    return M


def orienta_tubo(m, C):
    """Normales hacia fuera respecto al punto más cercano del camino."""
    c = m.P.mean(1); k = np.argmin(((c[:, None] - C[None, ::3]) ** 2).sum(2), 1); return m if ((c - C[::3][k]) * m.N.mean(1)).sum() > 0 else Malla(m.P[:, ::-1], -m.N[:, ::-1], m.C[:, ::-1], m.M, m.U[:, ::-1])


def tinta_calor(m, C, colores):
    """Colorea un tubo a lo largo de su camino: colores = [(posición 0..1, color)]."""
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; s /= s[-1]; p = m.P.reshape(-1, 3); k = np.argmin(((p[:, None] - C[None]) ** 2).sum(2), 1); t = s[k]; X = [a for a, _ in colores]; H = np.array([hexa(b) for _, b in colores]); m.C = np.stack([np.interp(t, X, H[:, i]) for i in range(3)], 1).reshape(-1, 3, 3); return m


def tornillos(pol, y, s, n, r=.0045, h=.0035, dentro=.006, color='#8d9095', torre=None, col_t=FUND):
    """Tornillos repartidos por el contorno de una tapa (plano x-z)."""
    M = Malla(); b = pol.buffer(-dentro).exterior
    for k in range(n):
        p = b.interpolate((k + .5) / n, normalized=True); c = np.array([p.x, y, p.y])
        if torre: M += cilindro(c - [0, s * torre, 0], c, r * 1.75, col_t, FUNDIDO, 12, bisel=.001)
        M += tornillo(c, (0, s, 0), r, h, color)
    return M


# ------------------------------------------------------------------ chasis
SEC_VIGA = np.array([(-.70, -1), (.55, -1), (.92, -.86), (1.0, -.55), (.74, -.30), (.74, .34), (1.0, .60), (.92, .88), (.55, 1), (-.70, 1), (-1, .8), (-1, -.8)])


def chasis(C=GRAFITO, placa='#3a3d41', con_sub=True, cordon='#4a4d51', pipa=(1.106, 0, .908), cordones=2):
    M = Malla()
    for s in (1, -1):
        q = SEC_VIGA * [s, 1]; cam = np.array([(1.120, .034, .862), (1.070, .088, .848), (.990, .138, .800), (.890, .158, .728), (.785, .160, .640), (.690, .152, .545), (.625, .144, .455), (.580, .140, .345)]) * [1, s, 1]
        M += viga(cam, (.088, .100, .112, .112, .106, .100, .098, .076), (.034, .034, .032, .032, .032, .032, .032, .030), C, seccion=q, n=54, ang=28)
        # placa del basculante, mecanizada
        pl = redondea(Polygon([(.655, .500), (.590, .515), (.528, .450), (.520, .350), (.540, .280), (.600, .272), (.650, .350)]), .018); M += chapa(pl, s * .128, s * .150, C, FUNDIDO, bisel=.004); M += chapa(pl.buffer(-.012), s * .150, s * .1512, placa, ANODIZADO, bisel=.0008)
        M += cilindro((.568, s * .148, .395), (.568, s * .158, .395), .0230, ALU, INOX, 30, bisel=.002, hueco=.0125) + cilindro((.568, s * .150, .395), (.568, s * .1545, .395), .0125, '#1a1b1d', PLASTICO, 6)
        for x, z in ((.606, .480), (.545, .318), (.612, .312)): M += tornillo((x, s * .1512, z), (0, s, 0), .0060, .0045)
        # anclajes del motor
        for x, y, z in ((.905, .176, .690), (.752, .178, .585)): M += cilindro((x, s * (y - .010), z), (x, s * (y + .003), z), .0165, C, FUNDIDO, 24, bisel=.002) + tornillo((x, s * (y + .003), z), (0, s, 0), .0080, .0060)
        # cordones de soldadura
        for a, b in (((1.012, .148, .842), (.965, .158, .742)), ((.700, .168, .600), (.728, .168, .520)))[:cordones]: l = np.linspace(np.array(a) * [1, s, 1], np.array(b) * [1, s, 1], 34); M += tubo(l, .0024 + .0010 * np.abs(np.sin(np.arange(34) * 1.57)), cordon, FUNDIDO, n=6)
        # subchasis de dos tubos
        if not con_sub: continue
        M += tubo(curva([(.700, s * .122, .640), (.600, s * .090, .692), (.360, s * .080, .764), (.160, s * .058, .822), (.02, s * .040, .884)], 20), .0125, C, FUNDIDO, n=10) + tubo(curva([(.615, s * .122, .520), (.500, s * .096, .610), (.330, s * .084, .715), (.250, s * .078, .772)], 16), .0105, C, FUNDIDO, n=10)
        M += tornillo((.700, s * .142, .640), (0, s, 0), .008, .006) + tornillo((.622, s * .138, .520), (0, s, 0), .008, .006)
    M += cilindro((1.161, 0, .782), pipa, .037, C, FUNDIDO, 32, bisel=.004) + viga([(1.070, 0, .835), (.980, 0, .800)], .060, (.16, .24), C, n=6)
    M += viga([(.600, -.125, .505), (.600, .125, .505)], .050, .040, C, lateral=(1, 0, 0), n=8) + viga([(.560, -.125, .300), (.560, .125, .300)], .045, .040, C, lateral=(1, 0, 0), n=8)
    # amortiguador con depósito de gas
    a, b = np.array([.478, 0, .400]), np.array([.560, 0, .665]); u = norm(b - a); L = np.linalg.norm(b - a); B = base(b - a); w = np.linspace(0, 1, 190) * 7.2 * 2 * np.pi; r = .0355 - .003 * np.abs(np.linspace(-1, 1, 190)) ** 8
    M += cilindro(a, a + u * L * .52, .0125, '#c9ccd0', CROMO, 18) + cilindro(a + u * L * .50, b, .0235, '#1d1f22', ANODIZADO, 24, bisel=.002) + tubo(a + np.stack([np.cos(w) * r, np.sin(w) * r, (.10 + .70 * np.linspace(0, 1, 190)) * L], 1) @ B.T, .0056, ACENTO, PLASTICO_BRILLO, n=8)
    for k in (.07, .83, .87): M += cilindro(a + u * L * k, a + u * L * (k + .025), .041 if k < .84 else .037, ORO if k > .5 else GRAFITO, ANODIZADO, 30, bisel=.0015)
    M += cilindro((.500, -.075, .640), (.590, -.075, .690), .0225, ORO, ANODIZADO, 26, bisel=.003) + tubo(curva([(.560, -.020, .655), (.555, -.050, .665), (.548, -.070, .668)], 8), .006, '#1a1b1d', GOMA, n=8)
    M += viga([(.478, 0, .392), (.400, 0, .345), (.500, 0, .300)], .034, .040, GRAFITO, n=16)
    return M


# ------------------------------------------------------------------ motor
def tapa_motor(pts, s, y0, fondo, n, r=.014, relieve=None, color=FUND, rotulo=None):
    """Tapa lateral de fundición: faldón, cara abombada, relieves concéntricos y tornillos con torreta."""
    P = redondea(contorno(('c', *pts, pts[0]), paso=.004), r); M = chapa(P.buffer(.004), s * (y0 - .012), s * (y0 + .004), color, FUNDIDO, .002) + chapa(P.buffer(-.004), s * y0, s * (y0 + fondo), color, FUNDIDO, min(.010, fondo * .45), ang=50); M += tornillos(P.buffer(.004), s * (y0 + .008), s, n, torre=.012, col_t=color)
    if relieve:
        x, z, rr = relieve; f = fondo; M += torno([(0, f + .0065), (rr * .30, f + .0065), (rr * .36, f + .0050), (rr * .72, f + .0050), (rr * .80, f + .0030), (rr * .97, f + .0030), (rr, f + .0010), (rr, f - .004)], 48, color, FUNDIDO, ang=25).aplica(np.diag([1, s, 1]), (x, s * y0, z))
        if rotulo: M = estampa(M, affinity.scale(texto(rotulo, rr * .34, ancho=1.05, inclina=10), 1), ((x, 0, z), (-s, 0, 0), (0, 0, 1)), '#b9bdc1', ALUMINIO, .5, (y0, y0 + fondo + .02))
    return M


def motor(rotulo='636', con_radiador=True, con_caja=True):
    M = Malla(); h = lambda *p, r=.02: redondea(Polygon(p), r)
    # cárter, cilindros, culata y caja del aire
    M += chapa(h((.575, .470), (.590, .345), (.700, .315), (.950, .315), (.985, .350), (.990, .440), (.890, .515), (.660, .535)), -.138, .138, FUND2, FUNDIDO, bisel=.012) + chapa(h((.620, .345), (.660, .230), (.730, .205), (.880, .210), (.930, .290), (.930, .345)), -.080, .080, FUND2, FUNDIDO, bisel=.012)
    M += chapa(h((.835, .480), (.985, .425), (1.055, .600), (.905, .665)), -.135, .135, FUND, FUNDIDO, bisel=.008) + chapa(h((.880, .640), (1.048, .580), (1.075, .660), (.915, .730)), -.146, .146, FUND2, FUNDIDO, bisel=.010) + chapa(h((.905, .712), (1.060, .655), (1.075, .690), (.985, .745), (.925, .750)), -.140, .140, '#1b1d20', FUNDIDO, bisel=.010)
    if con_caja: M += chapa(h((.600, .730), (.700, .680), (1.000, .800), (1.030, .880), (.940, .930), (.700, .895), (.600, .820), r=.03), -.080, .080, '#0f1011', PLASTICO, bisel=.01)
    for k in range(4): z = .462 + k * .034; M += chapa(h((.842 + k * .014, z), (.980 + k * .013, z - .052), (.982 + k * .013, z - .046), (.844 + k * .014, z + .006), r=.001), -.1385, .1385, FUND, FUNDIDO, .0008)
    for s in (1, -1): M += tornillos(h((.900, .660), (1.050, .605), (1.062, .650), (.915, .710), r=.005), s * .146, s, 6, r=.005, dentro=.002) + cilindro((.975, s * .120, .668), (.975, s * .152, .668), .026, FUND, FUNDIDO, 28, bisel=.003)
    # izquierda: alternador, piñón y bomba de agua · derecha: embrague y tapa de encendido
    M += tapa_motor([(.905, .440), (.850, .466), (.795, .442), (.775, .388), (.800, .334), (.855, .316), (.908, .342), (.925, .392)], 1, .140, .026, 9, relieve=(.850, .391, .050), rotulo=rotulo)
    M += tapa_motor([(.735, .470), (.660, .478), (.600, .440), (.596, .372), (.650, .340), (.720, .345), (.752, .400)], 1, .138, .016, 5, color=FUND2) + tapa_motor([(.778, .330), (.735, .345), (.700, .322), (.705, .285), (.745, .268), (.782, .290)], 1, .125, .020, 5, r=.008, color=FUND)
    M += tapa_motor([(.780, .486), (.700, .500), (.625, .470), (.595, .405), (.615, .335), (.690, .305), (.765, .325), (.800, .400)], -1, .140, .030, 11, relieve=(.692, .402, .068), rotulo=rotulo) + tapa_motor([(.920, .435), (.865, .455), (.820, .425), (.818, .370), (.862, .338), (.915, .355), (.935, .395)], -1, .140, .018, 7, relieve=(.874, .396, .034))
    M += cilindro((.700, -.168, .500), (.700, -.150, .470), .012, '#1c1d1f', PLASTICO, 14, bisel=.002) + cilindro((.640, .070, .470), (.640, .118, .470), .034, FUND2, FUNDIDO, 28, bisel=.004)
    # manguitos de agua
    M += tubo(curva([(.742, .130, .300), (.800, .124, .268), (.900, .118, .290), (1.000, .120, .360), (1.062, .140, .450)], 26), .0155, '#141516', GOMA, n=14) + tubo(curva([(.985, -.110, .700), (1.040, -.140, .735), (1.085, -.148, .708)], 14), .0155, '#141516', GOMA, n=14)
    for p, d in (((.755, .130, .291), (1, -.12, -.6)), ((1.055, .140, .440), (.4, 0, 1)), ((.998, -.117, .708), (1, -.55, .5))): u = norm(d); c = np.array(p); M += cilindro(c - u * .004, c + u * .004, .0172, '#a2a6aa', ACERO, 20) + tornillo(c + [0, .017 * np.sign(p[1]), .004], (1, 0, 0), .003, .010)
    return M + radiador() if con_radiador else M


def radiador():
    """Radiador curvado con su depósito a cada lado, electroventilador y radiador de aceite."""
    M = Malla(); R = giro('y', 12); O = np.array([1.092, 0, .560]); xa = lambda y: -.036 * (y / .168) ** 2 * -1 * -1
    ys = np.linspace(-.150, .150, 25); zs = np.linspace(-.150, .150, 13); f = lambda dx: np.array([[O + R @ np.array([dx + .030 * (y / .15) ** 2 * -1 + .018, y, z]) for y in ys] for z in zs])
    M += orienta(rejilla(f(.016), '#6d7175', (.45, .8, 0, PANAL)), O - [.1, 0, 0]) + orienta(rejilla(f(-.012), '#3a3d40', (.5, .6, 0, PANAL)), O + [.1, 0, 0])
    for z, g in ((.156, .012), (-.156, .012)): c = np.array([O + R @ np.array([.020 - .030 * (y / .15) ** 2, y, z]) for y in np.linspace(-.162, .162, 21)]); M += viga(c, g, .032, '#4b4f53', FUNDIDO, lateral=(1, 0, 0), n=21)
    for s in (1, -1): c = [O + R @ np.array([-.010, s * .160, z]) for z in (-.160, 0, .160)]; M += viga(c, .024, .034, '#8d9195', ALUMINIO, lateral=(1, 0, 0), n=12) + tornillo(O + R @ np.array([-.004, s * .174, .120]), (0, s, 0), .005, .005)
    M += cilindro(O + R @ np.array([-.006, -.150, .165]), O + R @ np.array([-.006, -.150, .185]), .019, '#a4a8ac', INOX, 26, bisel=.002)
    M += cilindro(O + R @ np.array([-.052, 0, .02]), O + R @ np.array([-.022, 0, .02]), .098, '#121314', PLASTICO, 40, hueco=.088, bisel=.002) + cilindro(O + R @ np.array([-.056, 0, .02]), O + R @ np.array([-.030, 0, .02]), .026, '#17181a', PLASTICO, 24, bisel=.002)
    M += caja((1.072, 0, .345), (.030, .200, .070), '#5d6165', (.45, .8, 0, PANAL), .002, R) + caja((1.072, .104, .345), (.034, .014, .078), '#85898d', ALUMINIO, .002, R) + caja((1.072, -.104, .345), (.034, .014, .078), '#85898d', ALUMINIO, .002, R)
    return M


CALOR = [(0, '#6b5a48'), (.12, '#8c6a3e'), (.28, '#7a4f6a'), (.40, '#4a5a94'), (.55, '#6f7f96'), (.72, '#8f8b84'), (1, '#97928b')]


def colectores():
    M = Malla()
    for y in (.114, .040, -.040, -.114):
        c = curva([(1.030, y, .575), (1.062, y, .545), (1.068, y * .97, .450), (1.036, y * .86, .310), (.965, y * .62, .222), (.860, y * .42, .190), (.750, y * .28, .188)], 40); M += tinta_calor(tubo(c, .0190, TIT, TITANIO, n=16, arriba=(.3, 1, 0)), c, CALOR) + cilindro((1.012, y, .586), (1.030, y, .575), .027, '#3a3c3f', FUNDIDO, 20, bisel=.002)
        for q in (.35, .80): i = int(q * 39); u = norm(c[min(i + 1, 39)] - c[i - 1]); M += cilindro(c[i] - u * .0015, c[i] + u * .0015, .0205, '#6d675f', TITANIO, 18)
    return M


def escape():
    M = colectores(); c = curva([(.780, 0, .188), (.700, 0, .186), (.610, -.028, .190), (.535, -.082, .212), (.470, -.136, .256), (.420, -.172, .306)], 40); M += tinta_calor(tubo(c, np.interp(np.linspace(0, 1, 40), [0, .12, .42, .60, 1], [.038, .050, .050, .029, .0275]), TIT, TITANIO, n=26, arriba=(.3, 1, 0)), c, [(0, '#7b6a5a'), (.35, '#6a5a78'), (.55, '#5a6a92'), (.8, '#8a8680'), (1, '#97928b')])
    # silencioso de sección hexagonal: cuerpo de titanio, embocadura y remate de carbono
    a, b = np.array([.432, -.176, .300]), np.array([.105, -.216, .486]); u = norm(b - a); L = np.linalg.norm(b - a); lat = norm(np.cross((0, 0, 1), u)); up = np.cross(u, lat); H = np.array(redondea(Polygon([(-.058, -.014), (-.030, -.046), (.034, -.046), (.060, -.012), (.052, .034), (.016, .050), (-.034, .046), (-.060, .018)]), .009).exterior.coords)[:-1]
    sec = lambda t, k, dx=0.0, dy=0.0: a + u * t * L + (H[:, :1] * k + dx) * up + (H[:, 1:] * k + dy) * lat; r = lambda S, col, mat: orienta(rejilla(np.stack(S), col, mat, cierra_v=True, ang=30), a + u * L * .5)
    M += r([sec(.0, .50), sec(.02, .54), sec(.06, .72), sec(.12, .93), sec(.145, .97)], '#1a1b1d', FUNDIDO) + r([sec(.145, .985), sec(.150, 1.0), sec(.40, 1.015), sec(.78, 1.0), sec(.785, .985)], TIT, TITANIO) + r([sec(.785, 1.0), sec(.79, 1.018), sec(.86, 1.01), sec(.955, .95), sec(.985, .90), sec(1.0, .82), sec(.985, .74), sec(.93, .70)], '#141517', FIBRA)
    for t in (.165, .765): M += r([sec(t - .010, 1.004), sec(t - .008, 1.022), sec(t + .008, 1.022), sec(t + .010, 1.004)], '#2a2c2f', ANODIZADO)
    M += chapa(Polygon(H * .72), -.001, .001, HONDO, PLASTICO, 0, marco=(a + u * L * .93, up, lat)) + cilindro(a + u * L * .88, a + u * L * .992, .0235, '#8a857e', TITANIO, 30, hueco=.0205, bisel=.0012) + cilindro(a + u * L * .90, a + u * L * .905, .0205, '#0b0b0c', PLASTICO, 24)
    pl = redondea(Polygon(rect(.110, .030, .004)), .003); M += (lambda q: q)(chapa(pl, 0, .0012, '#c4c8cb', ALUMINIO, .0004, marco=(a + u * L * .46 - lat * .0505 + up * .002, u, up)))
    M = estampa(M, texto('TANDAS', .013, ancho=1.25, espacio=.04), (a + u * L * .46, -u, up), '#111214', PLASTICO_LISO, .4) if False else M
    M += viga([a + u * L * .30 + up * .050, (.372, -.166, .470), (.440, -.128, .560), (.497, -.107, .612)], (.026, .018, .018, .026), .007, GRAFITO, n=16) + tornillo(a + u * L * .30 + up * .052 - lat * .006, -lat, .006, .005)
    return M


# ------------------------------------------------------------------ estriberas
def estriberas():
    M = Malla()
    for s in (1, -1):
        pl = redondea(Polygon([(.640, .478), (.596, .492), (.520, .418), (.500, .338), (.540, .312), (.588, .345), (.652, .430)]), .010).difference(unary_union([redondea(Polygon([(.560, .372), (.600, .408), (.590, .436), (.545, .396)]), .006), Point(.616, .456).buffer(.007)]))
        M += chapa(pl, s * .156, s * .166, GRAFITO, ANODIZADO, .002) + tornillo((.636, s * .166, .462), (0, s, 0), .006, .005) + tornillo((.592, s * .166, .474), (0, s, 0), .006, .005)
        c = np.array([.540, 0, .350]); M += cilindro(c + [0, s * .162, 0], c + [0, s * .206, 0], .0125, GRAFITO, ANODIZADO, 18, bisel=.002) + cilindro(c + [0, s * .206, 0], c + [0, s * .292, 0], .0100, '#3b3e42', ANODIZADO, 14, bisel=.002)
        for k in range(9): y = .211 + k * .0090; M += cilindro(c + [0, s * y, 0], c + [0, s * (y + .0045), 0], .0130, '#585c60', ANODIZADO, 12, r2=.0122, bisel=.0006)
        M += chapa(redondea(Polygon([(.560, .478), (.498, .466), (.462, .396), (.476, .366), (.512, .360), (.548, .420)]), .010), s * .168, s * .1705, '#141517', FIBRA, .0008)
        q = [(.605, s * .176, .392), (.668, s * .180, .374), (.722, s * .188, .358)]; M += tubo(curva(q, 12), .0062, '#3a3d41', ANODIZADO, n=10) + cilindro((.722, s * .184, .358), (.722, s * .224, .358), .0085, '#585c60', ANODIZADO, 14, bisel=.0015) + cilindro((.605, s * .164, .392), (.605, s * .182, .392), .010, '#3a3d41', ANODIZADO, 16, bisel=.0015)
    M += tubo([(.700, .176, .366), (.668, .172, .418)], .0035, ALU, INOX, n=8) + cilindro((.560, -.150, .330), (.600, -.150, .300), .010, '#1c1d1f', FUNDIDO, 14, bisel=.002)
    return M


# ------------------------------------------------------------------ ruedas (centradas en su eje)
def llanta(ancho, rl=.2285, radios=5, buje=.046, col=LLANTA):
    """Llanta de cinco radios dobles en Y, con garganta, pestañas y filete de color."""
    a = ancho; M = torno([(rl - .004, a - .010), (rl, a - .006), (rl + .0008, a - .002), (rl - .002, a), (rl - .010, a - .0005), (rl - .019, a - .008), (rl - .026, a * .66), (rl - .030, 0), (rl - .026, -a * .66), (rl - .019, -a + .008), (rl - .010, -a + .0005), (rl - .002, -a), (rl + .0008, -a + .002), (rl, -a + .006), (rl - .004, -a + .010)][::-1], 108, col, PINTURA, ang=28); c = M.P.mean(1); k = np.abs(c[:, 1]) < a * .5
    if (M.N.mean(1)[k] * c[k] * [1, 0, 1]).sum() > 0: M = Malla(M.P[:, ::-1], -M.N[:, ::-1], M.C[:, ::-1], M.M, M.U[:, ::-1])      # la garganta mira al buje
    M += torno([(rl - .010, a - .012), (rl - .022, a * .55), (rl - .024, 0), (rl - .022, -a * .55), (rl - .010, -a + .012)], 72, '#1c1d1f', PLASTICO_LISO, ang=60)
    for s in (1, -1): M += torno([(rl - .0040, s * (a + .0002)), (rl - .0098, s * (a - .0001))][::s], 108, ACENTO, PINTURA, ang=60)
    r1 = rl - .0265; S = np.array([(-.93, -1), (.93, -1), (1, -.88), (1, -.70), (.90, -.56), (.90, .56), (1, .70), (1, .88), (.93, 1), (-.93, 1), (-1, .88), (-1, .70), (-.90, .56), (-.90, -.56), (-1, -.70), (-1, -.88)])   # brazo con rebaje mecanizado en las dos caras
    for k in range(radios):
        for q in (1, -1):
            f = np.radians(q * np.array([5.5, 6.0, 7.5, 11.5, 16.0])); r = np.array([buje * .78, .085, .125, .168, r1]); c = np.stack([r * np.cos(f), 0 * r, r * np.sin(f)], 1); R = viga(c, (.030, .0215, .0190, .0185, .0310), (min(.092, a * 1.75), .066, .052, .046, min(.066, a * 1.35)), col, PINTURA, seccion=S, n=15, tapas=False, ang=26); M += R.gira('y', k * 360 / radios)
    M += orienta(torno([(.012, .062), (buje * .74, .062), (buje * .92, .056), (buje, .044), (buje * .94, .026), (buje * .94, -.026), (buje, -.044), (buje * .92, -.056), (buje * .74, -.062), (.012, -.062)], 48, col, PINTURA, ang=30), (0, 0, 0))
    return M + tubo([(rl - .030, .012, 0), (rl - .058, .016, .002)], .0032, '#a9adb0', ACERO, n=8) + cilindro((rl - .058, .016, .002), (rl - .066, .0165, .0025), .0042, '#1a1b1c', PLASTICO, 10, bisel=.001)


def disco(r, ri, y, esp=.005, col='#9a9da0', botones=10, arana=True, corona='#1b1c1e'):
    """Disco flotante redondo, con taladros en espiral, botones y araña ligera."""
    P = Point(0, 0).buffer(r, quad_segs=36).difference(Point(0, 0).buffer(ri, quad_segs=24)); H = []; n = botones * 3
    for k in range(n):
        for j in range(3): q = (k + j * .34) / n * 2 * np.pi; rr = ri + (r - ri) * (.22 + .29 * j); H.append(Point(rr * np.cos(q), rr * np.sin(q)).buffer(.0031, quad_segs=2))
    M = chapa(P.difference(unary_union(H)), y - esp / 2, y + esp / 2, col, (.27, 1, 0, TORNEADO), 0)
    if arana:
        rb = ri - .002; L = [affinity.rotate(contorno(('c', (.036, -.017), (.062, -.0085), (rb, -.0095)), ('l', (rb, .0095)), ('c', (rb, .0095), (.062, .0085), (.036, .017)), paso=.006), k * 360 / botones, origin=(0, 0)) for k in range(botones)]
        A = unary_union([Point(0, 0).buffer(.052, quad_segs=14), Point(0, 0).buffer(rb - .004, quad_segs=24).difference(Point(0, 0).buffer(rb - .012, quad_segs=24)), *L]).difference(Point(0, 0).buffer(.032, quad_segs=12)); M += chapa(redondea(A, .003), y - .0035, y + .0035, corona, ANODIZADO, .0008)
        for k in range(botones): q = k / botones * 2 * np.pi; c = np.array([(rb + .002) * np.cos(q), y, (rb + .002) * np.sin(q)]); M += cilindro(c - [0, .0055, 0], c + [0, .0055, 0], .0070, '#b9bdc1', INOX, 14, bisel=.0008, hueco=.0030)
        for k in range(5): q = np.radians(k * 72 + 20); M += tornillo((np.cos(q) * .042, y + np.sign(y) * .0035, np.sin(q) * .042), (0, np.sign(y), 0), .0052, .004)
    return M


def cubierta(R, rc, media, rl=.2285, ab=.052, n=108):
    """Neumático: corona de radio rc y flanco hasta la llanta. uv = (vuelta, desarrollo transversal)."""
    y = np.linspace(0, media, 17); r = R - (rc - np.sqrt(np.maximum(rc * rc - y * y, 0))); h = r[-1]; fl = curva([(h, media), (h - .008, media + .0016), ((h + rl) / 2 + .003, media - .0005), (rl + .008, ab + .0105), (rl + .0035, ab + .0065), (rl + .001, ab + .001), (rl - .006, ab - .004)], 12)[1:]
    L = [(a, b) for a, b in zip(r, y)] + [tuple(q) for q in fl]; P = [(a, b) for a, b in L[::-1]] + [(a, -b) for a, b in L[1:]]; p = np.array(P); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; return torno(p, n, '#1b1b1c', GOMA, ang=60, uv=d / d[-1])


def flanco(cad, r, y, alto, veces=2, col='#d9dbdb', giro_=0.0, ancho=1.3):
    """Rótulo en arco sobre el flanco del neumático, en los dos lados."""
    M = Malla(); g = texto(cad, alto, ancho=ancho, espacio=.05)
    for q in poligonos(g):
        q = Polygon(densifica(np.asarray(q.exterior.coords)[:-1], .006), [np.asarray(i.coords)[:-1] for i in q.interiors]); v, f = triangula(anillos(q), dentro=q)
        for s in (1, -1):
            for k in range(veces): a = s * v[:, 0] / r + (k + giro_) * 2 * np.pi / veces + np.pi / 2; R = r + v[:, 1]; V = np.stack([np.cos(a) * R, np.full(len(v), s * y), np.sin(a) * R], 1); m = de_indices(V, f, col, GOMA, 0); M += m if m.N[:, 0, 1].sum() * s > 0 else Malla(m.P[:, ::-1], -m.N[:, ::-1], m.C, m.M, m.U[:, ::-1])
    return M


def rueda_del(aro=llanta, rd=.155, marca='TANDAS'):
    M = flanco(marca, .2520, .0602, .0145) + flanco('SC  120/70 ZR17', .2500, .0602, .0062, giro_=.5, col='#8d8f90') + aro(.0500) + disco(rd, rd - .034, .0665) + disco(rd, rd - .034, -.0665)
    n = 48; a = np.arange(n * 4) / (n * 4) * 2 * np.pi; r = np.tile([.050, .050, .0445, .0445], n); return M + chapa(Polygon(np.stack([r * np.cos(a), r * np.sin(a)], 1)).difference(Point(0, 0).buffer(.034)), .0560, .0580, '#7d8185', INOX, 0)


def rueda_tras(aro=llanta, n=43, marca='TANDAS'):
    k_ = 1 if n == 43 else np.sin(np.pi / 43) / np.sin(np.pi / n)      # radio de la corona según sus dientes
    M = flanco(marca, .2510, .0897, .0170) + flanco('SC  180/55 ZR17', .2480, .0897, .0070, giro_=.5, col='#8d8f90') + aro(.0765, buje=.052) + disco(.110, .078, -.090, arana=False, botones=8) + cilindro((0, -.086, 0), (0, -.092, 0), .080, '#1c1d1f', ANODIZADO, 44, bisel=.001) + cilindro((0, .056, 0), (0, .097, 0), .058, '#1c1d1f', ANODIZADO, 44, bisel=.004)
    a = np.arange(n * 6) / (n * 6) * 2 * np.pi; r = np.tile([.1035, .1045, .1090, .1118, .1090, .1045], n) * k_; C = Polygon(np.stack([r * np.cos(a), r * np.sin(a)], 1)); vent = [affinity.rotate(redondea(Polygon([(.064, -.012), (.093, -.021), (.093, .021), (.064, .012)]), .005), k * 60, origin=(0, 0)) for k in range(6)]
    M += chapa(C.difference(unary_union(vent)).difference(Point(0, 0).buffer(.034)), .1005, .1075, '#3a3d42', ANODIZADO, .0010)
    for k in range(6): q = np.radians(k * 60 + 30); M += tornillo((np.cos(q) * .050, .1075, np.sin(q) * .050), (0, 1, 0), .0065, .006, ORO)
    for k in range(5): q = np.radians(k * 72 + 10); M += tornillo((np.cos(q) * .066, -.092, np.sin(q) * .066), (0, -1, 0), .0055, .004)
    return M


def goma_del(): return cubierta(.300, .062, .0585, ab=.0500)
def goma_tras(): return cubierta(.315, .092, .0880, ab=.0760)


# ------------------------------------------------------------------ tren delantero
def pinza(s, C=ORO):
    """Pinza radial monobloque de cuatro pistones."""
    a0, a1 = 116, 180; an = np.radians(np.linspace(a0, a1, 18)); arco = lambda r, k=1: [(r * np.cos(t), r * np.sin(t)) for t in an[::k]]; mar = (O_D, (1, 0, 0), (0, 0, 1)); yd = .0665; mt = (.36, .9, 0, FUNDICION)
    cu = redondea(Polygon(arco(.1745) + arco(.113, -1)), .013); oj = [affinity.rotate(redondea(Polygon([(.121, -.008), (.142, -.010), (.142, .010), (.121, .008)]), .004), g, origin=(0, 0)) for g in (131, 148, 165)]; M = Malla()
    for y0, y1 in ((.0048, .0330), (-.0048, -.0230)): M += chapa(cu, s * (yd + y0), s * (yd + y1), C, mt, .006, marco=mar)
    an2 = np.radians(np.linspace(120, 176, 14)); pu = Polygon([(.1800 * np.cos(t), .1800 * np.sin(t)) for t in an2] + [(.1585 * np.cos(t), .1585 * np.sin(t)) for t in an2[::-1]]); vent = affinity.rotate(redondea(box(.150, -.024, .1745, .024), .006), 148, origin=(0, 0)); M += chapa(redondea(pu, .006).difference(vent), s * (yd - .0215), s * (yd + .0315), C, mt, .004, marco=mar)
    for t in (133, 163): c = O_D + np.array([np.cos(np.radians(t)) * .1420, 0, np.sin(np.radians(t)) * .1420]); M += cilindro(c + LADO * s * (yd + .032), c + LADO * s * (yd + .0360), .0175, C, mt, 28, bisel=.0016) + cilindro(c + LADO * s * (yd + .0360), c + LADO * s * (yd + .0364), .0110, '#7d5a18', INOX, 24, hueco=.0085)
    for t in (118.5, 177.5): c = O_D + np.array([np.cos(np.radians(t)) * .1690, 0, np.sin(np.radians(t)) * .1690]); d = norm(np.array([-np.sin(np.radians(t)), 0, np.cos(np.radians(t))])); M += cilindro(c - d * .017 + LADO * s * .087, c + d * .020 + LADO * s * .087, .0078, ALU, INOX, 14, bisel=.001) + cilindro(c - d * .017 + LADO * s * .087, c - d * .023 + LADO * s * .087, .0100, ALU, ACERO, 6, bisel=.001)
    g = texto('TANDAS', .0085, ancho=1.15); f = O_D + np.array([np.cos(np.radians(148)), 0, np.sin(np.radians(148))]) * .1290; t = np.array([-np.sin(np.radians(148)), 0, np.cos(np.radians(148))]) * (1 if s > 0 else -1); M = estampa(M, g, (f, t, np.cross((0, s, 0), t)), '#141210', PLASTICO_LISO, .6, (.05, .2) if False else None)
    c = O_D + np.array([np.cos(np.radians(121)) * .150, s * .092, np.sin(np.radians(121)) * .150]); return M + cilindro(c, c + np.array([-.010, s * .010, .012]), .0042, ALU, INOX, 10, bisel=.0008)


def botella(rd=.155, col=ORO, guarda=guardabarros):
    """Parte no suspendida: barras interiores, pies, pinzas y guardabarros. rd = radio de los discos: las pinzas van con él."""
    M = Malla(); q_ = np.radians(148); hueco = ((rd - .155) * np.cos(q_), 0, (rd - .155) * np.sin(q_)); pz = (lambda s: pinza(s, col)) if rd == .155 else (lambda s: pinza(s, col).mueve(*hueco))
    for s in (1, -1):
        M += cilindro(barra(.060, s * YB), barra(.330, s * YB), .0205, '#d2c8b4', CROMO, 32); pie = redondea(Polygon([(-.026, -.030), (.030, -.030), (.036, .008), (.029, .128), (-.027, .128), (-.052, .112), (-.066, .090), (-.078, .060), (-.062, .040), (-.044, .030), (-.034, .008)]), .009).difference(unary_union([Point(0, 0).buffer(.0140), redondea(Polygon([(-.050, .062), (-.030, .050), (-.028, .088), (-.044, .092)]), .004)]))
        M += chapa(pie, s * (YB - .019), s * (YB + .019), GRAFITO, FUNDIDO, .005, marco=(O_D, FRENTE, EJE)) + cilindro(barra(.098, s * YB), barra(.152, s * YB), .0272, GRAFITO, FUNDIDO, 32, bisel=.004)
        M += cilindro(barra(0, s * (YB - .032)), barra(0, s * (YB + .026)), .0125, ALU, INOX, 28, bisel=.002, hueco=.0085)
        for q in (-.010, .010): M += tornillo(barra(-.0295, s * YB + q, -.012), -EJE, .0045, .0045)
        M += pz(s) + chapa(redondea(Polygon([(-.012, -.010), (.014, -.010), (.012, .040), (-.010, .040)]), .004), s * .060, s * .066, GRAFITO, FUNDIDO, .001, marco=(barra(.165, 0, .010), FRENTE, EJE))
        # latiguillo metálico con su racor
        L = curva([O_D + [np.cos(np.radians(121)) * .150 - .010, s * .102, np.sin(np.radians(121)) * .150 + .012], barra(.235, s * .086, -.052), barra(.345, s * .068, -.050), barra(.44, s * .045, -.042)], 24); M += tubo(L, .0036, '#3b3e42', (.40, .7, 0, TEJIDO), n=8) + tubo(L[:3], .0052, ACENTO, ANODIZADO, n=8)
    M += cilindro(barra(0, -.10), barra(0, .10), .011, ALU, INOX, 18); M += tubo(curva([barra(.02, .070, -.050), barra(.10, .078, -.040), barra(.24, .080, -.040)], 12), .0024, '#101112', GOMA, n=6)
    return M + guarda(O_D)


# ------------------------------------------------------------------ basculante y cadena
def basculante():
    M = Malla(); C = BRAZO; S = np.array([(-.75, -1), (.75, -1), (1, -.72), (.80, -.42), (.80, .42), (1, .72), (.75, 1), (-.75, 1), (-1, .72), (-1, -.72)])
    for s in (1, -1):
        q = S * [s, 1]; y = .128 if s > 0 else -.128; M += viga([(.585, y * .96, .398), (.470, y, .396), (.330, y * 1.02, .372), (.190, y * 1.03, .340), (.060, y * 1.02, .315), (-.052, y * 1.0, .3055)], (.074, .080, .072, .062, .058, .054), (.040, .034, .031, .029, .029, .028), C, seccion=q, n=44, ang=28)
        M += viga([(.500, y * .98, .420), (.420, y * 1.0, .458), (.300, y * 1.02, .448), (.170, y * 1.03, .402), (.080, y * 1.02, .350)], (.050, .044, .040, .036, .030), (.030, .028, .025, .024, .022), C, seccion=q, n=36, ang=28)
        y1 = y + s * .0145; ej = np.array([0, y1, EJE_T[2]]); M += caja(ej + [-.006, s * .003, 0], (.060, .008, .040), ALU, ALUMINIO, .0015, None, .005) + cilindro(ej + [0, s * .006, 0], ej + [0, s * .022, 0], .0175, '#c0c4c7' if s < 0 else GRAFITO, INOX, 6, bisel=.0015) + cilindro(ej + [0, s * .022, 0], ej + [0, s * .0245, 0], .0095, ALU, INOX, 20, hueco=.0065)
        M += cilindro(ej + [-.036, s * -.010, 0], ej + [-.080, s * -.010, 0], .0042, ALU, INOX, 10) + cilindro(ej + [-.052, s * -.010, 0], ej + [-.060, s * -.010, 0], .0080, ALU, ACERO, 6, bisel=.0008)
        for k in range(5): M += caja(ej + [-.024 + k * .009, s * .0072, .0165], (.0012, .0004, .0045), '#141516', PLASTICO_LISO, 0)
        # diábolo para el caballete
        d = np.array([.062, y + s * .013, .296]); M += torno([(0, 0), (.0110, 0), (.0110, .003), (.0068, .008), (.0068, .013), (.0110, .018), (.0110, .021), (.0060, .022), (0, .022)][::-1], 20, ACENTO, ANODIZADO, ang=28).aplica(np.diag([1, s, 1]), d) + tornillo(d + [0, s * .0215, 0], (0, s, 0), .0055, .003)
        M += cilindro((.568, s * .088, .395), (.568, s * .118, .395), .034, C, FUNDIDO, 30, bisel=.004)
    M += viga([(.500, -.120, .398), (.500, .120, .398)], .066, .120, C, lateral=(1, 0, 0), n=10) + viga([(.415, -.120, .448), (.415, .120, .448)], .040, .050, C, lateral=(1, 0, 0), n=10)
    # guardabarros trasero de carbono
    f = lambda g, r, y: (np.cos(np.radians(g)) * r, y, EJE_T[2] + np.sin(np.radians(g)) * r); an = (22, 37, 53, 70, 86, 101); w = (.070, .087, .094, .092, .080, .050); ca = (.030, .052, .064, .058, .040, .012); r0 = (.346, .340, .337, .336, .337, .341)
    J = [[f(g, r, 0) for g, r in zip(an, r0)], [f(g, r - .001, .35 * a) for g, r, a in zip(an, r0, w)], [f(g, r - .008, .80 * a) for g, r, a in zip(an, r0, w)], [f(g, r - .022, a) for g, r, a in zip(an, r0, w)], [f(g, r - .022 - c, a * 1.035) for g, r, a, c in zip(an, r0, w, ca)]]
    M += panel(jaula(J, 40, 20, quiebros=(3,), r=.004), '#141517', FIBRA, centro=True, fuera=EJE_T, esp=.003)
    for s in (1, -1): M += viga([(.225, s * .118, .438), (.238, s * .106, .500), (.226, s * .0965, .552)], (.024, .017, .024), .005, '#141517', FIBRA, n=12) + tornillo((.236, s * .1065, .500), (0, s, 0), .0045, .003)
    # pinza trasera, latiguillo y protectores de la cadena
    c = np.array([-.012, -.090, .3064 + .094]); M += caja(c + [.052, -.004, -.010], (.076, .046, .048), GRAFITO, (.45, .6, 0, FUNDICION), .007, giro('y', 24), .010) + caja((.108, -.106, .347), (.104, .012, .028), GRAFITO, FUNDIDO, .003, giro('y', -14)) + tubo(curva([(.085, -.112, .405), (.160, -.116, .425), (.300, -.112, .440), (.430, -.108, .452), (.520, -.100, .470)], 24), .0034, '#3b3e42', (.40, .7, 0, TEJIDO), n=8)
    M += panel(jaula([[(.530, .096, .452), (.400, .096, .470), (.250, .096, .458), (.100, .096, .432)], [(.530, .112, .452), (.400, .114, .470), (.250, .114, .458), (.100, .112, .432)], [(.530, .119, .444), (.400, .121, .460), (.250, .121, .446), (.100, .119, .420)]], 26, 8, quiebros=(1,)), '#141517', FIBRA, esp=.002, fuera=(.3, .100, .40))
    M += chapa(contorno(('c', (.150, .282), (.095, .262), (.030, .205), (.005, .165)), ('l', (.030, .165)), ('c', (.075, .190), (.130, .235), (.165, .272))), .1035, .1065, '#141517', FIBRA, .0008)
    return M


def cadena(a=(.648, .402), ra=.0382, b=(0, .3064), rb=.1087):
    a, b = np.array(a), np.array(b); d = b - a; L = np.linalg.norm(d); f = np.arctan2(d[1], d[0]); g = np.arcsin((rb - ra) / L); n = lambda t: np.array([np.cos(t), np.sin(t)])
    corona = [b + rb * n(t) for t in np.linspace(f - np.pi / 2 - g, f + np.pi / 2 + g, 28)]; pinon = [a + ra * n(t) for t in np.linspace(f + np.pi / 2 + g, f + 1.5 * np.pi - g, 14)]
    q = np.array(corona + pinon); q = np.vstack([q, q[:1]]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; paso = .015875; N = int(round(s[-1] / paso / 2)) * 2; u = np.linspace(0, s[-1], N + 1)[:-1]; C = np.stack([np.interp(u, s, q[:, k]) for k in (0, 1)], 1); M = Malla()
    for i in range(N):
        p, r = C[i], C[(i + 1) % N]; m = (p + r) / 2; t = norm(r - p); R = np.stack([(t[0], 0, t[1]), (0, 1, 0), (-t[1], 0, t[0])], 1); ex = i % 2; w = .0072 if ex else .0052; an = np.linspace(0, np.pi, 5); h = paso / 2; c = [(h + .0066 * np.sin(v), -.0066 * np.cos(v)) for v in an] + [(0, .0052)] + [(-h - .0066 * np.sin(v), .0066 * np.cos(v)) for v in an] + [(0, -.0052)]
        for s_ in (1, -1): M += chapa(Polygon(c), s_ * w, s_ * (w + .0017), ORO if ex else '#6d6552', (.34, .95, 0, LISO), 0).aplica(R, (m[0], .104, m[1]))
        M += cilindro((p[0], .104 - .0096, p[1]), (p[0], .104 + .0096, p[1]), .0030, '#8f8a7c', ACERO, 8) + cilindro((p[0], .104 - .0050, p[1]), (p[0], .104 + .0050, p[1]), .0050, '#4a4842', ACERO, 8)
    return M + cilindro((a[0], .092, a[1]), (a[0], .114, a[1]), .0330, '#5d6064', ACERO, 32, bisel=.002)
