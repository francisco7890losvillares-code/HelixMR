/** Monta el circuito en la escena: suelos, relieve, edificios, protecciones, señales y vegetación. */
import * as THREE from 'three';
import { geometria, lienzoTextura, textura } from './nucleo.js';
import { materialAsfalto, materialBoxes, materialPiano, materialSuelo } from './suelos.js';
import { mallaPista, mallaTerreno, mallaRelieve } from '../pista/malla.js';
import { Obra, Placas } from './obra.js';
import { garaje, ALTO } from './garaje.js';
import { ruido } from '../pista/circuito.js';

const dentro = (pol, x, y) => { let r = false; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) { const a = pol[i], b = pol[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
const azar = (s) => () => (s = (s * 48271) % 2147483647) / 2147483647;
const R = { garaje: [0, 0, 256, 216], garaje2: [256, 0, 256, 216], ventana: [512, 0, 256, 164], ruedas: [768, 0, 256, 108], ruedas2: [768, 112, 256, 108], cartel: [0, 224, 1024, 128], p300: [0, 552, 96, 120], p200: [100, 552, 96, 120], p150: [200, 552, 96, 120], p100: [300, 552, 96, 120], p50: [400, 552, 96, 120], muro: [512, 552, 256, 64], guarda: [768, 552, 256, 64], cristal: [512, 168, 256, 52], cuadros: [512, 620, 256, 64] };
const ANUNCIOS = [['#0c0c0d', '#7bd12e', 'TANDAS'], ['#f2efe6', '#a3271c', 'NEUMÁTICOS LEVANTE'], ['#1d3f8c', '#f4f2ea', 'ACEITES TABERNAS'], ['#e8b321', '#1b1a17', 'CAFÉ DEL DESIERTO'], ['#f2efe6', '#14532d', 'TALLERES CABO DE GATA'], ['#8f1d1d', '#f7e9c8', 'HOSTAL LAS SALINAS']];
ANUNCIOS.forEach((a, i) => { R['a' + i] = [(i % 2) * 512, 360 + (i >> 1) * 64, 512, 60]; });

function pintaAtlas(g, W, H) {
  g.fillStyle = '#8d8a82'; g.fillRect(0, 0, W, H);
  const rnd = azar(5), caja = (r, c) => { g.fillStyle = c; g.fillRect(...r); }, texto = (r, t, c, f, dy = 0) => { g.fillStyle = c; g.font = f; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, r[0] + r[2] / 2, r[1] + r[3] / 2 + dy, r[2] - 16); };
  for (const [r, abierto] of [[R.garaje, 0], [R.garaje2, 1]]) { caja(r, '#d9d6ce'); g.fillStyle = '#1f4e9e'; g.fillRect(r[0], r[1] + 8, 256, 14); g.fillStyle = abierto ? '#17181a' : '#a9abab'; g.fillRect(r[0] + 18, r[1] + 38, 220, 178); if (abierto) { g.fillStyle = '#3a3c40'; g.fillRect(r[0] + 18, r[1] + 38, 220, 22); g.fillStyle = '#4a4238'; g.fillRect(r[0] + 40, r[1] + 150, 60, 66); g.fillStyle = '#7d1f1f'; g.fillRect(r[0] + 150, r[1] + 140, 46, 76); g.fillStyle = '#202225'; g.fillRect(r[0] + 18, r[1] + 205, 220, 11); } else for (let y = 44; y < 214; y += 9) { g.fillStyle = 'rgba(40,42,46,.35)'; g.fillRect(r[0] + 18, r[1] + y, 220, 2); } g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(r[0] + 18, r[1] + 38, 220, 6); }
  { const r = R.ventana; caja(r, '#dcd9d1'); const gr = g.createLinearGradient(0, r[1] + 26, 0, r[1] + 130); gr.addColorStop(0, '#5b7890'); gr.addColorStop(1, '#22303c'); g.fillStyle = gr; g.fillRect(r[0] + 6, r[1] + 26, 244, 104); g.fillStyle = '#eceae4'; for (const x of [2, 84, 168, 250]) g.fillRect(r[0] + x, r[1] + 22, 5, 112); g.fillRect(r[0], r[1] + 22, 256, 5); g.fillStyle = '#c4c0b6'; g.fillRect(r[0], r[1] + 130, 256, 6); }
  { const r = R.cristal; const gr = g.createLinearGradient(0, r[1], 0, r[1] + 52); gr.addColorStop(0, '#7896ab'); gr.addColorStop(1, '#2a3946'); g.fillStyle = gr; g.fillRect(...r); g.fillStyle = '#e4e2dc'; for (let x = 0; x < 256; x += 42) g.fillRect(r[0] + x, r[1], 4, 52); }
  for (const [r, cols] of [[R.ruedas, ['#c9c6bd', '#b3231b']], [R.ruedas2, ['#c9c6bd', '#1f4e9e']]]) { caja(r, '#0b0b0c'); for (let x = 0; x < 4; x++) for (let y = 0; y < 3; y++) { const X = r[0] + x * 64, Y = r[1] + y * 36, pint = y === 0; const gr = g.createLinearGradient(X, 0, X + 64, 0); const base = pint ? cols[(x >> 1) & 1] : '#2a2a2b'; gr.addColorStop(0, '#050505'); gr.addColorStop(.18, base); gr.addColorStop(.5, base); gr.addColorStop(.85, pint ? base : '#1a1a1b'); gr.addColorStop(1, '#050505'); g.fillStyle = gr; g.beginPath(); g.roundRect(X + 1, Y + 1, 62, 34, 12); g.fill(); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(X + 2, Y + 16, 60, 2); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(X + 4, Y + 30, 56, 5); if (rnd() < .4) { g.fillStyle = 'rgba(150,120,80,.18)'; g.fillRect(X, Y, 64, 36); } } }
  caja(R.cartel, '#14408a'); g.fillStyle = '#f0b31c'; g.fillRect(0, R.cartel[1] + 112, 1024, 16); texto(R.cartel, 'CIRCUITO DE ALMERÍA', '#ffffff', '800 84px "Arial Narrow", Arial, sans-serif', -4);
  ANUNCIOS.forEach(([f, c, t], i) => { const r = R['a' + i]; caja(r, f); g.fillStyle = c; g.fillRect(r[0], r[1] + 54, r[2], 6); texto(r, t, c, `${i % 2 ? 700 : 900} 40px Arial, sans-serif`, -2); });
  for (const k of ['300', '200', '150', '100', '50']) { const r = R['p' + k]; caja(r, '#f4f3ee'); g.strokeStyle = '#111'; g.lineWidth = 5; g.strokeRect(r[0] + 4, r[1] + 4, 88, 112); texto(r, k, '#111', '900 52px "Arial Narrow", Arial, sans-serif', 2); }
  { const r = R.muro; caja(r, '#bdb8ac'); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '60,50,40' : '235,230,220'},${.05 + rnd() * .07})`; g.fillRect(r[0] + rnd() * 250, r[1] + rnd() * 58, 2 + rnd() * 20, 1 + rnd() * 6); } g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(r[0], r[1], 2, 64); g.fillStyle = '#e9e6de'; g.fillRect(r[0], r[1], 256, 8); }
  { const r = R.guarda; const gr = g.createLinearGradient(0, r[1], 0, r[1] + 64); [[0, '#c3c7c9'], [.18, '#8d9295'], [.34, '#dfe3e4'], [.5, '#6d7174'], [.66, '#d3d7d8'], [.84, '#84888b'], [1, '#b7bbbd']].forEach(a => gr.addColorStop(...a)); g.fillStyle = gr; g.fillRect(...r); }
  { const r = R.cuadros; for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) & 1 ? '#141414' : '#e9e7e1'; g.fillRect(r[0] + x * 16, r[1] + y * 16, 16, 16); } }
}

export async function crearEscenario(escena, c, img, cal) {
  const an = cal.aniso, S = (d, o) => textura(d, { aniso: an, ...o });
  const [asfalto, asfaltoN, tierra, tierraN, grava, gravaN, cerca, lejos, plantas] = await Promise.all([S(img.asfalto), S(img.asfaltoN), S(img.tierra), S(img.tierraN), S(img.grava), S(img.gravaN), S(img.cerca, { repetir: false }), S(img.lejos, { repetir: false }), S(img.plantas, { srgb: true, repetir: false, alfa: true })]);
  for (const t of [asfalto, tierra, grava, cerca, lejos]) t.colorSpace = THREE.SRGBColorSpace;
  const T = { asfalto, asfaltoN, tierra, tierraN, grava, gravaN, cerca, lejos, mapa: mapaSuperficies(c), ruido: texturaRuido(), tomas: cal.sombras > 1 ? 3 : 1 };
  const grupo = new THREE.Group(); escena.add(grupo); const fijo = (m, da = true, recibe = true) => { m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = recibe; if (da) { m.layers.enable(1); m.castShadow = true; } grupo.add(m); return m; };

  // --- suelos
  const P = mallaPista(c), TE = mallaTerreno(c), mA = materialAsfalto(T, c.datos.ancho), mK = materialPiano(T), mS = materialSuelo(T, c, true), mL = materialSuelo(T, c, false);
  for (const m of P.asfalto) fijo(new THREE.Mesh(geometria(m), mA), false); for (const m of P.borde) fijo(new THREE.Mesh(geometria(m), mS), false);
  for (const m of P.piano) if (m.idx.length) fijo(new THREE.Mesh(geometria(m), mK), false);
  fijo(new THREE.Mesh(geometria(TE.malla), mS), false); fijo(new THREE.Mesh(geometria(mallaRelieve(c, 0, TE.hueco)), mL), false);
  { const L = c.relieve[1], h = 2 * L.mitad / (L.n - 1), k = Math.floor((L.mitad - c.relieve[0].mitad) / h) + 1; fijo(new THREE.Mesh(geometria(mallaRelieve(c, 1, [k + 1, L.n - k - 2, k + 1, L.n - k - 2])), mL), false, false); }

  // --- obra civil
  const atlas = lienzoTextura(1024, 688, pintaAtlas, { aniso: an }), O = new Obra(), Q = new Placas(1024, 688), V = new Placas(256, 64);
  obras(c, O, Q, V);
  fijo(O.malla()); fijo(Q.malla(new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.7, side: THREE.DoubleSide }))); fijo(Q.dos.malla(new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.7 })));
  // alambre fino y con muchos puntos por malla: de lejos se funde en un velo y no hace dibujos
  const reja = lienzoTextura(1024, 256, (g) => { g.fillStyle = 'rgba(150,155,158,.01)'; g.fillRect(0, 0, 1024, 256); g.strokeStyle = 'rgba(196,202,204,.75)'; g.lineWidth = 1.3; for (let i = -256; i < 1024; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.moveTo(i + 256, 0); g.lineTo(i, 256); g.stroke(); } g.fillStyle = 'rgba(150,155,158,1)'; g.fillRect(0, 0, 1024, 9); g.fillRect(0, 0, 11, 256); }, { aniso: an });
  const vj = fijo(V.malla(new THREE.MeshStandardMaterial({ map: reja, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: .6, metalness: .3 })), false); vj.renderOrder = 3;

  // --- calle de boxes y marcas pintadas
  const mB = materialBoxes(T); fijo(new THREE.Mesh(geometria(calleBoxes(c)), mB), false); if (c.box) fijo(new THREE.Mesh(geometria(acera(c)), mB), false);
  fijo(marcas(c, atlas), false); if (c.box) grupo.add(garaje(c, { aniso: an }));

  if (cal.plantas > 0) vegetacion(c, plantas, fijo, cal.plantas, TE.altura);
  return { grupo, T, altura: TE.altura, obstaculos: c.datos.edificios.filter(b => Math.hypot(b[0][0] - 400, b[0][1]) < 900) };
}

/** Ruido suave que se repite sin costuras, en dos campos independientes: manchas de polvo y de desgaste. Media .5 y desviación .16. */
function texturaRuido(N = 256) {
  const rnd = azar(917), D = new Uint8Array(N * N * 2);
  for (let c = 0; c < 2; c++) {
    const F = new Float32Array(N * N); for (let n = 8, a = 1; n < N; n *= 2, a *= .55) { const G = Float32Array.from({ length: n * n }, () => rnd() * 2 - 1), S = Float32Array.from({ length: N }, (_, x) => { const t = x * n / N % 1; return t * t * (3 - 2 * t); }); for (let y = 0; y < N; y++) { const j = (y * n / N | 0) * n, k = (j + n) % (n * n), sy = S[y]; for (let x = 0; x < N; x++) { const i = x * n / N | 0, q = (i + 1) % n, sx = S[x], u = G[j + i] + (G[j + q] - G[j + i]) * sx, v = G[k + i] + (G[k + q] - G[k + i]) * sx; F[y * N + x] += a * (u + (v - u) * sy); } } }
    let m = 0, d = 0; for (const f of F) m += f / F.length; for (const f of F) d += (f - m) ** 2 / F.length; d = Math.sqrt(d); for (let i = 0; i < F.length; i++) D[i * 2 + c] = Math.max(0, Math.min(255, 127.5 + (F[i] - m) / d * .16 * 255));
  }
  const t = new THREE.DataTexture(D, N, N, THREE.RGFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

/** Mapa de superficies: rojo = pavimento, verde = caminos de tierra. */
function mapaSuperficies(c) {
  const x0 = Math.min(...c.x) - 300, y0 = Math.min(...c.y) - 300, ancho = Math.max(...c.x) + 300 - x0, alto = Math.max(...c.y) + 300 - y0, W = 2048, H = Math.round(W * alto / ancho);
  const t = lienzoTextura(W, H, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; g.lineJoin = g.lineCap = 'round'; const e = W / ancho, X = (p) => (p[0] - x0) * e, Y = (p) => H - (p[1] - y0) * e;
    const traza = (p) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(X(q), Y(q)) : g.moveTo(X(q), Y(q))); };
    for (const v of c.datos.vias) { const prin = /primary|secondary|trunk|tertiary/.test(v.t), serv = /service|unclassified/.test(v.t); g.strokeStyle = prin || (serv && v.p.length > 2) ? '#f00' : '#0c0'; g.lineWidth = (prin ? 8.5 : serv ? 5.5 : v.t === 'path' ? 2.4 : 4.2) * e; traza(v.p); g.stroke(); }
    g.fillStyle = '#f00'; for (const p of [...c.datos.pavimento ?? [], ...c.box ? [[[-1, -2.6], [c.box.L + 1, -2.6], [c.box.L + 1, .6], [-1, .6]].map(q => c.box.punto(...q))] : []]) { traza(p); g.closePath(); g.fill(); }
    g.strokeStyle = '#d00'; g.lineWidth = 10.5 * e; for (const s of c.datos.otras_pistas) { traza(s); g.stroke(); }
    g.strokeStyle = '#f00'; g.lineWidth = 9 * e; traza(c.pit); g.stroke();
  }, { srgb: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return { t, x0, y0, ancho, alto };
}

const seccion = (c, s, d) => { const fi = c.indice(s), p = c.punto(fi, d), i = fi | 0; return { x: p[0], y: p[1], z: p[2], r: Math.atan2(c.ty[i], c.tx[i]) }; };

function obras(c, O, Q, V) {
  const D = c.datos, w = D.ancho / 2, alt = (x, y) => c.altura(x, y), rnd = azar(77), E = D.edificios;
  // Edificio de boxes: planta baja con garajes a la calle de boxes, planta alta retranqueada y torre
  { const a = [177.9, -223.8], b = [93.4, -135.7], a2 = [165.5, -234.6], b2 = [85.3, -142.9], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, r = Math.atan2(uy, ux), z = Math.max(alt(...a), alt(...b)) + 0.12, nx = -uy, ny = ux, F = 16, P = (t, f) => [a[0] + ux * t + nx * f, a[1] + uy * t + ny * f], C = (t, f) => P(t, f);
    const cen = C(L / 2, F / 2); O.caja(cen[0], cen[1], z - 1.2, L, F, 5.4, r, '#d2cfc6', '#a8a498'); const c2 = C(L / 2, F / 2 + 1.6); O.caja(c2[0], c2[1], z + 4.2, L - 4, F - 3.6, 3.3, r, '#dedbd3', '#8f8c84'); const c3 = C(L / 2, F / 2 + .6); O.caja(c3[0], c3[1], z + 7.5, L - 2, F - .8, .35, r, '#eceae4', '#b9b5ab');
    // puertas a la calle de boxes: cada una a la altura del suelo que tiene delante. sin = la que queda abierta
    const puertas = (a, b, alt0, modulo, regs, sin = -1) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / modulo)), S = (i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]; for (let i = 0; i < n; i++) { if (i === sin) continue; const p = S(i), q = S(i + 1), h = Math.min(alt(...p), alt(...q)) - .02; Q.placa(p, q, h, h, alt0, regs[i % regs.length]); } };
    puertas(P(L, -.03), P(0, -.03), 4.15, 5.1, [R.garaje, R.garaje, R.garaje2, R.garaje, R.garaje2]); Q.serie(P(L - 2, 3.35), P(2, 3.35), z + 4.25, 3.2, 5, R.ventana); Q.serie(P(2, F + .03), P(L - 2, F + .03), z, 4.1, 5, R.garaje); Q.serie(P(2, F - .15), P(L - 2, F - .15), z + 4.25, 3.2, 5, R.ventana);
    for (let t = 0; t <= L; t += 2.5) { const p = P(t, .12); O.caja(p[0], p[1], z + 4.2, .05, .05, 1.05, r, '#e8e6e0'); } for (const h of [.55, 1.02]) { const p = P(L / 2, .12); O.caja(p[0], p[1], z + 4.2 + h, L, .05, .05, r, '#e8e6e0'); }
    const k = P(L * .60, -.35), m = P(L * .60 - 13, -.35); Q.placa(P(L * .60 + 11, -.10), P(L * .60 - 11, -.10), z + 7.55, z + 7.55, 2.3, R.cartel, true);
    const tq = P(L - 7, 6.5); O.caja(tq[0], tq[1], z + 4, 9, 8.5, 6.6, r, '#d6d3ca'); O.caja(tq[0], tq[1], z + 13.4, 10.4, 9.8, .4, r, '#eceae4', '#b5b1a7'); { const h = z + 10.6, e = 4.4, f = 4.15, T = (u, v) => [tq[0] + ux * u + nx * v, tq[1] + uy * u + ny * v]; O.caja(tq[0], tq[1], h, 8.6, 8.1, 2.8, r, '#2c3a46'); Q.placa(T(e, -f), T(-e, -f), h, h, 2.8, R.cristal); Q.placa(T(-e, f), T(e, f), h, h, 2.8, R.cristal); Q.placa(T(-e, -f), T(-e, f), h, h, 2.8, R.cristal); Q.placa(T(e, f), T(e, -f), h, h, 2.8, R.cristal); }
    // anexo: la última puerta abierta es la nuestra
    const B = c.box, an = [[87.9, -140.3], [51.4, -99.2], [60.7, -90.8], [96.6, -131.4]], f0 = [60.75, -90.75], f1 = [96.65, -131.35], n = Math.round(Math.hypot(f1[0] - f0[0], f1[1] - f0[1]) / 5); O.prisma(B ? B.hueco(an) : an, z - 1.2, z + 3.9, '#cfccc3', '#a29e93'); puertas(f0, f1, 3.85, 5, [R.garaje, R.garaje2, R.garaje], B ? Math.floor((1 - B.centro / B.L) * n) : -1);
    if (B) {
      const w = B.t1 - B.t0, g = alt(...B.punto(B.centro, 0)), rr = Math.atan2(B.uy, B.ux), m = B.punto(B.centro, B.fondo / 2); O.caja(m[0], m[1], g + ALTO, w + .02, B.fondo, z + 3.9 - g - ALTO, rr, '#cfccc3', '#a29e93');
      for (const [t, l, h0, h1] of [[B.t0 - .10, .20, -.3, ALTO + .16], [B.t1 + .10, .20, -.3, ALTO + .16], [B.centro, w + .02, ALTO, ALTO + .16]]) { const p = B.punto(t, -.05); O.caja(p[0], p[1], g + h0, l, .16, h1 - h0, rr, '#23282a'); }
      Q.placa(B.punto(B.centro - 2.1, -.10), B.punto(B.centro + 2.1, -.10), g + ALTO + .24, g + ALTO + .24, .52, R.a0);
    } }
  // Naves y edificios del entorno con su planta real
  const alto = { 1: 5.2, 2: 4.6, 3: 3.0, 5: 5.0, 8: 5.0, 9: 5.6, 10: 4.2, 11: 3.6, 12: 4.4, 13: 3.2 };
  E.forEach((b, i) => { if (i === 7 || Math.hypot(b[0][0] - 300, b[0][1] + 200) > 1300) return; const z = Math.min(...b.map(p => alt(...p))), Z = Math.max(...b.map(p => alt(...p))); O.prisma(b, z - .5, Z + (alto[i] ?? 4), ['#d8d2c4', '#cfc8b8', '#e2ddd2'][i % 3], i === 9 ? '#8b9189' : '#a8553c'); b.forEach((p, k) => { const q = b[(k + 1) % b.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 7) return; const ar = b.reduce((s, a, j) => s + a[0] * b[(j + 1) % b.length][1] - b[(j + 1) % b.length][0] * a[1], 0) > 0, A = ar ? p : q, B = ar ? q : p, ox = (B[1] - A[1]) / L * .05, oy = -(B[0] - A[0]) / L * .05; Q.serie([A[0] + ox, A[1] + oy], [B[0] + ox, B[1] + oy], Z + .3, (alto[i] ?? 4) - .9, 5, i === 9 ? R.garaje : R.ventana); }); });

  // Muro de boxes con publicidad y reja, y pórtico de salida
  { let k = 0; for (let s = c.L - 96; s < c.L + 118; s += 6, k++) { const a = seccion(c, s, w + 1.05), b = seccion(c, s + 6, w + 1.05); O.caja((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2 - .3, 6.02, .28, 1.35, a.r, '#c4bfb3', '#e6e3da'); const ox = Math.sin(a.r) * .16, oy = -Math.cos(a.r) * .16; Q.placa([a.x + ox, a.y + oy], [b.x + ox, b.y + oy], a.z + .06, b.z + .06, .86, k % 3 === 1 ? R.muro : R['a' + ((k * 5) % 6)]); Q.placa([b.x - ox, b.y - oy], [a.x - ox, a.y - oy], b.z + .06, a.z + .06, .9, R.muro); V.placa([a.x, a.y], [b.x, b.y], a.z + 1.05, b.z + 1.05, 1.6, [0, 0, 256, 64]); O.caja(a.x, a.y, a.z + 1, .07, .07, 1.7, a.r, '#9aa0a3'); } }
  { const a = seccion(c, 2, w + 1.05), b = seccion(c, 2, -w - 3.2), dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy), r = Math.atan2(dy, dx), z = Math.max(a.z, b.z) + 5.4; for (const p of [a, b]) { O.caja(p.x, p.y, p.z - .4, .42, .42, 7.4, a.r, '#30343a'); O.caja(p.x, p.y, p.z - .4, 1.1, 1.1, .75, a.r, '#b9b4a8'); } O.caja((a.x + b.x) / 2, (a.y + b.y) / 2, z, L, .5, 1.5, r, '#23272d'); const n = .27, nx = Math.sin(r) * n, ny = -Math.cos(r) * n, m = (t, g) => [a.x + dx * t + nx * g, a.y + dy * t + ny * g];
    Q.placa(m(.92, -1), m(.08, -1), z + .1, z + .1, 1.3, R.cartel); Q.placa(m(.08, 1), m(.92, 1), z + .1, z + .1, 1.3, R.cartel); O.caja(a.x + dx * .5, a.y + dy * .5, z - .55, 2.6, .35, .5, r, '#101214'); }

  // Protecciones de ruedas al final de la grava, con guardarraíl detrás
  for (let l = 0; l < 2; l++) { const sg = l ? -1 : 1; let k = 0, pa = null; for (let i = 0; i <= c.n; i++) { const q = i % c.n, v = c.valla[l][q]; if (!v) { pa = null; continue; } const p = c.punto(q, sg * (w + v)); p[2] = alt(p[0], p[1]); if (!pa) { pa = p; continue; } if (Math.hypot(p[0] - pa[0], p[1] - pa[1]) < 2.35 && i % 2) continue; const [A, B] = l ? [p, pa] : [pa, p], a = [A[0], A[1]], b = [B[0], B[1]]; const [f, g] = l ? [a, b] : [a, b]; const reg = (k++ % 16) < 8 ? R.ruedas : R.ruedas2; Q.placa(g, f, B[2] - .06, A[2] - .06, 1.05, reg); const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ox = -(b[1] - a[1]) / L * .62, oy = (b[0] - a[0]) / L * .62, r = Math.atan2(b[1] - a[1], b[0] - a[0]); O.caja((a[0] + b[0] + ox) / 2, (a[1] + b[1] + oy) / 2, Math.min(A[2], B[2]) - .1, L + .05, .6, 1.04 + Math.abs(A[2] - B[2]) / 2, r, '#141415', '#3a3a3a'); Q.placa([a[0] + ox * 1.9, a[1] + oy * 1.9], [b[0] + ox * 1.9, b[1] + oy * 1.9], A[2] + .55, B[2] + .55, .62, R.guarda, true); if (k % 2) O.caja(a[0] + ox * 2, a[1] + oy * 2, A[2] - .2, .12, .12, 1.4, r, '#8c9193'); pa = p; } }
  // Vallas publicitarias a la derecha de la recta de meta y en la recta trasera
  for (const [s0, s1, d, paso] of [[-60, 190, -w - 11, 13], [2960, 3560, w + 12.5, 42]]) for (let s = s0, k = 2; s < s1; s += paso, k++) { const a = seccion(c, s, d), b = seccion(c, s + 8, d), za = alt(a.x, a.y), zb = alt(b.x, b.y), g = R['a' + (k * 7 % 6)]; if (d < 0) Q.placa([a.x, a.y], [b.x, b.y], za + .25, zb + .25, .95, g, true); else Q.placa([b.x, b.y], [a.x, a.y], zb + .25, za + .25, .95, g, true); for (const p of [a, b]) O.caja(p.x, p.y, alt(p.x, p.y) - .2, .09, .09, 1.3, a.r, '#6d7174'); }
  // Carteles de distancia antes de las frenadas fuertes, en el exterior de la curva
  for (const t of c.curvas) { const kmh = t.radio < 95 ? 1 : 0; if (!kmh || ![1, 3, 6, 9, 12, 15, 16].includes(t.num)) continue; const larga = [1, 15].includes(t.num), sg = t.lado > 0 ? -1 : 1; for (const m of larga ? [300, 200, 100] : [100, 50]) { const s = t.ini + 12 - m, a = seccion(c, s, sg * (w + 3.4)), z = alt(a.x, a.y), nx = Math.cos(a.r + Math.PI / 2) * .42, ny = Math.sin(a.r + Math.PI / 2) * .42; Q.placa([a.x + nx, a.y + ny], [a.x - nx, a.y - ny], z + .45, z + .45, 1.06, R['p' + m]); O.caja(a.x + Math.cos(a.r) * .04, a.y + Math.sin(a.r) * .04, z + .42, .03, .86, 1.12, a.r, '#85888a'); for (const e of [-.8, .8]) O.caja(a.x + nx * e, a.y + ny * e, z - .2, .06, .06, .8, a.r, '#8c9193'); } }
  // Puestos de comisarios
  for (const t of c.curvas) { const l = t.lado > 0 ? 1 : 0, i = c.indice(t.ini + (t.fin - t.ini) * .3) | 0, f = Math.min(c.libre[l][i] - w - 2, (c.valla[l][i] || c.borde[l][i]) + 4.5); if (f < 9) continue; const p = c.punto(i, (l ? -1 : 1) * (w + f)), z = alt(p[0], p[1]), r = Math.atan2(c.ty[i], c.tx[i]); O.caja(p[0], p[1], z - .1, 1.8, 1.5, 2.2, r, '#e9e6de', '#d9632a'); O.caja(p[0], p[1], z + 2.1, 2.3, 2.0, .12, r, '#d9632a'); O.cilindro(p[0] + 1.6, p[1] + 1.0, z, .03, 3.4, '#cfd3d4', 5); }
  // Paddock: camiones, furgonetas, coches y carpas
  { const cols = ['#e9e7e1', '#dcdad3', '#b9bcbd', '#2b2f36', '#8f1f1b', '#1f3f7a', '#e9e7e1', '#4b5157'], r0 = Math.atan2(-91.7 + 0, 80.2); const pol = c.datos.pavimento[0];
    for (let v = 0; v < 5; v++) for (let u = 0; u < 13; u++) { const x = 62 + u * 11 * Math.cos(r0) - (v * 17 + 27) * Math.sin(-r0) * 1 - (v * 17) * .42 - 8, y = -118 + u * 11 * Math.sin(r0) - (v * 17 + 27) * .62; if (!dentro(pol, x, y) || !dentro(pol, x + 5, y + 5) || !dentro(pol, x - 5, y - 5) || rnd() < .24) continue; const z = alt(x, y), t = rnd(), r = r0 + Math.PI / 2 + (rnd() - .5) * .12, col = cols[rnd() * 8 | 0], cx = Math.cos(r), sx = Math.sin(r);
      if (t < .22) { O.caja(x, y, z + .75, 9.5, 2.5, 2.9, r, col, '#d8d5cd'); O.caja(x + cx * 6, y + sx * 6, z + .5, 2.2, 2.4, 2.4, r, col); O.caja(x, y, z + .15, 11, 2.0, .6, r, '#17181a'); } else if (t < .62) { O.caja(x, y, z + .38, 5.4, 1.95, 1.75, r, col); O.caja(x + cx * 2.35, y + sx * 2.35, z + 1.25, .9, 1.82, .72, r, '#1b232b'); for (const [a, b] of [[1.7, .9], [1.7, -.9], [-1.7, .9], [-1.7, -.9]]) O.caja(x + cx * a - sx * b, y + sx * a + cx * b, z, .66, .22, .66, r, '#111213'); } else if (t < .8) { O.caja(x, y, z + .32, 4.2, 1.75, .62, r, col); O.caja(x - cx * .25, y - sx * .25, z + .94, 2.2, 1.5, .5, r, '#1b232b', col); for (const [a, b] of [[1.3, .8], [1.3, -.8], [-1.3, .8], [-1.3, -.8]]) O.caja(x + cx * a - sx * b, y + sx * a + cx * b, z, .62, .2, .62, r, '#111213'); } else { const k = ['#e8e6e0', '#1f4e9e', '#8f1f1b', '#2b2f36'][rnd() * 4 | 0]; O.carpa(x, y, z + 2.2, 6, 6, 1.15, r, k); O.caja(x, y, z + 1.95, 6, 6, .27, r, k); for (const [a, b] of [[2.9, 2.9], [2.9, -2.9], [-2.9, 2.9], [-2.9, -2.9]]) O.caja(x + cx * a - sx * b, y + sx * a + cx * b, z, .07, .07, 2, r, '#c9cdce'); O.caja(x, y, z, 2, .8, .85, r, '#5a5f64'); } }
    for (const p of [[60, -150], [100, -200], [20, -190], [70, -250], [120, -262]]) { const z = alt(...p); O.cilindro(p[0], p[1], z, .11, 9, '#a5aaac', 6, .06); O.caja(p[0], p[1], z + 8.9, 1.6, .3, .12, 1, '#d8d6cf'); } }
}

/** Carril de boxes: cinta de asfalto con líneas laterales. */
function calleBoxes(c) {
  // tramos de 2 m como mucho, para poder parar justo al borde de la pista: dentro de ella no se pinta nada
  const p = [], w = c.datos.ancho / 2 + .02, o = {}; c.pit.forEach((q, i) => { if (i) { const a = c.pit[i - 1], n = Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) / 2); for (let k = 1; k < n; k++) p.push([a[0] + (q[0] - a[0]) * k / n, a[1] + (q[1] - a[1]) * k / n]); } p.push(q); });
  const pisa = (x, y) => { c.proyectar(x, y, o, c.cercano(x, y, 60)); return Math.abs(o.d) < w; };
  const m = { pos: [], nor: [], uv: [], color: [], idx: [] }, W = c.anchoPit, cols = [[-W, 1], [-W + .14, 1], [-W + .16, 0], [0, 0], [W - .16, 0], [W - .14, 1], [W, 1]]; let s = 0;
  p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L; if (i) s += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]);
    cols.forEach(([d, l]) => { const x = q[0] + nx * d, y = q[1] + ny * d; m.pos.push(x, c.altura(x, y) + .025, -y); m.nor.push(0, 1, 0); m.uv.push(s / 2, d / 2); m.color.push(...(l ? [9, 9, 8.5] : [2.5, 2.45, 2.3])); }); if (i) for (let j = 0; j + 1 < cols.length; j++) { const u = (i - 1) * cols.length + j, v = u + cols.length, P = m.pos; if (pisa((P[u * 3] + P[v * 3 + 3]) / 2, -(P[u * 3 + 2] + P[v * 3 + 5]) / 2)) continue; m.idx.push(u, v, u + 1, u + 1, v, v + 1); } });
  return { pos: new Float32Array(m.pos), nor: new Float32Array(m.nor), idx: new Uint32Array(m.idx), attrs: { uv: { t: 2, v: new Float32Array(m.uv) }, color: { t: 3, v: new Float32Array(m.color) } } };
}

/** Acera de hormigón entre las puertas y el carril, con el sitio del box pintado. */
function acera(c) {
  const B = c.box, m = { pos: [], nor: [], uv: [], color: [], idx: [] }, blanco = [9, 9, 8.5], gris = [4.7, 4.6, 4.3], T = [-1.5]; for (let t = 0; t < B.L; t += 2) T.push(t); T.push(B.L + 1.2);
  const tira = (ts, es, col, z) => { const k0 = m.pos.length / 3, n = es.length; ts.forEach((t, i) => { es.forEach((e, j) => { const p = B.punto(t, e); m.pos.push(p[0], c.altura(p[0], p[1]) + z, -p[1]); m.nor.push(0, 1, 0); m.uv.push(t / 2, e / 2); m.color.push(...col); if (i && j) { const u = k0 + (i - 1) * n + j - 1, v = u + n; m.idx.push(u, v, u + 1, u + 1, v, v + 1); } }); }); };
  tira(T, [-1.95, -.9, .02], gris, .018); for (const t of [B.t0 - .12, B.t1]) tira([t, t + .12], [-1.7, -.9, 0], blanco, .024);
  return { pos: new Float32Array(m.pos), nor: new Float32Array(m.nor), idx: new Uint32Array(m.idx), attrs: { uv: { t: 2, v: new Float32Array(m.uv) }, color: { t: 3, v: new Float32Array(m.color) } } };
}

/** Línea de meta y casillas de la parrilla. */
function marcas(c, atlas) {
  const Q = new Placas(1024, 688), w = c.datos.ancho / 2, plano = (s, d, ls, ld, reg) => { const k = Q.p.length / 3; for (const [a, b, u, v] of [[0, 0, 0, 0], [0, ld, 1, 0], [ls, ld, 1, 1], [ls, 0, 0, 1]]) { const p = c.punto(c.indice(s + a), d + b); Q.p.push(p[0], p[2] + .012, -p[1]); Q.n.push(0, 1, 0); Q.t.push((reg[0] + 2 + u * (reg[2] - 4)) / 1024, 1 - (reg[1] + 2 + (1 - v) * (reg[3] - 4)) / 688); } Q.i.push(k, k + 2, k + 1, k, k + 3, k + 2); };
  const blanco = [R.p300[0] + 10, R.p300[1] + 8, 60, 12]; plano(0, -w + .25, .9, 2 * w - .5, [R.cuadros[0], R.cuadros[1], 256, 32]);
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const s = c.L - 12 - f * 9 - k * 1.6, d = 3.9 - k * 2.5; plano(s, d - 1.0, .12, 1.7, blanco); for (const e of [-1.0, .58]) plano(s - .75, d + e, .8, .12, blanco); }
  return Q.malla(new THREE.MeshStandardMaterial({ map: atlas, roughness: .75, color: 0xc8c6c0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }));
}

function vegetacion(c, atlas, fijo, cant, altM) {
  const rnd = azar(4242), w = c.datos.ancho / 2, o = {}, E = c.datos.edificios, vias = c.datos.vias.filter(v => v.p.some(p => p[0] > -400 && p[0] < 1600 && p[1] > -900 && p[1] < 700));
  const cercaVia = (x, y, r) => vias.some(v => { for (let i = 0; i + 1 < v.p.length; i++) { const a = v.p[i], b = v.p[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); if ((x - a[0] - t * dx) ** 2 + (y - a[1] - t * dy) ** 2 < r * r) return true; } return false; });
  const libre = (x, y, m) => { const k = c.cercano(x, y, 70); if (k >= 0) { c.proyectar(x, y, o, k); const l = o.d >= 0 ? 0 : 1, f = Math.abs(o.d) - w; if (f < Math.max(m, c.v(c.g1[l], o) + 1.6)) return false; const v = c.v(c.valla[l], o); if (v && Math.abs(f - v) < 1.6) return false; } if (c.datos.pavimento.some(p => dentro(p, x, y)) || c.enBoxes(x, y) || E.some(p => Math.hypot(p[0][0] - x, p[0][1] - y) < 140 && (dentro(p, x, y) || p.some(q => Math.hypot(q[0] - x, q[1] - y) < 3)))) return false; if (x > 40 && x < 215 && y > -250 && y < -70 && -(x - 118) * .75 - (y + 146) * .66 > -9 && -(x - 118) * .75 - (y + 146) * .66 < 48) return false; return true; };
  const tipos = [[], [], [], [], [], []], pon = (t, x, y, h, a, tinte) => tipos[t].push([x, y, altM(x, y) - .04 * h, h, a, rnd() * 3.1416, tinte]);
  // Matas: densas en las manchas que marca el ruido y ralas en las zonas pisadas
  for (let i = 0; i < 15000 * cant; i++) { const cer = rnd() < .62; let x, y; if (cer) { const p = c.punto(rnd() * c.n, (rnd() < .5 ? -1 : 1) * (w + 4 + rnd() ** 1.5 * 62)); x = p[0]; y = p[1]; } else { x = -350 + rnd() * 1850; y = -760 + rnd() * 1300; } if (ruido(x / 26, y / 26) + .5 * ruido(x / 9, y / 9) < -.05 || !libre(x, y, 4.5) || cercaVia(x, y, 3)) continue; const e = rnd(); if (e < .70) pon(0, x, y, .35 + .55 * rnd() ** 2, 1.35, .8 + .4 * rnd()); else pon(1, x, y, .6 + 1.3 * rnd() ** 2, 1.15, .8 + .4 * rnd()); }
  // Olivares al este (en hileras) y árboles en la carretera, el paddock y las casas
  const oliv = [[[842, -80], [1390, -90], [1385, 372], [842, 372]], [[850, -290], [1080, -262], [1345, -210], [1345, -100], [842, -88]]];
  for (const p of oliv) for (let x = 835; x < 1400; x += 7.4) for (let y = -300; y < 380; y += 6.6) { if (!dentro(p, x, y) || rnd() < .10) continue; const X = x + rnd() * 1.2, Y = y + rnd() * 1.2; if (libre(X, Y, 16)) pon(2, X, Y, 2.9 + rnd() * 1.1, 1.15, .82 + .35 * rnd()); }
  const N = c.datos.vias.filter(v => /primary|secondary|trunk/.test(v.t)); for (const v of N) for (let i = 0; i + 1 < v.p.length; i++) { const a = v.p[i], b = v.p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0; t < L; t += 13 + rnd() * 16) for (const s of [-1, 1]) { if (rnd() < .45) continue; const x = a[0] + (b[0] - a[0]) * t / L - (b[1] - a[1]) / L * s * 8.5, y = a[1] + (b[1] - a[1]) * t / L + (b[0] - a[0]) / L * s * 8.5; if (x < -700 || x > 1700 || !libre(x, y, 14)) continue; const e = rnd(); pon(e < .5 ? 4 : 3, x, y, e < .5 ? 8 + rnd() * 6 : 6 + rnd() * 3, .95, .8 + .35 * rnd()); } }
  for (const b of E) if (Math.abs(b[0][0] - 300) < 900 && Math.abs(b[0][1] + 200) < 700) for (let k = 0; k < 9; k++) { const q = b[rnd() * b.length | 0], x = q[0] + (rnd() - .5) * 34, y = q[1] + (rnd() - .5) * 34; if (!libre(x, y, 16) || cercaVia(x, y, 4)) continue; const e = rnd(); if (e < .35) pon(5, x, y, 5 + rnd() * 4, .55, .9 + .2 * rnd()); else if (e < .75) pon(3, x, y, 5 + rnd() * 4, .95, .85 + .3 * rnd()); else pon(2, x, y, 3 + rnd() * 1.4, 1.1, .85 + .3 * rnd()); }
  const mat = new THREE.MeshStandardMaterial({ map: atlas, alphaTest: .42, side: THREE.DoubleSide, roughness: .95, envMapIntensity: .9 }); mat.alphaToCoverage = true;
  // las hojas reciben la luz del cielo por las dos caras: sin esto, el envés quedaría casi negro
  mat.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ), nonPerturbedNormal = normal;'); }; mat.customProgramCacheKey = () => 'matas';
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  tipos.forEach((L, t) => {
    const g = new THREE.BufferGeometry(), u0 = (t % 3) / 3, v0 = t < 3 ? .5 : 0, P = [], U = [], NN = [], I = [], n = 2; for (let k = 0; k < n; k++) { const a = k * Math.PI / n, cx = Math.cos(a) / 2, cz = Math.sin(a) / 2; P.push(-cx, 0, -cz, cx, 0, cz, cx, 1, cz, -cx, 1, -cz); U.push(u0 + .003, v0 + .003, u0 + .330, v0 + .003, u0 + .330, v0 + .497, u0 + .003, v0 + .497); for (const [e, y] of [[-1, .5], [1, .5], [1, 1.3], [-1, 1.3]]) { const x = cx * 1.4 * e, z = cz * 1.4 * e, h = Math.hypot(x, y, z); NN.push(x / h, y / h, z / h); } I.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    // por losetas de 260 m para descartar lo que no se ve
    const G = new Map(); for (const a of L) { const k = Math.floor(a[0] / 260) + ',' + Math.floor(a[1] / 260); if (!G.has(k)) G.set(k, []); G.get(k).push(a); }
    for (const A of G.values()) { const m = new THREE.InstancedMesh(g, mat, A.length); A.forEach((a, i) => { M.compose(new THREE.Vector3(a[0], a[2], -a[1]), q.setFromAxisAngle(up, a[5]), new THREE.Vector3(a[3] * a[4], a[3], a[3] * a[4])); m.setMatrixAt(i, M); m.setColorAt(i, col.setRGB(a[6], a[6], a[6] * .96)); }); m.computeBoundingSphere(); fijo(m, t > 0); if (t < 2) m.userData.matas = A.length; }
  });
}
