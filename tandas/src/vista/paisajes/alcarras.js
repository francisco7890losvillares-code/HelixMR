/**
 * Paisaje del Circuit d'Alcarràs. El edificio de boxes (planta, pisos, columnas y marquesinas), los muros, el pórtico y las casetas de
 * comisarios siguen las medidas del circuito «Circuito Alcarras V2» de JCS726 para GP Bikes; los dibujos y los colores son propios.
 * El edificio tiene ejes propios: u, metros a lo largo; n, metros hacia la pista; h, altura sobre el suelo, que sube con la calle.
 */
import { ALTO } from '../garaje.js';
import { casas, COLORES, dentro, distancias, farolas, portico, reja, seccion, tapia, vehiculo } from './piezas.js';

const C = [50.9, -55.5], U = [.8299, .5579], N = [-.5579, .8299], P = (u, n) => [C[0] + U[0] * u + N[0] * n, C[1] + U[1] * u + N[1] * n];
const VANO = 6, U0 = -61.35, VANOS = 21, FACHADA = 10.65, LOSA = [3.42, 3.85], PARES = [[-59, -52.3], [-36, -29.3], [-14, -7.3], [9, 15.7], [31, 37.7], [54, 60.8]];
const CLARO = '#d6d4cd', MURO = '#c3c1ba', OSCURO = '#2a2e33', ROJO = '#b3211c';
const CASETAS = [[-363.5, -244.4], [-190, -161], [-287.2, 59.3], [104, -4], [9.4, 25.7], [-429.5, 289.1], [-286.2, 270], [-166.2, 333.8], [323.9, 147.5], [-55.7, 211.2], [238.2, 281], [128.3, 267.9], [92.4, 247.7]];

