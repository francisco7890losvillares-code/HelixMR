/**
 * El garaje por dentro: paredes, techo con sus luces, suelo pulido y lo que hay alrededor de la moto.
 *
 * Dentro no llega el sol, así que la luz va calculada de antemano en cada vértice (las lámparas del techo y la claridad que
 * entra por la puerta) y el suelo refleja las dos cosas. Ejes propios: x, metros desde el centro de la puerta en el
 * sentido de la marcha de la calle; e, hacia el fondo; h, altura sobre el umbral.
 */
import * as THREE from 'three';
import { lienzoTextura } from './nucleo.js';
import { GOMAS } from '../fisica/reglaje.js';

export const ALTO = 3.25;                                 // del umbral al techo
const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, LIMA = '#8fdc34', GRAFITO = '#23282a', HUESO = '#e4e3dc', LETRA = '"Saira Condensed", "Arial Narrow", Arial, sans-serif';
const R = { liso: [4, 4, 8, 8], pared: [0, 16, 1024, 376], fondo: [0, 400, 512, 370], lisa: [0, 776, 252, 244], cajones: [520, 400, 240, 200], tiempos: [768, 400, 250, 150], curvas: [768, 556, 250, 150] };
const LAMPARAS = []; for (const x of [-1.05, 1.05]) for (const e of [1.7, 4.5, 7.3]) LAMPARAS.push([x, e]);

/** Luz que recibe un punto (x, e, h) que mira hacia n: la suma de lámparas, puerta y rebotes. */
function luz(x, e, h, n) {
  let L = .20 + .06 * Math.min(1, h / 1.5), P = 0;
  for (const [lx, le] of LAMPARAS) for (const d of [-.45, 0, .45]) { const a = lx - x, b = le + d - e, c = ALTO - .08 - h, r2 = a * a + b * b + c * c + .02, r = Math.sqrt(r2), k = (a * n[0] + b * n[1] + c * n[2]) / r; if (k > 0) L += .30 * k * Math.max(0, c / r) / r2; }
  for (const px of [-1.6, -.55, .55, 1.6]) for (const ph of [.4, 1.4, 2.4]) { const a = px - x, b = -e - .02, c = ph - h, r2 = a * a + b * b + c * c + .05, r = Math.sqrt(r2), k = (a * n[0] + b * n[1] + c * n[2]) / r; if (k > 0) P += .20 * k * Math.max(0, -b / r) / r2; }
  return [L * 1.0 + P * .82, L * .985 + P * .95, L * .94 + P * 1.12];
}

