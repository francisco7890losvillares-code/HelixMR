import { Moto } from '../src/fisica/moto.js';
import { MOTOS } from '../src/motos/catalogo.js';
const g = 180 / Math.PI, DT = 0.001;
const plano = (x, y, S) => { S.z = 0; S.nx = 0; S.ny = 0; S.nz = 1; S.mu = 1; S.tipo = 0; S.rr = 0.015; };
const ctl = (o = {}) => ({ gas: 0, frenoDel: 0, frenoTras: 0, lean: 0, ...o });
const nueva = (v = 0, m = 1) => { const b = new Moto(MOTOS[process.env.MOTO ?? 'zx6r']); b.reset(0, 0, 0, 0, v, m); b.del.neu.reset(85); b.tras.neu.reset(88); return b; };
const auto = (b) => { if (b.tCambio > 0) return; const f = b.f.motor;
  if (b.rpm > f.subir && b.marcha < 6 && b.acoplado) b.cambiar(1);
  else if (b.marcha > 1 && b.acoplado && b.rpm * b.f.marchas[b.marcha - 2] / b.f.marchas[b.marcha - 1] < 11000 && b.gasEf < 0.2) b.cambiar(-1); };
const arg = process.argv[2] ?? 'todo';

if (arg === 'todo' || arg === 'reposo') {
  const b = nueva(); console.log('masa', b.m.toFixed(1), 'cdg', b.cdg.map(v => v.toFixed(3)), 'N', b.Nest.map(v => v.toFixed(0)), 'Iroll', b.Iroll.toFixed(1), 'F0', b.F0f.toFixed(0), b.F0r.toFixed(0));
  for (let i = 0; i < 3000; i++) b.paso(DT, ctl(), plano);
  console.log('reposo 3s: z', b.p[2].toFixed(4), 'zf', b.zf.toFixed(4), 'zr', b.zr.toFixed(4), 'Fz', b.del.Fz.toFixed(0), b.tras.Fz.toFixed(0), 'v', Math.hypot(...b.u.slice(0, 3)).toFixed(4), 'rpm', b.rpm.toFixed(0), 'lean', (b.lean * g).toFixed(2));
}
if (arg === 'todo' || arg === 'acel') {
  const b = nueva(); let t = 0; const hitos = [100, 160, 200, 250]; let out = [], minFz = 1e9, maxAlza = 0, max = 0, picoA = 0, d400 = 0;
  while (t < 45) { auto(b); b.paso(DT, ctl({ gas: 1 }), plano); t += DT; const v = b.vel * 3.6; max = Math.max(max, v); picoA = Math.max(picoA, b.ax);
    if (hitos.length && v >= hitos[0]) out.push(hitos.shift() + ' en ' + t.toFixed(2) + 's'); maxAlza = Math.max(maxAlza, -b.del.defl); if (!d400 && b.p[0] > 400) { d400 = t; out.push('400 m ' + t.toFixed(2) + 's a ' + v.toFixed(0)); }
    if (b.caida) { out.push('CAIDA ' + t.toFixed(2)); break; } }
  console.log('aceleración:', out.join(' | '), '| punta', max.toFixed(1), '| pico g', (picoA / 9.81).toFixed(2), '| alza del.', maxAlza.toFixed(2), 'm | desvío lateral', b.p[1].toFixed(2), 'lean', (b.lean * g).toFixed(2), 'marcha', b.marcha, 'rpm', b.rpm.toFixed(0));
}
if (arg === 'todo' || arg === 'freno') {
  for (const v0 of [100, 200]) { const b = nueva(v0 / 3.6, v0 > 150 ? 5 : 3); let t = 0, x0 = 0, mz = 0, mnR = 1e9, pico = 0; for (let i = 0; i < 500; i++) b.paso(DT, ctl({ gas: 0.2 }), plano);
    const v1 = b.vel; x0 = b.p[0]; while (b.vel > 0.5 && t < 12) { auto(b); b.paso(DT, ctl({ frenoDel: Math.min(1, t / 0.18), frenoTras: Math.min(0.3, t) }), plano); t += DT; mz = Math.max(mz, b.zf); mnR = Math.min(mnR, b.tras.Fz); if (t > .4) pico = Math.max(pico, -b.ax); if (b.caida) break; }
    console.log(`frenada desde ${(v1 * 3.6).toFixed(0)} km/h: ${(b.p[0] - x0).toFixed(1)} m en ${t.toFixed(2)} s, media ${(v1 * v1 / 2 / (b.p[0] - x0) / 9.81).toFixed(2)} g, pico ${(pico / 9.81).toFixed(2)} g, hundimiento horquilla ${(mz * 1000).toFixed(0)} mm, Fz tras mín ${mnR.toFixed(0)}, caída ${b.caida}`); }
}
if (arg === 'todo' || arg === 'curva') {
  for (const [v, m, L] of [[15, 2, 40], [25, 3, 48], [35, 4, 50], [50, 5, 45], [65, 6, 30]]) { const b = nueva(v, m); let e = 0, gi = 0.12, t = 0, log = [];
    for (; t < 9; t += DT) { e = v - b.vel; gi = Math.min(1, Math.max(0, gi + e * DT * 0.12)); b.paso(DT, ctl({ gas: Math.min(1, Math.max(0, gi + 0.12 * e)), lean: (t > 1 ? L / g : 0) }), plano); if (b.caida) break;
      if (Math.abs((t * 1000 | 0) % 250) < 0.5 && t > 0.9 && t < 3.3) log.push((b.lean * g).toFixed(0) + '/' + (b.delta * g).toFixed(1)); }
    const yaw = b.u[5]; console.log(`curva ${(v * 3.6).toFixed(0)} km/h obj ${L}°: lean ${(b.lean * g).toFixed(1)}°, v ${(b.vel * 3.6).toFixed(0)}, a_lat ${(Math.abs(yaw * b.vel) / 9.81).toFixed(2)} g, R ${(b.vel / Math.abs(yaw)).toFixed(0)} m, dir ${(b.delta * g).toFixed(2)}°, par ${b.Tdir.toFixed(0)} Nm, deriva ${(b.del.neu.alfa * g).toFixed(1)}/${(b.tras.neu.alfa * g).toFixed(1)}°, rho ${b.del.neu.rho.toFixed(2)}/${b.tras.neu.rho.toFixed(2)}, susp ${(b.zf * 1e3).toFixed(0)}/${(b.zr * 1e3).toFixed(0)} mm, caída ${b.caida ? b.motivo + ' t=' + t.toFixed(2) : 'no'}\n    lean/dir cada 0,25 s: ${log.join(' ')}`); }
}
if (arg === 'perf') { const b = nueva(30, 3); const t0 = performance.now(); for (let i = 0; i < 200000; i++) b.paso(DT, ctl({ gas: 0.2, lean: Math.sin(i / 2000) * .6 }), plano); console.log('µs/paso', ((performance.now() - t0) / 200).toFixed(2)); }