/** Edificio de boxes: 21 vanos con sus puertas, terraza con barandilla, planta acristalada con marquesinas y una segunda planta más alta en una mitad. */
function boxes(K) {
  const { c, O, Q, R, alt } = K, B = c.box, F = P(U0, FACHADA), G = P(U0 + VANO * VANOS, FACHADA), za = alt(...F), zb = alt(...G); let sube = 0;
  const base = (u) => za + (zb - za) * (u - U0) / (VANO * VANOS), en = (x, y) => (x - C[0]) * U[0] + (y - C[1]) * U[1]; for (let i = 0; i <= VANOS; i++) { const u = U0 + i * VANO; sube = Math.max(sube, alt(...P(u, FACHADA)) - base(u)); }
  const z = (u, h) => base(u) + sube + h, zf = (h) => (x, y) => z(en(x, y), h), bloque = (u0, u1, n0, n1, h0, h1, col, techo, suelo) => O.prisma([P(u0, n0), P(u1, n0), P(u1, n1), P(u0, n1)], zf(h0), zf(h1), col, techo, suelo);
  // paño que mira a la pista (o a la espalda), partido en módulos
  const pano = (u0, u1, n, h, alto, modulo, regs, detras) => { const m = Math.max(1, Math.round((u1 - u0) / modulo)); for (let i = 0; i < m; i++) { const a = u0 + (u1 - u0) * i / m, b = u0 + (u1 - u0) * (i + 1) / m, [p, q] = detras ? [a, b] : [b, a]; Q.placa(P(p, n), P(q, n), z(p, h), z(q, h), alto, regs[i % regs.length]); } };

  // planta baja: el hueco de nuestro box, un pilar entre vano y vano y una puerta en cada uno
  const yo = c.datos.edificios.find(b => dentro(b, ...C)); O.prisma(B.hueco(yo), zf(-1.5), zf(LOSA[0]), MURO, OSCURO);
  for (let i = 0; i <= VANOS; i++) { const u = U0 + i * VANO; bloque(u - .27, u + .27, FACHADA - .1, FACHADA + .72, -.6, LOSA[0], CLARO, CLARO); }
  for (let i = 0; i < VANOS; i++) { const u0 = U0 + i * VANO + .27, u1 = u0 + VANO - .54, p = P(u1, FACHADA + .03), q = P(u0, FACHADA + .03), h0 = alt(...p) - .03, h1 = alt(...q) - .03; if (Math.abs((u0 + u1) / 2 - en(...B.punto(B.centro, 0))) < 2) continue; Q.placa(p, q, h0, h1, Math.max(z(u1, LOSA[0]) - h0, z(u0, LOSA[0]) - h1), [R.garaje, R.garaje, R.garaje2, R.garaje, R.garaje2, R.garaje, R.garaje][i % 7]); }
  { const g = alt(...B.punto(B.centro, 0)), an = B.t1 - B.t0, r = Math.atan2(B.uy, B.ux); for (const [t, l, h0, h1] of [[B.t0 - .10, .20, -.3, ALTO + .16], [B.t1 + .10, .20, -.3, ALTO + .16], [B.centro, an + .02, ALTO, ALTO + .16]]) { const p = B.punto(t, -.05); O.caja(p[0], p[1], g + h0, l, .16, h1 - h0, r, '#23282a'); } }
  pano(U0, U0 + VANO * VANOS, -9.43, .1, 3.3, VANO, [R.garaje], true);
  // losa de la terraza, con el nombre de cada box en el canto, y barandilla
  bloque(-61.6, 64.9, -9.8, 11.9, ...LOSA, CLARO, '#a8a59c', '#8b8982'); { const t = en(...B.punto(B.centro, 0)); Q.placa(P(t + 1.6, 11.93), P(t - 1.6, 11.93), z(t + 1.6, LOSA[0] + .03), z(t - 1.6, LOSA[0] + .03), .37, R.a0); }
  for (let u = -61.3; u < 64.8; u += 3) bloque(u - .03, u + .03, 11.66, 11.72, LOSA[1], 4.9, '#dfe1e0'); for (const h of [4.14, 4.4, 4.66, 4.88]) bloque(-61.3, 64.7, 11.67, 11.71, h, h + .045, '#dfe1e0'); for (const u of [-61.3, 64.7]) for (const h of [4.4, 4.88]) bloque(u - .02, u + .02, 2.2, 11.7, h, h + .045, '#dfe1e0');
  // primera planta acristalada, forjado, marquesinas y sus columnas
  bloque(-59.8, 63.3, -8.9, 2.16, LOSA[1], 9.23, CLARO); pano(-59.6, 63.1, 2.19, LOSA[1] + .02, 5.3, 5.85, [R.ventana]); pano(-59.6, 63.1, -8.93, 5.6, 1.7, 8.2, [R.cristal], true);
  bloque(-60.8, 63.4, -9.4, 2.9, 9.23, 9.63, CLARO, '#8f8d86', '#9b9992'); for (const [a, b] of PARES) { bloque(a - 1.8, b + 2.6, 2.9, 7.6, 9.23, 9.63, CLARO, '#8f8d86', '#9b9992'); for (const u of [a, b]) bloque(u, u + .9, 5.7, 6.5, LOSA[1], 9.23, CLARO); }
  // segunda planta: la mitad del lado de la entrada, más alta, con el nombre del circuito
  bloque(-59.8, 13.4, -7.6, 2.16, 9.63, 13.64, CLARO); bloque(13.4, 62.4, -8, 2.16, 9.63, 11.66, CLARO); bloque(-60.8, 14.3, -8.5, 3.2, 13.64, 14.08, CLARO, '#8f8d86', '#9b9992'); bloque(14.3, 63.3, -8.9, 2.6, 11.66, 12.1, CLARO, '#8f8d86', '#9b9992');
  pano(-59.4, -35.2, 2.19, 10.2, 2.7, 6, [R.cristal]); pano(-5.8, 13, 2.19, 10.2, 2.7, 6, [R.cristal]); pano(14.2, 62, 2.19, 9.95, 1.35, 6, [R.cristal]); pano(-59.4, 13, -7.63, 10.8, 1.7, 8, [R.cristal], true);
  Q.placa(P(-7.4, 2.32), P(-33.6, 2.32), z(-7.4, 9.98), z(-33.6, 9.98), 3.28, R.cartel); bloque(-33.8, -7.2, 2.16, 2.3, 9.9, 13.36, '#101113');
  // antenas y aparatos en la cubierta
  for (const [u, n, a, b, h] of [[-52, -3, 3, 2, 1.1], [-20, -4, 2.4, 2.4, 1.4], [4, -3, 3, 1.6, 1]]) bloque(u, u + a, n, n + b, 14.08, 14.08 + h, '#b9bab8', '#8f918f'); for (const [u, n, a, b, h] of [[26, -4, 3, 2, 1.1], [48, -3, 2.4, 2, 1.2]]) bloque(u, u + a, n, n + b, 12.1, 12.1 + h, '#b9bab8', '#8f918f'); { const p = P(8, 0); O.cilindro(p[0], p[1], z(8, 14.08), .05, 5, '#c9cdce', 6, .02); }
}