class Pieza {
  constructor(caja) { this.b = caja; this.p = []; this.c = []; this.t = []; this.i = []; }
  /** Paño a → b (izquierda a derecha, abajo) → c → d (arriba), en ejes del garaje, partido en nu × nv para que la luz varíe. brilla = luz propia. */
  pano(a, b, c, d, n, color, { reg = R.liso, nu = 1, nv = 1, brilla = 0 } = {}) {
    const k0 = this.p.length / 3, col = lin(color), u0 = (reg[0] + 1) / 1024, u1 = (reg[0] + reg[2] - 1) / 1024, v0 = 1 - (reg[1] + reg[3] - 1) / 1024, v1 = 1 - (reg[1] + 1) / 1024;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, q = [0, 1, 2].map(m => (a[m] * (1 - u) + b[m] * u) * (1 - v) + (d[m] * (1 - u) + c[m] * u) * v), l = brilla ? [brilla, brilla, brilla] : luz(q[0], q[1], q[2], n); this.p.push(...this.b(q)); this.c.push(col[0] * l[0], col[1] * l[1], col[2] * l[2]); this.t.push(u0 + (u1 - u0) * u, v0 + (v1 - v0) * v); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = k0 + j * (nu + 1) + i, m = k + nu + 1; this.i.push(k, k + 1, m + 1, k, m + 1, m); } return this;
  }
  /** Caja entre dos esquinas; reg = dibujo de la cara que mira hacia el centro del garaje. */
  caja([x0, e0, h0], [x1, e1, h1], color, { reg, brilla = 0, techo = color, div = 3 } = {}) {
    const o = { brilla, nu: div, nv: div }, dx = Math.abs(x0) > Math.abs(x1) ? 1 : -1, f = (s) => (reg && s === dx ? { ...o, reg } : o);
    this.pano([x1, e0, h0], [x1, e1, h0], [x1, e1, h1], [x1, e0, h1], [1, 0, 0], reg && dx === 1 ? '#fff' : color, f(1)); this.pano([x0, e1, h0], [x0, e0, h0], [x0, e0, h1], [x0, e1, h1], [-1, 0, 0], reg && dx === -1 ? '#fff' : color, f(-1));
    this.pano([x0, e0, h0], [x1, e0, h0], [x1, e0, h1], [x0, e0, h1], [0, -1, 0], color, o); this.pano([x1, e1, h0], [x0, e1, h0], [x0, e1, h1], [x1, e1, h1], [0, 1, 0], color, o);
    this.pano([x0, e0, h1], [x1, e0, h1], [x1, e1, h1], [x0, e1, h1], [0, 0, 1], techo, o); if (h0 > .3) this.pano([x0, e1, h0], [x1, e1, h0], [x1, e0, h0], [x0, e0, h0], [0, 0, -1], color, o); return this;
  }
  /** Cuerpo de revolución de eje vertical: perfil = [[radio, altura, color], …]. */
  torno(x, e, h, perfil, lados = 28) {
    if (perfil[0][1] > perfil[perfil.length - 1][1]) perfil = [...perfil].reverse(); const k0 = this.p.length / 3, m = perfil.length; for (let i = 0; i <= lados; i++) { const a = i / lados * 2 * Math.PI, ca = Math.cos(a), sa = Math.sin(a); perfil.forEach(([r, z, col], j) => { const p = perfil[Math.max(0, j - 1)], q = perfil[Math.min(m - 1, j + 1)], dr = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dr, dz) || 1, n = [dz / L * ca, dz / L * sa, -dr / L], P = [x + r * ca, e + r * sa, h + z], l = luz(...P, n), c = lin(col); this.p.push(...this.b(P)); this.c.push(c[0] * l[0], c[1] * l[1], c[2] * l[2]); this.t.push(8 / 1024, 1 - 8 / 1024); }); }
    for (let i = 0; i < lados; i++) for (let j = 0; j + 1 < m; j++) { const k = k0 + i * m + j; this.i.push(k, k + m, k + m + 1, k, k + m + 1, k + 1); } return this;
  }
  /** Tubo recto entre dos puntos. */
  tubo(a, b, r, color, lados = 8) {
    const d = [0, 1, 2].map(i => b[i] - a[i]), L = Math.hypot(...d), w = d.map(v => v / L), s = Math.abs(w[2]) > .9 ? [1, 0, 0] : [0, 0, 1], x = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; let u = x(w, s); const lu = Math.hypot(...u); u = u.map(v => v / lu); const v = x(w, u), c = lin(color), k0 = this.p.length / 3;
    for (let i = 0; i <= lados; i++) { const g = i / lados * 2 * Math.PI, n = [0, 1, 2].map(k => u[k] * Math.cos(g) + v[k] * Math.sin(g)); for (const p of [a, b]) { const P = p.map((q, k) => q + n[k] * r), l = luz(...P, n); this.p.push(...this.b(P)); this.c.push(c[0] * l[0], c[1] * l[1], c[2] * l[2]); this.t.push(8 / 1024, 1 - 8 / 1024); } }
    for (let i = 0; i < lados; i++) { const k = k0 + i * 2; this.i.push(k, k + 3, k + 1, k, k + 2, k + 3); } return this;
  }
  malla(mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2)); g.setIndex(this.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; return m; }
}

