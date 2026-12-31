"""Carrocería de la ZX-6R Cup: carenado, cúpula, depósito, colín, asiento, guardabarros y decoración.

Copia la moto del mod «ZX6R CUP V0.1» de X1mk_Z3 para GP Bikes. No se ha usado ni abierto su modelo 3D: cada panel se ha medido
extendido sobre la plantilla de pintura que el propio autor reparte con el mod, y aquí se le vuelve a dar volumen (ver hojas.py).
Los contornos están en milímetros, con s hacia la derecha y t hacia abajo, tal como se ven en la plantilla.
"""
import functools, sys
from hojas import *

PRINCIPAL, SEGUNDO, FILETE, ROTULO, ROTULO2, ACENTO, LLANTA = (Tinta(h, i + 1) for i, h in enumerate(('#14a814', '#7317d2', '#dfe0e0', '#e8e9e9', '#0c0d0c', '#f2da00', '#17181a')))
CIFRA, PLACA, NEGRO, HUECO = '#007bdb', '#f1f2ef', '#141517', '#0a0b0c'; SATINADO = (.42, 0, .35, LISO)

# ------------------------------------------------------------------ patrones
# costado (S): las cotas de la izquierda; la derecha es el mismo panel con la quilla más alta por detrás
S_ALTO = [(9, 162), (14, 156), (25, 143), (68, 120), (126, 102), (254, 68), (280, 58), (305, 41)]
S_CEJA = [(305, 41), (350, 52), (400, 70), (450, 91), (500, 115), (550, 145), (600, 175), (650, 205), (690, 232), (708, 245), (714, 258), (712, 280), (700, 310), (685, 345), (665, 395), (650, 430)]
S_LOMO_I = [(650, 430), (643, 460), (648, 485), (670, 505), (700, 525), (740, 550), (780, 573), (820, 588), (860, 595), (900, 597), (948, 602)]
S_LOMO_D = [(650, 430), (641, 465), (648, 490), (664, 505), (682, 512), (752, 518), (827, 516), (875, 513)]
S_CULO_I, S_CULO_D = [(948, 602), (982, 644), (1004, 686), (1010, 717), (1010, 760)], [(875, 513), (948, 600), (993, 668), (1007, 706), (1010, 760)]
S_BAJO = [(1010, 760), (814, 747), (662, 745), (563, 746), (332, 742), (311, 738), (298, 728)]
S_FRENTE = [(298, 728), (312, 700), (318, 650), (319, 600), (312, 550), (300, 500), (290, 460), (277, 424)]
S_MORRO = [(277, 424), (242, 386), (136, 292), (9, 168)]
S_VUELTA = [(305, 41), (409, 9), (440, 28), (516, 62), (602, 106), (722, 225), (732, 244), (734, 271), (718, 318), (686, 386), (664, 442), (662, 462)]      # hasta dónde llega la solapa de la ceja
S_REPISA_I, S_REPISA_D = [(662, 462), (666, 474), (678, 490), (698, 502), (736, 521), (768, 532), (814, 540), (864, 535), (931, 546), (951, 602)], [(662, 462), (662, 480), (667, 497), (712, 490), (812, 478), (869, 470), (876, 513)]
S_TRAVESANO = [(277, 424), (138, 458), (166, 494), (194, 552), (236, 527), (247, 530), (266, 604), (264, 639), (256, 657), (272, 675), (296, 728)]
# salidas de aire: contorno hundido y abertura
AIRE_1, BOCA_1 = [(287, 132), (297, 122), (473, 122), (611, 233), (422, 338), (402, 331), (405, 257)], [(292, 134), (293, 148), (304, 159), (402, 250), (411, 273), (406, 312), (408, 327), (422, 332), (448, 322), (464, 287), (464, 274), (436, 233), (408, 204), (408, 188), (377, 169), (308, 147), (298, 132)]
AIRE_2, BOCA_2 = [(513, 500), (533, 503), (554, 533), (716, 557), (709, 620), (439, 645), (430, 631)], [(515, 516), (507, 533), (460, 604), (444, 631), (446, 634), (498, 618), (524, 604), (532, 596), (550, 564), (552, 550), (526, 516)]
VENTANA = [(645, 358), (636, 330), (612, 328), (584, 320), (558, 323), (541, 334), (519, 362), (513, 381), (517, 408), (528, 424), (542, 432), (558, 435), (578, 432), (594, 424), (605, 414), (620, 390), (628, 369)]      # la tapa del alternador
OJAL_D = [(837, 633), (904, 636), (878, 666), (852, 668), (842, 662)]; DESAGUE = [(563, 749), (570, 724), (580, 711), (597, 704), (624, 702), (640, 706), (650, 714), (658, 728), (662, 749)]
# máscara (M), centrada en s = 430, y contorno de la cúpula (V), en 274,5
M_ALTO = [(0, 173), (10, 173), (30, 167), (62, 144), (110, 126), (148, 106), (205, 75), (288, 24)]
M_ATRAS = [(288, 24), (283, 36), (286, 70), (296, 112), (302, 140), (285, 175), (263, 226), (262, 240), (285, 267), (385, 372), (424, 421)]
M_BAJO = [(137, 354), (146, 351), (176, 351), (188, 354), (384, 424), (404, 426), (424, 421)]
M_BOCA = [(130, 366), (126, 355), (115, 330), (100, 302), (80, 280), (55, 262), (30, 253), (0, 250)]
FARO, FARO_D = [(25, 200), (230, 190), (232, 195), (195, 240), (180, 285), (165, 296), (100, 288), (25, 215)], [(45, 208), (210, 200), (182, 240), (170, 275), (155, 285), (100, 273), (42, 218)]
V_DENTRO = [(0, 257), (30, 252), (47, 244), (65, 229), (93, 199), (109, 177), (147, 98), (167, 68), (200, 42), (233, 20), (256, 9), (263, 10)]
V_FUERA = [(263, 10), (260, 37), (255, 44), (183, 155), (172, 152), (169, 154), (75, 320), (47, 350)]
V_RANURA = [(47, 350), (70, 318), (78, 304), (81, 291), (81, 282), (77, 278), (27, 283), (0, 283)]
W_FUERA = [(0, 412), (8, 411), (15, 402), (21, 385), (30, 367), (43, 342), (52, 310), (57, 292)]      # lengüeta de la ranura que hay bajo la cúpula
B_LABIO, B_COSTURA, B_ATRAS = [(0, 88), (50, 90), (95, 93)], [(95, 93), (131, 60), (172, 41), (209, 28)], [(209, 28), (190, 20), (140, 30), (100, 38), (71, 45), (40, 38), (0, 35)]      # mentón, centrado en 431
DORSAL = '29'      # el número con el que viene pintada la del mod


