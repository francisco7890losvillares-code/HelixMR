"""Kawasaki ZX-6R Cup (2004), a imagen de la moto del mod «ZX6R CUP V0.1» de X1mk_Z3 para GP Bikes.

La carrocería y la pintura están en zx6rcup_carroceria.py, medidas sobre la plantilla del mod. Las cotas de la parte ciclo (ejes,
lanzamiento, pivote, piñón, puños, estriberas y asiento) son las de su ficha física. El chasis, el motor, la horquilla y los
frenos se hacen aquí a partir de los de la 636. No se usa ningún archivo del modelo original.

Uso: python zx6rcup.py <salida.bin> [nodo ...] [sinao]     (como zx6r.py, de donde toma la mecánica que comparten)
"""
import sys
import zx6r_mecanica as mec, zx6r_puesto as pue
from zx6r import exporta
from zx6r_puesto import *
import zx6rcup_carroceria as car
from hojas import partes, suave, trama
from zx6rcup_carroceria import PRINCIPAL, SEGUNDO

# ------------------------------------------------------------------ parte ciclo: se cambia en los módulos de la 636
E = np.radians(23.4); EJE = np.array([-np.sin(E), 0, np.cos(E)]); FRENTE = np.array([np.cos(E), 0, np.sin(E)]); EJE_D, EJE_T = (1.369, 0, .2916), (0, 0, .3159); O_D = np.array(EJE_D)
def PUNO(s, y):
    """Semimanillares de carreras: 25 mm más bajos que los de la 636 y más adelante."""
    a, b = np.array([1.133, .125, .851]), np.array([1.037, .345, .831]); return (a + (b - a) * (y - .125) / .220) * [1, s, 1]
PUNO_636 = pue.PUNO(1, .322)
for m_ in (mec, pue): m_.E, m_.EJE, m_.FRENTE, m_.EJE_D, m_.EJE_T, m_.O_D = E, EJE, FRENTE, EJE_D, EJE_T, O_D
pue.PUNO = PUNO; mec.ACENTO = pue.ACENTO = AZUL = '#2a4bd0'      # anodizados azules, como los cierres del carenado

PLATA, PLATA2, ORO_H = '#a7acb1', '#7f858b', '#b88a34'


# ------------------------------------------------------------------ mecánica propia
def cizalla(m):
    """Del chasis de la 636 al de la Cup: la dirección 22 mm más atrás y el pivote 37 mm más alto; entre medias, en proporción."""
    x0, a0, a1, c1 = 1.1336, -.0224, .0054 / .5656, .037 / .5656; return m.aplica([[1 - a1, 0, 0], [0, 1, 0], [-c1, 0, 1]], (a0 + a1 * x0, 0, c1 * x0))


def subchasis():
    """Subchasis de aluminio atornillado a la doble viga, con la bandeja de la batería y la centralita."""
    M = Malla(); C = PLATA
    for s in (1, -1):
        M += viga(curva([(.664, s * .118, .668), (.590, s * .098, .722), (.345, s * .080, .806), (.150, s * .058, .868), (.030, s * .042, .916)], 22), .026, .017, C, seccion=rect(2, 2, .55, 4), n=22) + tubo(curva([(.604, s * .124, .556), (.500, s * .100, .640), (.360, s * .086, .744), (.262, s * .074, .826)], 16), .0105, C, FUNDIDO, n=12)
        for (x, z), pol in (((.664, .668), [(.712, .628), (.668, .596), (.640, .660), (.652, .694), (.690, .690)]), ((.604, .556), [(.640, .520), (.598, .510), (.584, .552), (.592, .580), (.624, .578)])): M += chapa(redondea(Polygon(pol), .012), s * .126, s * .138, C, FUNDIDO, bisel=.002) + cilindro((x, s * .137, z), (x, s * .1395, z), .0125, ALU, INOX, 20) + tornillo((x, s * .1395, z), (0, s, 0), .0085, .006)
    for x, y, z in ((.345, .080, .806), (.150, .058, .868)): M += viga([(x, -y, z), (x, y, z)], .020, .020, C, seccion=rect(2, 2, .55, 4), lateral=(1, 0, 0), n=6)
    return M + caja((.480, 0, .765), (.210, .130, .056), '#101112', PLASTICO, .006, giro('y', 16), .012) + caja((.390, 0, .812), (.110, .090, .024), '#2a2d30', FUNDIDO, .003, giro('y', 14), .006) + tubo(curva([(.560, .040, .765), (.600, .060, .735), (.660, .080, .725)], 10), .0065, '#0e0f10', TELA, n=8)


