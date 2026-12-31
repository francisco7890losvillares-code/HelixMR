/** Jugador simulado que se equivoca como una persona: calcula mal la velocidad de cada curva, reacciona tarde, pisa de más y se
 *  asusta cuando se sale. Sirve para saber cuántas veces se cae en cada nivel y por qué.
 *    node pruebas/jugador.mjs [facil|normal|pro] [teclas|mando|dedo] [novato|torpe|medio|bueno] [vueltas] [semilla]
 *    node pruebas/jugador.mjs tabla [vueltas] [semillas]     todos los casos a la vez; MOTO=zx6rcup, ELEC=tc=1,abs=3 y REG={"goma":"calle"} valen en los dos */
import { readFileSync } from 'node:fs'; import { fork } from 'node:child_process'; import { availableParallelism } from 'node:os'; import { fileURLToPath } from 'node:url';
import { Circuito } from '../src/pista/circuito.js'; import { Moto } from '../src/fisica/moto.js'; import { MOTOS } from '../src/motos/catalogo.js'; import { Asistente } from '../src/asistente.js'; import { limpia } from '../src/fisica/reglaje.js'; import { cambioAutomatico } from '../src/fisica/cambio.js'; import { NIVELES } from '../src/opciones.js'; import { SALVA } from '../src/fisica/electronica.js'; import { tras, otraVez } from '../src/pista/vuelve.js';
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), G = 9.81;

/** sesgo y varia: lo que se pasa de velocidad en cada curva; mira: con cuánta antelación decide (s); tarda: reflejos (s); mide: cuánto afloja tumbado con un mando; susto: qué hace al salirse;
 *  atiende: de cada aviso de que se va a caer, cuántas veces suelta (ATIENDE=0 para que no haga caso nunca). */
export const GENTE = {
  novato: { sesgo: .12, varia: .10, mira: .24, tarda: .30, mide: 0, tosco: .14, susto: 1, atiende: .4 },
  torpe: { sesgo: .05, varia: .07, mira: .30, tarda: .25, mide: 0, tosco: .10, susto: 1, atiende: .5 },
  medio: { sesgo: .015, varia: .045, mira: .36, tarda: .20, mide: .5, tosco: .06, susto: .5, atiende: .85 },
  bueno: { sesgo: 0, varia: .02, mira: .42, tarda: .16, mide: .85, tosco: .03, susto: 0, atiende: 1 }
};