@functools.lru_cache(None)
def frente():
    """Las cinco hojas del carenado, ya cosidas."""
    X = lambda s: 1.347 - s / 1000; h = {'S': Hoja(S_ALTO + S_CEJA[1:] + S_LOMO_D[1:] + S_CULO_D[1:] + S_BAJO[1:] + S_FRENTE[1:] + S_MORRO[1:], 45), 'M': Hoja(M_ALTO + M_ATRAS[1:] + M_BAJO[::-1][1:] + M_BOCA, 26), 'V': Hoja(V_DENTRO + V_FUERA[1:] + V_RANURA[1:], 30), 'W': Hoja(W_FUERA + [(0, 292)], 26), 'B': Hoja(B_LABIO + B_COSTURA[1:] + B_ATRAS[1:], 26)}
    A = [('S', (s, 746 if s < 700 else 752), (X(s), None, .094 + (s - 300) * .000014), .004) for s in (320, 440, 563, 662, 800, 1008)]
    A += [('S', q, p, e) for q, p, e in (((570, 378), (.779, .180, .405), .008), ((600, 230), (.747, .203, .550), .012), ((600, 175), (.747, .205, .605), .008), ((450, 91), (.897, .200, .690), .010), ((305, 42), (1.042, .190, .735), .010), ((708, 245), (.640, .202, .535), .010), ((650, 430), (.697, .185, .355), .012), ((948, 602), (.400, .085, .240), .015),
                                         ((318, 640), (1.029, .065, .170), .012), ((277, 424), (1.068, .160, .365), .010), ((136, 292), (1.205, .150, .500), .012), ((10, 161), (1.322, .100, .632), .008))]
    A += [('M', q, p, e) for q, p, e in (((0, 250), (1.415, 0, .722), .006), ((0, 208), (1.425, 0, .763), .006), ((0, 173), (1.388, 0, .790), .006), ((262, 235), (1.275, .190, .780), .012), ((302, 140), (1.190, .195, .835), .015), ((288, 24), (1.157, .170, .929), .010))]
    A += [('V', (0, 259), (1.265, 0, .890), .008), ('V', (262, 12), (1.020, .205, .985), .012), ('W', (0, 297), (1.268, 0, .852), .006), ('B', (0, 88), (1.334, 0, .640), .006), ('B', (0, 35), (1.287, 0, .618), .006)]
    C = [('M', M_BAJO, 'S', S_ALTO, .002, (0, 1, 0, .95)), ('V', V_FUERA[5:], 'M', M_ALTO[::-1], .002, (0, 1, 0, .74)), ('W', W_FUERA[:6], 'M', M_ALTO, .002, (0, 1, 0, .262)), ('B', B_COSTURA, 'S', S_MORRO[::-1], .002, (0, 1, 0, .359))]
    Y = [('S', [(332, 744), (563, 746)], 0), ('S', [(662, 746), (1010, 759)], 0), ('M', [(0, 173), (0, 250)], 10), ('V', [(0, 258), (0, 283)], 10), ('W', [(0, 293), (0, 411)], 10), ('B', [(0, 36), (0, 87)], 10)]; return cose(h, A, C, Y, detalle='-v' in sys.argv)


# ------------------------------------------------------------------ rótulos, dibujados en milímetros de la plantilla (t hacia abajo)
NEGRITA, NEGRITA_I = '/usr/share/fonts/opentype/inter/Inter-Black.otf', '/usr/share/fonts/opentype/inter/Inter-BlackItalic.otf'
def letras(cad, alto, ancho=1.0, inclina=0.0, espacio=0.0, fuente=NEGRITA): return affinity.scale(texto(cad, alto, fuente, inclina, ancho, espacio), 1, -1, origin=(0, 0))
def pon(g, s, t, grados=0.0, escala=1.0): return affinity.translate(affinity.rotate(affinity.scale(g, escala, escala, origin=(0, 0)), grados, origin=(0, 0)), s, t)      # grados > 0: baja hacia la derecha
def pincel(*trazos):
    """Pinceladas: cada trazo es una lista de (s, t, radio), que se va ensanchando y afilando."""
    return unary_union([Point(a[:2]).buffer(a[2], quad_segs=5).union(Point(b[:2]).buffer(b[2], quad_segs=5)).convex_hull for p in trazos for a, b in zip(p[:-1], p[1:])])


@functools.lru_cache(None)
def ninja():
    """La palabra a brocha, centrada y horizontal; mide unos 137 mm de largo."""
    g = pincel([(151, 147, 4.4), (157, 127, 5.0), (164.5, 114.5, 4.4)], [(165, 114.5, 4.2), (168, 128, 4.4), (170, 144, 4.6)], [(170, 144, 4.6), (179, 122, 4.3), (187, 102.5, 3.2)],
               [(185, 137, 3.8), (188.5, 126, 4.4), (192.5, 117, 3.9)], [(187, 136, 3.2), (196, 125, 2.2), (203, 119, 1.6)], [(194, 109.5, 1.4), (197.5, 104.5, 3.2), (200, 102.6, 3.0)],
               [(200, 133, 3.8), (204.5, 122, 4.4), (208.5, 113, 3.6)], [(204, 126, 3.2), (215, 113, 3.6), (226.5, 106.5, 4.4)], [(227.5, 107, 4.4), (222, 117, 4.6), (217, 127.5, 3.7)], [(217, 128, 3.2), (224, 122.5, 2.0), (228, 120, 1.0)],
               [(241.5, 104.5, 3.4), (237, 118, 4.2), (231, 131, 3.4), (220, 139.5, 2.2), (208, 148.3, .5)], [(242.3, 97, 1.5), (246.5, 90, 3.2), (249.5, 87, 3.6)],
               [(270.5, 96, 4.8), (261, 99, 4.0), (251.5, 109.5, 4.2), (246.5, 117.5, 4.2), (249.5, 121, 3.6), (256.5, 116.5, 2.4), (262, 111.5, 1.4)], [(271.5, 97.5, 4.4), (267, 107.5, 3.8), (265, 115.5, 3.6), (273, 110.5, 3.4), (280.5, 104.8, 2.8), (284, 103, 2.6)])
    return affinity.rotate(affinity.translate(g, -217, -118), 17, origin=(0, 0))


def cabe(cad, ancho, alto, inclina=0.0, espacio=0.0, fuente=NEGRITA): g = letras(cad, alto, 1.0, inclina, espacio, fuente); return affinity.scale(g, ancho / (g.bounds[2] - g.bounds[0]), 1, origin=(0, 0))      # con la anchura exacta


@functools.lru_cache(None)
def _zx6rr():
    """«ZX-6RR» dibujado en horizontal: letras de 36 mm tendidas hacia delante, con la Z y la X en punta. Devuelve [(contorno, color), ...]."""
    P = Polygon; zx = P([(12, -26), (27, -36), (91, -36), (103, -27), (121, -36), (168, -36), (148, -29), (163, -29), (117, -16), (145, 0), (111, 1), (99, -9), (31, 17), (58, 0), (2, 1), (23, -8), (3, -7), (53, -27)], [[(46, -10), (76, -10), (89, -16), (80, -22)]]); guion = P([(125, -12), (140, -18), (153, -17), (146, -7), (126, -7)])
    seis = P(suave([(150, -3), (158, -14), (168, -24), (184, -33.5), (205, -36.5), (240, -36.5), (246, -32), (242, -27.5), (230, -26), (208, -25.5), (200, -21.5), (206, -20), (222, -20.5), (231, -20), (232, -14), (223, -5), (208, .5), (190, 2.5), (154, 2.5)], 4, 50, True), [suave([(181, -7.5), (187, -13), (204, -13), (198, -7.5)], 4, 30, True)])
    r = P([*suave([(243, -36), (296, -36), (303, -32), (302, -25), (293, -18.5), (277, -16)], 4, 60), (304, -1), (276, -1), (240, -23.5), (243, -25), (280, -25), (284, -27), (281, -28.5), (243, -28.5)]); r2 = affinity.translate(r, 56, 0); r1 = r; neg = unary_union([seis, r1, guion]); oro = unary_union([zx, r2])
    return [(oro.buffer(1.5, join_style=2, mitre_limit=2.4), ROTULO2), (affinity.translate(r2, 0, 3.4).difference(r2.buffer(1.2)), ACENTO), (affinity.translate(neg, .2, 3.8).buffer(.3), ACENTO), (oro, ACENTO), (neg, ROTULO2)]


def zx6rr(s, t, grados, k=1.0): return [(pon(g, s, t, grados, k), c) for g, c in _zx6rr()]


