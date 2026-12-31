"""Lo que comparten las Superbikes de carreras: montaje de la parte ciclo, motor, ruedas, puesto de conducción y piezas de chasis.

Cada moto es un módulo (cbr1000rr.py…) con su ficha de cotas G, su carrocería, su chasis, su basculante y su escape. La mecánica de base es
la de la ZX-6R, puesta en las cotas de cada una. Las ruedas, las gomas y el cuatro en línea son los mismos para todas y van una sola vez,
en el modelo sbk, que se los presta (presta, en los datos del modelo: de quién, qué piezas y en qué sitio).

Uso: python superbikes.py <módulo | sbk> <salida.bin> [nodo ...] [sinao]
"""
import importlib, sys
import zx6r_mecanica as mec, zx6r_puesto as pue
from zx6r import exporta
from zx6r_puesto import *
from carena import *

NEGRO = '#141517'; LLANTA_SBK = Tinta('#b98c42', 7)
PUNO_636, ESTRIBO_636 = pue.PUNO(1, .322), np.array([.540, 0, .350])


class Cotas:
    """Cotas de una moto: ejes, lanzamiento, dirección, puños, estriberas y pantalla."""
    def __init__(s, grados, eje_d, eje_t, tija, puno, caida, estribo, asiento, pivote, pinon, cuadro, inclina=.62, disco=.160):
        s.E = np.radians(grados); s.EJE = np.array([-np.sin(s.E), 0, np.cos(s.E)]); s.FRENTE = np.array([np.cos(s.E), 0, np.sin(s.E)]); s.EJE_D, s.EJE_T = (eje_d[0], 0, eje_d[1]), (0, 0, eje_t); s.O_D = np.array(s.EJE_D); s.tija = np.array([tija[0], 0, tija[1]])
        s.puno, s.caida, s.estribo, s.asiento, s.pivote, s.pinon, s.disco = np.asarray(puno, float), norm(caida), np.array([estribo[0], 0, estribo[1]]), np.asarray(asiento, float), pivote, pinon, disco; s.C_C, s.N_C = np.array([cuadro[0], 0, cuadro[1]]), norm((-inclina, 0, np.sqrt(1 - inclina ** 2)))
    def PUNO(s, l, y): return (s.puno + s.caida * (y - s.puno[1]) / s.caida[1]) * [1, l, 1]
    def motor_en(s): return np.array([s.pinon[0] - .648, 0, s.pinon[1] - .402])      # lo que se mueve el motor respecto al de la 636
    def pipa(s, z): return s.tija + s.EJE * (z - s.tija[2]) / s.EJE[2]      # punto del eje de la dirección a una altura
    def monta(s, acento):
        for m in (mec, pue): m.E, m.EJE, m.FRENTE, m.EJE_D, m.EJE_T, m.O_D = s.E, s.EJE, s.FRENTE, s.EJE_D, s.EJE_T, s.O_D
        pue.PUNO = s.PUNO; mec.ACENTO = pue.ACENTO = acento


# ------------------------------------------------------------------ hojas de carrocería
def cortes(T, popa=.28, U=(0, .012, .06, .16, .34, .62, 1.0), P=(.3, .65, 1.0)):
    """Filas del casco del carenado, de arriba abajo. Cada una es la planta de la moto a una altura: un morro redondo que se abre hasta el
    ancho del costado. T: (alto, proa, medio ancho, largo del morro[, cuánto cae del morro al costado, forma, medio ancho a popa])."""
    F = []
    for z, x, w, l, *r in T: cae, p, wp = (*r, *(0, 2.0, .85 * w)[len(r):]); xm = x - l; F.append([(x - l * u, w * (1 - (1 - u) ** p) ** (1 / p), z - cae * u) for u in U] + [(xm - (xm - popa) * f, w + (wp - w) * f, z - cae) for f in P])
    return F


RODILLA = ((0, 0), (.38, .015), (.72, .10), (.90, .27), (.93, .48), (.86, .72), (.78, 1.0))      # sección de un depósito con el hueco de las rodillas


def secciones(E, forma=((0, 0), (.36, .012), (.70, .085), (.90, .25), (.985, .47), (1.0, .70), (.95, 1.0))):
    """Filas de la lona a partir de (x, alto, bajo, medio ancho[, forma]) en cada estación."""
    F = []
    for i in range(len(forma)): F.append([(x, w * (fo or forma)[i][0], a - (a - b) * (fo or forma)[i][1]) for x, a, b, w, fo in [(*e, None) if len(e) == 4 else e for e in E]])
    return F


