/**
 * Dónde se vuelve a la pista tras una caída, o al pedirlo: rodando y un poco antes de la curva, para poder repetirla. Si se falla otra
 * vez en el mismo sitio, justo donde se dejó la pista y despacio, para no quedarse atascado en ella.
 * Nunca por delante de donde se iba, así que nadie gana tiempo y la vuelta puede seguir contando.
 */
const G = 9.81;
/**
 * antes: segundos hasta la curva · ritmo, tope, lento: qué parte de la velocidad de la trazada, y entre qué límites (m/s) · recta, tumba: en ese primer
 * rato (s) no hay que tumbar más que esto (tangente) · suelta: ni hay que frenar en éste (s) · detras: metros por detrás de donde se iba, al menos;
 * borde: lo más lejos del centro que se aparece (m), para no empezar pegado a la hierba.
 * De los sitios posibles gana el que deja ir más parecido a lo normal; pesa: lo que resta cada segundo que hay que repetir; encima: lo que resta aparecer ya en la curva.
 */
export const VUELTA = { antes: 2.8, ritmo: 0.84, tope: 45, lento: 10, recta: 1.1, tumba: 0.27, suelta: 1.8, detras: 40, borde: 3.2, pesa: 0.075, encima: 0.6, lejos: 16 };

/** Marcha para ir a esa velocidad con el motor por debajo de esa parte de su régimen. */
export function marchaPara(m, v, apura = 0.81) { const f = m.f; let g = 1; while (g < f.marchas.length && v / f.neumaticos.tras.R * m.relacion(g) * 9.549 > apura * f.motor.subir) g++; return g; }
/** ¿Se ha fallado otra vez en el mismo sitio? s y antes: por dónde se ha dejado la pista ahora y la vez anterior; hace: segundos entre las dos. */
export const otraVez = (s, antes, hace) => antes !== undefined && Math.abs(s - antes) < 170 && hace < 40;

/** guia: piloto automático, con su trazada y sus velocidades · s: el último punto en el que se iba por la pista · m: la moto · repite: es la segunda vez seguida. */
export function tras(c, guia, s, m, repite = false) {
  const n = c.n, ds = c.L / n, i0 = c.indice(s) | 0, T = VUELTA, vel = (i) => Math.min(T.tope, guia.v[(i + n) % n] * T.ritmo);
  // velocidad con la que en ese primer rato no hay que frenar ni tumbar de más, y a qué parte se queda por no tumbar
  const facil = (i) => { const u = vel(i); let k = 0, v = u; for (let j = 0; j * ds < u * T.suelta; j++) { if (j * ds < u * T.recta) k = Math.max(k, Math.abs(guia.k[(i + j) % n]), Math.abs(c.k[(i + j) % n])); v = Math.min(v, vel(i + j)); } const a = Math.min(1, Math.max(T.lento, Math.sqrt(T.tumba * G / Math.max(k, 1e-5))) / v); return [v * a, a]; };
  const da = (i, v) => ({ s: c.s[i], d: Math.max(-T.borde, Math.min(T.borde, c.traz[i])), v, marcha: marchaPara(m, v, 0.72) }); if (repite) return da(i0, facil(i0)[0]);
  const q = c.curvas.find(q => s > q.ini - 130 && s < q.fin + 25), ini = q ? c.indice(q.ini) | 0 : i0;       // la curva en la que se iba, o a la que se llegaba
  let mejor = null, ta = q ? 0 : T.antes; for (let i = i0; i < ini; i++) ta += ds / vel(i);
  for (let i = i0, t = 0; i >= 0 && t < T.lejos; i--) { const d = ds / vel(i); t += d; if (i <= ini) ta += d; if ((i0 - i) * ds < T.detras) continue; const [v, a] = facil(i), nota = a - T.pesa * t - T.encima * Math.max(0, 1 - ta / T.antes); if (!mejor || nota > mejor.nota) mejor = { i, v, nota }; }
  return mejor ? da(mejor.i, mejor.v) : da(0, facil(0)[0]);
}