def ngk(s, t, grados=0, k=1.0):
    """Recuadro de bujías: 79 × 38 mm."""
    p = lambda g: pon(g, s, t, grados, k); return [(p(box(-39.5, -19, 39.5, 19)), PLACA), (p(box(-38.3, -17.8, 38.3, 9)), '#ee1c25'), (p(affinity.translate(cabe('NGK', 73, 25.5), 0, -4.4)), PLACA), (p(affinity.translate(cabe('SPARK PLUGS', 76, 7.2), 0, 14)), '#ee1c25')]


def pirelli(s, t, grados=0, k=1.0, color='#ee1c25'):
    """La P con su trazo largo por encima de las demás letras: 111 × 25 mm."""
    g = unary_union([box(-55.5, -12.5, -43, 12.5), box(-55.5, -12.5, 53, -3).difference(box(-43, -8.7, 38, -7.0)), Point(51, -7.75).buffer(4.75), affinity.translate(cabe('IRELLI', 93, 13.2), 7, 6)]); return [(pon(g, s, t, grados, k), color)]


def castrol(s, t, grados=0, k=1.0):
    """Etiqueta blanca con la punta izquierda redonda: 160 × 40 mm."""
    p = lambda g: pon(g, s, t, grados, k); f = Polygon([(-60, -20), (80, -19), (69, 20), (-60, 19.5)]).union(Point(-60, -.2).buffer(19.8)); d = Point(-59, -.6).buffer(16.2)
    return [(p(f), '#00a551'), (p(f.buffer(-1.0)), PLACA), (p(d), '#00a551'), (p(Polygon([(-71, -5), (-42, -6.5), (-42, 5.5), (-70, 5.5)])), PLACA), (p(Polygon([(-66, -2.6), (-42, -3.2), (-42, 2.4), (-65, 2.4)])), '#ee1c25'), (p(affinity.translate(cabe('Castrol', 107, 27, 4, 0, NEGRITA_I), 16, .2)), '#ee1c25')]


def kawasaki(s, t, grados=0, k=1.0): return [(pon(cabe('Kawasaki', 211, 33), s, t, grados, k), ROTULO)]
def nin(s, t, grados=0, k=1.0, sombra=(2.9, 2.6)): g = pon(ninja(), s, t, grados, k); return [(affinity.translate(g, sombra[0] * k, sombra[1] * k), ACENTO), (g, ROTULO2)]


def pinta(M, *dibujos):
    """Pinta sobre el patrón, en orden, una lista de (contorno, color)."""
    for g, c in dibujos: M = estampa(M, g, 'uv', c, PINTURA)
    return M


# ------------------------------------------------------------------ carenado
SIM = lambda a, b: np.array([(0, a), (0, b)], float)
def franja(*linea, hasta): return Polygon([*suave(linea, 8), *hasta])      # todo lo que queda entre una línea de pintura y unos puntos de fuera


PARED = (17, 12)      # ancho de la pared de los dos hundidos, en mm
AIRES = [Polygon(suave(q, 5, cerrada=True)) for q in (AIRE_1, AIRE_2)]
def _hundido(q, aire, fondo, x0, x1, pared):
    """Relieve de una salida de aire: suelo a `fondo` metros junto a la abertura (x1), que sube hasta morir en x0."""
    d = shapely.distance(shapely.points(q), aire.exterior) * shapely.contains_xy(aire, q[:, 0], q[:, 1]); return -fondo * np.clip((x0 - q[:, 0]) / (x0 - x1), 0, 1) * escalon(d / pared)


@functools.lru_cache(None)
def pieles():
    """Las hojas del frente como pieles: con sus relieves y con las juntas exactas."""
    h = frente(); a1, a2 = AIRES; rel = lambda q: _hundido(q, a1, .026, 606, 440, PARED[0]) + _hundido(q, a2, .019, 712, 548, PARED[1])
    cr1, cr2 = [suave(p, 5) for p in ([(18, 196), (70, 184), (130, 170), (220, 155), (302, 136)], [(120, 262), (175, 300), (262, 326), (362, 366)])]      # aristas suaves que cruzan la mejilla por encima y por debajo del faro
    def cara(q): d1, d2 = cerca(cr1, q)[0], cerca(cr2, q)[0]; return .0050 * (1 - escalon(d1 / 46)) ** 1.6 * escalon((q[:, 0] - 6) / 60) + .0040 * (1 - escalon(d2 / 40)) ** 1.6
    P = {'S': Piel(h['S'], (.85, 0, .45), rel), 'M': Piel(h['M'], (1.25, 0, .80), cara), 'V': Piel(h['V'], (1.10, 0, .82)), 'W': Piel(h['W'], (1.25, 0, .78)), 'B': Piel(h['B'], (1.25, 0, .70))}
    par = lambda p, f, q, g, n: (reparte(suave(p, 4), n, *f), reparte(suave(q, 4), n, *g))
    for a, b, (l, m), nor in (('M', 'S', par(M_BAJO, (0, 1), S_ALTO, (0, .95), 60), False), ('V', 'M', par(V_FUERA[5:], (0, 1), M_ALTO[::-1], (0, .74), 44), False), ('W', 'M', par(W_FUERA[:6], (0, 1), M_ALTO, (0, .262), 14), False), ('B', 'S', par(B_COSTURA, (0, 1), S_MORRO[::-1], (0, .359), 20), False)): zurce(P[a], l, P[b], m, 30, nor)
    P['M'].centra(SIM(173, 250)); P['V'].centra(SIM(258, 283)); P['W'].centra(SIM(293, 411)); P['B'].centra(SIM(36, 87)); return P


def retranquea(pol, *lineas, d=2.3):
    """Aparta el panel de sus juntas lo que ocupan el canto redondeado y media rendija."""
    return pol.difference(unary_union([LineString(l).buffer(d, cap_style=2) for l in lineas]))