def escape():
    """Colectores de la 636 bajo el motor de la Cup y un silencioso largo y alto, al estilo de 2004."""
    M = colectores().mueve(-.020, 0, .041)
    c = curva([(.760, 0, .229), (.680, 0, .227), (.600, -.012, .230), (.530, -.036, .245), (.472, -.068, .276), (.432, -.112, .303), (.406, -.160, .318), (.388, -.187, .368), (.376, -.190, .420), (.372, -.187, .462)], 60); M += tinta_calor(tubo(c, np.interp(np.linspace(0, 1, 60), [0, .10, .32, .44, 1], [.038, .048, .048, .029, .0265]), TIT, TITANIO, n=26, arriba=(.3, 1, 0)), c, [(0, '#7b6a5a'), (.35, '#6a5a78'), (.55, '#5a6a92'), (.8, '#8a8680'), (1, '#97928b')])
    a, b = np.array([.374, -.187, .452]), np.array([-.052, -.216, .662]); u = norm(b - a); L = np.linalg.norm(b - a); lat = norm(np.cross((0, 0, 1), u)); up = np.cross(u, lat); an = np.arange(32) / 32 * 2 * np.pi; se = lambda v: np.sign(v) * np.abs(v) ** .86; H = np.stack([.0595 * se(np.sin(an)), .0500 * se(np.cos(an))], 1)
    sec = lambda t, k: a + u * t * L + (H[:, :1] * k) * up + (H[:, 1:] * k) * lat; r = lambda S, col, mat, ang=30: orienta(rejilla(np.stack(S), col, mat, cierra_v=True, ang=ang), a + u * L * .5)
    M += r([sec(-.01, .50), sec(.03, .56), sec(.07, .76), sec(.115, .96), sec(.130, .985)], '#8d8983', TITANIO, 50) + r([sec(.130, 1.0), sec(.135, 1.018), sec(.150, 1.018), sec(.155, 1.0)], '#2a2c2f', ANODIZADO) + r([sec(.155, 1.0), sec(.40, 1.008), sec(.66, 1.008), sec(.875, 1.0)], '#b3b0aa', TITANIO, 60) + r([sec(.875, 1.0), sec(.880, 1.018), sec(.895, 1.018), sec(.900, 1.0)], '#2a2c2f', ANODIZADO)
    M += r([sec(.900, 1.0), sec(.935, .97), sec(.975, .86), sec(1.0, .66), sec(.985, .56), sec(.93, .54)], '#141517', FIBRA, 50) + cilindro(a + u * L * .90, a + u * L * 1.012, .0265, '#8a857e', TITANIO, 32, hueco=.0235, bisel=.0012) + cilindro(a + u * L * .92, a + u * L * .925, .0235, '#0b0b0c', PLASTICO, 24)
    for t in (.143, .888):
        for k in range(12): g = k / 12 * 2 * np.pi; d = up * np.sin(g) * .0595 + lat * np.cos(g) * .0500; p = a + u * L * t + d * 1.02; M += cilindro(p, p + norm(d) * .0016, .0024, '#c9ccd0', ACERO, 8)
    # abrazadera y pletina aligerada hasta el subchasis
    q = a + u * L * .44; M += r([sec(.425, 1.012), sec(.427, 1.05), sec(.453, 1.05), sec(.455, 1.012)], '#141517', FIBRA); p = redondea(Polygon([(.162, -.012), (.212, -.014), (.262, .100), (.330, .206), (.322, .234), (.250, .258), (.232, .240), (.200, .110)]), .010)
    for x, z, d in ((.199, .036, .0135), (.216, .078, .0125), (.234, .118, .0125), (.253, .158, .0145), (.274, .202, .0175)): p = p.difference(Point(x, z).buffer(d))
    M += chapa(p, -.002, .002, GRAFITO, ANODIZADO, bisel=.0006).aplica(giro('x', -19), (0, -.152, .598)); R = giro('x', -19)
    for x, z in ((.187, .000), (.316, .218), (.246, .243)): M += tornillo(R @ [x, -.002, z] + [0, -.152, .598], R @ [0, -1, 0], .0065, .005)
    f = q + u * L * .215; return estampa(M, texto('TANDAS', .0200, ancho=1.30, espacio=.05, inclina=12), (f, -u, up), '#15171a', PLASTICO_LISO, .45, (.02, .09))


