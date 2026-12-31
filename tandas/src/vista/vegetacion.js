/**
 * Plantas: matas, hileras de frutales u olivos, y árboles junto a carreteras y casas. Cada una son dos planos cruzados con su dibujo.
 * Tipos del dibujo: 0 mata baja, 1 arbusto, 2 olivo o frutal, 3 pino, 4 chopo o eucalipto, 5 ciprés.
 */
import * as THREE from 'three';
import { ruido } from '../pista/circuito.js';
import { azar, dentro } from './paisajes/piezas.js';

/** F: la parte «plantas» del paisaje. altM: altura de la malla dibujada, para que nada flote. */
export function vegetacion(c, atlas, fijo, cant, altM, F) {
  const rnd = azar(4242), w = c.datos.ancho / 2, o = {}, E = c.datos.edificios, [a0, a1, b0, b1] = F.vias, vias = c.datos.vias.filter(v => v.p.some(p => p[0] > a0 && p[0] < a1 && p[1] > b0 && p[1] < b1));
  const cercaVia = (x, y, r) => vias.some(v => { for (let i = 0; i + 1 < v.p.length; i++) { const a = v.p[i], b = v.p[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); if ((x - a[0] - t * dx) ** 2 + (y - a[1] - t * dy) ** 2 < r * r) return true; } return false; });
  const libre = (x, y, m) => { const k = c.cercano(x, y, 70); if (k >= 0) { c.proyectar(x, y, o, k); const l = o.d >= 0 ? 0 : 1, f = Math.abs(o.d) - w; if (f < Math.max(m, c.v(c.g1[l], o) + 1.6)) return false; const v = c.v(c.valla[l], o); if (v && Math.abs(f - v) < 1.6) return false; } if (c.datos.pavimento.some(p => dentro(p, x, y)) || c.enBoxes(x, y) || E.some(p => Math.hypot(p[0][0] - x, p[0][1] - y) < 140 && (dentro(p, x, y) || p.some(q => Math.hypot(q[0] - x, q[1] - y) < 3)))) return false; return !F.prohibido?.(x, y); };
  const tipos = [[], [], [], [], [], []], pon = (t, x, y, h, a, tinte) => tipos[t].push([x, y, altM(x, y) - .04 * h, h, a, rnd() * 3.1416, tinte]);
  // Matas: densas en las manchas que marca el ruido y ralas en las zonas pisadas
  { const { n, x: [mx, ax], y: [my, ay], junto } = F.matas; for (let i = 0; i < n * cant; i++) { const cer = rnd() < junto; let x, y; if (cer) { const p = c.punto(rnd() * c.n, (rnd() < .5 ? -1 : 1) * (w + 4 + rnd() ** 1.5 * 62)); x = p[0]; y = p[1]; } else { x = mx + rnd() * ax; y = my + rnd() * ay; } if (ruido(x / 26, y / 26) + .5 * ruido(x / 9, y / 9) < -.05 || !libre(x, y, 4.5) || cercaVia(x, y, 3)) continue; const e = rnd(); if (e < .70) pon(0, x, y, .35 + .55 * rnd() ** 2, 1.35, .8 + .4 * rnd()); else pon(1, x, y, .6 + 1.3 * rnd() ** 2, 1.15, .8 + .4 * rnd()); } }
  // Cultivos en hileras
  for (const { pol, x: [x0, x1, dx], y: [y0, y1, dy], falta, tipo, alto: [h0, h1], ancho, rumbo = 0 } of F.hileras ?? []) { const ca = Math.cos(rumbo), sa = Math.sin(rumbo); for (let u = x0; u < x1; u += dx) for (let v = y0; v < y1; v += dy) { const x = rumbo ? u * ca - v * sa : u, y = rumbo ? u * sa + v * ca : v; if (!dentro(pol, x, y) || rnd() < falta) continue; const X = x + rnd() * 1.2, Y = y + rnd() * 1.2; if (libre(X, Y, 16) && !(rumbo && cercaVia(X, Y, 5))) pon(tipo, X, Y, h0 + rnd() * h1, ancho, .82 + .35 * rnd()); } }
  // Árboles a los lados de las carreteras
  if (F.arbolado) { const { x: [x0, x1], que = /primary|secondary|trunk/, falta = .45, cada = 13 } = F.arbolado; for (const v of c.datos.vias.filter(v => que.test(v.t))) for (let i = 0; i + 1 < v.p.length; i++) { const a = v.p[i], b = v.p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0; t < L; t += cada + rnd() * 16) for (const s of [-1, 1]) { if (rnd() < falta) continue; const x = a[0] + (b[0] - a[0]) * t / L - (b[1] - a[1]) / L * s * 8.5, y = a[1] + (b[1] - a[1]) * t / L + (b[0] - a[0]) / L * s * 8.5; if (x < x0 || x > x1 || !libre(x, y, 14)) continue; const e = rnd(); pon(e < .5 ? 4 : 3, x, y, e < .5 ? 8 + rnd() * 6 : 6 + rnd() * 3, .95, .8 + .35 * rnd()); } } }
  // Jardines de las casas
  { const [x0, y0, ax, ay] = F.casas; for (const b of E) if (Math.abs(b[0][0] - x0) < ax && Math.abs(b[0][1] - y0) < ay) for (let k = 0; k < 9; k++) { const q = b[rnd() * b.length | 0], x = q[0] + (rnd() - .5) * 34, y = q[1] + (rnd() - .5) * 34; if (!libre(x, y, 16) || cercaVia(x, y, 4)) continue; const e = rnd(); if (e < .35) pon(5, x, y, 5 + rnd() * 4, .55, .9 + .2 * rnd()); else if (e < .75) pon(3, x, y, 5 + rnd() * 4, .95, .85 + .3 * rnd()); else pon(2, x, y, 3 + rnd() * 1.4, 1.1, .85 + .3 * rnd()); } }
  // Bosquetes: { pol, cada: metros cuadrados por planta, de: [[tipo, parte, alto mínimo, más hasta, ancho], …] }
  for (const { pol, cada, de } of F.bosque ?? []) { const X = pol.map(p => p[0]), Y = pol.map(p => p[1]), x0 = Math.min(...X), y0 = Math.min(...Y), ax = Math.max(...X) - x0, ay = Math.max(...Y) - y0; for (let k = 0; k < ax * ay / cada; k++) { const x = x0 + rnd() * ax, y = y0 + rnd() * ay; if (!dentro(pol, x, y) || ruido(x / 31 + 2.2, y / 31) < -.25 || !libre(x, y, 14) || cercaVia(x, y, 4)) continue; let e = rnd(); const t = de.find(q => (e -= q[1]) < 0) ?? de[0]; pon(t[0], x, y, t[2] + rnd() * t[3], t[4], .78 + .38 * rnd()); } }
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