def costado(der=False):
    """Un lado del carenado, visto desde fuera; el derecho se hace como izquierdo y se refleja al final."""
    p = pieles()['S']; ce, lo = suave(S_CEJA, 7), suave(S_LOMO_D if der else S_LOMO_I, 7); cu, fr, mo = suave(S_CULO_D if der else S_CULO_I, 7), suave(S_FRENTE, 7), suave(S_MORRO, 7); al = suave(S_ALTO, 7)
    pol = cierra(al, ce, lo, cu, suave(S_BAJO, 7), fr, mo); quilla = np.array([(296, 760), (296, 745), (563, 746), (1020, 760)]); red = lambda q, r=0: Polygon(suave(q, 4, 50, True)).buffer(r)
    huecos = [red(BOCA_1), red(BOCA_2), affinity.rotate(affinity.scale(Point(177, 177).buffer(1, 12), 20, 13), -35), Point(452, 160).buffer(11, 10), Point(372, 380).buffer(10, 10), Polygon(DESAGUE)] + ([box(830, 500, 855, 536)] if der else [red(VENTANA), Polygon(OJAL_D).buffer(-3).buffer(3)])
    g = retranquea(pol, al, mo).difference(unary_union(huecos)); a1, a2 = AIRES; lin = railes(a1, PARED[0]) + railes(a2, PARED[1])
    m = pieza(p, g, FILETE, paso=10, lineas=lin, finos=[(a1, 6), (a2, 6), (Polygon([(270, 700), (270, 780), (1030, 780), (1030, 690)]), 7)], sin=(ce, lo, fr, quilla), hondo=.013)
    # solapas: la ceja vuelve hacia dentro sobre el chasis, la repisa tapa la quilla por arriba y el frente se cierra junto a la rueda
    m += solapa(p, ce, S_VUELTA, en(ce, [((305, 41), 62), ((450, 91), 52), ((600, 175), 46), ((708, 245), 50), ((700, 310), 66), ((650, 430), 80)]), FILETE, n=5, lado=(520, 60)) + solapa(p, lo, S_REPISA_D if der else S_REPISA_I, en(lo, [((650, 430), 80), ((664, 500), 74), ((760, 556) if not der else (752, 518), 72), ((948, 602) if not der else (875, 513), 70)]), FILETE, n=4, lado=(800, 440), tope=70)
    m += solapa(p, fr, S_TRAVESANO, en(fr, [((298, 728), 70), ((318, 640), 82), ((312, 550), 86), ((277, 424), 84)]), FILETE, n=6, lado=(180, 600))
    # pintura: verde arriba, franja blanca y quilla morada, con la cola de la quilla en verde
    verde = franja((-30, 190), (-4, 170), (14, 158), (35, 151), (62, 150), (101, 159), (155, 178), (250, 223), (398, 300), (517, 361), (616, 410), (662, 430), (760, 474), hasta=[(760, -60), (-30, -60)])
    malva = franja((150, 400), (196, 361), (209, 351), (230, 341), (257, 338), (290, 346), (351, 378), (446, 422), (540, 466), (642, 527), (729, 601), (797, 655), (837, 709), (849, 750), (851, 800), hasta=[(120, 800), (120, 400)])
    cola = franja((760, 470), (797, 515), (842, 550), (892, 590), (927, 600), (952, 630), (987, 675), (1008, 722), (1012, 800), hasta=[(1090, 800), (1090, 440)]) if der else franja((800, 520), (831, 540), (880, 572), (925, 601), (950, 624), (972, 648), (995, 682), (1010, 709), (1014, 800), hasta=[(1090, 800), (1090, 500)])
    m = pinta(m, (verde, PRINCIPAL), (malva, SEGUNDO), (cola, PRINCIPAL), (red(BOCA_1, 10).intersection(box(380, 288, 462, 350)), PRINCIPAL), (red(BOCA_1, 5.5).intersection(box(380, 291, 452, 350)), FILETE), (Point(372, 380).buffer(17, 12), PRINCIPAL))
    L = [zx6rr(169.7, 265.5, 25.1), kawasaki(684, 665.5), ngk(532.5, 666), pirelli(434, 666), castrol(463, 706), nin(217, 118, -17)] if not der else [zx6rr(471, 441, -25.3), kawasaki(334.5, 665.5), ngk(490, 666), pirelli(591, 666), castrol(553, 705), nin(822, 126, 14, 1.0, (-2.4, 3.0))]
    for d in L: m = pinta(m, *[(affinity.affine_transform(g, (-1, 0, 0, 1, 1012, 0)) if der else g, c) for g, c in d])
    # tornillería y piezas pequeñas
    for q, r in (((338, 705), 6.0), ((372, 380), 0), ((452, 160), 0)):
        c, n = p.punto([q])[0], p.normal([q])[0]
        if r: m += cilindro(c - n * .004, c + n * .0012, r / 1000, '#3b3f8f', ANODIZADO, 16, bisel=.0008) + cilindro(c + n * .0011, c + n * .0014, .0028, HUECO, PLASTICO, 6)
        else: m += cilindro(c - n * .030, c - n * .016, .0125, '#16171a', PLASTICO, 20) + tornillo(c - n * .016, n, .0062, .005)
    m += forro(p, g.difference(unary_union([a1.buffer(5), a2.buffer(5)])).buffer(-3), paso=24); return m.espejo() if der else m


def morro():
    """Máscara, contorno de la cúpula, ranura que hay entre los dos y mentón."""
    p = pieles(); me = SIM(173, 250); al, at, ba, bo = suave(M_ALTO, 6), suave(M_ATRAS, 6), suave(M_BAJO, 6), suave(M_BOCA, 6); g = retranquea(cierra(al, at, ba[::-1], bo), al, ba); far, den = Polygon(suave(FARO, 5, 50, True)), Polygon(suave(FARO_D, 5, 50, True)); par = np.array([(0, 173), (0, 250)])
    # a la izquierda, el faro tapado con su ranura; a la derecha, la placa del número
    izq = pieza(p['M'], g.difference(far), PRINCIPAL, paso=9, sin=(par,), hondo=.013) + pieza(p['M'], den, PRINCIPAL, paso=9, esp=.013); hondo = Piel(p['M'].h, (1.25, 0, .80), lambda q: 0 * q[:, 0] - .0026); izq += pieza(hondo, far.buffer(1).difference(den.buffer(-1)), HUECO, PLASTICO, paso=7, canto=False)
    r = pieza(p['M'], g, PRINCIPAL, paso=9, sin=(par,)).espejo(); r.U = r.U * [-1, 1]; a = lambda L: [(affinity.translate(q, -430), c) for q, c in L]
    izq += solapa(p['M'], at, 14, 80, PRINCIPAL, n=2, lado=(330, 260)); d = solapa(p['M'], at, 14, 80, PRINCIPAL, n=2, lado=(330, 260)).espejo(); d.U = d.U * [-1, 1]; r += d
    placa = Polygon(suave([(172, 180), (180, 172), (290, 176), (400, 185), (420, 205), (410, 225), (370, 262), (330, 290), (300, 306), (240, 310), (170, 310), (163, 300), (178, 266), (195, 235), (186, 208)], 5, 60, True)); n = affinity.translate(cabe(DORSAL, 204, 96, 0, 0, NEGRITA_I), 278, 235.5); r = pinta(r, *a([(placa.buffer(2.4), ROTULO2), (placa.buffer(-2.2), PLACA), (n, CIFRA)]))
    izq = pinta(izq, *a(zx6rr(557.7, 146.2, -28.3, .489)), *a(nin(687, 99, -11, .39, (-2.4, 2.8))), *a(ngk(614, 167, -26.5, .60)), *a(castrol(680, 131, -27, .505)))
    M = izq + r
    for q in ((-375, 405), (-293, 375), (-204, 345)): M += _cierre(p['M'], (-q[0], q[1]), True)
    # contorno de la cúpula, ranura y mentón: iguales a los dos lados
    vd, vf, vr = suave(V_DENTRO, 6), suave(V_FUERA, 6), suave(V_RANURA, 6); v = pieza(p['V'], retranquea(cierra(vd, vf, vr), suave(V_FUERA[5:], 6)), PRINCIPAL, paso=8, sin=(np.array([(0, 257), (0, 283)]),)); v += solapa(p['V'], vd[:-3], 7, 70, PRINCIPAL, n=1, lado=(0, 200)); wf = suave(W_FUERA, 6); v += pieza(p['W'], retranquea(cierra(wf, [(0, 292)]), suave(W_FUERA[:6], 6), d=1.4), PRINCIPAL, paso=8, sin=(np.array([(0, 292), (0, 412)]),)); M += simetrica(v)
    # fondo oscuro de la toma de aire de arriba, detrás de la ranura
    q = p['V'].punto(vr) - p['V'].normal(vr) * .0030; q[-1, 1] = 0; q = np.concatenate([q, (q * [1, -1, 1])[-2::-1]]); q = np.concatenate([q, np.linspace(q[-1], q[0], 8)[1:-1] - [0, 0, .003]]); R = [q + [-x, 0, -.18 * x] for x in (0, .015, .032, .046)]; R.append(R[-1] * [1, .5, 1] + (R[-1].mean(0) - R[-1]) * [.6, 0, .6]); R.append(np.tile(R[-1].mean(0), (len(q), 1))); M += orienta_dentro(rejilla(np.stack(R), HUECO, PLASTICO, cierra_v=True, ang=60), (1.30, 0, .846))
    b = [suave(q, 6) for q in (B_LABIO, B_COSTURA, B_ATRAS)]; m = pieza(p['B'], retranquea(cierra(*b), b[1]), PRINCIPAL, paso=8, sin=(np.array([(0, 35), (0, 88)]),)); M += simetrica(m)
    for q in ((241.5, 37), (138.5, 161), (65.5, 251)): M += _cierre(p['V'], q, True)
    # conducto de la toma de aire: arranca en el arco de la boca y en el labio del mentón
    q = np.concatenate([p['M'].punto(bo[::-1] + [0, 1.0]) - p['M'].normal(bo[::-1]) * .0022, p['B'].punto(b[0][::-1]) - p['B'].normal(b[0][::-1]) * .0022]); lz = np.concatenate([q, (q * [1, -1, 1])[-2:0:-1]]); c = np.array([0, 0, .690]); f = lambda x, k: (lz - c) * [1, k, k] + c + [-x, 0, .10 * x]; D = lambda R, col, mat: orienta_dentro(rejilla(np.stack(R), col, mat, cierra_v=True, ang=60), (1.36, 0, .69)); M += D([f(0, 1), f(.010, .985), f(.022, .975)], PRINCIPAL, PINTURA) + D([f(.022, .975), f(.060, .93), f(.120, .86), f(.170, .80)], HUECO, PLASTICO_LISO)
    lejos = f(.095, .89); pl = Polygon(lejos[:, 1:]).buffer(.002); X = lambda y, z: np.interp(z, [.62, .74], [lejos[:, 0][lejos[:, 2].argmin()], lejos[:, 0][lejos[:, 2].argmax()]])
    for i in (1, -1):
        for k in range(-16, 17):
            for l in partes(LineString([(k * .0125 - .045 * i, .60), (k * .0125 + .045 * i, .78)]).intersection(pl)):
                if l.length > .006: M += tubo([(X(*w), *w) for w in (l.coords[0], l.coords[-1])], .0010, '#5b6065', FUNDIDO, n=5, tapas=False)
    F = forro(p['M'], g.buffer(-3), paso=20) + forro(p['V'], cierra(vd, vf, vr).buffer(-3), paso=20) + forro(p['W'], cierra(wf, [(0, 292)]).buffer(-3), paso=20); return M + F.doble()