def aleta(eje, R=(.330, .327, .316, .297, .262, .205, .120), Y=(0, .032, .054, .067, .073, .076, .079), a0=52, a1=176, n=11):
    """Hoja del guardabarros, que envuelve la rueda: filas del centro al costado, de delante atrás. eje = centro de la rueda."""
    a = np.radians(np.linspace(a0, a1, n)); return Carena([[(eje[0] + r * np.cos(t), y, eje[2] + r * np.sin(t)) for t in a] for r, y in zip(R, Y)], 'a', (eje[0], 0, eje[2]))


# ------------------------------------------------------------------ piezas de chasis
def espejada(f): return unir(*[f(s) for s in (1, -1)])


def doble_viga(cam, alto, ancho, placa, G, color=GRAFITO, tapa='#2b2e32', mat=FUNDIDO, bulones=(), y_placa=(.126, .150), seccion=None):
    """Doble viga de aluminio: larguero por sus puntos, placa del basculante, pipa de dirección, puentes y anclajes del motor."""
    M = Malla(); C = color; px, pz = G.pivote; a, b = y_placa
    for s in (1, -1):
        M += viga(np.asarray(cam) * [1, s, 1], alto, ancho, C, mat, seccion=(SEC_VIGA_ if seccion is None else seccion) * [s, 1], n=54, ang=28); pl = redondea(Polygon(placa), .016); M += chapa(pl, s * a, s * b, C, mat, bisel=.004) + chapa(pl.buffer(-.013), s * b, s * (b + .0012), tapa, ANODIZADO, bisel=.0008)
        M += cilindro((px, s * (b - .002), pz), (px, s * (b + .008), pz), .0230, ALU, INOX, 30, bisel=.002, hueco=.0125) + cilindro((px, s * b, pz), (px, s * (b + .0045), pz), .0125, '#1a1b1d', PLASTICO, 6)
        for x, y, z in bulones: M += cilindro((x, s * (y - .012), z), (x, s * (y + .003), z), .0165, C, mat, 24, bisel=.002) + tornillo((x, s * (y + .003), z), (0, s, 0), .0080, .0060)
    z0 = G.tija[2]; M += cilindro(G.pipa(z0 - .012), G.pipa(z0 + .112), .037, C, mat, 32, bisel=.004) + viga([G.pipa(z0 + .045) - [.03, 0, 0], G.pipa(z0 + .01) - [.12, 0, 0]], .070, (.10, .22), C, mat, n=8)
    return M + viga([(px + .035, -.125, pz + .110), (px + .035, .125, pz + .110)], .050, .040, C, mat, lateral=(1, 0, 0), n=8) + viga([(px - .008, -.125, pz - .095), (px - .008, .125, pz - .095)], .045, .040, C, mat, lateral=(1, 0, 0), n=8)


SEC_VIGA_ = np.array([(-.70, -1), (.55, -1), (.92, -.86), (1.0, -.55), (.78, -.30), (.78, .34), (1.0, .60), (.92, .88), (.55, 1), (-.70, 1), (-1, .8), (-1, -.8)])


def amortiguador(a, b, muelle, botella_=((-.075, .640), (-.075, .690)), x=.545):
    """Amortiguador trasero con su muelle y su depósito de gas, más la bieleta."""
    a, b = np.array([a[0], 0, a[1]]), np.array([b[0], 0, b[1]]); u = norm(b - a); L = np.linalg.norm(b - a); B = base(b - a); w = np.linspace(0, 1, 150) * 7.2 * 2 * np.pi; r = .0355 - .003 * np.abs(np.linspace(-1, 1, 150)) ** 8
    M = cilindro(a, a + u * L * .52, .0125, '#c9ccd0', CROMO, 16) + cilindro(a + u * L * .50, b, .0235, '#1d1f22', ANODIZADO, 24, bisel=.002) + tubo(a + np.stack([np.cos(w) * r, np.sin(w) * r, (.10 + .70 * np.linspace(0, 1, 150)) * L], 1) @ B.T, .0056, muelle, PLASTICO_BRILLO, n=7)
    for k in (.07, .83, .87): M += cilindro(a + u * L * k, a + u * L * (k + .025), .041 if k < .84 else .037, ORO if k > .5 else GRAFITO, ANODIZADO, 28, bisel=.0015)
    p, q = [np.array([x, y, z]) for y, z in botella_]; q[0] += .09; return M + cilindro(p, q, .0225, ORO, ANODIZADO, 24, bisel=.003) + tubo(curva([b - u * .01, (b + p) / 2 + [0, -.02, .01], p + [.03, 0, .02]], 8), .006, '#1a1b1d', GOMA, n=8) + viga([a - [0, 0, .008], a - [.078, 0, .055], a + [.022, 0, -.100]], .034, .040, GRAFITO, n=14)


