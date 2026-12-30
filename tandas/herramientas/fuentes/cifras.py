"""Deriva de Saira Condensed (OFL) una fuente sólo de cifras, todas igual de anchas, para que los tiempos no bailen.
La licencia no deja usar el nombre original en versiones modificadas: por eso se llama «Tandas Cifras».
uso: python cifras.py <carpeta con saira-condensed-latin-*-normal.woff2> <salida>"""
import sys
from fontTools.ttLib import TTFont
from fontTools import subset
ent, sal = sys.argv[1:3]
for peso, ancho in ((600, 484), (800, 486)):
    f = TTFont(f'{ent}/saira-condensed-latin-{peso}-normal.woff2'); o = subset.Options(); o.layout_features = []; o.hinting = False; o.name_IDs = [1, 2, 4, 6, 13, 14]
    s = subset.Subsetter(o); s.populate(text='0123456789:.-+−–/ '); s.subset(f); c = f.getBestCmap()
    for ch in '0123456789':
        g = c[ord(ch)]; a, l = f['hmtx'][g]; d = round((ancho - a) / 2); q = f['glyf'][g]; q.coordinates.translate((d, 0)); q.recalcBounds(f['glyf']); f['hmtx'][g] = (ancho, l + d)
    for n in f['name'].names:
        if n.nameID in (1, 4): n.string = 'Tandas Cifras'
        if n.nameID == 6: n.string = f'TandasCifras-{peso}'
    f.flavor = 'woff2'; f.save(f'{sal}/cifras-{peso}.woff2')
