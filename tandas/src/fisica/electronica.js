/**
 * Electrónica de la moto: cinco ajustes que se pueden cambiar en marcha.
 * En todos, más nivel es más de eso (más control de tracción, más freno motor, más potencia...).
 * Las tablas de abajo son lo que cada nivel mueve dentro de moto.js; el índice es el nivel.
 */
export const AJUSTES = [
  { id: 'tc', sigla: 'TC', nombre: 'Control de tracción', min: 0, max: 5, dice: ['Quitado: la rueda patina lo que le pidas', 'Deja derrapar: tumbado, el gas a fondo tira', 'Deja patinar un poco: a la salida, abre con tacto', 'Equilibrado para pista, con las gomas calientes', 'Corta pronto: aguanta también con las gomas frías', 'Corta al mínimo patinazo'] },
  { id: 'abs', sigla: 'ABS', nombre: 'ABS', min: 0, max: 3, dice: ['Quitado: si te pasas de freno, te caes', 'Sólo delante: la trasera puede bloquear y levantarse', 'Pista: frena fuerte en recto; tumbado, suelta', 'Calle: cuida el freno también con la moto tumbada'] },
  { id: 'cab', sigla: 'AC', nombre: 'Anticaballito', min: 0, max: 3, dice: ['Quitado: puede volcar hacia atrás', 'Deja levantar la rueda', 'La rueda apenas se despega', 'La rueda, siempre en el suelo'] },
  { id: 'fm', sigla: 'FM', nombre: 'Freno motor', min: 1, max: 5, dice: ['', 'Casi no retiene al cortar gas', 'Retiene poco', 'Equilibrado', 'Retiene bastante', 'Retiene al máximo: sólo con cortar gas ya frena'] },
  { id: 'pot', sigla: 'POT', nombre: 'Potencia', min: 1, max: 3, dice: ['', 'Lluvia: dos tercios del par y gas suave', 'Media: entrega suave a medio gas', 'Toda la potencia'] }
];
export const AJUSTE = Object.fromEntries(AJUSTES.map(a => [a.id, a]));

/** Control de tracción: deslizamiento que consiente y con qué fuerza corta al pasarlo; tumbado, uso del agarre a partir del
 *  que corta y con qué fuerza; cuánto gas puede quitar como mucho y lo que tarda en enterarse (s). */
export const TC = { desliza: [9, 0.20, 0.14, 0.095, 0.065, 0.040], fuerza: [0, 5, 6, 7, 8.5, 10], agarre: [9, 1.90, 1.55, 1.30, 1.12, 0.95], curva: [0, 0.6, 0.8, 1.0, 1.5, 2.2], quita: [0, 0.80, 0.86, 0.90, 0.94, 0.97], tarda: [1, 0.060, 0.045, 0.030, 0.018, 0.012] };

/** ABS: deslizamiento, si actúa detrás, freno máximo respecto al que levanta la trasera; y tumbado: uso del agarre a partir
 *  del que suelta, parte del agarre de la curva que respeta (guarda) y cuánto de lo que queda deja usar (curva), parte del
 *  freno que quita (tumba), el peso (N) que intenta dejar en la trasera, cuánto cuenta con lo que ésta aguanta de lado
 *  (apoya), lo deprisa que deja entrar el freno (1/s) y lo que le quita a la maneta el asistente (reparto). */
export const ABS = { desliza: [9, 0.120, 0.100, 0.085], tras: [0, 0, 1, 1], alza: [9, 1.03, 1.00, 0.89], agarre: [9, 2.6, 2.1, 1.5], guarda: [0, 0, 0.35, 1], curva: [9, 9, 1.25, 0.66], tumba: [0, 0, 0, 0.20], peso: [0, 0, 300, 520], apoya: [0, 0, 1, 1], sube: [14, 10, 5, 1.6], reparto: [0, 0, 0.12, 0.45] };

/** Red del límite de inclinación: parte del agarre gastada en freno (delante) o en gas (detrás) con la que empieza a faltar y con la que ya no hay. */
export const RED = { freno: [0.12, 0.38], gas: [0.30, 0.58] };

/** Anticaballito: altura (m) que deja a la rueda, carga (N) que intenta guardar delante y cuánto cuida la dirección. */
export const CAB = { alza: [9, 0.22, 0.075, 0.0], carga: [0, 0, 0, 330], guia: [0, 0.45, 1, 1] };

/** Freno motor: parte de la retención que llega a la rueda, cuánto la suaviza la electrónica con la moto tumbada y tirón (Nm en
 *  el cigüeñal) que deja pasar el embrague antirrebote al reducir. */
export const RETIENE = [0, 0.35, 0.65, 1, 1.25, 1.42], SUAVIZA = [0, 1, 1, 1, 0.6, 0.45], REDUCE = [0, 0, 0, 2, 9, 16];

/** Mapas de potencia: par disponible, exponente del puño (mayor = más suave al abrir) y retardo de la mariposa (s). */
export const POTENCIA = { par: [1, 0.68, 0.90, 1], puno: [0, 0.42, 0.18, 0], retardo: [0.018, 0.075, 0.035, 0.018] };

/** Reglaje con el que rueda la moto si nadie dice otra cosa. */
export const BASE = { tc: 3, abs: 2, cab: 2, fm: 3, pot: 3 };
export const TODO = { tc: 5, abs: 3, cab: 3, fm: 3, pot: 3 };
export const NADA = { tc: 0, abs: 0, cab: 0, fm: 3, pot: 3 };
