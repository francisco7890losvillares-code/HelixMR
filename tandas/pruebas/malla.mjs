// Comprueba que las mallas encajan: bordes abiertos, orientación de los triángulos y tamaño.
import { readFileSync } from 'node:fs';
import { Circuito } from '../src/pista/circuito.js';
import { mallaPista, mallaTerreno, mallaRelieve } from '../src/pista/malla.js';
const c = new Circuito(JSON.parse(readFileSync(new URL(`../datos/${process.env.PISTA ?? 'almeria'}.json`, import.meta.url))));
let t = performance.now(); const P = mallaPista(c); console.log('pista', (performance.now() - t).toFixed(0), 'ms'); t = performance.now();
const T = mallaTerreno(c); console.log('terreno', (performance.now() - t).toFixed(0), 'ms'); t = performance.now();
const M = mallaRelieve(c, 0, T.hueco), L = mallaRelieve(c, 1, [71, 146, 71, 146]); console.log('relieve', (performance.now() - t).toFixed(0), 'ms');
function mira(nombre, ms) { let v = 0, tr = 0, mal = 0, nan = 0; for (const m of ms) { v += m.pos.length / 3; tr += m.idx.length / 3; for (const q of m.pos) if (!Number.isFinite(q)) nan++;
  for (let i = 0; i < m.idx.length; i += 3) { const [a, b, d] = [m.idx[i] * 3, m.idx[i + 1] * 3, m.idx[i + 2] * 3], p = m.pos; const ny = (p[b + 2] - p[a + 2]) * (p[d] - p[a]) - (p[b] - p[a]) * (p[d + 2] - p[a + 2]); if (ny < -1e-6) { mal++; if (nombre === 'borde' && mal % 40 === 1) { const A = m.attrs.aG.v, q = m.idx[i] * 4; console.log('   volteado s', A[q + 2].toFixed(0), 'f', A[q + 1].toFixed(2), A[m.idx[i + 1] * 4 + 1].toFixed(2), A[m.idx[i + 2] * 4 + 1].toFixed(2), 'lado', A[q + 3], 'área', (ny / 2).toFixed(3)); } } } }
  console.log(nombre.padEnd(9), 'vértices', v, 'triángulos', tr, 'boca abajo', mal, 'NaN', nan); }
mira('asfalto', P.asfalto); mira('borde', P.borde); mira('piano', P.piano); mira('terreno', [T.malla]); mira('medio', [M]); mira('lejano', [L]);
// aristas abiertas del terreno: deben coincidir con el borde de la franja o con la rejilla media
const E = new Map(), I = T.malla.idx, n = T.malla.pos.length; for (let i = 0; i < I.length; i += 3) for (const [a, b] of [[I[i], I[i + 1]], [I[i + 1], I[i + 2]], [I[i + 2], I[i]]]) { const k = Math.min(a, b) * n + Math.max(a, b); E.set(k, (E.get(k) ?? 0) + 1); }
let ab = 0, larga = 0, raras = []; for (const [k, v] of E) if (v === 1) { ab++; const a = Math.floor(k / n), b = k % n, p = T.malla.pos, L = Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 2] - p[b * 3 + 2]); if (L > 9 && L < 29.9) { larga++; raras.push([p[a * 3].toFixed(0), (-p[a * 3 + 2]).toFixed(0), L.toFixed(1)].join(',')); } }
console.log('aristas abiertas', ab, '(esperadas ~', 2 * c.n + 2 * (T.hueco[1] - T.hueco[0] + T.hueco[3] - T.hueco[2]), ') sospechosas', larga, raras.slice(0, 6).join(' | '));