def subchasis(cam, cam2, color=GRAFITO, r=(.0125, .0105)): return espejada(lambda s: tubo(curva(np.asarray(cam) * [1, s, 1], 20), r[0], color, FUNDIDO, n=10) + tubo(curva(np.asarray(cam2) * [1, s, 1], 16), r[1], color, FUNDIDO, n=10))


def puntas(y, zt, color, tensor='#c0c4c7', diabolo=ORO):
    """Remates de un basculante por el lado de y: tensor de la cadena, tuerca del eje y diábolo para el caballete."""
    s = np.sign(y); ej = np.array([0, y, zt]); M = caja(ej + [-.006, s * .003, 0], (.064, .008, .042), ALU, ALUMINIO, .0015, None, .005) + cilindro(ej + [0, s * .006, 0], ej + [0, s * .020, 0], .0175, tensor if s < 0 else GRAFITO, INOX, 6, bisel=.0015) + cilindro(ej + [0, s * .020, 0], ej + [0, s * .0225, 0], .0095, ALU, INOX, 20, hueco=.0065)
    M += cilindro(ej + [-.036, s * -.014, 0], ej + [-.080, s * -.014, 0], .0042, ALU, INOX, 10) + cilindro(ej + [-.052, s * -.014, 0], ej + [-.060, s * -.014, 0], .0080, ALU, ACERO, 6, bisel=.0008)
    d = np.array([.066, y + s * .002, zt - .008]); return M + torno([(0, 0), (.0110, 0), (.0110, .003), (.0068, .008), (.0068, .013), (.0110, .018), (.0110, .021), (.0060, .022), (0, .022)][::-1], 18, diabolo, ANODIZADO, ang=28).aplica(np.diag([1, s, 1]), d) + tornillo(d + [0, s * .0215, 0], (0, s, 0), .0055, .003)


def freno_tras(zt, camino, abajo=False):
    """Pinza trasera con su soporte, latiguillo, protector de la cadena y aleta de seguridad de la corona."""
    k = -1 if abajo else 1; c = np.array([-.012 if not abajo else .035, -.090, zt + k * .094]); M = caja(c + [.052, -.004, -.010 * k], (.076, .046, .048), GRAFITO, (.45, .6, 0, FUNDICION), .007, giro('y', 24 * k), .010) + caja((.092, -.104, zt + .036 * k), (.104, .012, .028), GRAFITO, FUNDIDO, .003, giro('y', -14 * k)) + tubo(curva([(.085, -.112, zt + .099 * k), *camino], 24), .0034, '#3b3e42', (.40, .7, 0, TEJIDO), n=8)
    return M + chapa(contorno(('c', (.160, zt - .026), (.098, zt - .048), (.032, zt - .108), (.002, zt - .156)), ('l', (.030, zt - .156)), ('c', (.078, zt - .126), (.136, zt - .078), (.174, zt - .038))), .1035, .1065, NEGRO, FIBRA, .0008)


def brazo_calado(perfil, hueco, y=.128, grueso=.030, color=BRAZO, bisel=.007, mat=FUNDIDO):
    """Brazo de basculante mecanizado: perfil visto de lado, con su ventana, y los cantos muy redondeados."""
    p = redondea(Polygon(perfil), .012); w = redondea(Polygon(hueco), .014) if hueco is not None else None; q = p.difference(w) if w is not None else p; a, b = abs(y) - grueso / 2, abs(y) + grueso / 2; s = np.sign(y)
    M = chapa(q, s * a, s * b, color, mat, bisel, ang=50); return M + (chapa(w.buffer(.004), s * (abs(y) - .003), s * (abs(y) + .003), '#0e0f10', PLASTICO, 0) if w is not None else Malla())


