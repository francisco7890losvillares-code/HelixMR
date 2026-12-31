/** Monta el circuito en la escena: suelos, relieve, edificios, protecciones, señales y vegetación. */
import * as THREE from 'three';
import { geometria, lienzoTextura, textura } from './nucleo.js';
import { materialAsfalto, materialBoxes, materialPiano, materialSuelo } from './suelos.js';
import { mallaPista, mallaTerreno, mallaRelieve } from '../pista/malla.js';
import { Obra, Placas } from './obra.js';
import { garaje } from './garaje.js';
import { ANCHO, ALTO, R, pintaAtlas } from './atlas.js';
import { vegetacion } from './vegetacion.js';
import { azar } from './paisajes/piezas.js';
import { CIRCUITOS } from '../circuitos/catalogo.js';
import almeria from './paisajes/almeria.js';
import alcarras from './paisajes/alcarras.js';

export const PAISAJES = { almeria, alcarras };
let comunes = null;                                       // texturas que comparten todos los circuitos

/** id: circuito del catálogo; img: { asfalto, …, plantas } y las dos fotos de satélite de este circuito, cerca y lejos. */
export async function crearEscenario(escena, id, c, img, cal) {
  const an = cal.aniso, F = PAISAJES[id], C = CIRCUITOS[id], S = (d, o) => textura(d, { aniso: an, ...o });
  if (!comunes) { const [asfalto, asfaltoN, tierra, tierraN, grava, gravaN, plantas] = await Promise.all([S(img.asfalto), S(img.asfaltoN), S(img.tierra), S(img.tierraN), S(img.grava), S(img.gravaN), S(img.plantas, { srgb: true, repetir: false, alfa: true })]); for (const t of [asfalto, tierra, grava]) t.colorSpace = THREE.SRGBColorSpace; comunes = { asfalto, asfaltoN, tierra, tierraN, grava, gravaN, plantas, ruido: texturaRuido() }; }
  const [cerca, lejos] = await Promise.all([S(img.cerca, { repetir: false }), S(img.lejos, { repetir: false })]); for (const t of [cerca, lejos]) t.colorSpace = THREE.SRGBColorSpace;
  const { plantas, ...suyas } = comunes, T = { ...suyas, cerca, lejos, mapa: mapaSuperficies(c), tomas: cal.sombras > 1 ? 3 : 1 };
  const grupo = new THREE.Group(); escena.add(grupo); const fijo = (m, da = true, recibe = true) => { m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = recibe; if (da) { m.layers.enable(1); m.castShadow = true; } grupo.add(m); return m; };

  // --- suelos
  const P = mallaPista(c), TE = mallaTerreno(c), mA = materialAsfalto(T, c.datos.ancho), mK = materialPiano(T), mS = materialSuelo(T, c, true), mL = materialSuelo(T, c, false);
  for (const m of P.asfalto) fijo(new THREE.Mesh(geometria(m), mA), false); for (const m of P.borde) fijo(new THREE.Mesh(geometria(m), mS), false);
  for (const m of P.piano) if (m.idx.length) fijo(new THREE.Mesh(geometria(m), mK), false);
  fijo(new THREE.Mesh(geometria(TE.malla), mS), false); fijo(new THREE.Mesh(geometria(mallaRelieve(c, 0, TE.hueco)), mL), false);
  { const L = c.relieve[1], h = 2 * L.mitad / (L.n - 1), k = Math.floor((L.mitad - c.relieve[0].mitad) / h) + 1; fijo(new THREE.Mesh(geometria(mallaRelieve(c, 1, [k + 1, L.n - k - 2, k + 1, L.n - k - 2])), mL), false, false); }

  // --- obra civil
  const atlas = lienzoTextura(ANCHO, ALTO, (g, W, H) => pintaAtlas(g, W, H, { rotulo: C.rotulo, ...F }), { aniso: an }), O = new Obra(), Q = new Placas(ANCHO, ALTO), V = new Placas(256, 64);
  F.obras({ c, D: c.datos, w: c.datos.ancho / 2, alt: (x, y) => c.altura(x, y), rnd: azar(77), O, Q, V, R });
  fijo(O.malla()); fijo(Q.malla(new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.7, side: THREE.DoubleSide }))); if (Q.dos) fijo(Q.dos.malla(new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.7 })));
  // alambre fino y con muchos puntos por malla: de lejos se funde en un velo y no hace dibujos
  const reja = lienzoTextura(1024, 256, (g) => { g.fillStyle = 'rgba(150,155,158,.01)'; g.fillRect(0, 0, 1024, 256); g.strokeStyle = 'rgba(196,202,204,.75)'; g.lineWidth = 1.3; for (let i = -256; i < 1024; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.moveTo(i + 256, 0); g.lineTo(i, 256); g.stroke(); } g.fillStyle = 'rgba(150,155,158,1)'; g.fillRect(0, 0, 1024, 9); g.fillRect(0, 0, 11, 256); }, { aniso: an });
  const vj = fijo(V.malla(new THREE.MeshStandardMaterial({ map: reja, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: .6, metalness: .3 })), false); vj.renderOrder = 3;

  // --- calle de boxes y marcas pintadas
  const mB = materialBoxes(T); fijo(new THREE.Mesh(geometria(calleBoxes(c)), mB), false); if (c.box) fijo(new THREE.Mesh(geometria(acera(c)), mB), false); if (F.pintado) fijo(new THREE.Mesh(geometria(franjas(c, F.pintado)), mB), false);
  fijo(marcas(c, atlas), false); if (c.box) grupo.add(garaje(c, { aniso: an, lugar: C, socios: [[F.anuncios[1][2], F.anuncios[1][1]], [F.anuncios[2][2], F.anuncios[2][0]]] }));

  if (cal.plantas > 0) vegetacion(c, plantas, fijo, cal.plantas, TE.altura, F.plantas);
  const [ox, oy, radio] = F.cerca;
  return { grupo, T, altura: TE.altura, obstaculos: c.datos.edificios.filter(b => Math.hypot(b[0][0] - ox, b[0][1] - oy) < radio), sol: F.sol, retira: () => retira(grupo, [cerca, lejos, T.mapa.t]) };
}