export function juega({ nivel = 'normal', entrada = 'teclas', soltura = 'torpe', vueltas = 3, semilla = 1, moto = 'zx6r', reg = {}, elec = {}, cuenta = null }) {
  const c = juega.c ??= new Circuito(JSON.parse(readFileSync(new URL(`../datos/${process.env.PISTA ?? 'almeria'}.json`, import.meta.url)))), N = NIVELES[nivel], P = GENTE[soltura]; let r = semilla * 7919 + 13; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647, normal = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.2832 * rnd());
  const m = new Moto(MOTOS[moto], limpia(reg)), A = new Asistente(c, m), op = { guiado: N.op.direccion === 'guiada', asistida: N.op.direccion === 'asistida', frenada: N.op.frenada }; m.ayudas = { ...N.el, salva: N.op.salva, ...elec, auto: true };
  const guia = A.guia, n = c.n, ds = c.L / n, w = c.datos.ancho / 2, ent = { giro: 0, analogico: entrada !== 'teclas', dedo: entrada === 'dedo', curva: 1.3, gas: 0, freno: 0, tras: 0 }, ctl = { gas: 0, frenoDel: 0, frenoTras: 0, lean: 0 };
  const pon = (s, v, marcha, d) => { const f = c.indice(s), i = f | 0, p = c.punto(f, d ?? c.traz[i]); m.reset(p[0], p[1], p[2], Math.atan2(c.ty[i], c.tx[i]), v, marcha); A.reset(); cola.length = 0; err.fill(0); de.fill(null); fre = false; };
  const hist = [], cola = [], err = new Float64Array(c.curvas.length), de = new Array(c.curvas.length).fill(null); let fre = false, t = 0, vuelve = -99, fallo, tv = null, sAnt = 0, buena = 0, gir = 0, tFuera = 0, avisos = 0, pitos = 0, pita = false, salva = 0, enAviso = false, tierra = 0, enGrava = false, visitas = 0, caso = 0; const causas = {}, res = { vueltas: [], caidas: [], salidas: 0, t: 0 };
  // el error de cada curva se sortea al acercarse: con ése se llega
  const error = (i) => { const s = c.s[i], k = c.curvas.findIndex(q => (q.fin > q.ini ? s < q.fin : s < q.fin && s > 0)), q = k < 0 ? 0 : k; if (de[q] === null) { de[q] = 0; err[q] = clamp(P.sesgo + P.varia * normal(), -.10, .24); } return err[q]; };
  const g0 = m.f.neumaticos; m.del.neu.reset(g0.del.tOpt - 10); m.tras.neu.reset(g0.tras.tOpt - 10); pon(c.curvas.at(-1).fin + 10, 30, 3); sAnt = c.curvas.at(-1).fin + 10;
  while (res.vueltas.length < vueltas && t < 260 * vueltas) {
    if (Math.round(t * 1000) % 16 === 0) {
      const V = Math.max(1, m.vel), i = guia.o.i ?? c.indice(sAnt) | 0, L = Math.abs(m.lean), pie = m.punto(.65, 0, 0), ti = Math.max(.95, 7 / Math.max(4, V)), h = Math.hypot(m.u[0], m.u[1]) || 1, al = -G * Math.tan(clamp(m.lean + .30 * m.leanRate, -1.2, 1.2)), nx = -m.u[1] / h, ny = m.u[0] / h;
      const X = pie[0] + m.u[0] * ti + nx * al * ti * ti / 2, Y = pie[1] + m.u[1] * ti + ny * al * ti * ti / 2, e = (i + Math.round(V * ti / ds)) % n, lat = -(X - guia.X[e]) * guia.TY[e] + (Y - guia.Y[e]) * guia.TX[e], dif = Math.atan(2 * lat / (ti * ti) / G);
      const j = (i + Math.round(V * P.mira / ds)) % n, vo = guia.v[j] * guia.ritmo * (1 + error(j)); if (V > vo + 1.6) fre = true; else if (V < vo - .6) fre = false;
      const d = { giro: 0, gas: !fre && V < vo - .3 ? 1 : 0, freno: fre ? 1 : 0 }, fuera = Math.abs(guia.o.d ?? 0) - w;
      if (op.guiado) d.giro = Math.abs(dif) > .25 ? Math.sign(dif) * .5 : 0; else if (entrada === 'teclas') d.giro = Math.abs(dif) < .07 + .03 * rnd() ? 0 : Math.sign(dif);
      else if (op.asistida) d.giro = clamp(dif * 2.6 + P.tosco * normal(), -1, 1); else { const tope = 1.02 - 0.40 * clamp((V - 40) / 36, 0, 1), o = clamp((m.lean + dif * .9) / tope, -1, 1); d.giro = clamp(Math.sign(o) * Math.abs(o) ** (1 / 1.3) + P.tosco * .6 * normal(), -1, 1); }
      if (entrada === 'mando') { const x = clamp((L - .25) / .6, 0, 1); d.freno *= clamp(P.mide ? .45 + (V - vo) * .12 : 1, 0, 1) * (1 - P.mide * x); d.gas *= 1 - P.mide * .7 * x; }
      if (fuera > -.3 && P.susto && Math.abs(dif) > .1) { d.giro = Math.sign(dif); if (rnd() < P.susto) { d.freno = Math.max(d.freno, V > 12 ? P.susto : 0); d.gas = 0; } }                       // se sale: tira de la moto y frena
      if (fuera > .6) { d.gas = V < 9 ? .6 : 0; if (P.susto < 1) d.freno = Math.min(d.freno, .15); }
      if (!enAviso) caso = 0; else { caso ||= rnd() < P.atiende * +(process.env.ATIENDE ?? 1) ? 1 : -1; if (caso > 0) { if (m.apuro.de === 'gas') d.gas = 0; else d.freno = 0; if (m.apuro.de === 'tierra') d.giro = 0; } }
      cola.push(d); if (cola.length > P.tarda * 62.5) { const q = cola.shift(); if (entrada === 'mando') { ent.gas += clamp(q.gas - ent.gas, -.16, .13); ent.freno += clamp(q.freno - ent.freno, -.16, .13); gir += clamp(q.giro - gir, -.14, .14); ent.giro = gir; } else { ent.gas = q.gas; ent.freno = q.freno; if (entrada === 'dedo') { gir += clamp(q.giro - gir, -.2, .2); ent.giro = gir; } else ent.giro = q.giro; } }
    }
    if (Math.round(t * 1000) % 8 === 0) { A.paso(.008, ent, ctl, op); cambioAutomatico(m, .008); }
    m.paso(.001, ctl, c.suelo); t += .001;
    if (process.env.PORQUE && Math.round(t * 1000) % +(process.env.CADA ?? 120) === 0) { const o = guia.o, F = (x) => x.toFixed(1), g = 57.3; hist.push(`${(o.s ?? 0).toFixed(0)}/${F(o.d ?? 0)} ${(m.vel * 3.6).toFixed(0)}km L${(m.lean * g).toFixed(0)}>${(m.refLean * g).toFixed(0)}(${(ctl.lean * g).toFixed(0)}) g${F(ctl.gas)}/${F(m.gasEf)} f${F(ctl.frenoDel)}/${F(m.frenoDelEf)} t${F(m.frenoTrasEf)} r${F(m.del.neu.rho)}/${F(m.tras.neu.rho)} k${m.tras.neu.kappa.toFixed(2)} F${(m.del.Fz / 100).toFixed(0)}/${(m.tras.Fz / 100).toFixed(0)} red${F(m.red)}${m.aguante === undefined ? '' : ` ag${F(m.aguante)}`} m${m.marcha}${m.del.suelo.tipo || m.tras.suelo.tipo ? ` S${m.del.suelo.tipo}${m.tras.suelo.tipo}` : ''}`); if (hist.length > 16) hist.shift(); }
    if (Math.round(t * 1000) % 10 === 0) {
      const o = guia.o, ad = Math.abs(o.d) - w; if (ad > .3) tFuera += .01; if (m.del.suelo.tipo === 3 || m.tras.suelo.tipo === 3) { tierra += .01; if (!enGrava) { enGrava = true; visitas++; } } else if (ad < 0) enGrava = false; if (ad < 1.2 && !m.caida) buena = o.s; const av = !!m.apuro && m.apuro.nivel > (enAviso ? SALVA.calla : SALVA.avisa[N.op.salva]); if (m.apuro?.nivel > SALVA.pita[N.op.salva]) { if (!pita) pitos++; pita = true; } else if (!av) pita = false; if (av && !enAviso) { avisos++; causas[m.apuro.de] = (causas[m.apuro.de] ?? 0) + 1; } if (!av && enAviso && !m.caida) salva++; enAviso = av;
      if (sAnt > c.L - 60 && o.s < 60) { if (tv !== null) res.vueltas.push(t - tv); tv = t; de.fill(null); } sAnt = o.s;
      if (m.caida || ad > 14) { if (process.env.PORQUE && (process.env.PORQUE === '1' || process.env.PORQUE === m.motivo)) console.log(`--- ${m.caida ? m.motivo : 'largo'}\n  ` + hist.join('\n  ')); hist.length = 0; if (m.caida) res.caidas.push({ m: m.motivo, s: Math.round(o.s), v: Math.round(m.vel * 3.6), grava: m.del.suelo.tipo === 3 || m.tras.suelo.tipo === 3 }); else res.salidas++; cuenta?.(m, o, ad, { hace: t - vuelve }); if (res.caidas.length + res.salidas > 14 * vueltas) break; const q = tras(c, guia, buena, m, otraVez(buena, fallo, t - vuelve)); fallo = buena; pon(q.s, q.v, q.marcha, q.d); t += 1.9; vuelve = t; }
    }
  }
  return { ...res, t, fuera: tFuera, grava: tierra, visitas, avisos, causas, pitos, salva };
}