/** Caseta de comisarios: cabina blanca sobre patas, con escalera por detrás, mirando a la pista. */
function caseta({ c, O, Q, R, alt }, x, y) {
  const i = c.cercano(x, y, 90), l = (x - c.x[i]) * -c.ty[i] + (y - c.y[i]) * c.tx[i] > 0 ? 1 : -1, r = Math.atan2(c.ty[i], c.tx[i]), a = [Math.cos(r), Math.sin(r)], b = [a[1] * l, -a[0] * l], p = (u, v) => [x + a[0] * u + b[0] * v, y + a[1] * u + b[1] * v], z = alt(x, y), H = 2.3, caja = (u, v, h, lu, lv, lh, col, techo) => { const q = p(u, v); O.caja(q[0], q[1], z + h, lu, lv, lh, r, col, techo); };   // v: hacia la pista
  for (const u of [-1.35, 1.35]) for (const v of [-1, 1]) caja(u, v, -.5, .14, .14, H + .5, '#cfd2d2'); caja(0, 0, H, 3.4, 2.9, .12, '#d9dbda', '#a9aba9'); caja(0, -.05, H + .12, 2.7, 2.0, .95, '#eceae4'); for (const u of [-1.28, 1.28]) for (const v of [-.98, .88]) caja(u, v, H + 1.05, .12, .12, 1.0, '#eceae4'); caja(0, -.05, H + 1.07, 2.5, 1.8, .92, '#1d2429'); caja(0, 0, H + 2.05, 3.3, 2.8, .14, ROJO, '#c9c6bf');
  for (const v of [-1.4, 1.4]) caja(0, v, H + .62, 3.4, .05, .05, '#dfe1e0'); for (const u of [-1.68, 1.68]) caja(u, 0, H + .62, .05, 2.8, .05, '#dfe1e0'); for (let k = 0; k < 7; k++) caja(1.2, -1.7 - k * .32, H - .22 - k * .34, .8, .3, .05, '#b9bcbb'); for (const u of [.78, 1.62]) O.quad(...[[-1.5, H], [-1.5, H + .16], [-3.9, -.1], [-3.9, -.28]].map(([v, h]) => [...p(u, v), z + h]), [a[0], a[1], 0], O.color('#b9bcbb'));
}

/** Muros de hormigón a los dos lados. Donde la escapatoria acaba en el exterior de una curva, con neumáticos delante. */
function muros(K) {
  const { c, w, R, alt } = K, n = c.n, blando = [new Uint8Array(n), new Uint8Array(n)];
  for (const t of c.curvas) if (t.radio < 60) { const l = t.lado > 0 ? 1 : 0, a = c.indice(t.ini) | 0, b = Math.round((((t.fin - t.ini) % c.L) + c.L) % c.L / c.L * n) + 14; for (let k = -4; k < b; k++) blando[l][(a + k + n) % n] = 1; }
  for (let l = 0; l < 2; l++) {
    const V = c.valla[l], sg = l ? -1 : 1; let i0 = 0; while (V[i0] > 0) i0++;
    for (let k = 1; k <= n;) {
      const i = (i0 + k) % n; if (!(V[i] > 0)) { k++; continue; } const S = []; while (k <= n && V[(i0 + k) % n] > 0) { S.push((i0 + k) % n); k++; } if (S.length < 3) continue;
      const pto = (j, m = 0) => { const p = c.punto(j, sg * (w + V[j] + m)); return [p[0], p[1], alt(p[0], p[1])]; }, sent = (L) => (l ? L.reverse() : L), esBlando = (j) => blando[l][j] && V[j] > 7;
      sent(S.filter((j, q) => q % 2 === 0 || q === S.length - 1)).reduce((L, j) => { const p = pto(j, esBlando(j) ? .64 : 0), a = L[L.length - 1]; if (!a || Math.hypot(p[0] - a[0], p[1] - a[1]) > 1.2) L.push(p); return L; }, []).forEach((p, q, L) => { if (q + 1 < L.length && q % 40 === 0) tapia(K, L.slice(q, q + 41), { reg: () => R.hormigon, dorso: '#a19e95' }); });
      for (let q = 0; q < S.length;) { if (!esBlando(S[q])) { q++; continue; } const G = []; while (q < S.length && esBlando(S[q])) G.push(S[q++]); if (G.length > 4) tapia(K, sent(G).map(j => pto(j)), { alto: 1.08, grueso: .62, bajo: .1, reg: () => R.ruedas, dorso: '#141415', canto: '#2b2b2c' }); }
    }
  }
}