/** Dibujos de las paredes, la cajonera y las pantallas. c: el circuito, para el plano. */
const atlas = (c, aniso, lugar, socios) => lienzoTextura(1024, 1024, (g) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 1024); const T = (t, x, y, f, col, an = 'left', max) => { g.font = f; g.fillStyle = col; g.textAlign = an; g.textBaseline = 'alphabetic'; g.fillText(t, x, y, max); };
  for (const r of [R.pared, R.fondo, R.lisa]) {                    // panel: blanco arriba, zócalo oscuro y raya lima
    const [x, y, w, h] = r, m = h / (ALTO + .1), z = (v) => y + h - (v + .1) * m; g.fillStyle = HUESO; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(30,34,32,.26)'; g.lineWidth = 1.5; for (let i = 1; i * 1.125 * m < w; i++) { const X = x + i * 1.125 * m; g.beginPath(); g.moveTo(X, y); g.lineTo(X, z(1.1)); g.stroke(); }
    g.fillStyle = GRAFITO; g.fillRect(x, z(1.1), w, 1.2 * m); g.fillStyle = LIMA; g.fillRect(x, z(1.19), w, .09 * m); g.fillStyle = '#121516'; g.fillRect(x, z(.12), w, .22 * m); g.fillStyle = 'rgba(255,255,255,.05)'; for (let X = x; X < x + w; X += 1.125 * m) g.fillRect(X, z(1.08), 1.5, .95 * m);
  }
  { const [x, y] = R.pared; g.save(); g.transform(1, 0, -.16, 1, 0, 0); T('TANDAS', x + 240, y + 188, `800 128px ${LETRA}`, '#171c1b'); g.restore(); g.fillStyle = LIMA; for (let i = 0; i < 3; i++) { g.beginPath(); const X = x + 150 - i * 34; g.moveTo(X + 16, y + 98); g.lineTo(X + 38, y + 98); g.lineTo(X + 22, y + 188); g.lineTo(X, y + 188); g.fill(); } socios.forEach(([t, col], i) => T(t, x + 690, y + 136 + i * 48, `700 34px ${LETRA}`, col, 'left', 310)); }
  { const [x, y, w] = R.fondo; T('TANDAS', x + w / 2, y + 150, `800 118px ${LETRA}`, '#171c1b', 'center'); T(lugar.rotulo, x + w / 2, y + 190, `700 32px ${LETRA}`, '#4c5450', 'center'); }
  { const [x, y, w, h] = R.cajones; g.fillStyle = '#1b2022'; g.fillRect(x, y, w, h); [30, 30, 42, 42, 44].reduce((Y, a) => { g.fillStyle = '#2b3235'; g.fillRect(x + 6, Y, w - 12, a - 4); g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(x + 6, Y, w - 12, 2); g.fillStyle = '#9aa3a4'; g.fillRect(x + 24, Y + 7, w - 48, 4); return Y + a; }, y + 8); g.fillStyle = LIMA; g.fillRect(x, y, w, 4); }
  { const [x, y, w, h] = R.tiempos; g.fillStyle = '#05080a'; g.fillRect(x, y, w, h); g.fillStyle = '#0f3a1a'; g.fillRect(x, y, w, 26); T(lugar.corto.toUpperCase(), x + 10, y + 20, `800 20px ${LETRA}`, '#eaf3e6'); const a = Math.min(...c.x), b = Math.max(...c.x), d = Math.min(...c.y), f = Math.max(...c.y), k = Math.min(220 / (b - a), 104 / (f - d)), ox = x + (w - (b - a) * k) / 2, oy = y + 34 + (108 + (f - d) * k) / 2; g.beginPath(); for (let i = 0; i < c.n; i += 6) g[i ? 'lineTo' : 'moveTo'](ox + (c.x[i] - a) * k, oy - (c.y[i] - d) * k); g.closePath(); g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = '#f2f5ef'; g.stroke(); g.fillStyle = LIMA; g.beginPath(); g.arc(ox + (c.x[0] - a) * k, oy - (c.y[0] - d) * k, 6, 0, 7); g.fill(); }
  { const [x, y, w, h] = R.curvas; g.fillStyle = '#05080a'; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(x, y + i * h / 6); g.lineTo(x + w, y + i * h / 6); g.stroke(); } for (const [col, f] of [['#54b7ff', (t) => 44 - 34 * Math.abs(Math.sin(t * 9 + 1)) ** .6], [LIMA, (t) => 92 - 24 * Math.max(0, Math.sin(t * 14))], ['#ff5a45', (t) => 138 - 26 * Math.max(0, -Math.sin(t * 14 + .3)) ** 2]]) { g.strokeStyle = col; g.lineWidth = 2.6; g.beginPath(); for (let i = 0; i <= 120; i++) g[i ? 'lineTo' : 'moveTo'](x + 8 + i / 120 * (w - 16), y + f(i / 120)); g.stroke(); } }
}, { aniso });