# ------------------------------------------------------------------ ruedas
def llanta10(color=LLANTA_SBK, palos=10):
    """Llanta forjada de diez palos finos, de carreras."""
    def aro(ancho, rl=.2285, buje=.046):
        a = ancho; M = torno([(rl - .004, a - .010), (rl, a - .006), (rl + .0008, a - .002), (rl - .002, a), (rl - .010, a - .0005), (rl - .019, a - .008), (rl - .026, a * .66), (rl - .030, 0), (rl - .026, -a * .66), (rl - .019, -a + .008), (rl - .010, -a + .0005), (rl - .002, -a), (rl + .0008, -a + .002), (rl, -a + .006), (rl - .004, -a + .010)][::-1], 96, color, PINTURA, ang=28); c = M.P.mean(1); k = np.abs(c[:, 1]) < a * .5
        if (M.N.mean(1)[k] * c[k] * [1, 0, 1]).sum() > 0: M = Malla(M.P[:, ::-1], -M.N[:, ::-1], M.C[:, ::-1], M.M, M.U[:, ::-1])
        M += torno([(rl - .010, a - .012), (rl - .022, a * .55), (rl - .024, 0), (rl - .022, -a * .55), (rl - .010, -a + .012)], 64, '#1c1d1f', PLASTICO_LISO, ang=60); r1 = rl - .0265; S = np.array([(-.80, -1), (.80, -1), (1, -.80), (1, -.58), (.62, -.44), (.62, .44), (1, .58), (1, .80), (.80, 1), (-.80, 1), (-1, .80), (-1, .58), (-.62, .44), (-.62, -.44), (-1, -.58), (-1, -.80)])
        for k in range(palos): r = np.array([buje * .80, .075, .120, .165, r1 - .012, r1 + .002]); M += viga(np.stack([r, 0 * r, 0 * r], 1), (.0250, .0195, .0155, .0150, .0210, .0400), (min(.090, a * 1.75), .064, .050, .044, min(.052, a), min(.070, a * 1.3)), color, PINTURA, seccion=S, n=13, tapas=False, ang=26).gira('y', k * 360 / palos + 18)
        M += orienta(torno([(.012, .062), (buje * .74, .062), (buje * .92, .056), (buje, .044), (buje * .94, .026), (buje * .94, -.026), (buje, -.044), (buje * .92, -.056), (buje * .74, -.062), (.012, -.062)], 44, color, PINTURA, ang=30), (0, 0, 0))
        return M + tubo([(rl - .030, .012, 0), (rl - .058, .016, .002)], .0032, '#a9adb0', ACERO, n=8) + cilindro((rl - .058, .016, .002), (rl - .066, .0165, .0025), .0042, '#1a1b1c', PLASTICO, 10, bisel=.001)
    return aro


def cuatro():
    """Motor de cuatro en línea con su radiador y sus colectores, en el sitio del de la 636: piñón en (.648, .402)."""
    return mec.motor(None, False, False) + radiador().mueve(-.006, 0, .015) + colectores().mueve(-.004, 0, .011)


def ruedas():
    """Las dos ruedas y las dos gomas, centradas en su eje."""
    N = [dict(nombre='ruedaDel', malla=rueda_del(llanta10(), .160, 'PIRELLI'), padre='desliza'), dict(nombre='ruedaTras', malla=rueda_tras(llanta10(), 40, 'PIRELLI'), padre='brazo')]; g = dict(uv=1.0, grupo='goma')
    return N + [dict(nombre='gomaDel', malla=cubierta(.296, .071, .0590, ab=.0500), padre='desliza', **g), dict(nombre='gomaTras', malla=cubierta(.323, .114, .0945, ab=.0760), padre='brazo', **g)]


# ------------------------------------------------------------------ montaje
def al_cuadro(m, G, k=.92):
    """Lleva la pantalla de la 636 a su sitio."""
    B = lambda n: np.stack([norm(np.array([0, 0, 1.0]) - n * n[2]), (0, 1.0, 0), n], 1); R = B(G.N_C) @ B(N_P).T * k; return m.aplica(R, G.C_C - R @ C_P)


