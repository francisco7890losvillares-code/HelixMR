/**
 * Puesta a punto: lo que se le puede tocar a la moto en el box.
 *
 * Cada pieza se guarda en «clics» respecto a lo que trae la moto (0 = de serie), así que un mismo reglaje sirve para
 * cualquier ficha. aplica(ficha, r) devuelve una ficha nueva con los cambios hechos; la original no se toca.
 */
import { enCaliente, enFrio } from './neumatico.js';

/**
 * Compuestos. Todo es respecto a la goma de la ficha: agarre (por), punto de trabajo (grados de más o de menos), anchura de
 * la ventana y lo que cae fuera de ella (F = por frío, C = por calor), lo que calienta y gasta, presión ideal de más
 * [delante, detrás] en bar, rigidez de la carcasa y temperatura de la carcasa rodando fuerte, para la presión en frío.
 */
export const GOMAS = {
  calle: { nombre: 'Calle', dibujo: 'calle', dice: 'Deportivo de calle: se calienta enseguida y dura, pero es el que menos agarra.',
    agarre: 0.90, tOpt: -18, abreF: 66, caeF: 0.15, abreC: 40, caeC: 0.22, calienta: 0.94, gasta: 0.5, pOpt: [0.10, 0.30], carcasa: 0.93, tc: -3 },
  pista: { nombre: 'Pista con dibujo', dibujo: 'pista', dice: 'De competición, con ranuras: buen agarre y perdona más que un slick.',
    agarre: 1.00, tOpt: 0, abreF: 54, caeF: 0.20, abreC: 48, caeC: 0.20, calienta: 1, gasta: 1, pOpt: [0, 0.10], carcasa: 1, tc: 0 },
  medio: { nombre: 'Slick medio', dibujo: 'slick', color: '#e8c21c', dice: 'Liso, con más goma en el suelo: más agarre en cuanto coge temperatura. Frío, resbala.',
    agarre: 1.06, tOpt: 3, abreF: 46, caeF: 0.24, abreC: 46, caeC: 0.21, calienta: 1, gasta: 1.4, pOpt: [0, 0], carcasa: 1.04, tc: 1 },
  blando: { nombre: 'Slick blando', dibujo: 'slick', color: '#d8332a', dice: 'El que más agarra y el primero en calentarse. A las pocas vueltas se pasa de temperatura y se gasta.',
    agarre: 1.11, tOpt: -4, abreF: 46, caeF: 0.22, abreC: 30, caeC: 0.24, calienta: 1.07, gasta: 3.2, pOpt: [0, 0], carcasa: 1, tc: 4 }
};
/** Presión ideal en caliente (bar) y temperatura que coge la carcasa rodando fuerte, [delante, detrás], si la ficha no dice otra cosa. */
const IDEAL = [2.30, 1.80], CARCASA = [84, 92], BAR = 0.05;

const pct = (x) => `${Math.round(x * 100)} %`, coma = (x, d) => x.toFixed(d).replace('.', ','), mm = (x) => `${x > 0 ? '+' : ''}${x} mm`.replace('-', '−');
const PRE = [8, 10], CLICS = 10;                       // precarga y clics de hidráulico «de serie», para enseñar un número con sentido

/** Las piezas que se tocan, por grupos. n = clics de más o de menos; pone(f, n, r) es lo que se lee en pantalla. */
export const GRUPOS = [
  { id: 'gomas', nombre: 'Neumáticos', piezas: [
    { id: 'pd', nombre: 'Presión delantera', min: -14, max: 14, pone: (f, n, r) => `${coma(frio(f, r, 0), 2)} bar`, dice: 'Con más presión la goma se abomba: pisa menos, agarra menos y se calienta menos. Con menos, se aplasta: se calienta más y la dirección se vuelve perezosa.' },
    { id: 'pt', nombre: 'Presión trasera', min: -10, max: 14, pone: (f, n, r) => `${coma(frio(f, r, 1), 2)} bar`, dice: 'Con más presión patina antes al dar gas. Con menos, pisa ancho pero la goma se mueve y se calienta de más.' }] },
  { id: 'del', nombre: 'Horquilla, delante', piezas: [
    { id: 'kd', nombre: 'Muelle', min: -6, max: 6, pone: (f, n) => `${coma(f.susp.del.k * (1 + 0.05 * n) / 1000, 1)} N/mm`, dice: 'Más duro se hunde menos al frenar, pero salta más en los baches y los pianos. Muy blando hace tope en las frenadas.' },
    { id: 'qd', nombre: 'Precarga', min: -8, max: 8, pone: (f, n) => `${PRE[0] + n} mm`, dice: 'Con más, la moto va más alta de delante y tarda más en empezar a hundirse.' },
    { id: 'cd', nombre: 'Compresión', min: -8, max: 8, pone: (f, n) => `${CLICS + n} clics`, dice: 'Cerrada (más clics), el morro baja más despacio al frenar.' },
    { id: 'ed', nombre: 'Extensión', min: -8, max: 8, pone: (f, n) => `${CLICS + n} clics`, dice: 'Cerrada, el morro sube más despacio al soltar el freno y la moto aguanta más tiempo cargada delante.' },
    { id: 'hd', nombre: 'Altura', min: -6, max: 6, pone: (f, n) => mm(2 * n), dice: 'Más baja de delante entra antes en la curva y se mueve más. Más alta es más estable y más lenta.' }] },
  { id: 'tras', nombre: 'Amortiguador, detrás', piezas: [
    { id: 'kt', nombre: 'Muelle', min: -6, max: 6, pone: (f, n) => `${coma(f.susp.tras.k * (1 + 0.05 * n) / 1000, 1)} N/mm`, dice: 'Más duro se sienta menos al acelerar y la rueda delantera se levanta más tarde. Más blando sigue mejor los baches.' },
    { id: 'qt', nombre: 'Precarga', min: -8, max: 8, pone: (f, n) => `${PRE[1] + n} mm`, dice: 'Con más, la moto va más alta de detrás y se sienta menos.' },
    { id: 'ct', nombre: 'Compresión', min: -8, max: 8, pone: (f, n) => `${CLICS + n} clics`, dice: 'Cerrada, la trasera se sienta más despacio al dar gas.' },
    { id: 'et', nombre: 'Extensión', min: -8, max: 8, pone: (f, n) => `${CLICS + n} clics`, dice: 'Cerrada, la trasera sube más despacio al frenar. Abierta del todo, rebota.' },
    { id: 'ht', nombre: 'Altura', min: -6, max: 6, pone: (f, n) => mm(2 * n), dice: 'Más alta de detrás gira más deprisa y se descarga antes al frenar. Más baja es más noble.' }] },
  { id: 'resto', nombre: 'Dirección, desarrollo y frenos', piezas: [
    { id: 'ad', nombre: 'Amortiguador de dirección', min: -5, max: 5, pone: (f, n) => `${6 + n} clics`, dice: 'Más cerrado, el manillar se mueve menos en los baches y al acelerar, y la moto cambia de lado más despacio.' },
    { id: 'co', nombre: 'Corona', min: -5, max: 5, pone: (f, n) => `${f.final[1]}/${f.final[0] + n}`, dice: 'Más dientes: sale con más fuerza y corre menos en la recta. Menos dientes: al revés.' },
    { id: 'fd', nombre: 'Freno delantero', min: -8, max: 4, pone: (f, n) => pct(1 + 0.05 * n), dice: 'Fuerza con el freno a fondo. Con menos es más fácil no pasarse en las curvas.' },
    { id: 'ft', nombre: 'Freno trasero', min: -10, max: 6, pone: (f, n) => pct(1 + 0.10 * n), dice: 'Ayuda a asentar la moto. Con mucho, la trasera se cruza al entrar.' }] }
];
export const PIEZAS = GRUPOS.flatMap(g => g.piezas), PIEZA = Object.fromEntries(PIEZAS.map(p => [p.id, p]));
export const DE_FABRICA = { goma: 'medio', ...Object.fromEntries(PIEZAS.map(p => [p.id, 0])) };