def basculante():
    """Doble viga de aluminio con refuerzo superior en celosía, tensores, apoyos para el caballete y pinza trasera."""
    M = Malla(); C = PLATA2; S = np.array([(-.75, -1), (.75, -1), (1, -.72), (.80, -.42), (.80, .42), (1, .72), (.75, 1), (-.75, 1), (-1, .72), (-1, -.72)]); zt = EJE_T[2]
    for s in (1, -1):
        q = S * [s, 1]; y = s * .128; M += viga([(.566, y * .96, .435), (.470, y, .425), (.340, y * 1.01, .397), (.200, y * 1.02, .363), (.070, y * 1.01, .331), (-.050, y, .3165)], (.076, .084, .078, .068, .060, .054), (.040, .036, .033, .031, .030, .029), C, seccion=q, n=44, ang=28)
        M += viga([(.505, y * .97, .458), (.435, y * .99, .507), (.352, y, .510), (.225, y * 1.01, .446), (.092, y * 1.01, .362)], (.040, .034, .032, .030, .026), (.026, .024, .022, .021, .020), C, seccion=rect(2, 2, .5, 4), n=36)
        for x0, z0, x1, z1 in ((.372, .425, .392, .498), (.262, .400, .250, .448), (.372, .425, .262, .452)): M += tubo([(x0, y, z0), ((x0 + x1) / 2, y * 1.003, (z0 + z1) / 2), (x1, y, z1)], .0095, C, FUNDIDO, n=12)
        ej = np.array([0, y + s * .0145, zt]); M += caja(ej + [-.006, s * .003, 0], (.060, .008, .040), ALU, ALUMINIO, .0015, None, .005) + cilindro(ej + [0, s * .006, 0], ej + [0, s * .022, 0], .0175, '#c0c4c7' if s < 0 else GRAFITO, INOX, 6, bisel=.0015) + cilindro(ej + [0, s * .022, 0], ej + [0, s * .0245, 0], .0095, ALU, INOX, 20, hueco=.0065)
        M += cilindro(ej + [-.036, s * -.010, 0], ej + [-.080, s * -.010, 0], .0042, ALU, INOX, 10) + cilindro(ej + [-.052, s * -.010, 0], ej + [-.060, s * -.010, 0], .0080, ALU, ACERO, 6, bisel=.0008)
        d = np.array([.062, y + s * .013, zt - .010]); M += torno([(0, 0), (.0110, 0), (.0110, .003), (.0068, .008), (.0068, .013), (.0110, .018), (.0110, .021), (.0060, .022), (0, .022)][::-1], 20, AZUL, ANODIZADO, ang=28).aplica(np.diag([1, s, 1]), d) + tornillo(d + [0, s * .0215, 0], (0, s, 0), .0055, .003)
        M += cilindro((.551, s * .088, .432), (.551, s * .118, .432), .036, C, FUNDIDO, 30, bisel=.004)
    M += viga([(.484, -.120, .426), (.484, .120, .426)], .070, .110, C, lateral=(1, 0, 0), n=10) + viga([(.394, -.120, .508), (.394, .120, .508)], .032, .036, C, lateral=(1, 0, 0), n=10)
    # pinza trasera, latiguillo, guía de la cadena y aleta de protección
    c = np.array([-.012, -.090, zt + .094]); M += caja(c + [.052, -.004, -.010], (.076, .046, .048), GRAFITO, (.45, .6, 0, FUNDICION), .007, giro('y', 24), .010) + caja((.108, -.106, zt + .041), (.104, .012, .028), GRAFITO, FUNDIDO, .003, giro('y', -14)) + tubo(curva([(.085, -.112, zt + .099), (.160, -.118, .436), (.290, -.114, .470), (.400, -.108, .520), (.500, -.100, .520)], 24), .0034, '#3b3e42', (.40, .7, 0, TEJIDO), n=8)
    M += panel(jaula([[(.500, .096, .500), (.390, .096, .512), (.250, .096, .486), (.120, .096, .446)], [(.500, .112, .500), (.390, .114, .512), (.250, .114, .486), (.120, .112, .446)], [(.500, .119, .490), (.390, .121, .500), (.250, .121, .474), (.120, .119, .434)]], 26, 8, quiebros=(1,)), '#141517', FIBRA, esp=.002, fuera=(.3, .100, .42))
    return M + chapa(contorno(('c', (.160, .290), (.098, .268), (.032, .208), (.002, .160)), ('l', (.030, .160)), ('c', (.078, .190), (.136, .238), (.174, .278))), .1035, .1065, '#141517', FIBRA, .0008)