def orienta_dentro(m, c): return m if ((m.P.mean(1) - np.asarray(c, float)) * m.N.mean(1)).sum() < 0 else Malla(m.P[:, ::-1], -m.N[:, ::-1], m.C[:, ::-1], m.M, m.U[:, ::-1])


def _cierre(piel, q, dos=False, r=.0052):
    """Tornillo azul de cuarto de vuelta con su arandela negra."""
    c, n = piel.punto([q])[0], piel.normal([q])[0]; m = cilindro(c - n * .001, c + n * .0008, r * 1.35, HUECO, PLASTICO, 18, bisel=.0004) + cilindro(c + n * .0007, c + n * .0026, r, '#2a4bd0', ANODIZADO, 18, bisel=.0008) + cilindro(c + n * .00262, c + n * .0027, r * .45, HUECO, PLASTICO, 6); return m.doble() if dos else m


# ------------------------------------------------------------------ depósito
T_LADO = [(47, 8), (50, 18), (53, 78), (62, 129), (73, 157), (100, 196), (114, 214), (133, 248), (152, 286), (165, 318), (173, 352), (177, 383), (175, 408), (165, 430), (133, 476), (115, 497), (102, 510), (87, 519)]      # parte de arriba (T), centrada en s = 189
T_MORRO, T_POPA = [(87, 519), (82, 570), (0, 574)], [(0, 15), (19, 15), (47, 8)]
L_ALTO = [(150, 9), (194, 23), (214, 38), (248, 72), (262, 100), (271, 168), (269, 203), (262, 242), (233, 368), (218, 490), (221, 510)]      # costado (L)
L_BAJO = [(221, 510), (152, 524), (147, 484), (110, 357), (70, 270), (32, 200), (12, 152), (42, 82), (58, 85), (68, 78), (130, 32), (150, 9)]
# ------------------------------------------------------------------ colín
A_FUERA = [(0, 10), (38, 16), (73, 30), (99, 52), (123, 78), (142, 104), (157, 128), (185, 180), (201, 223), (215, 274), (225, 340), (226, 386), (223, 407), (213, 436), (188, 488), (163, 540), (136, 607), (124, 647)]      # parte de arriba (A), centrada en 233
D_CURVA, D_FRENTE = [(0, 74), (31, 76), (52, 80), (71, 86), (86, 96), (103, 112), (127, 158), (137, 186), (147, 238), (151, 308), (147, 372), (143, 382)], [(143, 382), (75, 376), (0, 373)]      # hueco de la joroba
C_DER = [(100, 8), (102, 60), (105, 200), (111, 265), (118, 330), (133, 500), (134, 520), (125, 560), (98, 670), (80, 783)]      # tira del costado (C)
C_IZQ, C_ABAN, C_EJE = [(62, 90), (62, 140), (53, 220), (47, 330), (42, 480), (44, 510), (50, 570), (60, 675), (70, 783)], [(5, 47), (62, 90)], [(100, 8), (57, 5), (5, 47)]
C_DOBLEZ = [(72, 146), (66, 168), (63, 192), (60, 222), (58, 256), (56, 290), (56, 330), (52, 390), (49, 480), (54, 540), (62, 600), (68, 660), (73, 720), (77, 782)]      # el canto vivo que baja por el costado del colín
U_FUERA, U_MUESCA = [(65, 10), (75, 18), (95, 46), (113, 90), (131, 180), (149, 276), (160, 340), (165, 384), (161, 470), (153, 545), (141, 668)], [(0, 28), (65, 10)]      # bajos (U), centrados en 173
U_DENTRO = [(141, 668), (139, 668), (137, 391), (115, 388), (98, 330), (84, 306), (53, 283), (0, 273)]
P_CURVA, P_FRENTE = [(0, 10), (36, 16), (61, 26), (86, 44), (104, 68), (124, 113), (142, 166), (167, 254), (181, 333)], [(181, 333), (175, 328), (96, 320), (0, 317)]      # joroba con la placa (P), centrada en 196
N_ARCO, N_BASE = [(145, 4), (119, 32), (96, 54), (73, 71), (55, 84), (35, 94), (0, 100)], [(145, 4), (83, 9), (0, 12)]      # su frente (N), centrado en 319