const mm = (x) => `${Math.floor(x / 60)}:${(x % 60).toFixed(1).padStart(4, '0')}`, junta = (L) => { const o = {}; for (const q of L) o[q.m] = (o[q.m] ?? 0) + 1; return Object.entries(o).sort((a, b) => b[1] - a[1]).map(q => `${q[0]} ${q[1]}`).join(', '); };
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const env = { moto: process.env.MOTO ?? 'zx6r', reg: JSON.parse(process.env.REG ?? '{}'), elec: Object.fromEntries((process.env.ELEC ?? '').split(',').filter(Boolean).map(q => { const [k, v] = q.split('='); return [k, +v]; })) }, [, , a, b, d, e, f] = process.argv;
  if (a === 'obrero') process.on('message', (q) => process.send({ q, r: juega(q) }));
  else if (a === 'tabla') {
    const vueltas = +(b ?? 2), semillas = +(d ?? 4), solo = (process.env.SOLO ?? '').split(',').filter(Boolean), casos = []; for (const nivel of ['facil', 'normal', 'pro']) for (const entrada of ['teclas', 'mando', 'dedo']) for (const soltura of ['novato', 'torpe', 'medio', 'bueno']) if (!solo.length || solo.every(q => [nivel, entrada, soltura].includes(q) || q.split('|').some(z => [nivel, entrada, soltura].includes(z)))) for (let s = 1; s <= semillas; s++) casos.push({ nivel, entrada, soltura, vueltas, semilla: s, ...env });
    const R = {}, cola = [...casos]; let faltan = casos.length; await new Promise((fin) => { for (let i = 0; i < Math.min(availableParallelism(), casos.length); i++) { const h = fork(fileURLToPath(import.meta.url), ['obrero']); const da = () => { const q = cola.shift(); if (q) h.send(q); else h.kill(); }; h.on('message', ({ q, r }) => { (R[`${q.nivel} ${q.entrada} ${q.soltura}`] ??= []).push(r); if (!--faltan) fin(); da(); }); da(); } });
    console.log(`${env.moto}: caídas por vuelta (${vueltas * semillas} vueltas por caso)`); for (const nivel of ['facil', 'normal', 'pro']) for (const entrada of ['teclas', 'mando', 'dedo']) for (const soltura of ['novato', 'torpe', 'medio', 'bueno']) { const L = R[`${nivel} ${entrada} ${soltura}`]; if (!L) continue; const nv = L.reduce((s, q) => s + Math.max(q.vueltas.length, .5), 0), C = L.flatMap(q => q.caidas), T = L.flatMap(q => q.vueltas).sort((x, y) => x - y), S = (k) => L.reduce((s, q) => s + q[k], 0); console.log(`${nivel.padEnd(6)} ${entrada.padEnd(6)} ${soltura.padEnd(6)} ${(C.length / nv).toFixed(2).padStart(5)}  · en grava ${C.filter(q => q.grava).length} de ${S('visitas')} · ${junta(C) || 'ninguna'} · salidas ${S('salidas')} · fuera ${(S('fuera') / nv).toFixed(1)} s/v · avisos ${(S('avisos') / nv).toFixed(1)}/v (${['freno', 'gas', 'tierra', 'carenado'].map(k => `${k} ${(L.reduce((s, q) => s + (q.causas[k] ?? 0), 0) / nv).toFixed(1)}`).join(', ')}; con pitido ${(S('pitos') / nv).toFixed(1)}), salvados ${(S('salva') / nv).toFixed(1)} · vuelta ${T.length ? mm(T[T.length >> 1]) : '-'} mejor ${T.length ? mm(T[0]) : '-'}`); }
  } else {
    const R = juega({ nivel: a, entrada: b, soltura: d, vueltas: +(e ?? 2), semilla: +(f ?? 1), ...env }); for (const q of R.caidas) console.log(`  caída (${q.m}) en s=${q.s} v=${q.v}${q.grava ? ' en la grava' : ''}`);
    console.log(`${a ?? 'normal'} ${b ?? 'teclas'} ${d ?? 'torpe'}: vueltas ${R.vueltas.map(mm).join(' ')} · caídas ${R.caidas.length} (${junta(R.caidas)}) · salidas ${R.salidas} · fuera ${R.fuera.toFixed(1)} s · avisos ${R.avisos}, salvados ${R.salva}`);
  }
}
