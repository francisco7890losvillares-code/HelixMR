// Comprobaciones del circuito: continuidad del suelo, pianos, grava y velocidad de consulta.
import { readFileSync } from 'node:fs';
import { Circuito } from '../src/pista/circuito.js';
const t0 = performance.now();
const c = new Circuito(JSON.parse(readFileSync(new URL(`../datos/${process.env.PISTA ?? 'almeria'}.json`, import.meta.url))));
console.log('carga', (performance.now() - t0).toFixed(0), 'ms | L', c.L.toFixed(1), 'n', c.n, '| curvas', c.curvas.length);
for (const q of c.curvas) console.log(`  T${q.num} ${q.lado > 0 ? 'izq' : 'der'} s ${q.ini.toFixed(0)}-${q.fin.toFixed(0)} vértice ${q.vertice.toFixed(0)} giro ${q.giro.toFixed(0)}° radio ${q.radio.toFixed(0)} m`);
const tramos = (a, u) => { let r = [], on = -1; for (let i = 0; i <= c.n; i++) { const v = i < c.n && a[i] > u; if (v && on < 0) on = i; if (!v && on >= 0) { r.push(`${c.s[on].toFixed(0)}-${c.s[i].toFixed(0)}`); on = -1; } } return r.join(' '); };
console.log('pianos izq:', tramos(c.piano[0], 0.1)); console.log('pianos der:', tramos(c.piano[1], 0.1));
console.log('grava izq:', tramos(c.g1[0], 1)); console.log('grava der:', tramos(c.g1[1], 1));
console.log('libre mín', Math.min(...c.libre[0]).toFixed(1), Math.min(...c.libre[1]).toFixed(1), 'borde mín', Math.min(...c.borde[0]).toFixed(1), Math.min(...c.borde[1]).toFixed(1));
// continuidad: recorridos aleatorios en línea recta mirando saltos de altura y coherencia de la normal
let salto = 0, errN = 0, peor = '', nT = 0, tt = 0; const S = { hint: -1 }, Q = { hint: -1 };
let sem = 7; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
for (let k = 0; k < 400; k++) {
  const i = rnd() * c.n | 0, d = (rnd() - .5) * 60, a = rnd() * 6.28, p = c.punto(i, d), e = 0.02; S.hint = -1; let z0 = null, n0;
  for (let j = 0; j < 300; j++) { const x = p[0] + Math.cos(a) * e * j, y = p[1] + Math.sin(a) * e * j; const t = performance.now(); c.suelo(x, y, S); tt += performance.now() - t; nT++;
    if (z0 !== null) { const dz = S.z - z0, pr = -(n0[0] * Math.cos(a) + n0[1] * Math.sin(a)) / n0[2] * e; const er = Math.abs(dz - pr); if (er > salto) { salto = er; peor = `s ${S.s.toFixed(0)} d ${S.d.toFixed(2)} tipo ${S.tipo}`; } errN += er; }
    z0 = S.z; n0 = [S.nx, S.ny, S.nz]; } }
console.log('salto máx (m en 2 cm)', salto.toFixed(4), peor, '| error medio', (errN / nT).toExponential(1), '| µs/consulta', (tt / nT * 1000).toFixed(2));
let dm = 0; for (let i = 0; i < c.n; i += 3) for (const d of [-30, -20, 20, 30]) { const p = c.punto(i, d); dm = Math.max(dm, Math.abs(c.terreno(p[0], p[1]) - p[2])); } console.log('desnivel máx pista-terreno a 20-30 m', dm.toFixed(2));
console.log('vallas izq:', tramos(c.valla[0], 1)); console.log('vallas der:', tramos(c.valla[1], 1));
{ const o = {}; console.log('boxes (s,d):', c.pit.filter((_, i) => i % 8 === 0).map(p => { c.proyectar(p[0], p[1], o, c.cercano(p[0], p[1], 90)); return `${o.s.toFixed(0)}:${o.d.toFixed(1)}`; }).join(' ')); }
