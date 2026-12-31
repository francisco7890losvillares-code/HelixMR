import { Moto } from '../src/fisica/moto.js';
import { MOTOS } from '../src/motos/catalogo.js';
import { NADA } from '../src/fisica/electronica.js';
const g = 180 / Math.PI, DT = 0.001;
const plano = (mu = 1, tipo = 0, rug = 0) => (x, y, S) => { S.z = rug * (Math.sin(x * 2.1) * Math.sin(y * 1.7 + 1) + .5 * Math.sin(x * 5.3 + y)); S.nx = 0; S.ny = 0; S.nz = 1; S.mu = mu; S.tipo = tipo; S.rr = tipo ? 0.12 : 0.015; };
const nueva = (v, m, ay = {}) => { const b = new Moto(MOTOS[process.env.MOTO ?? 'zx6r']); Object.assign(b.ayudas, ay); b.reset(0, 0, 0, 0, v, m); b.del.neu.reset(85); b.tras.neu.reset(88); return b; };
const C = (o) => ({ gas: 0, frenoDel: 0, frenoTras: 0, lean: 0, ...o });
function corre(nombre, b, T, f, suelo = plano(), cada = 0) {
  let mx = { lean: 0, rate: 0, dir: 0, par: 0, kr: 0, kf: 0, beta: 0 }, log = [];
  for (let i = 0; i < T * 1000 && !(b.caida && b.tCaida > 1); i++) { const t = i * DT; b.paso(DT, C(f(t, b)), suelo);
    if (b.caida) continue;
    mx.lean = Math.max(mx.lean, Math.abs(b.lean)); mx.rate = Math.max(mx.rate, Math.abs(b.leanRate)); mx.dir = Math.max(mx.dir, Math.abs(b.delta)); mx.par = Math.max(mx.par, Math.abs(b.Tdir)); mx.kr = Math.max(mx.kr, Math.abs(b.tras.neu.kappa)); mx.kf = Math.max(mx.kf, Math.abs(b.del.neu.kappa));
    const h = Math.atan2(b.R[3], b.R[0]), c = Math.atan2(b.u[1], b.u[0]); let be = h - c; while (be > Math.PI) be -= 2 * Math.PI; while (be < -Math.PI) be += 2 * Math.PI; if (b.vel > 4) mx.beta = Math.max(mx.beta, Math.abs(be));
    if (cada && i % cada === 0) log.push(`${(b.lean * g).toFixed(0)}/${(b.delta * g).toFixed(1)}/${(be * g).toFixed(0)}`); }
  console.log(`${nombre}: ${b.caida ? 'CAÍDA (' + b.motivo + ')' : 'ok'} v ${(b.vel * 3.6).toFixed(0)} lean ${(b.lean * g).toFixed(1)} | máx lean ${(mx.lean * g).toFixed(0)}° vel.lean ${(mx.rate * g).toFixed(0)}°/s dir ${(mx.dir * g).toFixed(1)}° par ${mx.par.toFixed(0)} Nm κ ${mx.kf.toFixed(2)}/${mx.kr.toFixed(2)} cruce ${(mx.beta * g).toFixed(0)}°` + (cada ? '\n   ' + log.join(' ') : ''));
}
const man = (v0) => { let gi = 0.1; return (b) => { const e = v0 - b.vel; gi = Math.min(1, Math.max(0, gi + e * DT * 0.12)); return Math.min(1, Math.max(0, gi + 0.12 * e)); }; };
for (const [v, m, L] of [[18, 2, 45], [30, 4, 48], [45, 5, 42], [60, 6, 32]]) { const hold = man(v); corre(`cambio de dirección ±${L}° a ${(v * 3.6).toFixed(0)} km/h`, nueva(v, m), 7, (t, b) => ({ gas: hold(b), lean: (t < .5 ? 0 : t < 2.5 ? L : t < 4.5 ? -L : 0) / g }), plano(), 250); }
console.log('--- con ayudas');
corre('frenada fuerte a 45° de inclinación', nueva(35, 4), 5, (t) => ({ lean: 45 / g, frenoDel: t > 2 ? 0.8 : 0, gas: t < 2 ? .35 : 0 }), plano(), 250);
corre('gas a fondo a 45° en 2ª', nueva(20, 2), 5, (t) => ({ lean: 45 / g, gas: t > 2 ? 1 : .25 }), plano(), 250);
corre('gas a fondo desde parado', nueva(0, 1), 4, () => ({ gas: 1 }), plano());
corre('baches 15 mm a 45°', nueva(35, 4), 5, (t) => ({ lean: 45 / g, gas: .4 }), plano(1, 0, 0.0075));
corre('grava a 100 km/h recto y girando', nueva(28, 3), 5, (t) => ({ lean: t > 1 ? 15 / g : 0 }), plano(0.55, 3, 0.02));
console.log('--- sin ayudas');
const sin = { ...NADA, limite: false };
corre('frenada a tope a 45° sin ABS', nueva(35, 4, sin), 5, (t) => ({ lean: 45 / g, frenoDel: t > 2 ? 0.8 : 0, gas: t < 2 ? .35 : 0 }), plano(), 200);
corre('gas a fondo a 45° en 2ª sin TC', nueva(20, 2, sin), 5, (t) => ({ lean: 45 / g, gas: t > 2 ? 1 : .25 }), plano(), 200);
corre('gas a fondo desde parado sin anticaballitos', nueva(0, 1, sin), 4, () => ({ gas: 1 }), plano(), 250);
corre('freno delantero a tope recto sin ABS', nueva(40, 4, sin), 5, (t) => ({ frenoDel: Math.min(1, t / .15) }), plano(), 200);
corre('60° pedidos sin límite', nueva(35, 4, sin), 6, (t) => ({ lean: 60 / g, gas: .4 }), plano(), 250);
