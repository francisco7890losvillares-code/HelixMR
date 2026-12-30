/**
 * Electrónica de la moto: cinco ajustes que se pueden cambiar en marcha.
 * En todos, más nivel es más de eso (más control de tracción, más freno motor, más potencia...).
 * Las tablas de abajo son lo que cada nivel mueve dentro de moto.js; el índice es el nivel.
 */
export const AJUSTES = [
  { id: 'tc', sigla: 'TC', nombre: 'Control de tracción', min: 0, max: 5, dice: ['Quitado: la rueda patina lo que le pidas', 'Deja derrapar a la salida', 'Deja patinar un poco', 'Equilibrado para pista', 'Corta pronto', 'Corta al mínimo patinazo'] },
  { id: 'abs', sigla: 'ABS', nombre: 'ABS', min: 0, max: 3, dice: ['Quitado: si bloqueas delante, te caes', 'Sólo delante: la trasera puede bloquear y levantarse', 'Pista: deja frenar tarde y fuerte', 'Calle: la trasera no se despega del suelo'] },
  { id: 'cab', sigla: 'AC', nombre: 'Anticaballito', min: 0, max: 3, dice: ['Quitado: puede volcar hacia atrás', 'Deja levantar la rueda', 'La rueda apenas se despega', 'La rueda, siempre en el suelo'] },
  { id: 'fm', sigla: 'FM', nombre: 'Freno motor', min: 1, max: 5, dice: ['', 'Casi no retiene al cortar gas', 'Retiene poco', 'Equilibrado', 'Retiene bastante', 'Retiene al máximo: mueve la trasera al entrar'] },
  { id: 'pot', sigla: 'POT', nombre: 'Potencia', min: 1, max: 3, dice: ['', 'Lluvia: dos tercios del par y gas suave', 'Media: entrega suave a medio gas', 'Toda la potencia'] }
];
export const AJUSTE = Object.fromEntries(AJUSTES.map(a => [a.id, a]));

/** Control de tracción: deslizamiento que consiente, uso del agarre a partir del cual corta, con qué fuerza, y cuánto
 *  perdona la goma al pasarse cuando está puesto el límite de inclinación (quien quita la electrónica, quita la red). */
export const TC = { desliza: [9, 0.20, 0.14, 0.095, 0.065, 0.040], agarre: [9, 2.10, 1.80, 1.55, 1.30, 1.10], fuerza: [0, 5, 6, 7, 8.5, 10], perdona: [0, 0.3, 0.65, 1, 1, 1] };

/** ABS: deslizamiento, si actúa detrás, freno máximo respecto al que levanta la trasera y agarre que reserva tumbado. */
export const ABS = { desliza: [9, 0.120, 0.100, 0.085], tras: [0, 0, 1, 1], alza: [9, 1.03, 1.00, 0.89], curva: [9, 1.02, 0.90, 0.80], reparto: [0, 0.40, 0.58, 0.66], perdona: [0, 0.6, 1, 1] };

/** Anticaballito: altura (m) que deja a la rueda, carga (N) que intenta guardar delante y cuánto cuida la dirección. */
export const CAB = { alza: [9, 0.22, 0.075, 0.0], carga: [0, 0, 0, 330], guia: [0, 0.45, 1, 1] };

/** Freno motor: parte de la retención que llega a la rueda y cuánto la suaviza la electrónica con la moto tumbada. */
export const RETIENE = [0, 0.35, 0.65, 1, 1.3, 1.6], SUAVIZA = [0, 1, 1, 1, 0.55, 0.15];

/** Mapas de potencia: par disponible, exponente del puño (mayor = más suave al abrir) y retardo de la mariposa (s). */
export const POTENCIA = { par: [1, 0.68, 0.90, 1], puno: [0, 0.42, 0.18, 0], retardo: [0.018, 0.075, 0.035, 0.018] };

/** Reglaje con el que rueda la moto si nadie dice otra cosa. */
export const BASE = { tc: 3, abs: 2, cab: 2, fm: 3, pot: 3 };
export const TODO = { tc: 5, abs: 3, cab: 3, fm: 3, pot: 3 };
export const NADA = { tc: 0, abs: 0, cab: 0, fm: 3, pot: 3 };