export default {
  sol: [-48, 54, 520],
  cerca: [0, 0, 700],
  anuncios: [['#0c0c0d', '#7bd12e', 'TANDAS'], ['#f2efe6', '#a3271c', 'NEUMÁTICOS LEVANTE'], ['#b3211c', '#f6f3ea', 'FRUTAS LA HORQUILLA'], ['#e8b321', '#1b1a17', 'CAFÉ LA RECTA'], ['#f2efe6', '#14532d', 'TALLERES PONIENTE'], ['#16181b', '#e9e7e1', 'HOSTAL EL PADDOCK']],
  /** Lo que aquí se pinta de otra manera: puertas, cristaleras y el rótulo negro con cuadros. */
  pinta(g, R, { caja, texto, rnd }) {
    for (const [r, abierto] of [[R.garaje, 0], [R.garaje2, 1]]) { caja(r, '#c9c7c0'); g.fillStyle = ROJO; g.fillRect(r[0], r[1] + 26, 256, 5); g.fillStyle = abierto ? '#131517' : '#b9bbba'; g.fillRect(r[0] + 6, r[1] + 34, 244, 182); if (abierto) { g.fillStyle = '#8d9191'; g.fillRect(r[0] + 6, r[1] + 34, 244, 20); const q = g.createLinearGradient(0, r[1] + 54, 0, r[1] + 216); q.addColorStop(0, '#2a2e31'); q.addColorStop(1, '#0d0f10'); g.fillStyle = q; g.fillRect(r[0] + 6, r[1] + 54, 244, 162); for (const [x, y, a, b, k] of [[30, 150, 50, 66, '#5b1f1b'], [96, 138, 40, 78, '#2b3f55'], [168, 158, 62, 58, '#4a4d4f']]) { g.fillStyle = k; g.fillRect(r[0] + x, r[1] + y, a, b); } g.fillStyle = 'rgba(255,255,240,.55)'; g.fillRect(r[0] + 60, r[1] + 62, 46, 4); g.fillRect(r[0] + 150, r[1] + 62, 46, 4); } else for (let y = 42; y < 214; y += 8) { g.fillStyle = 'rgba(40,42,46,.28)'; g.fillRect(r[0] + 6, r[1] + y, 244, 2); g.fillStyle = 'rgba(255,255,255,.20)'; g.fillRect(r[0] + 6, r[1] + y + 2, 244, 1); } g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(r[0] + 6, r[1] + 34, 244, 6); }
    { const r = R.ventana; caja(r, '#d2d0c9'); const q = g.createLinearGradient(0, r[1], 0, r[1] + 164); q.addColorStop(0, '#50697d'); q.addColorStop(.45, '#243441'); q.addColorStop(1, '#16202a'); g.fillStyle = q; g.fillRect(r[0] + 3, r[1] + 8, 250, 62); g.fillRect(r[0] + 3, r[1] + 78, 250, 84); g.fillStyle = 'rgba(190,215,235,.10)'; for (let i = 0; i < 4; i++) { g.beginPath(); const x = r[0] + 20 + i * 62; g.moveTo(x + 26, r[1] + 78); g.lineTo(x + 44, r[1] + 78); g.lineTo(x + 14, r[1] + 162); g.lineTo(x - 4, r[1] + 162); g.fill(); } g.fillStyle = '#e6e6e2'; for (const x of [0, 62, 125, 188, 252]) g.fillRect(r[0] + x, r[1] + 6, 4, 158); g.fillStyle = '#a9a8a2'; g.fillRect(r[0], r[1] + 70, 256, 8); }
    { const r = R.cristal; caja(r, '#cfcdc6'); const q = g.createLinearGradient(0, r[1], 0, r[1] + 52); q.addColorStop(0, '#5f7a8e'); q.addColorStop(1, '#1f2c36'); g.fillStyle = q; g.fillRect(r[0] + 4, r[1] + 7, 248, 38); g.fillStyle = '#e2e1dc'; for (let x = 0; x < 256; x += 51) g.fillRect(r[0] + x, r[1] + 5, 4, 42); }
    { const [x, y, W, H] = R.cartel; caja(R.cartel, '#0d0e10'); for (const e of [0, 1]) for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { if ((i + j) & 1) continue; g.fillStyle = '#eeece6'; g.fillRect(e ? x + W - 32 - i * 32 : x + i * 32, y + j * 32, 32, 32); } g.save(); g.translate(x + W / 2, y + H / 2); g.transform(1, 0, -.18, 1, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f4f2ec'; g.font = '800 82px "Saira Condensed", "Arial Narrow", Arial, sans-serif'; g.fillText('CIRCUIT D’ALCARRÀS', 0, 0, 660); g.restore(); g.fillStyle = ROJO; g.fillRect(x + 160, y + H - 10, W - 320, 10); }
    { const r = R.muro; caja(r, '#b5b2aa'); for (let i = 0; i < 230; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '60,54,46' : '232,228,220'},${.05 + rnd() * .06})`; g.fillRect(r[0] + rnd() * 250, r[1] + rnd() * 60, 2 + rnd() * 22, 1 + rnd() * 5); } g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(r[0], r[1], 2, 64); g.fillStyle = '#e4e1d9'; g.fillRect(r[0], r[1], 256, 7); }
  },

  obras(K) {
    const { c, w, D, O, Q, R, alt, rnd } = K; boxes(K); muros(K);
    casas(K, { centro: [0, 0], radio: 1200, quita: [D.edificios.findIndex(b => dentro(b, ...C))], alto: (i) => [4.2, 5, 3.6][i % 3], pared: (i) => ['#d8d2c4', '#cbc6ba', '#dedad0'][i % 3], techo: (i) => (i % 3 === 1 ? '#8b9189' : '#a35a3f'), ventana: () => R.garaje });
    // muro de boxes, con anuncios hacia la pista y reja encima
    { const [s0, s1, sep] = D.boxes.muro, L = []; for (let s = s1; s >= s0; s -= 6) { const a = seccion(c, s, -w - sep); L.push([a.x, a.y, a.z]); } tapia(K, L, { alto: 1.15, grueso: .28, reg: (k) => (k % 3 === 1 ? R.hormigon : R['a' + (k * 5 % 6)]), tras: () => R.muro }); reja(K, L, { desde: 1.12, alto: 1.75, poste: 1 }); }
    // la calle, por fuera: reja sobre el muro que la separa del monte
    { const L = []; for (let s = 126; s >= 44; s -= 4) { const v = c.valla[1][c.indice(s) | 0]; if (!v) continue; const a = seccion(c, s, -w - v - .1); L.push([a.x, a.y, alt(a.x, a.y)]); } if (L.length > 1) reja(K, L, { desde: 1.3, alto: 1.5, poste: 1 }); }
    portico(K, { alto: 5.6, viga: 1.7, color: '#0d0e10', m0: .02 }); distancias(K, { 1: [300, 200, 100], 3: [200, 100, 50], 4: [50], 6: [100, 50], 8: [150, 100, 50], 9: [50], 11: [100, 50], 14: [200, 100, 50] });
    for (const [x, y] of CASETAS) caseta(K, x, y);
    // vía del tren, al norte: postes de la catenaria
    { let resto = 0; for (const v of D.vias.filter(q => q.t === 'rail')) for (let i = 0; i + 1 < v.p.length; i++) { const [a, b] = [v.p[i], v.p[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), r = Math.atan2(b[1] - a[1], b[0] - a[0]); for (let t = resto; t < L; t += 58) { const s = Math.sin(r), q = Math.cos(r), x = a[0] + q * t - s * 3.4, y = a[1] + s * t + q * 3.4, z = alt(x, y); if (Math.hypot(x, y) > 1100) continue; O.caja(x, y, z - .4, .22, .22, 7.6, r, '#8f9698'); O.caja(x + s * 1.5, y - q * 1.5, z + 6.2, .07, 3.2, .07, r, '#8f9698'); O.caja(x + s * 1.2, y - q * 1.2, z + 7.0, .05, 2.6, .05, r, '#8f9698'); } resto = Math.max(0, resto + Math.ceil((L - resto) / 58) * 58 - L); } }
    // paddock: filas de camiones, furgonetas, coches y carpas detrás del edificio y a un lado
    { const r0 = Math.atan2(U[1], U[0]), cabe = (x, y) => D.pavimento.some(q => dentro(q, x, y) && dentro(q, x + 4, y + 4) && dentro(q, x - 4, y - 4)) && !D.edificios.some(b => b.some(q => Math.hypot(q[0] - x, q[1] - y) < 9) || dentro(b, x, y)); for (const [n, u0, u1] of [[-21, -58, 62], [-39, -62, 118], [-57, -66, 118], [-74, -50, 100], [-14, -132, -80], [0, -118, -82]]) for (let u = u0; u < u1; u += 10.5) { const [x, y] = P(u, n); if (rnd() < .34 || !cabe(x, y)) continue; const t = rnd(); vehiculo(K, x, y, r0 + Math.PI / 2 + (rnd() - .5) * .1, t, COLORES[rnd() * 8 | 0]); } farolas(K, [P(-40, -30), P(20, -30), P(70, -30), P(-10, -66), P(60, -66), P(-100, -8)]); }
  },

  pintado: [[-176, 40, -7.85, -11.05, [1.1, 3.6, 1.7]]],      // la franja verde que separa el muro de la calle
  plantas: {
    vias: [-900, 900, -800, 900],
    matas: { n: 14000, x: [-800, 1600], y: [-620, 1350], junto: .58 },
    // frutales al otro lado de la vía y al oeste
    hileras: [{ pol: [[-590, 470], [-300, 650], [-160, 600], [90, 640], [100, 500], [-150, 452], [-560, 375]], x: [-600, 620, 6.4], y: [250, 800, 4.6], rumbo: .13, falta: .07, tipo: 2, alto: [2.6, .9], ancho: 1.1 }, { pol: [[-740, 60], [-700, 330], [-560, 330], [-470, 40], [-470, -160], [-740, -150]], x: [-760, -430, 6.4], y: [-200, 420, 4.6], rumbo: .16, falta: .07, tipo: 2, alto: [2.4, .9], ancho: 1.1 }],
    arbolado: { x: [-900, 900], que: /unclassified|secondary/, falta: .62, cada: 15 },
    casas: [0, 0, 800, 800],
    // pinos y matorral de los cerros del este y del sur
    bosque: [{ pol: [[290, 60], [330, -10], [420, 40], [560, 130], [640, 60], [610, -120], [500, -60], [330, -90]], cada: 60, de: [[3, .55, 4, 5, .95], [1, .35, 1.2, 1.6, 1.15], [5, .10, 5, 4, .55]] }, { pol: [[170, -200], [260, -130], [420, -150], [560, -230], [470, -320], [330, -350], [220, -290]], cada: 85, de: [[3, .45, 3.5, 4.5, .95], [1, .55, 1.0, 1.6, 1.15]] }, { pol: [[-190, -330], [-160, -250], [-70, -220], [-20, -330], [-60, -420], [-130, -340]], cada: 60, de: [[3, .5, 4, 4, .95], [4, .2, 7, 5, .9], [1, .3, 1.2, 1.6, 1.15]] }, { pol: [[-330, -420], [-190, -400], [-120, -560], [-300, -580]], cada: 95, de: [[4, .4, 7, 6, .9], [3, .4, 4, 4, .95], [1, .2, 1.2, 1.4, 1.15]] }]
  }
};