/** Suelo de resina gris con la alfombra de la moto y las sombras de lo que hay apoyado. 768 píxeles = 4,5 m. */
const suelo = (ancho, fondo, aniso) => lienzoTextura(768, Math.round(768 * fondo / ancho), (g, W, H) => {
  const m = W / ancho, X = (x) => W / 2 + x * m, Y = (e) => H - e * m; g.fillStyle = '#6e7270'; g.fillRect(0, 0, W, H); let s = 5; const r = () => (s = (s * 48271) % 2147483647) / 2147483647; for (let i = 0; i < 5200; i++) { g.fillStyle = r() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)'; g.fillRect(r() * W, r() * H, 1 + r() * 2.4, 1 + r() * 2.4); }
  g.fillStyle = LIMA; for (const x of [-2.0, 1.94]) g.fillRect(X(x), 0, .06 * m, H);
  const a = [X(-.62), Y(4.75), 1.24 * m, 3.1 * m]; g.fillStyle = '#15191a'; g.fillRect(...a); g.strokeStyle = LIMA; g.lineWidth = .035 * m; g.strokeRect(a[0] + .07 * m, a[1] + .07 * m, a[2] - .14 * m, a[3] - .14 * m);
  g.save(); g.translate(X(0), Y(4.32)); g.rotate(Math.PI); g.font = `800 ${.40 * m}px ${LETRA}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#eef1ea'; g.fillText('TANDAS', 0, 0, 1.0 * m); g.restore();
  const som = (x0, e0, x1, e1, f = .42, b = .30) => { g.save(); g.shadowColor = `rgba(0,0,0,${f})`; g.shadowBlur = b * m; g.shadowOffsetX = 4000; g.fillStyle = '#000'; g.fillRect(X(x0) - 4000, Y(e1), (x1 - x0) * m, (e1 - e0) * m); g.restore(); }; som(-2.3, 0, -2.14, fondo, .55); som(2.14, 0, 2.3, fondo, .55); som(-2.3, fondo - .1, 2.3, fondo + .1, .6);
  som(1.60, 1.25, 2.3, 2.95, .55); som(-2.2, .55, -1.45, 2.4, .5); g.fillStyle = 'rgba(20,18,16,.16)'; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(X(-.03 + .02 * i), Y(1.6)); g.quadraticCurveTo(X(-.02 + .015 * i), Y(.7), X(.03 + .05 * i), Y(0)); g.lineTo(X(.10 + .05 * i), Y(0)); g.quadraticCurveTo(X(.04 + .015 * i), Y(.7), X(.02 + .02 * i), Y(1.6)); g.fill(); }   // rodadas hacia la puerta
}, { aniso });

/** El suelo está pulido: refleja las lámparas y la claridad de la puerta, más cuanto más de refilón se mira. */
function materialSuelo(mapa, O, U, N, a) {
  const m = new THREE.MeshBasicMaterial({ map: mapa, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), v = (x) => new THREE.Vector3(...x);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uO: { value: v(O) }, uU: { value: v(U) }, uN: { value: v(N) } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vG; uniform vec3 uO, uU, uN; float tira(float x, float a, float b, float w){ return smoothstep(a - w, a + w, x) * (1. - smoothstep(b - w, b + w, x)); }`).replace('#include <opaque_fragment>', `
  vec3 q = vG - uO, k = cameraPosition - uO; vec3 p = vec3(dot(q, uU), dot(q, uN), 0.), c = vec3(dot(k, uU), dot(k, uN), k.y), d = normalize(p - c); float F = .035 + .60 * pow(1. - clamp(-d.z, 0., 1.), 4.); d.z = max(abs(d.z), .01);
  float t = ${ALTO.toFixed(2)} / d.z, b = .05 + .035 * t; vec2 z = p.xy + d.xy * t; float l = 0.; for (int i = 0; i < 3; i++) { float e = 1.7 + 2.8 * float(i); l += tira(z.y, e - .72, e + .72, b) * (tira(z.x, -1.15, -.95, b) + tira(z.x, .95, 1.15, b)); }
  float A = ${a.toFixed(2)}, tl = (A - sign(d.x) * p.x) / max(abs(d.x), 1e-3), tp = d.y < 0. ? p.y / max(-d.y, 1e-3) : 60.; vec3 r = mix(vec3(.20), vec3(.24), smoothstep(1.1, 1.3, d.z * tl)) + l * 2.4 * smoothstep(-.1, .1, tl - t);
  float h = d.z * tp, bp = .06 + .085 * tp, ab = smoothstep(-bp, .5 + bp, h) * (1. - smoothstep(2.85 - bp, 2.85 + bp, h)) * tira(p.x + d.x * tp, -A, A, bp); r = mix(r, mix(vec3(.50, .50, .48), vec3(.92, 1.02, 1.12), smoothstep(.4, 1.8, h)), ab);
  outgoingLight = mix(outgoingLight, r, F);\n#include <opaque_fragment>`);
  }; return m;
}