@functools.lru_cache(None)
def cola():
    """Las pieles del depósito y del colín, cosidas y remendadas."""
    h = {'T': Hoja([(0, 15), (19, 15)] + T_LADO + T_MORRO[1:], 40), 'L': Hoja(L_ALTO + L_BAJO[1:], 40), 'A': Hoja(A_FUERA + [(0, 647)], 30), 'C': Hoja(C_DER + C_IZQ[::-1] + [(5, 47), (57, 5)], 34), 'U': Hoja([(0, 28)] + U_FUERA + U_DENTRO[1:], 45), 'P': Hoja(P_CURVA + P_FRENTE[1:], 40), 'N': Hoja(N_ARCO + N_BASE[::-1][:-1], 40)}
    A = [('T', q, p, e) for q, p, e in (((0, 574), (1.030, 0, .888), .012), ((0, 515), (1.016, 0, .944), .006), ((0, 400), (.910, 0, .984), .006), ((0, 318), (.830, 0, .985), .006), ((0, 200), (.716, 0, .957), .008), ((0, 100), (.625, 0, .905), .008), ((0, 15), (.560, 0, .850), .006))]
    A += [('L', (152, 520), (1.000, .108, .885), .010), ('L', (110, 357), (.860, .152, .785), .010), ('L', (12, 152), (.660, .150, .690), .012)]
    A += [('A', q, p, e) for q, p, e in (((0, 645), (.385, 0, .833), .005), ((0, 540), (.280, 0, .842), .005), ((0, 435), (.176, 0, .856), .005), ((0, 400), (.155, 0, .884), .005), ((0, 374), (.137, 0, .903), .005), ((0, 74), (-.158, 0, .955), .008), ((0, 10), (-.222, 0, .966), .008), ((226, 386), (.135, .186, .838), .010), ((124, 647), (.385, .116, .826), .010))]
    A += [('U', (0, 273), (.040, 0, .800), .015), ('U', (165, 384), (.140, .165, .750), .012), ('C', (57, 5), (-.236, 0, .924), .012), ('C', (5, 47), (-.192, 0, .874), .012), ('N', (0, 98), (.133, 0, .993), .006)]
    C = [('T', T_LADO, 'L', L_ALTO, .002), ('T', T_MORRO[:2], 'L', [(221, 510), (171, 520)], .003), ('A', A_FUERA, 'C', C_DER, .002), ('U', U_FUERA, 'C', C_IZQ, .002), ('U', U_MUESCA, 'C', C_ABAN, .003), ('P', P_CURVA, 'A', D_CURVA, .002), ('P', P_FRENTE, 'N', N_ARCO, .002), ('N', N_BASE, 'A', D_FRENTE, .002)]
    Y = [('T', [(0, 16), (0, 573)], 10), ('A', [(0, 11), (0, 646)], 10), ('C', C_EJE, 0), ('U', [(0, 29), (0, 272)], 10), ('P', [(0, 11), (0, 317)], 10), ('N', [(0, 13), (0, 99)], 10)]; cose(h, A, C, Y, detalle='-v' in sys.argv)
    # relieves: el escalón de los codos en el depósito, el rebaje de las rodillas y la cresta de la placa
    lt = suave([(66, 300), (84, 360), (96, 410), (99, 480), (101, 530)], 6); rebaje = Polygon(suave([(125, 350), (142, 343), (160, 350), (178, 374), (190, 400), (196, 440), (192, 480), (180, 512), (160, 470), (142, 410)], 6, 60, True)); cr = suave([(-70, 60), (0, 158), (70, 60)], 6)
    rt = lambda q: -.0045 * escalon((cerca(lt, q)[0] * np.sign(q[:, 0] - np.interp(q[:, 1], lt[:, 1], lt[:, 0])) + 10) / 20) * escalon((q[:, 1] - 290) / 70) * escalon((560 - q[:, 1]) / 60); rl = lambda q: -.0075 * escalon(shapely.distance(shapely.points(q), rebaje.exterior) * shapely.contains_xy(rebaje, q[:, 0], q[:, 1]) / 22)
    rp = lambda q: .0030 * (1 - escalon(cerca(np.array([(0, 158), (138, 325)], float), q)[0] / 40)); e = (.10, 0, .90); P = {'T': Piel(h['T'], (.80, 0, .85), rt), 'L': Piel(h['L'], (.80, 0, .85), rl), 'A': Piel(h['A'], (.10, 0, .84)), 'C': Piel(h['C'], (.10, 0, .85)), 'U': Piel(h['U'], (.08, 0, .95)), 'P': Piel(h['P'], (.05, 0, .88), rp), 'N': Piel(h['N'], (.03, 0, .93))}
    for _ in range(2): zurce(P['T'], reparte(suave(T_LADO, 3), 80), P['L'], reparte(suave(L_ALTO, 3), 80), 34); zurce(P['A'], reparte(suave(A_FUERA, 3), 100), P['C'], reparte(suave(C_DER, 3), 100), 22); zurce(P['U'], reparte(suave(U_FUERA, 3), 90), P['C'], reparte(suave(C_IZQ, 3), 90), 16); zurce(P['U'], reparte(U_MUESCA, 11), P['C'], reparte(C_ABAN, 11), 16)
    zurce(P['P'], reparte(suave(P_CURVA, 3), 50), P['A'], reparte(suave(D_CURVA, 3), 50), 20, False); zurce(P['P'], reparte(P_FRENTE, 30), P['N'], reparte(suave(N_ARCO, 3), 30), 20, False)
    for k, a, b in (('T', 16, 573), ('A', 11, 646), ('U', 29, 272), ('P', 11, 317), ('N', 13, 99)): P[k].centra(SIM(a, b))
    P['C'].centra(reparte(C_EJE, 16), 34); return P


def deposito():
    p = cola(); la, lb = reparte(suave(T_LADO, 3), 80), reparte(suave(L_ALTO, 3), 80); eje = np.array([(0, 15), (0, 574)], float); boca = Point(0, 318).buffer(48, 20)
    t = pieza(p['T'], cierra(suave(T_POPA, 7), la, suave(T_MORRO, 7)).difference(boca), PRINCIPAL, paso=8.5, sin=(eje, la)); l = pieza(p['L'], cierra(lb, suave(L_BAJO, 7)), PRINCIPAL, paso=8.5, sin=(lb,), esp=.008)
    q = t + l
    for c, r, v in (((.915, .135, .862), .090, 200), ((.965, .113, .885), .060, 120), ((.895, .086, .966), .090, 160)): q = lija(q, c, r, v)
    k = np.arange(len(q)) < len(t); t, l = q.filtra(k), q.filtra(~k)      # la chapa se arruga donde dobla hacia la pipa: se alisa antes de pintarla
    # morado detrás, blanco delante y una banda blanca que baja por el costado
    arco = [(0, 60), (14, 61), (30, 67), (44, 78), (54, 89), (64, 97), (90, 104)]; t = pinta(t, (Polygon([*suave(arco, 6), (90, -30), (-9, -30), (-9, 60)]), SEGUNDO), (Polygon([(-9, 499), *suave([(0, 499), (50, 497), (86, 493), (110, 484), (133, 470), (160, 452)], 6), (200, 520), (150, 640), (-9, 640)]), FILETE))
    l = pinta(l, (Polygon([*suave([(66, 60), (70, 85), (100, 150), (150, 245), (195, 350), (222.6, 433.2), (232, 462)], 6), (264, 470), (264, 560), (100, 560), (-30, 140), (30, 60)]), FILETE), (Polygon([(74, 60), (78, 75), (118, 155), (242, 66), (268, 40), (190, -20), (120, 0)]), SEGUNDO))
    n = lambda e: affinity.affine_transform(ninja(), (-.2 * e, -.98, .98 * e, -.2, 220, 257)); izq, der = [pinta(l, (affinity.translate(n(e), -2.8, 1.6 * e), ACENTO), (n(e), ROTULO2)) for e in (-1, 1)]; M = simetrica(t) + izq + der.espejo()      # se lee desde fuera en los dos lados
    # tapón: aro atornillado, tapa con su pestaña y cerradura
    c, n = p['T'].punto([(0, 318)])[0], p['T'].normal([(0, 318)])[0]; c = c - n * .0010; B = base(n, (1, 0, 0)); q = lambda x, y, z: c + B @ [x, y, z]; M += cilindro(q(0, 0, -.018), q(0, 0, .0032), .0600, '#b6babd', ALUMINIO, 56, hueco=.0455, bisel=.0012) + cilindro(q(0, 0, -.012), q(0, 0, .0062), .0440, '#c3c7ca', INOX, 56, bisel=.0022) + cilindro(q(0, 0, .006), q(0, 0, .0072), .0345, '#a9adb1', ALUMINIO, 48, bisel=.0008)
    M += caja(q(-.054, 0, .0062), (.020, .026, .007), '#b6babd', ALUMINIO, .0014, B, .004) + caja(q(.030, 0, .0082), (.022, .016, .004), '#8f9498', ALUMINIO, .0010, B, .004) + cilindro(q(.030, 0, .010), q(.030, 0, .0106), .0042, '#1a1b1c', PLASTICO, 14)
    for k in range(5): a = np.radians(36 + 72 * k); M += tornillo(q(np.cos(a) * .0528, np.sin(a) * .0528, .0032), n, .0040, .0018)
    return M