def llanta(color):
    """Llanta de tres palos anchos y huecos, uno de ellos hacia arriba."""
    def aro(ancho, rl=.2285, buje=.046):
        a = ancho; M = torno([(rl - .004, a - .010), (rl, a - .006), (rl + .0008, a - .002), (rl - .002, a), (rl - .010, a - .0005), (rl - .019, a - .008), (rl - .026, a * .66), (rl - .030, 0), (rl - .026, -a * .66), (rl - .019, -a + .008), (rl - .010, -a + .0005), (rl - .002, -a), (rl + .0008, -a + .002), (rl, -a + .006), (rl - .004, -a + .010)][::-1], 108, color, PINTURA, ang=28); c = M.P.mean(1); k = np.abs(c[:, 1]) < a * .5
        if (M.N.mean(1)[k] * c[k] * [1, 0, 1]).sum() > 0: M = Malla(M.P[:, ::-1], -M.N[:, ::-1], M.C[:, ::-1], M.M, M.U[:, ::-1])
        M += torno([(rl - .010, a - .012), (rl - .022, a * .55), (rl - .024, 0), (rl - .022, -a * .55), (rl - .010, -a + .012)], 72, '#1c1d1f', PLASTICO_LISO, ang=60)
        # palos y cubo en un solo cuerpo: contorno con acuerdos grandes y sección redondeada
        r1 = rl - .0275; tri = Point(0, 0).buffer(buje * 1.60, 40); palo = [(0, -.040), (.100, -.0385), (.150, -.043), (.180, -.050), (r1 + .004, -.058), (r1 + .004, .058), (.180, .050), (.150, .043), (.100, .0385), (0, .040)]; g = unary_union([tri] + [affinity.rotate(Polygon(suave(np.array(palo) * 1000, 6, 60, True) / 1000), 90 + 120 * i, origin=(0, 0)) for i in range(3)]); g = g.buffer(.020, quad_segs=10).buffer(-.040, quad_segs=10).buffer(.020, quad_segs=10).intersection(Point(0, 0).buffer(r1 + .0015, 60))
        w = .024; lib = g.boundary.difference(Point(0, 0).buffer(r1 + .0005, 60).boundary.buffer(.0016)); L = [np.asarray(q.coords) for d in (.0012, .0040, .0085, .0150) for q in partes(g.buffer(-d).boundary) if q.length > .05]; v, f = triangula([densifica(r, .007) for r in anillos(g)], [densifica(q, .007) for q in L], trama(g.buffer(-.0190), .0085), dentro=g)
        pt = shapely.points(v); d = shapely.distance(lib, pt); e = np.stack([shapely.distance(lib, shapely.points(v + h)) - shapely.distance(lib, shapely.points(v - h)) for h in ((.0004, 0), (0, .0004))], 1); fuera = -norm(e); r = np.hypot(*v.T); H = np.interp(r, [.040, .070, .100, .140, .180, .205], [a * .30 + .026, a * .20 + .024, .024, .0225, .0245, .028]); u = np.clip(1 - d / w, 0, 1); y = H * np.sqrt(1 - u * u); n = norm(np.stack([fuera[:, 0] * H * u, w * np.sqrt(1 - u * u) + 1e-6, fuera[:, 1] * H * u], 1))
        for sg in (1, -1): M += _cara(np.stack([v[:, 0], sg * y, v[:, 1]], 1), f, n * [1, sg, 1], color)
        M += orienta(torno([(.012, .062), (buje * .74, .062), (buje * .92, .056), (buje, .044), (buje, -.044), (buje * .92, -.056), (buje * .74, -.062), (.012, -.062)], 48, color, PINTURA, ang=30), (0, 0, 0)); g0 = np.radians(30); q = lambda r, y, t=0: (np.cos(g0 + t) * r, y, np.sin(g0 + t) * r)
        return M + tubo([q(rl - .030, .012), q(rl - .058, .016, .01)], .0032, '#a9adb0', ACERO, n=8) + cilindro(q(rl - .058, .016, .01), q(rl - .066, .0165, .011), .0042, '#1a1b1c', PLASTICO, 10, bisel=.001)
    return aro