const rueda = (col, ancho, r = .312) => { const n = '#2b2c2f', m = ancho / 2; return [[.215, .012, n], [.245, .002, n], [.262, 0, col], [.276, .004, col], [r - .02, .022, n], [r, m, n], [r - .02, ancho - .022, n], [.276, ancho - .004, col], [.262, ancho, col], [.245, ancho - .002, n], [.215, ancho - .012, n], [.205, m, '#0b0c0d'], [.215, .012, '#0b0c0d']]; };

/** Mallas del garaje. c: circuito con su box; lugar: su ficha del catálogo; socios: los dos anuncios de la pared, [texto, color]. */
export function garaje(c, { aniso = 8, lugar, socios } = {}) {
  const B = c.box, A = (B.t1 - B.t0) / 2, F = B.fondo, [ox, oy] = B.punto(B.centro, 0), z0 = c.altura(ox, oy), M = ([x, e, h]) => { const p = B.punto(B.centro + x, e); return [p[0], z0 + h, -p[1]]; }, q = new Pieza(M), a = A - .015, f = F - .015, o = { nu: 18, nv: 8 };
  // paredes, vistas desde dentro: cada una con su dibujo derecho
  const e1 = f * (1 - 640 / 1024); q.pano([a, f, -.1], [a, e1, -.1], [a, e1, ALTO], [a, f, ALTO], [-1, 0, 0], '#fff', { nu: 12, nv: 8, reg: [0, R.pared[1], 640, R.pared[3]] }); q.pano([a, e1, -.1], [a, 0, -.1], [a, 0, ALTO], [a, e1, ALTO], [-1, 0, 0], '#fff', { nu: 7, nv: 8, reg: R.lisa }); q.pano([-a, 0, -.1], [-a, f, -.1], [-a, f, ALTO], [-a, 0, ALTO], [1, 0, 0], '#fff', { ...o, reg: R.pared }); q.pano([-a, f, -.1], [a, f, -.1], [a, f, ALTO], [-a, f, ALTO], [0, -1, 0], '#fff', { nu: 10, nv: 8, reg: R.fondo });
  q.pano([-a, f, ALTO - .02], [a, f, ALTO - .02], [a, 0, ALTO - .02], [-a, 0, ALTO - .02], [0, 0, -1], '#c9c9c2', { nu: 10, nv: 18 }); for (const e of [.62, 3.1, 5.9, 8.5]) q.caja([-a, e, ALTO - .14], [a, e + .10, ALTO - .02], '#8d918e', { div: 8 });
  for (const [x, e] of LAMPARAS) { q.caja([x - .13, e - .78, ALTO - .09], [x + .13, e + .78, ALTO - .02], '#e9eae4'); q.pano([x - .10, e + .72, ALTO - .095], [x + .10, e + .72, ALTO - .095], [x + .10, e - .72, ALTO - .095], [x - .10, e - .72, ALTO - .095], [0, 0, -1], '#fdfffa', { brilla: 3.4 }); }
  // puerta enrollable recogida y sus guías
  q.tubo([-a, .20, ALTO - .20], [a, .20, ALTO - .20], .17, '#a9adab', 16); for (const x of [-a, a - .07]) q.caja([x, .02, -.05], [x + .07, .12, ALTO - .1], '#5b6163');
  // a la izquierda, la cajonera con sus herramientas y las pantallas
  q.caja([a - .58, 1.35, .07], [a, 2.85, .98], '#1b2022', { reg: R.cajones, techo: '#7f8685' }); for (const e of [1.5, 2.7]) q.caja([a - .52, e - .04, 0], [a - .44, e + .04, .07], '#0c0d0e'); q.caja([a - .40, 1.55, .98], [a - .16, 1.95, 1.13], '#a3271c'); q.caja([a - .36, 2.25, .98], [a - .12, 2.42, 1.20], '#d9dad4'); q.torno(a - .28, 2.62, .98, [[.001, .19, '#1d3f8c'], [.055, .19, '#1d3f8c'], [.055, 0, '#1d3f8c']], 14);
  for (const [e, k] of [[2.75, 'tiempos'], [1.72, 'curvas']]) { q.caja([a - .07, e - .47, 1.52], [a, e + .47, 2.12], '#0b0d0e'); q.pano([a - .075, e + .45, 1.545], [a - .075, e - .45, 1.545], [a - .075, e - .45, 2.095], [a - .075, e + .45, 2.095], [-1, 0, 0], '#fff', { reg: R[k], brilla: .85 }); }
  // a la derecha, los juegos de neumáticos apilados, el extintor y los caballetes
  const am = GOMAS.medio.color, ro = GOMAS.blando.color; [[-a + .40, .98, [[am, .185], [am, .185], [am, .125], [am, .125]]], [-a + .40, 1.70, [[ro, .185], [ro, .185], [ro, .125]]]].forEach(([x, e, L]) => { let h = .01; for (const [col, w] of L) { q.torno(x + (h * 37 % .02), e, h, rueda(col, w)); h += w + .004; } });
  q.torno(-a + .13, .36, .42, [[.001, .47, '#111'], [.03, .46, '#111'], [.035, .40, '#b3221a'], [.075, .36, '#b3221a'], [.075, .02, '#b3221a'], [.05, 0, '#b3221a']], 14);
  for (const [e, w, col] of [[3.05, .52, LIMA], [3.75, .40, '#d9dad4']]) { const x = -a + .06; for (const s of [0, w]) { q.tubo([x + .42, e + s, .05], [x + .05, e + s, .62], .017, col); q.tubo([x + .42, e + s, .05], [x + .62, e + s, .05], .017, col); q.torno(x + .42, e + s, .0, [[.03, .0, '#111'], [.03, .1, '#111']], 10); } q.tubo([x + .05, e, .62], [x + .05, e + w, .62], .017, col); q.tubo([x + .25, e, .32], [x + .25, e + w, .32], .017, col); }
  q.caja([-a, 4.7, 0], [-a + .55, 6.6, .86], '#2a3033', { techo: '#8b9190' }); q.caja([-a + .1, 5.0, .86], [-a + .42, 5.35, 1.12], HUESO); q.caja([-a + .1, 5.6, .86], [-a + .40, 5.9, 1.02], '#1d3f8c');
  // suelo, a la altura del terreno
  const s = new Pieza(([x, e, h]) => { const p = B.punto(B.centro + x, e); return [p[0], c.altura(p[0], p[1]) + .012 + h, -p[1]]; }), U = [B.ux, 0, -B.uy], N = [B.nx, 0, -B.ny]; s.pano([-A, 0, 0], [A, 0, 0], [A, F, 0], [-A, F, 0], [0, 0, 1], '#fff', { nu: 12, nv: 24, reg: [-1, -1, 1026, 1026] });
  const g = new THREE.Group(); g.add(q.malla(new THREE.MeshBasicMaterial({ map: atlas(c, aniso, lugar, socios), vertexColors: true })), s.malla(materialSuelo(suelo(2 * A, F, aniso), [ox, z0, -oy], U, N, a))); g.matrixAutoUpdate = false; return g;
}
