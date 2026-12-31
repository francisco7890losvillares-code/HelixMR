/**
 * Piezas con las que se montan los paisajes. Todas reciben el mismo juego de herramientas K:
 *   c circuito, D sus datos, w semiancho de la pista, alt(x, y) altura del suelo, rnd azar repetible,
 *   O volúmenes de color, Q placas con dibujo, V rejas, R regiones del dibujo (ver atlas.js).
 */
export const dentro = (pol, x, y) => { let r = false; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) { const a = pol[i], b = pol[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
export const azar = (s) => () => (s = (s * 48271) % 2147483647) / 2147483647;
/** Punto a s metros de la meta y d a la izquierda del eje, con el rumbo de la pista. */
export const seccion = (c, s, d) => { const fi = c.indice(s), p = c.punto(fi, d), i = fi | 0; return { x: p[0], y: p[1], z: p[2], r: Math.atan2(c.ty[i], c.tx[i]) }; };

/** Muro de boxes con publicidad y reja. */
export function muroBoxes({ c, w, O, Q, V, R, D }) {
  const { lado, muro: [s0, s1, sep] } = D.boxes, d = lado * (w + sep), n = lado * .16; let k = 0;
  for (let s = c.L + s0; s < c.L + s1; s += 6, k++) {
    const a = seccion(c, s, d), b = seccion(c, s + 6, d); O.caja((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2 - .3, 6.02, .28, 1.35, a.r, '#c4bfb3', '#e6e3da');
    const ox = Math.sin(a.r) * n, oy = -Math.cos(a.r) * n, [p, q] = lado > 0 ? [a, b] : [b, a]; Q.placa([p.x + ox, p.y + oy], [q.x + ox, q.y + oy], p.z + .06, q.z + .06, .86, k % 3 === 1 ? R.muro : R['a' + ((k * 5) % 6)]); Q.placa([q.x - ox, q.y - oy], [p.x - ox, p.y - oy], q.z + .06, p.z + .06, .9, R.muro);
    V.placa([a.x, a.y], [b.x, b.y], a.z + 1.05, b.z + 1.05, 1.6, [0, 0, 256, 64]); O.caja(a.x, a.y, a.z + 1, .07, .07, 1.7, a.r, '#9aa0a3');
  }
}

/** Pórtico de salida: dos apoyos y una viga con el nombre del circuito por las dos caras. */
export function portico({ c, O, Q, R, D }, { s = 2, alto = 5.4, viga = 1.5, color = '#23272d', m0 = .08 } = {}) {
  const I = [...D.boxes.portico].sort((a, b) => b - a).map(d => seccion(c, s, d)), [p0, p1] = I, dx = p1.x - p0.x, dy = p1.y - p0.y, L = Math.hypot(dx, dy), r = Math.atan2(dy, dx), z = Math.max(p0.z, p1.z) + alto;   // de izquierda a derecha
  for (const p of I) { O.caja(p.x, p.y, p.z - .4, .42, .42, alto + 2, p.r, '#30343a'); O.caja(p.x, p.y, p.z - .4, 1.1, 1.1, .75, p.r, '#b9b4a8'); } O.caja((p0.x + p1.x) / 2, (p0.y + p1.y) / 2, z, L, .5, viga, r, color); const n = .27, nx = Math.sin(r) * n, ny = -Math.cos(r) * n, m = (t, g) => [p0.x + dx * t + nx * g, p0.y + dy * t + ny * g];
  Q.placa(m(1 - m0, -1), m(m0, -1), z + .1, z + .1, viga - .2, R.cartel); Q.placa(m(m0, 1), m(1 - m0, 1), z + .1, z + .1, viga - .2, R.cartel); O.caja(p0.x + dx * .5, p0.y + dy * .5, z - .55, 2.6, .35, .5, r, '#101214');
}

/** Protecciones de ruedas al final de la grava, con guardarraíl detrás. */
export function ruedas({ c, w, O, Q, R, alt }) {
  for (let l = 0; l < 2; l++) {
    const sg = l ? -1 : 1; let k = 0, pa = null; for (let i = 0; i <= c.n; i++) {
      const q = i % c.n, v = c.valla[l][q]; if (!v) { pa = null; continue; } const p = c.punto(q, sg * (w + v)); p[2] = alt(p[0], p[1]); if (!pa) { pa = p; continue; } if (Math.hypot(p[0] - pa[0], p[1] - pa[1]) < 2.35 && i % 2) continue; const [A, B] = l ? [p, pa] : [pa, p], a = [A[0], A[1]], b = [B[0], B[1]], reg = (k++ % 16) < 8 ? R.ruedas : R.ruedas2; Q.placa(b, a, B[2] - .06, A[2] - .06, 1.05, reg);
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ox = -(b[1] - a[1]) / L * .62, oy = (b[0] - a[0]) / L * .62, r = Math.atan2(b[1] - a[1], b[0] - a[0]); O.caja((a[0] + b[0] + ox) / 2, (a[1] + b[1] + oy) / 2, Math.min(A[2], B[2]) - .1, L + .05, .6, 1.04 + Math.abs(A[2] - B[2]) / 2, r, '#141415', '#3a3a3a'); Q.placa([a[0] + ox * 1.9, a[1] + oy * 1.9], [b[0] + ox * 1.9, b[1] + oy * 1.9], A[2] + .55, B[2] + .55, .62, R.guarda, true); if (k % 2) O.caja(a[0] + ox * 2, a[1] + oy * 2, A[2] - .2, .12, .12, 1.4, r, '#8c9193'); pa = p;
    }
  }
}

/** Vallas publicitarias sueltas: [desde s, hasta s, separación del eje, cada cuántos metros]. */
export function anuncios({ c, O, Q, R, alt }, tramos) {
  for (const [s0, s1, d, paso] of tramos) for (let s = s0, k = 2; s < s1; s += paso, k++) { const a = seccion(c, s, d), b = seccion(c, s + 8, d), za = alt(a.x, a.y), zb = alt(b.x, b.y), g = R['a' + (k * 7 % 6)]; if (d < 0) Q.placa([a.x, a.y], [b.x, b.y], za + .25, zb + .25, .95, g, true); else Q.placa([b.x, b.y], [a.x, a.y], zb + .25, za + .25, .95, g, true); for (const p of [a, b]) O.caja(p.x, p.y, alt(p.x, p.y) - .2, .09, .09, 1.3, a.r, '#6d7174'); }
}

/** Carteles de distancia antes de las frenadas, en el exterior de la curva: { número de curva: [metros, …] }. */
export function distancias({ c, w, O, Q, R, alt }, curvas) {
  // si el muro va pegado a la pista, el cartel asoma por encima
  for (const t of c.curvas) for (const m of curvas[t.num] ?? []) { const sg = t.lado > 0 ? -1 : 1, s = t.ini + 12 - m, v = c.valla[t.lado > 0 ? 1 : 0][c.indice(s) | 0], tapa = v > 0 && v < 4.4 ? .95 : 0, a = seccion(c, s, sg * (w + (tapa ? v + .5 : 3.4))), z = alt(a.x, a.y) + tapa, nx = Math.cos(a.r + Math.PI / 2) * .42, ny = Math.sin(a.r + Math.PI / 2) * .42; Q.placa([a.x + nx, a.y + ny], [a.x - nx, a.y - ny], z + .45, z + .45, 1.06, R['p' + m]); O.caja(a.x + Math.cos(a.r) * .04, a.y + Math.sin(a.r) * .04, z + .42, .03, .86, 1.12, a.r, '#85888a'); for (const e of [-.8, .8]) O.caja(a.x + nx * e, a.y + ny * e, z - tapa - .2, .06, .06, .8 + tapa, a.r, '#8c9193'); }
}

/** Casetas de comisarios, una por curva, detrás de la protección. */
export function comisarios({ c, w, O, alt }) {
  for (const t of c.curvas) { const l = t.lado > 0 ? 1 : 0, i = c.indice(t.ini + (t.fin - t.ini) * .3) | 0, f = Math.min(c.libre[l][i] - w - 2, (c.valla[l][i] || c.borde[l][i]) + 4.5); if (f < 9) continue; const p = c.punto(i, (l ? -1 : 1) * (w + f)), z = alt(p[0], p[1]), r = Math.atan2(c.ty[i], c.tx[i]); O.caja(p[0], p[1], z - .1, 1.8, 1.5, 2.2, r, '#e9e6de', '#d9632a'); O.caja(p[0], p[1], z + 2.1, 2.3, 2.0, .12, r, '#d9632a'); O.cilindro(p[0] + 1.6, p[1] + 1.0, z, .03, 3.4, '#cfd3d4', 5); }
}

export const COLORES = ['#e9e7e1', '#dcdad3', '#b9bcbd', '#2b2f36', '#8f1f1b', '#1f3f7a', '#e9e7e1', '#4b5157'];
/** Camión, furgoneta, coche o carpa del paddock. t: de 0 a 1, qué es. */
export function vehiculo({ O, alt, rnd }, x, y, r, t, col) {
  const z = alt(x, y), cx = Math.cos(r), sx = Math.sin(r), en = (L, f) => { for (const [a, b] of L) f(x + cx * a - sx * b, y + sx * a + cx * b); };
  if (t < .22) { O.caja(x, y, z + .75, 9.5, 2.5, 2.9, r, col, '#d8d5cd'); O.caja(x + cx * 6, y + sx * 6, z + .5, 2.2, 2.4, 2.4, r, col); O.caja(x, y, z + .15, 11, 2.0, .6, r, '#17181a'); }
  else if (t < .62) { O.caja(x, y, z + .38, 5.4, 1.95, 1.75, r, col); O.caja(x + cx * 2.35, y + sx * 2.35, z + 1.25, .9, 1.82, .72, r, '#1b232b'); en([[1.7, .9], [1.7, -.9], [-1.7, .9], [-1.7, -.9]], (a, b) => O.caja(a, b, z, .66, .22, .66, r, '#111213')); }
  else if (t < .8) { O.caja(x, y, z + .32, 4.2, 1.75, .62, r, col); O.caja(x - cx * .25, y - sx * .25, z + .94, 2.2, 1.5, .5, r, '#1b232b', col); en([[1.3, .8], [1.3, -.8], [-1.3, .8], [-1.3, -.8]], (a, b) => O.caja(a, b, z, .62, .2, .62, r, '#111213')); }
  else { const k = ['#e8e6e0', '#1f4e9e', '#8f1f1b', '#2b2f36'][rnd() * 4 | 0]; O.carpa(x, y, z + 2.2, 6, 6, 1.15, r, k); O.caja(x, y, z + 1.95, 6, 6, .27, r, k); en([[2.9, 2.9], [2.9, -2.9], [-2.9, 2.9], [-2.9, -2.9]], (a, b) => O.caja(a, b, z, .07, .07, 2, r, '#c9cdce')); O.caja(x, y, z, 2, .8, .85, r, '#5a5f64'); }
}
/** Farolas del paddock. */
export function farolas({ O, alt }, L) { for (const p of L) { const z = alt(...p); O.cilindro(p[0], p[1], z, .11, 9, '#a5aaac', 6, .06); O.caja(p[0], p[1], z + 8.9, 1.6, .3, .12, 1, '#d8d6cf'); } }

/** Naves y casas del entorno, con su planta real. alto(i), pared(i), techo(i), ventana(i): según su número en datos.edificios; quita: los que se dibujan aparte. */
export function casas({ D, O, Q, alt }, { centro: [x0, y0], radio, quita = [], alto, pared, techo, ventana }) {
  D.edificios.forEach((b, i) => {
    if (quita.includes(i) || Math.hypot(b[0][0] - x0, b[0][1] - y0) > radio) return; const z = Math.min(...b.map(p => alt(...p))), Z = Math.max(...b.map(p => alt(...p))); O.prisma(b, z - .5, Z + alto(i), pared(i), techo(i));
    b.forEach((p, k) => { const q = b[(k + 1) % b.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 7) return; const ar = b.reduce((s, a, j) => s + a[0] * b[(j + 1) % b.length][1] - b[(j + 1) % b.length][0] * a[1], 0) > 0, A = ar ? p : q, B = ar ? q : p, ox = (B[1] - A[1]) / L * .05, oy = -(B[0] - A[0]) / L * .05; Q.serie([A[0] + ox, A[1] + oy], [B[0] + ox, B[1] + oy], Z + .3, alto(i) - .9, 5, ventana(i)); });
  });
}
/** Puertas de garaje de a → b, cada una a la altura del suelo que tiene delante. sin = la que queda abierta. */
export function puertas({ Q, alt }, a, b, alto, modulo, regs, sin = -1) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / modulo)), S = (i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]; for (let i = 0; i < n; i++) { if (i === sin) continue; const p = S(i), q = S(i + 1), h = Math.min(alt(...p), alt(...q)) - .02; Q.placa(p, q, h, h, alto, regs[i % regs.length]); } }