/** Quita un circuito de la escena y suelta su memoria gráfica, menos las texturas que usan todos. mas: las que sólo conocen los programas del suelo. */
function retira(grupo, mas) {
  grupo.removeFromParent(); const guarda = new Set(Object.values(comunes)), suelta = (t) => { if (t?.isTexture && !guarda.has(t)) t.dispose(); };
  grupo.traverse(q => { q.geometry?.dispose(); q.isInstancedMesh && q.dispose(); for (const m of [q.material ?? []].flat()) { for (const k in m) suelta(m[k]); m.dispose(); } }); mas.forEach(suelta);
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
    g.strokeStyle = '#f00'; g.lineWidth = (2 * c.anchoPit + .6) * e; traza(c.pit); g.stroke();
    // asfalto entre el muro de boxes y las puertas, y escapatorias asfaltadas
    const w = c.datos.ancho / 2, B = c.datos.boxes, cinta = (L) => { if (L.length < 2) return; g.beginPath(); L.forEach((q, i) => (i ? g.lineTo(X(q[0]), Y(q[0])) : g.moveTo(X(q[0]), Y(q[0])))); for (const q of L.reverse()) g.lineTo(X(q[1]), Y(q[1])); g.closePath(); g.fill(); };
    if (B.explanada) { const E = B.explanada, L = []; for (let s = E[0][0]; s <= E[E.length - 1][0]; s += 2) L.push([c.punto(c.indice(s), B.lado * (w + .2)), c.punto(c.indice(s), B.lado * (w + c.box.ancho(s)))]); cinta(L); }
    if (c.escape) for (let l = 0; l < 2; l++) { let L = []; for (let i = 0; i <= c.n; i++) { const q = i % c.n, a = c.escape[l][q], d = l ? -1 : 1; if (a > .3 && i < c.n) L.push([c.punto(q, d * (w - .2)), c.punto(q, d * (w + a))]); else { cinta(L); L = []; } } }
  }, { srgb: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return { t, x0, y0, ancho, alto };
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

/** Zonas pintadas junto a la calle de boxes: [[desde s, hasta s, d de un lado, d del otro, [r, g, b]], …]. */
function franjas(c, L) {
  const m = { pos: [], nor: [], uv: [], color: [], idx: [] };
  for (const [s0, s1, d0, d1, col] of L) { const n = Math.ceil((s1 - s0) / 2), nd = Math.max(1, Math.ceil(Math.abs(d1 - d0) / 1.5)), k0 = m.pos.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= nd; j++) { const s = s0 + (s1 - s0) * i / n, d = d0 + (d1 - d0) * j / nd, p = c.punto(c.indice(s), d); m.pos.push(p[0], c.altura(p[0], p[1]) + .02, -p[1]); m.nor.push(0, 1, 0); m.uv.push(s / 2, d / 2); m.color.push(...col); if (i && j) { const u = k0 + (i - 1) * (nd + 1) + j - 1, v = u + nd + 1, q = d1 > d0 ? [u, v, u + 1, u + 1, v, v + 1] : [u, u + 1, v, u + 1, v + 1, v]; m.idx.push(...q); } } }
  return { pos: new Float32Array(m.pos), nor: new Float32Array(m.nor), idx: new Uint32Array(m.idx), attrs: { uv: { t: 2, v: new Float32Array(m.uv) }, color: { t: 3, v: new Float32Array(m.color) } } };
}

/** Línea de meta y casillas de la parrilla. */
function marcas(c, atlas) {
  const Q = new Placas(ANCHO, ALTO), w = c.datos.ancho / 2, plano = (s, d, ls, ld, reg) => { const k = Q.p.length / 3; for (const [a, b, u, v] of [[0, 0, 0, 0], [0, ld, 1, 0], [ls, ld, 1, 1], [ls, 0, 0, 1]]) { const p = c.punto(c.indice(s + a), d + b); Q.p.push(p[0], p[2] + .012, -p[1]); Q.n.push(0, 1, 0); Q.t.push((reg[0] + 2 + u * (reg[2] - 4)) / ANCHO, 1 - (reg[1] + 2 + (1 - v) * (reg[3] - 4)) / ALTO); } Q.i.push(k, k + 2, k + 1, k, k + 3, k + 2); };
  const blanco = [R.p300[0] + 10, R.p300[1] + 8, 60, 12]; plano(0, -w + .25, .9, 2 * w - .5, [R.cuadros[0], R.cuadros[1], 256, 32]);
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const s = c.L - 12 - f * 9 - k * 1.6, d = 3.9 - k * 2.5; plano(s, d - 1.0, .12, 1.7, blanco); for (const e of [-1.0, .58]) plano(s - .75, d + e, .8, .12, blanco); }
  return Q.malla(new THREE.MeshStandardMaterial({ map: atlas, roughness: .75, color: 0xc8c6c0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }));
}