def _cara(V, f, N, color):
    c = np.cross(V[f[:, 1]] - V[f[:, 0]], V[f[:, 2]] - V[f[:, 0]]); o = (c * N[f].sum(1)).sum(1) < 0; f = f.copy(); f[o] = f[o][:, ::-1]; return de_indices(V, f, color, PINTURA, N=N)


# ------------------------------------------------------------------ puesto
C_CUADRO, N_CUADRO, K_CUADRO = np.array([1.160, 0, .913]), norm((-.643, 0, .766)), .92      # centro, cara y tamaño del cuadro, metido detrás de la cúpula


def al_cuadro(m):
    """Lleva la pantalla de la 636 a su sitio en la Cup."""
    B = lambda n: np.stack([norm(np.array([0, 0, 1.0]) - n * n[2]), (0, 1.0, 0), n], 1); R = B(N_CUADRO) @ B(N_P).T * K_CUADRO; return m.aplica(R, C_CUADRO - R @ C_P)


def cuadro_cup():
    """La misma pantalla, en una araña de tubo sujeta a la dirección, y la repisa de carbono bajo la cúpula."""
    b = car._cupula()[0]; f = np.linspace(1, .45, len(b))[:, None]; F = lambda k, dx, dz: b * [1, k, 1] + np.array([[dx, 0, dz]]) * f; R = np.stack([F(.975, -.005, -.006), F(.84, -.016, -.022), F(.66, -.030, -.040), F(.50, -.044, -.052)])
    M = caja_cuadro(); M = al_cuadro(M.filtra(((M.P - C_P) @ N_P).min(1) > -.0303)) + panel(R, '#141517', FIBRA, esp=0, fuera=(1.24, .03, .80)).doble()
    for s in (1, -1): M += tubo(curva([(1.098, s * .020, .850), (1.150, s * .070, .850), (1.215, s * .114, .845), (1.250, s * .137, .841)], 14), .0060, PLATA, FUNDIDO, n=10) + tubo(curva([(1.150, s * .070, .850), (1.180, s * .062, .868), (1.186, s * .050, .892)], 10), .0052, PLATA, FUNDIDO, n=10)
    return M + tubo(curva([(1.182, .018, .893), (1.200, .024, .866), (1.180, .034, .838), (1.140, .046, .812)], 14), .0055, '#0e0f10', TELA, n=9)