def cuadro(G):
    M = caja_cuadro(); M = al_cuadro(M.filtra(((M.P - C_P) @ N_P).min(1) > -.0303), G); c, t = G.C_C, G.pipa(G.C_C[2] - .045)
    return M + espejada(lambda s: tubo(curva([t + [.012, s * .020, -.010], c + [-.010, s * .046, -.052], c + [.020, s * .056, -.028]], 12), .0060, '#2b2e32', FUNDIDO, n=10)) + tubo(curva([c + [.015, .018, -.020], c + [.030, .024, -.048], c + [.005, .034, -.080], t + [.03, .046, -.05]], 14), .0055, '#0e0f10', TELA, n=9)


def nodos(B, solo=()):
    G = B.G; N = []; D = B.D; eje_maneta = lambda s: tuple(G.PUNO(s, .195) + triedro(s)[:, 0] * .034)
    def pon(nombre, f, **k):
        if not solo or nombre in solo: N.append(dict(nombre=nombre, malla=f(), **k))
    pon('carenado', lambda: B.carenado().mueve(*D)); pon('deposito', lambda: B.deposito().mueve(*D)); pon('colin', lambda: B.colin().mueve(*D)); pon('cuadro', lambda: cuadro(G)); pon('chasis', B.chasis)
    pon('escape', lambda: B.escape() + estriberas().mueve(*(G.estribo - ESTRIBO_636)))
    if hasattr(B, 'propulsor'): pon('motor', B.propulsor)      # las que no llevan el cuatro en línea de todas
    pon('direccion', lambda: direccion(B.HORQUILLA, B.TIJA, False), padre='giro'); pon('punoIzq', lambda: puno(1), padre='giro'); pon('punoDer', lambda: puno(-1), padre='giro', pivote=tuple(G.PUNO(-1, .3)))
    pon('manetaIzq', lambda: maneta(1), padre='giro', pivote=eje_maneta(1)); pon('manetaDer', lambda: maneta(-1), padre='giro', pivote=eje_maneta(-1))
    pon('botella', lambda: botella(G.disco, B.PINZA, lambda o: B.guardabarros().mueve(*D)), padre='desliza'); pon('basculante', B.basculante, padre='brazo'); pon('cadena', lambda: cadena(G.pinon, .0382, (0, G.EJE_T[2]), .1012), padre='brazo')
    pon('pantalla', lambda: al_cuadro(pantalla(), G), uv=1.0, grupo='pantalla'); pon('cristales', lambda: B.cristales().mueve(*D), grupo='cristal'); return N


if __name__ == '__main__':
    quien, sal, *solo = sys.argv[1:]; luz = 'sinao' not in solo; solo = [q for q in solo if q != 'sinao']
    if quien == 'sbk':
        import cbr1000rr as B; B.G.monta(B.ACENTO); d = B.G.motor_en(); N = ruedas() + [dict(nombre='motor', malla=cuatro())]; exporta(sal, [q for q in N if not solo or q['nombre'] in solo], dict(), luz, dict(motor=[m.mueve(*-d) for m in (B.carenado().mueve(*B.D), B.deposito().mueve(*B.D), B.chasis())]))
    else:
        B = importlib.import_module(quien); G = B.G; G.monta(B.ACENTO); piv = G.pipa(.80)
        propio = hasattr(B, 'propulsor'); exporta(sal, nodos(B, solo), dict(ejeDel=list(G.EJE_D), ejeTras=list(G.EJE_T), ejeDir=G.EJE.tolist(), pivDir=piv.round(5).tolist(), pivBasc=[G.pivote[0], 0, G.pivote[1]], punos=[[G.PUNO(s, .322).tolist(), triedro(s).T.tolist()] for s in (1, -1)], pantalla=[G.C_C.tolist(), G.N_C.tolist()],
                presta=dict(de='sbk', piezas={k: list(e) for k, e in (('ruedaDel', G.EJE_D), ('gomaDel', G.EJE_D), ('ruedaTras', G.EJE_T), ('gomaTras', G.EJE_T), *([] if propio else [('motor', G.motor_en().round(4).tolist())]))}),
                postura=dict(manos=(G.PUNO(1, .322) - PUNO_636).round(4).tolist(), pies=(G.estribo - ESTRIBO_636).round(4).tolist(), asiento=G.asiento.tolist())), luz, {} if propio else dict(motor=[cuatro().mueve(*G.motor_en())]))