/** Reglaje completo y dentro de los topes a partir de lo que haya guardado. */
export function limpia(r) { const o = { ...DE_FABRICA }; if (r && GOMAS[r.goma]) o.goma = r.goma; for (const p of PIEZAS) { const v = Math.round(r?.[p.id]); if (v) o[p.id] = Math.max(p.min, Math.min(p.max, v)); } return o; }
export const igual = (a, b) => Object.keys(DE_FABRICA).every(k => a[k] === b[k]);

const ideal = (f, r, l) => (f.neumaticos[l ? 'tras' : 'del'].pOpt ?? IDEAL[l]) + GOMAS[r.goma].pOpt[l];
const carcasa = (f, r, l) => (f.neumaticos[l ? 'tras' : 'del'].tCarcasa ?? CARCASA[l]) + GOMAS[r.goma].tc;
/** Presión en frío (bar) de cada rueda: la que llega a la ideal rodando fuerte, más los clics que se le pongan. */
function frio(f, r, l) { return Math.round(enFrio(ideal(f, r, l), carcasa(f, r, l)) / BAR) * BAR + BAR * r[l ? 'pt' : 'pd']; }
/** Presión que se espera con la goma caliente y la que mejor agarra: [delante, detrás]. */
export const previstas = (f, r) => [0, 1].map(l => ({ frio: frio(f, r, l), caliente: enCaliente(frio(f, r, l), carcasa(f, r, l)), ideal: ideal(f, r, l) }));

const por = (x, k) => (x.length ? x.map(v => v * k) : x * k), clic = (n) => 1.09 ** n;
function goma(f, r, l) {
  const p = f.neumaticos[l ? 'tras' : 'del'], g = GOMAS[r.goma];
  return { ...p, mu: p.mu * g.agarre, tOpt: p.tOpt + g.tOpt, abreF: g.abreF, caeF: g.caeF, abreC: g.abreC, caeC: g.caeC, calienta: g.calienta, gasta: g.gasta,
    kLat: p.kLat * g.carcasa, relajLat: p.relajLat / g.carcasa, pOpt: ideal(f, r, l), frio: frio(f, r, l) };
}
const susp = (s, k, q, c, e, h) => ({ ...s, k: s.k * (1 + 0.05 * k), k3: s.k3 * (1 + 0.05 * k), comp: por(s.comp, clic(c)), reb: por(s.reb, clic(e)), precarga: q * 0.001, alza: h * 0.002 });

/** Ficha con el reglaje puesto. En «serie» queda la original, que moto.js usa como referencia de alturas. */
export function aplica(f, r = DE_FABRICA) {
  const s = f.susp;
  return { ...f, serie: f, reglaje: r, neumaticos: { ...f.neumaticos, del: goma(f, r, 0), tras: goma(f, r, 1) },
    susp: { del: susp(s.del, r.kd, r.qd, r.cd, r.ed, r.hd), tras: susp(s.tras, r.kt, r.qt, r.ct, r.et, r.ht) },
    amortDireccion: f.amortDireccion * 1.16 ** r.ad, final: [f.final[0] + r.co, f.final[1]], coronaR: f.coronaR * (f.final[0] + r.co) / f.final[0],
    frenos: { ...f.frenos, del: f.frenos.del * (1 + 0.05 * r.fd), tras: f.frenos.tras * (1 + 0.10 * r.ft) } };
}
