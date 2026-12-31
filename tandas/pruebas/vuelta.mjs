// Una vuelta completa a Almería con el piloto automático, sin gráficos.
import { readFileSync } from 'node:fs';
import { Circuito } from '../src/pista/circuito.js';
import { Autopiloto } from '../src/pista/autopiloto.js';
import { Moto } from '../src/fisica/moto.js';
import { cambioAutomatico } from '../src/fisica/cambio.js';
import { MOTOS } from '../src/motos/catalogo.js';
const g = 180 / Math.PI, nivel = +(process.argv[2] ?? 1), vueltas = +(process.argv[3] ?? 1), detalle = process.argv[4] === 'v';
const c = new Circuito(JSON.parse(readFileSync(new URL(`../datos/${process.env.PISTA ?? 'almeria'}.json`, import.meta.url))));
const m = new Moto(MOTOS[process.env.MOTO ?? 'zx6r']), a = new Autopiloto(c, m, nivel), p = c.punto(c.n - 30, 0), i0 = c.n - 30;
m.reset(p[0], p[1], p[2], Math.atan2(c.ty[i0], c.tx[i0]), 0, 1); m.del.neu.reset(70); m.tras.neu.reset(70);
const ctl = { gas: 0, frenoDel: 0, frenoTras: 0, lean: 0 }, DT = 0.001; let t = 0, tv = 0, vuelta = -1, sPrev = c.s[i0], mx = { lean: 0, ex: 0, v: 0, fuera: 0, zf: 0, frD: 0, latG: 0 }, prox = 0; const lap = [];
console.log('tiempo ideal del perfil', a.tiempoIdeal.toFixed(1));
const t0 = performance.now(); let pasos = 0;
while (t < 160 * vueltas + 20 && vuelta < vueltas) {
  a.mandos(DT * 4, ctl); for (let k = 0; k < 4; k++) { cambioAutomatico(m, DT); m.paso(DT, ctl, c.suelo); pasos++; t += DT; tv += DT; }
  const s = a.o.s; if (s < 200 && sPrev > c.L - 200) { vuelta++; if (vuelta > 0) lap.push(tv); tv = 0; prox = 0; } sPrev = s;
  if (vuelta >= 0) { mx.lean = Math.max(mx.lean, Math.abs(m.lean)); mx.ex = Math.max(mx.ex, Math.abs(a.ex)); mx.v = Math.max(mx.v, m.vel); mx.zf = Math.max(mx.zf, m.zf); if (m.del.suelo.tipo >= 2) mx.fuera += 0.004; }
  if (detalle && s >= prox && vuelta >= 0) { console.log(`s ${s.toFixed(0).padStart(4)} t ${tv.toFixed(1)} v ${(m.vel * 3.6).toFixed(0)}/${(a.vObj * 3.6).toFixed(0)} m${m.marcha} rpm ${m.rpm.toFixed(0)} lean ${(m.lean * g).toFixed(0)}/${(ctl.lean * g).toFixed(0)} ex ${a.ex.toFixed(1)} gas ${ctl.gas.toFixed(2)} fr ${ctl.frenoDel.toFixed(2)} rho ${m.del.neu.rho.toFixed(2)}/${m.tras.neu.rho.toFixed(2)} T ${m.del.neu.temp.toFixed(0)}/${m.tras.neu.temp.toFixed(0)} suelo ${m.del.suelo.tipo}`); prox = s + (process.argv[5] ? +process.argv[5] : 60); }
  if (m.caida) { console.log(`CAÍDA (${m.motivo}) en s ${s.toFixed(0)} v ${(m.vel * 3.6).toFixed(0)} lean ${(m.lean * g).toFixed(0)} ex ${a.ex.toFixed(1)} suelo ${m.del.suelo.tipo}`); break; }
}
const mt = (q) => `${Math.floor(q / 60)}:${(q % 60).toFixed(2).padStart(5, '0')}`;
console.log('vueltas', lap.map(mt).join(' '), '| punta', (mx.v * 3.6).toFixed(0), 'lean máx', (mx.lean * g).toFixed(0), 'desvío máx', mx.ex.toFixed(1), 'm | fuera', mx.fuera.toFixed(2), 's | horquilla máx', (mx.zf * 1e3).toFixed(0), 'mm | T del', m.del.neu.T.map(v => v.toFixed(0)).join('/'), 'tras', m.tras.neu.T.map(v => v.toFixed(0)).join('/'), '| µs/paso', ((performance.now() - t0) * 1000 / pasos).toFixed(1));