def colin():
    """Colín monoplaza: cuerpo con los brazos que abrazan el asiento, joroba con la placa del número y bajos con el piloto tapado."""
    p = cola(); la, lc, lu, li = reparte(suave(A_FUERA, 3), 100), reparte(suave(C_DER, 3), 100), reparte(suave(U_FUERA, 3), 90), reparte(suave(C_IZQ, 3), 90); hueco = cierra(suave(D_CURVA, 6), suave(D_FRENTE, 6)); eje = lambda a, b: np.array([(0, a), (0, b)], float)
    asiento = Polygon([(-5, 432), (72, 432), (86, 440), (94, 462), (102, 540), (108, 660), (-5, 660)]); a = pieza(p['A'], cierra(la, [(0, 647)]).difference(hueco), PRINCIPAL, paso=8.5, lineas=(np.array([(0, 432), (72, 432), (86, 440), (94, 462), (102, 540), (108, 647)]),), sin=(la, eje(10, 74), eje(373, 647)))
    linea = lambda s0: Polygon([(-9, 382), (-9, 720), (300, 720), (300, 312), (226, 344), (143, 382)]); a = pinta(a, (linea(0), SEGUNDO), (asiento, NEGRO)); ca = reparte(C_ABAN, 11); c = pieza(p['C'], cierra(lc, li[::-1], ca[::-1], [(57, 5)]), PRINCIPAL, paso=9, lineas=[reparte(suave(C_DOBLEZ, 6), 108) + [d, 0] for d in (-4, 0, 4, 9)], sin=(lc, li, C_ABAN, C_EJE)); c = pinta(c, (Polygon([(10, 374.5), (44.7, 398), (129, 455), (170, 482.7), (170, 830), (10, 830)]), SEGUNDO))
    pil = Polygon(suave([(-63, 30), (0, 48), (63, 30), (92, 75), (64, 110), (0, 98), (-63, 110), (-92, 75)], 5, 60, True)); pin = pil.buffer(-4.5); mitad = box(0, -50, 400, 800); u0 = cierra(reparte(U_MUESCA, 11), lu, suave(U_DENTRO, 7)); u = pieza(p['U'], u0.difference(pil), PRINCIPAL, paso=10, sin=(lu, U_MUESCA, eje(28, 273)), hondo=.010) + pieza(p['U'], pin.intersection(mitad), PRINCIPAL, paso=8, esp=.010, sin=(eje(28, 273),)) + pieza(Piel(p['U'].h, (.08, 0, .95), lambda q: 0 * q[:, 0] - .0030), pil.buffer(1).difference(pin.buffer(-1)).intersection(mitad), HUECO, PLASTICO, paso=7, canto=False)
    u = pinta(u, (pil.buffer(1.2).difference(pin.buffer(-1.2)), ROTULO2), (Polygon([(-9, 289), (60, 289), (152, 293), (300, 299), (300, 760), (-9, 760)]), SEGUNDO)); j = pieza(p['P'], retranquea(cierra(suave(P_CURVA, 6), P_FRENTE), suave(P_CURVA, 6), P_FRENTE, d=1.6), PRINCIPAL, paso=8, sin=(eje(10, 317),)); f = pieza(p['N'], retranquea(cierra(suave(N_ARCO, 6), N_BASE[::-1]), suave(N_ARCO, 6), N_BASE, d=1.6), PRINCIPAL, paso=9, sin=(eje(12, 100),))
    pl = Polygon(suave([(-40, 38), (0, 31), (40, 38), (68, 52), (75, 66), (100, 125), (125, 185), (146, 255), (146, 270), (135, 287), (115, 296), (0, 297), (-115, 296), (-135, 287), (-146, 270), (-146, 255), (-125, 185), (-100, 125), (-75, 66), (-68, 52)], 5, 60, True)); num = pon(cabe(DORSAL, 233, 109, 0, 0, NEGRITA_I), -11, 192, 180); j = pinta(simetrica(j), (pl.buffer(1.5), ROTULO2), (pl.buffer(-2.6), PLACA), (num, CIFRA))
    M = lija(simetrica(a + c + u), (-.226, 0, .950), .090) + j + simetrica(f)
    for q in ((115, 174), (136, 299), (154, 453)): M += _cierre(p['U'], q, True, .0045)
    return M + forro(p['A'], cierra(la, [(0, 647)]).difference(hueco.union(box(-9, 0, 300, 140))).buffer(-4), paso=22).doble() + forro(p['C'], cierra(lc, li[::-1], [(5, 47), (57, 5)]).difference(box(0, 0, 300, 140)).buffer(-4), paso=20).doble()      # la punta va cerrada: sin forro


def asiento():
    """Espuma negra de competición: cuatro capas escalonadas, cada una más corta que la de debajo."""
    M = Malla(); w = lambda x: np.interp(x, [.168, .190, .230, .345, .455, .510, .560, .590], [.070, .086, .091, .091, .083, .073, .058, .044]); y = lambda x: .0045 * np.cos((x - .20) / .38 * np.pi)
    for x1, z0, z1 in ((.590, .8200, .8560), (.443, .8540, .8605), (.334, .8585, .8650), (.233, .8630, .8695)):
        x = np.linspace(.168, x1, max(6, int((x1 - .168) / .012))); m = w(x); pol = Polygon(np.concatenate([np.stack([x, m], 1), np.stack([x, -m], 1)[::-1]])).buffer(-.024, quad_segs=8).buffer(.024, quad_segs=8); m = chapa(pol, z0, z1, '#141517', (.93, 0, 0, FUNDICION), .0026, marco=((0, 0, 0), (1, 0, 0), (0, -1, 0))); m.P = m.P + np.stack([0 * m.P[..., 0], 0 * m.P[..., 0], y(m.P[..., 0])], -1); M += m
    return M


# ------------------------------------------------------------------ guardabarros delantero (se mueve con la horquilla)
G_CANTO, G_PLIEGUE = [(87, 45), (88, 100), (87, 200), (85, 262), (82, 283), (76, 312), (76, 390), (76, 466)], [(281, 178), (187, 219), (134, 240), (115, 251), (96, 266), (82, 283)]      # con s' = 311 − s
G_PUNTA, G_COLA, G_PATA, G_ALETA = [(0, 10), (24, 11), (45, 18), (69, 30), (87, 45)], [(76, 466), (60, 474), (40, 480), (0, 485)], [(281, 178), (289, 168), (299, 140), (298, 124), (144, 108), (131, 105), (87, 45)], [(76, 466), (94, 444), (99, 358), (107, 332), (115, 318), (157, 275), (201, 249), (281, 194), (281, 178)]


