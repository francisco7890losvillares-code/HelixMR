/**
 * Quita a un modelo TND2 lo que no se ve y sí pesa: el redondeo de cada cara deja en un mismo punto varios vértices con normales
 * que difieren en centésimas de grado, y los decimales de más no los aprovecha nadie. Une esas normales (hasta 1,5°), deja las
 * posiciones en pasos de 0,04 mm, las normales en 12 bits y la luz ambiente en 8, que es lo que lee el juego, y junta los vértices
 * que quedan iguales. El dibujo no cambia y ocupa menos de la mitad. Lo usa construye.mjs con todos.
 *
 *   node herramientas/adelgaza.mjs modelo.bin datos/motos/moto.tnd      también lo compacta y lo comprime
 */
import { readFileSync, writeFileSync } from 'node:fs'; import { gzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url'; import { compacta } from '../src/vista/compacta.js';
const PASO = 4e-5, COS = Math.cos(1.5 * Math.PI / 180), DEC = new TextDecoder(), red = (v, q) => Math.max(-32767, Math.min(32767, Math.round(v / q) * q));

function pieza(u, d, b0) {
  const n = d.nv, w = d.paso, dv = new DataView(u.buffer, u.byteOffset + b0 + d.v, n * w), s = new Uint8Array(u.subarray(b0 + d.v, b0 + d.v + n * w)), sv = new DataView(s.buffer), e0 = d.escala / 32767, e = Math.max(e0, PASO), N = new Float64Array(n * 3), de = new Int32Array(n), S = [], A = [], sitio = new Map();
  for (let i = 0; i < n; i++) {
    const o = i * w, X = [0, 2, 4].map(k => Math.round(dv.getInt16(o + k, true) * e0 / e)); X.forEach((v, k) => sv.setInt16(o + 2 * k, v, true)); let x = dv.getInt16(o + 8, true) / 32767, y = dv.getInt16(o + 10, true) / 32767; const z = 1 - Math.abs(x) - Math.abs(y);
    if (z < 0) { const a = x; x = (1 - Math.abs(y)) * (a >= 0 ? 1 : -1); y = (1 - Math.abs(a)) * (y >= 0 ? 1 : -1); } const l = 1 / Math.hypot(x, y, z), v = [x * l, y * l, z * l], ao = dv.getInt16(o + 6, true);
    // grupo de normales parecidas en ese mismo punto
    const q = ((X[0] + 32768) * 65536 + X[1] + 32768) * 65536 + X[2] + 32768; let L = sitio.get(q); if (!L) sitio.set(q, L = []); let g = L.find(k => (S[k][0] * v[0] + S[k][1] * v[1] + S[k][2] * v[2]) / Math.hypot(S[k][0], S[k][1], S[k][2]) > COS);
    if (g === undefined) { g = S.length; S.push([0, 0, 0]); A.push([0, 0]); L.push(g); } S[g][0] += v[0]; S[g][1] += v[1]; S[g][2] += v[2]; A[g][0] += ao; A[g][1]++; de[i] = g;
  }
  const oct = S.map(([x, y, z]) => { const l = Math.abs(x) + Math.abs(y) + Math.abs(z); let a = x / l, b = y / l; if (z < 0) { const c = a; a = (1 - Math.abs(b)) * (c >= 0 ? 1 : -1); b = (1 - Math.abs(c)) * (b >= 0 ? 1 : -1); } return [red(a * 32767, 16), red(b * 32767, 16)]; });
  for (let i = 0; i < n; i++) { const o = i * w, g = de[i]; sv.setInt16(o + 6, Math.min(32640, Math.round(A[g][0] / A[g][1] / 128) * 128), true); sv.setInt16(o + 8, oct[g][0], true); sv.setInt16(o + 10, oct[g][1], true); }
  // vértices iguales, en el orden en que se usan; fuera los triángulos que se quedan sin área
  const I = d.largo === 2 ? new Uint16Array(u.slice(b0 + d.i, b0 + d.i + d.ni * 2).buffer) : new Uint32Array(u.slice(b0 + d.i, b0 + d.i + d.ni * 4).buffer), nuevo = new Int32Array(n).fill(-1), vistos = new Map(), orden = [], J = [];
  const da = (i) => { if (nuevo[i] >= 0) return nuevo[i]; let k = ''; for (let j = 0; j < w; j++) k += String.fromCharCode(s[i * w + j]); let v = vistos.get(k); if (v === undefined) { vistos.set(k, v = orden.length); orden.push(i); } return nuevo[i] = v; };
  for (let t = 0; t < I.length; t += 3) { const a = da(I[t]), b = da(I[t + 1]), c = da(I[t + 2]); if (a !== b && b !== c && a !== c) J.push(a, b, c); }
  const V = new Uint8Array(orden.length * w); orden.forEach((i, k) => V.set(s.subarray(i * w, i * w + w), k * w)); const Q = orden.length > 65535 ? new Uint32Array(J) : new Uint16Array(J);
  return [V, new Uint8Array(Q.buffer), { ...d, escala: e * 32767, nv: orden.length, ni: J.length, largo: Q.BYTES_PER_ELEMENT }];
}

export function adelgaza(u) {
  const nj = new DataView(u.buffer, u.byteOffset).getUint32(4, true), b0 = 8 + nj, cab = JSON.parse(DEC.decode(u.subarray(8, b0))), T = []; let n = 0; const mete = (a) => { const r = -a.length & 3; T.push(a, new Uint8Array(r)); const o = n; n += a.length + r; return o; };
  cab.nodos = cab.nodos.map((d) => { const [V, I, q] = pieza(u, d, b0); q.v = mete(V); q.i = mete(I); return q; }); let j = JSON.stringify(cab); j += ' '.repeat(-Buffer.byteLength(j) & 3); const J = Buffer.from(j), s = new Uint8Array(8 + J.length + n); s.set([84, 78, 68, 50]); new DataView(s.buffer).setUint32(4, J.length, true); s.set(J, 8); let o = 8 + J.length; for (const a of T) { s.set(a, o); o += a.length; } return s;
}
/** Modelo listo para meter en el juego: adelgazado, compactado y en gzip. */
export const empaqueta = (u) => gzipSync(compacta(adelgaza(u)), { level: 9 });

if (import.meta.url === pathToFileURL(process.argv[1]).href) { const [, , a, b] = process.argv, u = new Uint8Array(readFileSync(a)), z = empaqueta(u); writeFileSync(b, z); console.log(b, `${(u.length / 1048576).toFixed(2)} → ${(z.length / 1048576).toFixed(2)} MiB`); }
