/** Opciones del jugador, con tres niveles de ayudas ya preparados. */
import { AJUSTES } from './fisica/electronica.js';
import { MOTOS, DE_SERIE } from './motos/catalogo.js';
import { CIRCUITOS, PRIMERO } from './circuitos/catalogo.js';
import { limpia, igual, DE_FABRICA } from './fisica/reglaje.js';
const CLAVE = 'tandas-opciones-2', ANTES = 'tandas-opciones-1';
export const NIVELES = {
  facil: { nombre: 'Fácil', texto: 'La moto sigue la trazada y frena sola si llegas pasado. Tú pones el gas y eliges por dónde ir. Es muy difícil caerse.', op: { direccion: 'guiada', frenada: true, cambio: 'auto', linea: true, salva: 3 }, el: { tc: 4, abs: 3, cab: 3, fm: 3, pot: 3 } },
  normal: { nombre: 'Normal', texto: 'Tú llevas la dirección, el gas y el freno, con ayuda para mantener la línea. Si te pasas en curva, la moto avisa: suelta y la salvas.', op: { direccion: 'asistida', frenada: false, cambio: 'auto', linea: true, salva: 2 }, el: { tc: 3, abs: 2, cab: 2, fm: 3, pot: 3 } },
  pro: { nombre: 'Pro', texto: 'Pides la inclinación directamente, cambias a mano y llevas poca electrónica. En curva hay que medir el gas y el freno: el aviso llega justo antes de la caída.', op: { direccion: 'libre', frenada: false, cambio: 'manual', linea: false, salva: 1 }, el: { tc: 2, abs: 1, cab: 1, fm: 3, pot: 3 } }
};
const tactil = () => { try { return matchMedia('(pointer: coarse)').matches; } catch { return false; } };
export const ponNivel = (o, k) => Object.assign(o, NIVELES[k].op, NIVELES[k].el);
export function porDefecto() { return { ...ponNivel({}, tactil() ? 'facil' : 'normal'), ajuste: 'tc', camara: 'tercera', calidad: 'auto', volumen: .8, telemetria: innerWidth > 1000, fantasma: true, marcador: 'completo', escalaHud: 1, zona: .09, curva: 1.3, vibra: true, pedales: 'der', moto: DE_SERIE, circuito: PRIMERO, colores: 'verde', pinturas: {}, reglajes: {} }; }

/** Margen antes de caerse que trae cada nivel, para las opciones guardadas antes de que se pudiera elegir. */
const margen = (o) => Object.values(NIVELES).find(q => q.op.direccion === o.direccion)?.op.salva ?? 2;
/** Opciones guardadas. Las de la primera versión tenían el ABS y el anticaballito de sí o no y el control de tracción de 0 a 3. */
function lee() {
  const g = JSON.parse(localStorage.getItem(CLAVE)); if (g) return g; const v = JSON.parse(localStorage.getItem(ANTES)); if (!v) return null;
  const q = Object.keys(NIVELES).find(k => NIVELES[k].op.direccion === v.direccion && NIVELES[k].op.frenada === v.frenada), e = q ? NIVELES[q].el : { tc: [0, 1, 3, 4][v.tc] ?? 3, abs: v.abs ? 2 : 0, cab: v.caballito ? 2 : 0, fm: 3, pot: 3 };
  return { ...v, ...e };
}
export function carga() {
  const o = porDefecto(); try { const g = lee(); if (g) { for (const k in o) if (typeof g[k] === typeof o[k]) o[k] = g[k]; if (typeof g.salva !== 'number') o.salva = margen(o); } } catch { /* sin memoria local */ }
  for (const a of AJUSTES) o[a.id] = Math.max(a.min, Math.min(a.max, Math.round(o[a.id]) || 0)); o.salva = Math.max(0, Math.min(3, Math.round(o.salva) || 0)); if (!MOTOS[o.moto]) o.moto = DE_SERIE; if (!CIRCUITOS[o.circuito]) o.circuito = PRIMERO; return o;
}
/** Decoración de cada moto. La de la primera sigue en «colores», donde la guardaban las versiones con una sola moto. */
export const colorDe = (o, id = o.moto) => (id === DE_SERIE ? o.colores : o.pinturas?.[id] ?? MOTOS[id].colores ?? o.colores);
export const ponColor = (o, k, id = o.moto) => { if (id === DE_SERIE) o.colores = k; else o.pinturas = { ...o.pinturas, [id]: k }; };
/** Puesta a punto de cada moto. Sólo se guarda la que se aparta de la de serie. */
export const reglajeDe = (o, id = o.moto) => limpia(o.reglajes?.[id]);
export const ponReglaje = (o, r, id = o.moto) => { const q = { ...o.reglajes }; delete q[id]; if (!igual(r, DE_FABRICA)) q[id] = limpia(r); o.reglajes = q; };
export function guarda(o) { try { localStorage.setItem(CLAVE, JSON.stringify(o)); } catch { /* sin memoria local */ } }
/** Nivel al que corresponden las ayudas puestas, o null si es una mezcla propia. La electrónica va aparte: se toca en marcha. */
export const nivelDe = (o) => Object.keys(NIVELES).find(k => Object.entries(NIVELES[k].op).every(([a, b]) => o[a] === b || a === 'linea')) ?? null;
/** ¿Lleva la electrónica tal como la trae su nivel? */
export const deSerie = (o, k) => !!k && Object.entries(NIVELES[k].el).every(([a, b]) => o[a] === b);

/** Calidad gráfica. «auto» elige según el aparato y luego la resolución se ajusta sola. */
export const CALIDAD = {
  baja: { sombras: 1, aniso: 2, plantas: .45, dpr: 1, escala: .8, fantasma: false, fino: false }, media: { sombras: 1, aniso: 4, plantas: .8, dpr: 1.25, escala: 1, fantasma: false, fino: true }, alta: { sombras: 2, aniso: 8, plantas: 1, dpr: 2, escala: 1, fantasma: true, fino: true }
};
export function calidad(o) { if (CALIDAD[o.calidad]) return { msaa: true, ...CALIDAD[o.calidad] }; const n = navigator.hardwareConcurrency ?? 4; return { msaa: true, ...CALIDAD[tactil() ? 'media' : n >= 8 ? 'alta' : 'media'] }; }