def guardabarros(O):
    """Corona, patas hasta los botes de la horquilla y aletas de detrás, en torno al eje delantero O."""
    def pun(t, r, y, adel=0.0): g = np.radians(95 + np.degrees((t - 185) / 1000 / .321)); return tuple(np.asarray(O) + [np.cos(g) * r + np.sin(g) * adel, y, np.sin(g) * r - np.cos(g) * adel])
    h = {'c': Hoja(G_PUNTA + G_CANTO[1:] + G_COLA[1:], 35), 'l': Hoja(G_CANTO[:5] + G_PLIEGUE[::-1][1:] + G_PATA[1:-1], 30), 'f': Hoja(G_PLIEGUE + G_CANTO[5:] + G_ALETA[1:-1], 30)}
    A = [('c', (0, t), pun(t, .321, 0), .004) for t in (10, 100, 200, 300, 400, 485)] + [('c', (87, t), pun(t, .291, .078), .006) for t in (60, 150, 240)] + [('c', (76, t), pun(t, .296, .070), .006) for t in (330, 455)] + [('l', (144, 112), pun(118, .258, .120), .008), ('l', (145, 212), pun(185, .240, .116, -.027), .008), ('l', (290, 160), pun(185, .112, .124, .025), .006), ('l', (215, 165), pun(185, .185, .127, .014), .008), ('l', (110, 245), pun(245, .272, .092), .010)]
    A += [('f', (157, 275), pun(185, .238, .080, -.062), .010), ('f', (107, 332), pun(332, .270, .076), .010), ('f', (96, 430), pun(430, .277, .074), .010), ('f', (281, 194), pun(185, .120, .112, -.004), .008)]
    cose(h, A, [('c', G_CANTO[:4], 'l', G_CANTO[:4], .0015), ('l', G_PLIEGUE, 'f', G_PLIEGUE, .0015), ('f', G_CANTO[4:], 'c', G_CANTO[4:], .0015)], [('c', [(0, 11), (0, 484)], 12)], detalle='-v' in sys.argv); O = np.asarray(O, float); p = {'c': Piel(h['c'], O), 'l': Piel(h['l'], O), 'f': Piel(h['f'], O)}
    k1, k2, pl = reparte(suave(G_CANTO[:5], 3), 34), reparte(suave(G_CANTO[4:], 3), 27), reparte(suave(G_PLIEGUE, 3), 34); eje = np.array([(0, 10), (0, 485)], float)
    for _ in range(3): zurce(p['c'], k1, p['l'], k1, 22); zurce(p['l'], pl, p['f'], pl, 16); zurce(p['f'], k2, p['c'], k2, 18)
    p['c'].centra(SIM(11, 484)); m = pieza(p['c'], cierra(suave(G_PUNTA, 6), k1, k2, suave(G_COLA, 6)), PRINCIPAL, paso=8.5, sin=(k1, k2, eje)); pata = pieza(p['l'], cierra(k1, pl[::-1], suave(G_PATA, 6)), PRINCIPAL, paso=8.5, sin=(k1, pl)); f = pieza(p['f'], cierra(pl, k2, suave(G_ALETA, 6)), PRINCIPAL, paso=8.5, sin=(pl, k2))
    # letras de pie, una debajo de otra desde la corona, en las dos patas; en la punta, el nombre se lee desde delante
    izq, der = [pinta(pata, *[(affinity.affine_transform(letras(c, 23, 1.25), (0, 1, e, 0, 120 + 27.2 * i, 131)), ROTULO) for i, c in enumerate('PIRELLI')]) for e in (1, -1)]; g = pon(affinity.scale(ninja(), 1, -1, origin=(0, 0)), 0, 53, 0, .95)
    M = pinta(simetrica(m), (affinity.translate(g, 2.6, -2.8), ACENTO), (g, ROTULO2)) + izq + der.espejo() + f.doble()
    for q in ((256, 165), (166, 212)): M += _cierre(p['l'], q, True, .0050)
    return M


# ------------------------------------------------------------------ cúpula, cierre de la quilla y piezas negras
def _cupula():
    """Rejilla de la burbuja, del contorno del carenado (primera fila) a su borde libre."""
    p = pieles()['V']; b = reparte(suave(V_DENTRO, 3), 46); o = -afuera(np.vstack([b, [(300, 200)]]))[:-1]; o = o if o[0, 1] < 0 else -o; o[0] = (0, -1); B, n, t = marco(p, b, o); u = np.linspace(0, 1, len(b)); B = B + n * .0012; B[0, 1] = 0
    q = np.array([(.974, 0, 1.128), (.975, .047, 1.125), (.979, .092, 1.113), (.985, .131, 1.090), (.994, .163, 1.058), (1.005, .189, 1.022), B[-1] + [0, 0, .001]]); E = CubicSpline(np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))], q, bc_type=((1, (0, 1, 0)), 'not-a-knot'))
    E = E(E.x[-1] * np.interp(u, [0, .3, .7, 1], [0, .36, .78, 1])); L = np.linalg.norm(E - B, axis=1)[:, None]; f = norm(np.stack([0 * u - 1, .10 * u, .42 + .30 * u], 1)); k = np.linspace(0, 1, 34)[:, None, None]; t[0, 1] = f[0, 1] = 0
    return (2 * k ** 3 - 3 * k ** 2 + 1) * B + (k ** 3 - 2 * k ** 2 + k) * t * L * 1.05 + (3 * k ** 2 - 2 * k ** 3) * E + (k ** 3 - k ** 2) * f * L * .95


def cupula(): return panel(np.swapaxes(_cupula(), 0, 1), '#20262a', PLASTICO_LISO, centro=True, esp=.0030, labio=.0012, fuera=(1.08, 0, .85))


def junta_cupula(): b = _cupula()[0][:-1]; return tubo(np.concatenate([(b[1:] * [1, -1, 1])[::-1], b]), .0021, '#0b0c0d', GOMA, n=7)


def cierre_quilla():
    """Panel en uve que cierra la quilla por delante, con su abertura."""
    f = lambda q: np.array(q + [(-a, b) for a, b in q[::-1] if a > 0]); g = Polygon(suave(f([(0, 10), (125, 14), (155, 36), (135, 51), (117, 74), (51, 234), (39, 257), (21, 278), (0, 287)]), 8, 40, True)).difference(Polygon(suave(f([(0, 64), (53, 66), (57, 70), (27, 174), (13, 202), (0, 210)]), 6, 40, True)))
    v, t = triangula([densifica(r, 9) for r in anillos(g)], (), trama(g, 11), dentro=g); z = .388 - v[:, 1] / 1000; x = np.interp(z, [.10, .17, .26, .365, .40], [1.036, 1.020, 1.032, 1.054, 1.060]) - .012 * (v[:, 0] / 155) ** 2; M = de_indices(np.stack([x, v[:, 0] / 1000, z], 1), t, SEGUNDO, PINTURA, 50)
    return M if M.N[:, :, 0].mean() > 0 else Malla(M.P[:, ::-1], -M.N[:, ::-1], M.C[:, ::-1], M.M, M.U[:, ::-1])


def tapas():
    """Tapas negras entre el depósito, el asiento y el chasis, con su rendija."""
    R = [[(.584, .048, .838), (.530, .062, .841), (.470, .075, .843), (.420, .082, .844), (.382, .084, .845)], [(.598, .080, .812), (.538, .090, .820), (.474, .096, .826), (.421, .099, .830), (.382, .100, .831)], [(.626, .108, .756), (.560, .112, .776), (.486, .111, .797), (.425, .109, .812), (.382, .108, .821)], [(.668, .134, .700), (.580, .126, .734), (.494, .117, .772), (.429, .111, .799), (.382, .108, .814)], [(.660, .118, .694), (.574, .112, .728), (.491, .104, .767), (.427, .098, .795), (.382, .095, .810)]]
    M = panel(jaula(R, 34, 22), '#17181a', PLASTICO, fuera=(.55, 0, .78), esp=.004); r = Polygon(suave([(.566, .752), (.556, .770), (.536, .788), (.506, .803), (.498, .802), (.520, .784), (.544, .760)], .006, 60, True)); return estampa(M, r, ((0, .11, 0), (1, 0, 0), (0, 0, 1)), HUECO, PLASTICO_LISO, .5, (-.05, .05)).doble()


def carenado(): return costado() + costado(True) + morro() + junta_cupula() + cierre_quilla()