def nodos(solo=()):
    N = []; eje_maneta = lambda s: tuple(PUNO(s, .195) + triedro(s)[:, 0] * .034)
    def pon(nombre, f, **k):
        if not solo or nombre in solo: N.append(dict(nombre=nombre, malla=f(), **k))
    pon('carenado', car.carenado); pon('deposito', lambda: car.deposito() + car.tapas()); pon('colin', lambda: car.colin() + car.asiento()); pon('cuadro', cuadro_cup)
    pon('chasis', lambda: cizalla(chasis(PLATA, '#8a9095', False, '#8e9398', (1.1434, 0, .822), 1)) + subchasis()); pon('motor', lambda: motor(None, False, False).mueve(-.020, 0, .041) + radiador().mueve(-.034, 0, .022) + escape() + estriberas().mueve(-.040, 0, .035))
    pon('direccion', lambda: direccion(ORO_H, -.028, False), padre='giro'); pon('punoIzq', lambda: puno(1), padre='giro'); pon('punoDer', lambda: puno(-1), padre='giro', pivote=tuple(PUNO(-1, .3)))
    pon('manetaIzq', lambda: maneta(1), padre='giro', pivote=eje_maneta(1)); pon('manetaDer', lambda: maneta(-1), padre='giro', pivote=eje_maneta(-1))
    pon('botella', lambda: botella(.140, '#33363a', car.guardabarros), padre='desliza'); pon('basculante', basculante, padre='brazo'); pon('cadena', lambda: cadena((.628, .443), .0382, (0, .3159), .1138), padre='brazo')
    for n, f, eje, padre in (('ruedaDel', lambda: rueda_del(llanta(PRINCIPAL), .140, 'PIRELLI'), EJE_D, 'desliza'), ('ruedaTras', lambda: rueda_tras(llanta(SEGUNDO), 45, 'PIRELLI'), EJE_T, 'brazo')): pon(n, lambda: f().mueve(*eje), pivote=eje, padre=padre)
    for n, f, eje, padre in (('gomaDel', lambda: cubierta(.299, .061, .0585, ab=.0500), EJE_D, 'desliza'), ('gomaTras', lambda: cubierta(.324, .104, .0880, ab=.0760), EJE_T, 'brazo')): pon(n, lambda: f().mueve(*eje), pivote=eje, uv=1.0, grupo='goma', padre=padre)
    pon('pantalla', lambda: al_cuadro(pantalla()), uv=1.0, grupo='pantalla'); pon('cristales', car.cupula, grupo='cristal'); return N


if __name__ == '__main__':
    meta = dict(ejeDel=list(EJE_D), ejeTras=list(EJE_T), ejeDir=EJE.tolist(), pivDir=[1.1308, 0, .80], pivBasc=[.551, 0, .432], punos=[[PUNO(s, .322).tolist(), triedro(s).T.tolist()] for s in (1, -1)], pantalla=[C_CUADRO.tolist(), N_CUADRO.tolist()],
                postura=dict(manos=(PUNO(1, .322) - PUNO_636).round(4).tolist(), pies=[-.040, 0, .035], asiento=[-.015, 0, .030]))      # cuánto se mueven las manos, los pies y la cadera respecto a la 636
    exporta(sys.argv[1], nodos([q for q in sys.argv[2:] if q != 'sinao']), meta, 'sinao' not in sys.argv)