/**
 * Muro corrido que sigue los puntos P = [[x, y, z], …], sin escalones aunque el suelo suba. La cara buena es la que queda a la derecha
 * según se recorre. alto, grueso; reg(k): dibujo del paño k; dorso y canto: colores de lo demás.
 */
export function tapia({ O, Q }, P, { alto = 1.35, grueso = .3, bajo = .5, reg, dorso = '#a9a59b', canto = '#c9c5bb', tras } = {}) {
  const n = P.length; if (n < 2) return; const dir = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L * grueso, (b[0] - a[0]) / L * grueso]; }), T = P.map((p, i) => [p[0] + dir[i][0], p[1] + dir[i][1]]), lin = O.color, kd = lin(dorso), kc = lin(canto);
  for (let i = 0; i + 1 < n; i++) {
    const a = P[i], b = P[i + 1], c = T[i], d = T[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L; Q.placa(a, b, a[2] - .04, b[2] - .04, alto + .04, reg(i)); if (tras) Q.placa(d, c, b[2] - .04, a[2] - .04, alto + .04, tras(i));
    O.quad([a[0], a[1], a[2] + alto], [b[0], b[1], b[2] + alto], [d[0], d[1], b[2] + alto], [c[0], c[1], a[2] + alto], [0, 0, 1], kc); if (!tras) O.quad([d[0], d[1], b[2] - bajo], [c[0], c[1], a[2] - bajo], [c[0], c[1], a[2] + alto], [d[0], d[1], b[2] + alto], [-nx, -ny, 0], kd);
  }
  for (const [i, s] of [[0, -1], [n - 1, 1]]) { const a = P[i], c = T[i], L = grueso, k = lin(canto), e = [(c[1] - a[1]) / L * s, -(c[0] - a[0]) / L * s, 0]; O.quad([a[0], a[1], a[2] - bajo], [c[0], c[1], a[2] - bajo], [c[0], c[1], a[2] + alto], [a[0], a[1], a[2] + alto], e, k); }
}
/** Reja sobre los mismos puntos: paño de alambre y un poste cada tantos. */
export function reja({ O, V }, P, { desde = 1.3, alto = 1.6, poste = 1, color = '#9aa0a3' } = {}) { for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1]; V.placa(a, b, a[2] + desde, b[2] + desde, alto, [0, 0, 256, 64]); if (i % poste === 0) O.caja(a[0], a[1], a[2] + desde - .1, .07, .07, alto + .15, Math.atan2(b[1] - a[1], b[0] - a[0]), color); } }
