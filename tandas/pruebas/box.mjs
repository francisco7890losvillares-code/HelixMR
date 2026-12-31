/** Salir del box hasta la primera curva, con cada moto y cada forma de llevar la dirección.
 *  node pruebas/box.mjs [v]      REG='{"kd":6}' cambia el reglaje, PISTA=alcarras el circuito y MOTO=zx6r,zx6rcup las motos */
import { readFileSync } from 'node:fs';
import { Circuito } from '../src/pista/circuito.js'; import { Choques } from '../src/pista/choques.js'; import { LIMITE } from '../src/pista/box.js'; import { Moto } from '../src/fisica/moto.js'; import { MOTOS } from '../src/motos/catalogo.js'; import { Asistente } from '../src/asistente.js'; import { limpia } from '../src/fisica/reglaje.js'; import { cambioAutomatico } from '../src/fisica/cambio.js'; import { BASE } from '../src/fisica/electronica.js';
const c = new Circuito(JSON.parse(readFileSync(new URL(`../datos/${process.env.PISTA ?? 'almeria'}.json`, import.meta.url)))), B = c.box, H = new Choques(c, c.datos.edificios), ver = process.argv[2] === 'v', reg = limpia(JSON.parse(process.env.REG ?? '{}')), n = (x, d = 1) => x.toFixed(d).replace('.', ','); let mal = 0;
const MODOS = { guiada: { guiado: true, frenada: true }, asistida: { asistida: true }, libre: {} };
// quién lleva el gas: tecla a fondo, medio gas con el mando, y a fondo tocando la dirección a los lados
const JUG = { 'a fondo': () => ({ gas: 1 }), 'a medias': () => ({ gas: .45, analogico: true, curva: 1.3 }), 'moviéndose': (t) => ({ gas: 1, giro: t % 3 < .35 ? 1 : t % 3 > 1.5 && t % 3 < 1.85 ? -1 : 0 }) };
for (const id of process.env.MOTO?.split(',') ?? Object.keys(MOTOS)) for (const modo in MODOS) for (const j in JUG) {
  const m = new Moto(MOTOS[id], reg), A = new Asistente(c, m), ctl = { gas: 0, frenoDel: 0, frenoTras: 0, lean: 0 }, { x, y, rumbo } = B.sitio, q = B.punto(B.centro, 1.5); m.ayudas = { ...BASE, auto: true };
  m.reset(x, y, c.altura(x, y), rumbo, 0, 1, (c.altura(...q) - c.altura(x, y)) / 1.4); m.del.neu.reset(70); m.tras.neu.reset(70); A.desdeBox(); let t = 0, golpe = 0, err = 0, vb = 0, lean = 0, tl = 0, rueda = 0; const libre = modo === 'libre' && j === 'moviéndose';
  for (let k = 0; k < 1000; k++) { if (k % 8 === 0) A.paso(.008, { giro: 0, analogico: false, gas: 0, freno: 0, tras: 0 }, ctl, MODOS[modo]); m.paso(.001, ctl, c.suelo); } const rodo = Math.hypot(m.punto(0, 0, 0)[0] - x, m.punto(0, 0, 0)[1] - y);   // un segundo sin tocar nada: no debe irse
  const fin = libre ? (c.datos.boxes.explanada ? 60 : 118) : 262;   // en una calle entre muros, el que va a su aire acaba tocando uno
  for (; t < 45 && !m.caida; t += .001) {
    const ms = Math.round(t * 1000); if (ms % 8 === 0) { A.paso(.008, { giro: 0, analogico: false, gas: 0, freno: 0, tras: 0, ...JUG[j](t) }, ctl, MODOS[modo]); cambioAutomatico(m, .008); }
    m.paso(.001, ctl, c.suelo); const s = A.salida, o = A.guia.o;
    if (ms % 10 === 0) { golpe = Math.max(golpe, H.moto(m, o.i)); if (s) { const p = s.pie, i = s.i, e = -(p[0] - B.X[i]) * B.TY[i] + (p[1] - B.Y[i]) * B.TX[i]; if (!s.suya) err = Math.max(err, Math.abs(e - s.desvio)); if (s.limitada) { vb = Math.max(vb, m.vel); tl = t; } } if (m.vel < 6) lean = Math.max(lean, Math.abs(m.lean)); rueda = Math.max(rueda, m.del.suelo.tipo === 2 || m.del.suelo.tipo === 3 ? 1 : 0); }
    if (ver && ms % 250 === 0) { const [a, e] = B.local(...m.punto(.65, 0, 0)); console.log(`   ${n(t, 2)} s  t ${n(a)} e ${n(e)} s ${n(o.s ?? 0, 0)} d ${n(o.d ?? 0)}  ${n(m.vel * 3.6, 0)} km/h  inclina ${n(m.lean * 57.3, 0)}° pide ${n(ctl.lean * 57.3, 0)}° manillar ${n(m.delta * 57.3, 0)}° gas ${n(ctl.gas, 2)} marcha ${m.marcha} rpm ${n(m.rpm, 0)} suelo ${m.del.suelo.tipo} punto ${s?.i ?? '-'}`); }
    if (!s && o.s > fin && o.s < c.L / 2 || libre && s && s.b.S[s.i] > fin) break;
  }
  const bien = !m.caida && golpe < 1 && vb < LIMITE + .6 && t < 45 && rodo < .02 && err < 1.6 && !rueda; if (!bien) mal++;
  console.log(`${bien ? 'bien' : 'MAL '} ${id.padEnd(8)} ${modo.padEnd(9)} ${j.padEnd(11)} ${m.caida ? `CAÍDA (${m.motivo}) ` : ''}${n(t)} s hasta s ${n(A.guia.o.s, 0)} (${n(tl)} en boxes) · máx en boxes ${n(vb * 3.6, 0)} km/h · se aparta ${n(err, 2)} m · golpe ${n(golpe, 1)} · despacio inclina ${n(lean * 57.3, 0)}° · parada rueda ${n(rodo * 100, 0)} cm · acaba a ${n(m.vel * 3.6, 0)} km/h, d ${n(A.guia.o.d)}${rueda ? ' · PISA TIERRA' : ''}`);
}
console.log(mal ? `${mal} mal` : 'todas bien'); process.exit(mal ? 1 : 0);
