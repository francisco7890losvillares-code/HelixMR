"""Kawasaki Ninja ZX-6R (636), modelada por código a partir de cotas reales y vistas laterales.

Uso: python zx6r.py <salida.bin> [nodo ...] [sinao]     (con nombres de nodo solo se construyen esos; sinao = sin luz ambiente)
Coordenadas: origen en el suelo bajo el eje trasero, x adelante, y izquierda, z arriba (metros).

  zx6r_carroceria.py   carenado, cúpula, faros, depósito, asiento, colín, guardabarros y decoración
  zx6r_mecanica.py     chasis, motor, radiador, escape, basculante, cadena, ruedas, frenos y horquilla
  zx6r_puesto.py       tijas, manillares, bombas, manetas, mandos y cuadro
"""
import sys, time
from zx6r_puesto import *
t0 = time.time()

GIRAN = {'ruedaDel': ('ruedaDel', 'gomaDel'), 'gomaDel': ('ruedaDel', 'gomaDel'), 'ruedaTras': ('ruedaTras', 'gomaTras'), 'gomaTras': ('ruedaTras', 'gomaTras')}
SIN_LUZ = ('cristales', 'pantalla', 'luces', 'pilotoLed')


def nodos(solo=()):
    N = []; eje_maneta = lambda s: tuple(PUNO(s, .195) + triedro(s)[:, 0] * .034)
    def pon(nombre, f, **k):
        if not solo or nombre in solo: N.append(dict(nombre=nombre, malla=f(), **k))
    pon('carenado', carenado); pon('deposito', lambda: deposito() + tapas_deposito() + asiento() + tapas_lateral()); pon('colin', lambda: colin() + piloto_marco()); pon('cuadro', cuadro)
    pon('chasis', chasis); pon('motor', lambda: motor() + escape() + estriberas()); pon('luces', luces, grupo='luz'); pon('pilotoLed', piloto_led, grupo='luz')
    pon('direccion', direccion, padre='giro'); pon('punoIzq', lambda: puno(1), padre='giro'); pon('punoDer', lambda: puno(-1), padre='giro', pivote=tuple(PUNO(-1, .3)))
    pon('manetaIzq', lambda: maneta(1), padre='giro', pivote=eje_maneta(1)); pon('manetaDer', lambda: maneta(-1), padre='giro', pivote=eje_maneta(-1))
    pon('botella', botella, padre='desliza'); pon('basculante', basculante, padre='brazo'); pon('cadena', cadena, padre='brazo')
    for n, f, eje, padre in (('ruedaDel', rueda_del, EJE_D, 'desliza'), ('ruedaTras', rueda_tras, EJE_T, 'brazo')): pon(n, lambda: f().mueve(*eje), pivote=eje, padre=padre)
    for n, f, eje, padre in (('gomaDel', goma_del, EJE_D, 'desliza'), ('gomaTras', goma_tras, EJE_T, 'brazo')): pon(n, lambda: f().mueve(*eje), pivote=eje, uv=1.0, grupo='goma', padre=padre)
    pon('pantalla', pantalla, uv=1.0, grupo='pantalla'); pon('cristales', cristales, grupo='cristal'); return N


def exporta(sal, N, meta, con_luz=True, tapan={}):
    """Calcula la luz ambiente de cada pieza, quita lo que queda encerrado y escribe el modelo.

    tapan = { nombre: [mallas] }: piezas de otro modelo. Si el nombre es de una de estas piezas, dan sombra sólo a esa, sin quitarle nada
    (es para prestarla a varias motos); si no, dan sombra a todas menos a lo que gira."""
    print(f'piezas: {time.time() - t0:.1f} s')
    if con_luz:
        mallas = {d['nombre']: d['malla'] for d in N if d['nombre'] not in SIN_LUZ}
        for d in N:
            n = d['nombre']
            if n not in mallas: continue
            otras = [mallas[n]] if n in tapan else [m for k, m in mallas.items() if n not in GIRAN or k in GIRAN[n]]; de_fuera = [] if n in GIRAN else [m for k, v in tapan.items() if k not in mallas for m in v]; d['ao'], ve = oclusion(mallas[n], otras + de_fuera, alcance=.12 if n in GIRAN else .38, visible=True)
            if n in tapan: d['ao'] = oclusion(mallas[n], [mallas[n], *tapan[n]], alcance=.38)
            d['total'] = len(ve); d['malla'], d['ao'] = mallas[n].filtra(ve), d['ao'][ve]      # fuera lo que queda encerrado
    for d in N: print(f"{d['nombre']:12s} {len(d['malla']):6d}" + (f" de {d['total']}" if 'total' in d else ''))
    print(empaqueta(sal, N, meta), f'{time.time() - t0:.1f} s')


if __name__ == '__main__':
    meta = dict(ejeDel=list(EJE_D), ejeTras=list(EJE_T), ejeDir=EJE.tolist(), pivDir=[1.501 - .4348 * .80, 0, .80], pivBasc=[.568, 0, .395], punos=[[PUNO(s, .322).tolist(), triedro(s).T.tolist()] for s in (1, -1)], pantalla=[C_P.tolist(), N_P.tolist()])
    exporta(sys.argv[1], nodos([q for q in sys.argv[2:] if q != 'sinao']), meta, 'sinao' not in sys.argv)
