/**
 * Circuito: decodifica los datos generados por herramientas/circuito y ofrece
 *   - la geometría (eje, peralte, anchos, pianos, escapatorias, relieve), y
 *   - la consulta rápida `suelo(x, y, S)` que usa la física mil veces por segundo.
 *
 * Coordenadas: x = este, y = norte, z = altura sobre la cota del circuito.
 * A lo largo de la pista se usan (s, d): distancia recorrida y separación del eje (+ = izquierda).
 */
import { Box } from './box.js';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const TIPO = { ASFALTO: 0, PIANO: 1, TIERRA: 2, GRAVA: 3, ESCAPE: 4 };

function bytes(b64) {
  if (typeof Buffer !== 'undefined') { const b = Buffer.from(b64, 'base64'); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }
  const s = atob(b64), a = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  return a.buffer;
}

/** Ruido de valor periódico, con interpolación cúbica: relieve fino del asfalto y de la tierra. */
const NR = 128, RUIDO = new Float32Array(NR * NR);
{ let a = 1234567; for (let i = 0; i < NR * NR; i++) { a = (a * 1664525 + 1013904223) >>> 0; RUIDO[i] = a / 2147483648 - 1; } }
export function ruido(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const x0 = xi & 127, x1 = (xi + 1) & 127, y0 = (yi & 127) * NR, y1 = ((yi + 1) & 127) * NR;
  const a = RUIDO[y0 + x0], b = RUIDO[y0 + x1], c = RUIDO[y1 + x0], d = RUIDO[y1 + x1];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export class Circuito {
  constructor(datos) {
    this.datos = datos; this.nombre = datos.nombre; this.id = datos.id;
    const e = datos.eje, n = this.n = e.n;
    const f = (k, T, esc) => Float64Array.from(new T(bytes(e[k])), v => v * esc);
    this.x = f('x', Int32Array, 0.01); this.y = f('y', Int32Array, 0.01); this.z = f('z', Int32Array, 0.001);
    this.b = f('peralte', Int16Array, 1e-5); this.traz = f('trazada', Int16Array, 0.001);
    this.cota = datos.cota; this.centro = datos.centro;
    this._geometria();
    this.relieve = datos.relieve.map(r => ({ mitad: r.mitad, n: r.n, z: Float32Array.from(new Int16Array(bytes(r.z)), v => v * 0.1) }));
    this._indice();
    this._correccion(); this.encajes = [];
    this._escapatorias(); this._encajes();
    this._curvas();
    this.box = datos.garaje ? new Box(this) : null;
    this.suelo = this.suelo.bind(this);
  }

  _geometria() {
    const { n, x, y } = this, s = this.s = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; s[i + 1] = s[i] + Math.hypot(x[j] - x[i], y[j] - y[i]); }
    this.L = s[n];
    const tx = this.tx = new Float64Array(n), ty = this.ty = new Float64Array(n), k = this.k = new Float64Array(n);
    this.dzs = new Float64Array(n); this.dbs = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const a = (i + n - 1) % n, c = (i + 1) % n;
      const dx = x[c] - x[a], dy = y[c] - y[a], h = Math.hypot(dx, dy); tx[i] = dx / h; ty[i] = dy / h;
      this.dzs[i] = (this.z[c] - this.z[a]) / h; this.dbs[i] = (this.b[c] - this.b[a]) / h;
    }
    const kb = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const a = (i + n - 1) % n, c = (i + 1) % n;
      let da = Math.atan2(ty[c], tx[c]) - Math.atan2(ty[a], tx[a]); if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
      kb[i] = da / (s[c] - s[a] > 0 ? s[c] - s[a] : this.L / n * 2);
    }
    for (let i = 0; i < n; i++) { let v = 0, w = 0; for (let j = -3; j <= 3; j++) { const g = 4 - Math.abs(j); v += g * kb[(i + j + n) % n]; w += g; } k[i] = v / w; }
    this.w = new Float64Array(n).fill(this.datos.ancho / 2);     // semiancho del asfalto
  }

  /** Rejilla con los puntos del eje para localizar cualquier posición sin pista previa. */
  _indice() {
    const c = this.celda = 16, { x, y, n } = this;
    this.gx0 = Math.min(...x) - 90; this.gy0 = Math.min(...y) - 90;
    this.gnx = Math.ceil((Math.max(...x) + 90 - this.gx0) / c); this.gny = Math.ceil((Math.max(...y) + 90 - this.gy0) / c);
    const g = this.rejilla = Array.from({ length: this.gnx * this.gny }, () => []);
    for (let i = 0; i < n; i++) g[Math.floor((y[i] - this.gy0) / c) * this.gnx + Math.floor((x[i] - this.gx0) / c)].push(i);
  }

  /** Índice del punto del eje más cercano (búsqueda global, radio máximo rmax). -1 si no hay. */
  cercano(px, py, rmax = 80) {
    const c = this.celda, ix = Math.floor((px - this.gx0) / c), iy = Math.floor((py - this.gy0) / c), R = Math.ceil(rmax / c) + 1;
    let mejor = -1, md = rmax * rmax;
    for (let r = 0; r <= R; r++) {
      if (mejor >= 0 && (r - 1) * c > Math.sqrt(md)) break;
      for (let j = iy - r; j <= iy + r; j++) {
        if (j < 0 || j >= this.gny) continue;
        const borde = j === iy - r || j === iy + r;
        for (let i = ix - r; i <= ix + r; i += borde ? 1 : Math.max(1, 2 * r)) {
          if (i < 0 || i >= this.gnx) continue;
          for (const q of this.rejilla[j * this.gnx + i]) { const d = (this.x[q] - px) ** 2 + (this.y[q] - py) ** 2; if (d < md) { md = d; mejor = q; } }
        }
      }
    }
    return mejor;
  }

  /**
   * Proyecta (px, py) sobre el eje. o.i, o.t = tramo y fracción; o.d = separación; o.s = distancia.
   * Con `hint` (índice anterior) solo mira los tramos vecinos.
   */
  proyectar(px, py, o, hint = -1) {
    const { n, x, y, tx, ty } = this;
    let i = hint;
    if (i < 0 || i >= n) { i = this.cercano(px, py, 400); if (i < 0) i = 0; }
    let f0 = (px - x[i]) * tx[i] + (py - y[i]) * ty[i];
    for (let k = 0; k < 60; k++) {
      if (f0 < 0) { i = i ? i - 1 : n - 1; f0 = (px - x[i]) * tx[i] + (py - y[i]) * ty[i]; if (f0 >= 0) break; } else {
        const j = i + 1 < n ? i + 1 : 0, f1 = (px - x[j]) * tx[j] + (py - y[j]) * ty[j];
        if (f1 < 0) break;
        i = j; f0 = f1;
      }
    }
    const j = i + 1 < n ? i + 1 : 0, f1 = (px - x[j]) * tx[j] + (py - y[j]) * ty[j];
    const t = f0 - f1 > 1e-9 ? clamp(f0 / (f0 - f1), 0, 1) : 0;
    o.i = i; o.t = t; o.s = this.s[i] + t * (this.s[i + 1] - this.s[i]);
    let ux = tx[i] + t * (tx[j] - tx[i]), uy = ty[i] + t * (ty[j] - ty[i]); const h = 1 / Math.hypot(ux, uy); ux *= h; uy *= h;
    o.ux = ux; o.uy = uy;
    o.d = -(px - x[i] - t * (x[j] - x[i])) * uy + (py - y[i] - t * (y[j] - y[i])) * ux;
    return o;
  }

  /** Interpola un valor por muestra en la proyección o. */
  v(a, o) { const j = o.i + 1 < this.n ? o.i + 1 : 0; return a[o.i] + o.t * (a[j] - a[o.i]); }
  /** Altura del eje (Hermite: pendiente continua). Deja la pendiente en this._pz. */
  zEje(o) {
    const i = o.i, j = i + 1 < this.n ? i + 1 : 0, h = this.s[i + 1] - this.s[i], t = o.t, t2 = t * t, t3 = t2 * t;
    const a = this.z[i], b = this.z[j], ma = this.dzs[i] * h, mb = this.dzs[j] * h;
    this._pz = ((6 * t2 - 6 * t) * (a - b) + (3 * t2 - 4 * t + 1) * ma + (3 * t2 - 2 * t) * mb) / h;
    return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * ma + (3 * t2 - 2 * t3) * b + (t3 - t2) * mb;
  }
  /** Punto del mundo a partir de (índice real, d). */
  punto(fi, d, out = [0, 0, 0]) {
    const n = this.n; fi = ((fi % n) + n) % n; const i = fi | 0, t = fi - i, j = (i + 1) % n;
    const X = this.x[i] + t * (this.x[j] - this.x[i]), Y = this.y[i] + t * (this.y[j] - this.y[i]);
    const ux = this.tx[i] + t * (this.tx[j] - this.tx[i]), uy = this.ty[i] + t * (this.ty[j] - this.ty[i]), h = 1 / Math.hypot(ux, uy);
    out[0] = X - uy * h * d; out[1] = Y + ux * h * d;
    out[2] = this.zEje({ i, t }) + (this.b[i] + t * (this.b[j] - this.b[i])) * d;
    return out;
  }
  indice(s) { s = ((s % this.L) + this.L) % this.L; let i = Math.min(this.n - 1, Math.floor(s / this.L * this.n)); while (this.s[i] > s) i--; while (this.s[i + 1] <= s && i < this.n - 1) i++; return i + (s - this.s[i]) / (this.s[i + 1] - this.s[i]); }

  // ------------------------------------------------------------------ relieve
  mdt(px, py) {
    for (let k = 0; k < this.relieve.length; k++) {
      const r = this.relieve[k], u = (px - this.centro[0] + r.mitad) / (2 * r.mitad) * (r.n - 1), v = (py - this.centro[1] + r.mitad) / (2 * r.mitad) * (r.n - 1);
      if (k + 1 < this.relieve.length && (u < 1 || v < 1 || u > r.n - 2 || v > r.n - 2)) continue;
      const a = clamp(u, 0, r.n - 1.001), b = clamp(v, 0, r.n - 1.001), i = a | 0, j = b | 0, s = a - i, t = b - j, z = r.z, q = j * r.n + i;
      return (z[q] * (1 - s) + z[q + 1] * s) * (1 - t) + (z[q + r.n] * (1 - s) + z[q + r.n + 1] * s) * t;
    }
    return 0;
  }

  /** Campo suave que lleva el relieve de satélite (30 m) a la altura exacta de la pista. */
  _correccion() {
    const h = this.hc = 12, x0 = this.cx0 = this.gx0 - 60, y0 = this.cy0 = this.gy0 - 60;
    const nx = this.cnx = Math.ceil((this.gnx * this.celda + 120) / h) + 1, ny = this.cny = Math.ceil((this.gny * this.celda + 120) / h) + 1;
    const A = new Float32Array(nx * ny), W = new Float32Array(nx * ny), R = 5;
    for (let i = 0; i < this.n; i += 2) {
      const e = this.z[i] - this.mdt(this.x[i], this.y[i]), u = (this.x[i] - x0) / h, v = (this.y[i] - y0) / h, a = Math.round(u), b = Math.round(v);
      for (let q = b - R; q <= b + R; q++) for (let p = a - R; p <= a + R; p++) {
        if (p < 0 || q < 0 || p >= nx || q >= ny) continue;
        const g = Math.exp(-((p - u) ** 2 + (q - v) ** 2) / 4.2); A[q * nx + p] += g * e; W[q * nx + p] += g;
      }
    }
    for (let i = 0; i < A.length; i++) A[i] = W[i] > 1e-6 ? A[i] / W[i] * Math.min(1, W[i] * 1.2) : 0;
    this.corr = A;
  }
  _corr(px, py) {
    const u = (px - this.cx0) / this.hc, v = (py - this.cy0) / this.hc; if (u < 0 || v < 0 || u >= this.cnx - 1 || v >= this.cny - 1) return 0;
    const i = u | 0, j = v | 0, s = u - i, t = v - j, q = j * this.cnx + i, A = this.corr;
    return (A[q] * (1 - s) + A[q + 1] * s) * (1 - t) + (A[q + this.cnx] * (1 - s) + A[q + this.cnx + 1] * s) * t;
  }

  /** Terreno natural (sin pista encima) ya ajustado a la altura del circuito. */
  terreno(px, py) {
    let k = 1; for (const q of this.datos.llanos ?? []) k = Math.min(k, suave(q[2], q[3], Math.hypot(px - q[0], py - q[1])));
    return this.mdt(px, py) + this._corr(px, py) + k * (0.42 * ruido(px / 19, py / 19) + 0.9 * ruido(px / 53 + 5.5, py / 53) + 0.16 * ruido(px / 8.3, py / 8.3 + 3.3)) + this._encaje(px, py);
  }

  /**
   * Encajes: en el interior de una horquilla casi no hay sitio entre un tramo de pista y el otro, y el relieve de satélite no baja a ese
   * detalle. Ahí el terreno se amolda a los bordes de la pista; si no, quedaría un talud, o un escalón, en mitad de la escapatoria.
   */
  _encajes() {
    const { n } = this, w = this.datos.ancho / 2, h = 2, m = 16, P = []; this.encajes = [];
    for (let l = 0; l < 2; l++) for (let i = 0; i < n; i++) {
      const lib = this.libre[l][i], sg = l ? -1 : 1, bo = this.borde[l][i]; if (lib > 50) continue;
      for (const f of [bo * 0.5, bo, bo + this.trans[l][i] * 0.4]) { const d = sg * (w + f), x = this.x[i] - this.ty[i] * d, y = this.y[i] + this.tx[i] * d; P.push([x, y, (this.z[i] + this.b[i] * d - this.terreno(x, y)) * (1 - suave(30, 50, lib))]); }
    }
    while (P.length) { // por grupos, cada uno con su rejilla y sin pisar a los demás
      const g = [P.pop()]; for (let k = 0; k < g.length; k++) for (let j = P.length - 1; j >= 0; j--) if (Math.abs(P[j][0] - g[k][0]) < 2 * m + 4 && Math.abs(P[j][1] - g[k][1]) < 2 * m + 4) g.push(...P.splice(j, 1));
      const x0 = Math.min(...g.map(q => q[0])) - m, y0 = Math.min(...g.map(q => q[1])) - m, nx = Math.ceil((Math.max(...g.map(q => q[0])) + m - x0) / h) + 1, ny = Math.ceil((Math.max(...g.map(q => q[1])) + m - y0) / h) + 1, A = new Float32Array(nx * ny);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let a = 0, W = 0; for (const [x, y, e] of g) { const r = (x0 + i * h - x) ** 2 + (y0 + j * h - y) ** 2; if (r < 240) { const q = Math.exp(-r / 26); a += q * e; W += q; } } A[j * nx + i] = W > 1e-6 ? a / W * suave(0, 1.6, W) : 0; }
      this.encajes.push({ x0, y0, nx, ny, h, A });
    }
  }
  _encaje(px, py) {
    let z = 0; for (const { x0, y0, nx, ny, h, A } of this.encajes) { const u = (px - x0) / h, v = (py - y0) / h; if (u < 0 || v < 0 || u >= nx - 1 || v >= ny - 1) continue; const i = u | 0, j = v | 0, s = u - i, t = v - j, q = j * nx + i; z += (A[q] * (1 - s) + A[q + 1] * s) * (1 - t) + (A[q + nx] * (1 - s) + A[q + nx + 1] * s) * t; }
    return z;
  }

  // ------------------------------------------------------------------ bordes
  /**
   * Pianos, grava y límite exterior. Todo por muestra del eje y lado (0 = izquierda, 1 = derecha):
   * piano[l][i] anchura del piano; grava[l] = [inicio, fin] desde el borde; borde[l][i] = ancho de la franja llana.
   */
  _escapatorias() {
    const { n } = this, M = () => new Float64Array(n);
    this.piano = [M(), M()]; this.g0 = [M(), M()]; this.g1 = [M(), M()]; this.borde = [M(), M()]; this.libre = [M(), M()]; this.trans = [M(), M()]; this.valla = [M(), M()];
    // Espacio libre hasta otro tramo de pista, el muro de boxes o el centro de la curva
    for (let l = 0; l < 2; l++) for (let i = 0; i < n; i++) {
      if (i % 2) continue;
      const sg = l ? -1 : 1, nx = -this.ty[i] * sg, ny = this.tx[i] * sg; let lim = 60;
      for (let r = 8; r < 62; r += 3) { // eje medio: donde otro punto de la pista queda más cerca que el propio
        const X = this.x[i] + nx * r, Y = this.y[i] + ny * r, q = this.cercano(X, Y, r + 3);
        if (q >= 0 && Math.hypot(this.x[q] - X, this.y[q] - Y) < r - 0.35) { lim = r - 1.5; break; }
      }
      this.libre[l][i] = Math.max(8, lim); this.libre[l][(i + 1) % n] = this.libre[l][i];
    }
    for (let l = 0; l < 2; l++) { // sin saltos bruscos entre secciones vecinas (se cruzarían)
      const f = this.libre[l] = this._alisar(this.libre[l], 4, true), h = this.L / n * 0.75;
      for (let r = 0; r < 2; r++) { for (let i = 0; i < n; i++) f[(i + 1) % n] = Math.min(f[(i + 1) % n], f[i] + h); for (let i = n - 1; i >= 0; i--) f[i] = Math.min(f[i], f[(i + 1) % n] + h); }
    }
    if (this.datos.bordes) this._medidos(); else this._deducidos(); this._boxes();
  }

  /** Bordes medidos uno a uno (datos.bordes): cada tramo trae sus puntos [s, valores…] y entre ellos se reparte en línea recta. */
  _medidos() {
    const { n } = this, w = this.datos.ancho / 2, h = this.L / n, B = this.datos.bordes, F = (l, i) => { let k = 0; for (let j = -2; j <= 2; j++) k = Math.max(k, (l ? -1 : 1) * this.k[(i + j + n) % n]); return Math.min(this.libre[l][i], .92 / Math.max(k, .01)) - w; };   // hasta el otro tramo de pista o, por dentro de la curva, casi hasta su centro
    const pon = (P, f) => { let j = 0; for (let i = Math.ceil(P[0][0] / h - 1e-6); i * h <= P[P.length - 1][0] + 1e-6; i++) { while (j + 2 < P.length && P[j + 1][0] < i * h) j++; const a = P[j], b = P[j + 1], t = clamp((i * h - a[0]) / (b[0] - a[0] || 1), 0, 1); f(((i % n) + n) % n, a.map((v, k) => v + t * (b[k] - v)), Math.min(i * h - P[0][0], P[P.length - 1][0] - i * h)); } };
    this.escape = [new Float64Array(n), new Float64Array(n)];                 // asfalto de escape: anchura
    for (let l = 0; l < 2; l++) {
      for (const [a, b, an] of B.pianos[l]) pon([[a], [b]], (i, v, e) => { this.piano[l][i] = an * Math.min(1, .25 + e / 6); });
      for (const T of B.grava[l]) pon(T, (i, [, g0, g1], e) => { this.g0[l][i] = g0; this.g1[l][i] = g0 + (Math.min(g1, F(l, i) * .8) - g0) * Math.sqrt(Math.min(1, .06 + e / 16)); });
      for (const T of B.muros[l]) pon(T, (i, [, d]) => { this.valla[l][i] = Math.min(d, F(l, i) - .6); }); for (const T of B.escape[l]) pon(T, (i, [, d]) => { this.escape[l][i] = d; });
      const g = this._alisar(this.g1[l], 2), v = this._alisar(this.valla[l], 2);
      for (let i = 0; i < n; i++) { if (!this.g1[l][i]) this.g0[l][i] = 3; this.borde[l][i] = clamp(Math.max(9, this.g1[l][i] + 1, g[i] + 1, v[i] + 1.2), 1.5, Math.max(1.5, F(l, i) * .72)); }
      this.borde[l] = this._alisar(this.borde[l], 4, true); for (let i = 0; i < n; i++) this.trans[l][i] = clamp(F(l, i) * .95 - this.borde[l][i], 1, 26);
    }
  }

  /** Bordes deducidos: pianos donde la trazada toca el borde, y grava en el exterior de las curvas. */
  _deducidos() {
    const { n, traz } = this, M = () => new Float64Array(n);
    // Pianos: donde la trazada toca el borde (vértices y salidas; en éstas siguen hasta que la moto se despega del borde)
    const w = this.datos.ancho / 2;
    for (let l = 0; l < 2; l++) {
      const sg = l ? -1 : 1, m = M();
      for (let i = 0; i < n; i++) {
        let cerca = 0, giro = 0; for (let j = -10; j <= 10; j++) { const q = (i + j + n) % n; cerca = Math.max(cerca, sg * traz[q] - (w - 1.75)); giro = Math.max(giro, Math.abs(this.k[q])); }
        for (let j = -42; j < -10; j++) giro = Math.max(giro, -sg * this.k[(i + j + n) % n]);
        m[i] = cerca > 0 && giro > 0.0045 ? 1 : 0;
      }
      this._cerrar(m, 6, 7);
      const p = this._alisar(m, 3); for (let i = 0; i < n; i++) this.piano[l][i] = p[i] > 0.02 ? 0.15 + 0.95 * Math.min(1, p[i] * 1.25) : 0;
    }
    // Grava: exterior de cada curva, desde el final de la frenada hasta pasada la salida
    for (let l = 0; l < 2; l++) {
      const sg = l ? -1 : 1, a = M();
      for (let i = 0; i < n; i++) {
        let v = 0; for (let j = -34; j <= 22; j++) { const kk = -this.k[(i + j + n) % n] * sg; if (kk > 0.0035) v = Math.max(v, Math.min(1, kk / 0.012) * (1 - Math.max(0, Math.abs(j) - 14) / 24)); }
        a[i] = v;
      }
      const b = this._alisar(a, 8);
      for (let i = 0; i < n; i++) {
        const lib = this.libre[l][i] - w, fin = Math.min(lib * 0.56 - 1.5, 7 + 26 * b[i]);
        this.g0[l][i] = 4.2 + 0.8 * Math.sin(i * 0.11 + l * 2); this.g1[l][i] = b[i] > 0.12 && fin > 6.5 ? fin : 0;
      }
      // extremos en punta, para que no acabe de golpe
      const on = M(); for (let i = 0; i < n; i++) on[i] = this.g1[l][i] > 0 ? 1 : 0;
      const r = this._alisar(on, 9); for (let i = 0; i < n; i++) if (this.g1[l][i] > 0) { const t = clamp((r[i] - 0.5) * 2.4 + 0.06, 0, 1), g0 = this.g0[l][i]; this.g1[l][i] = g0 + (this.g1[l][i] - g0) * Math.sqrt(t); }
      for (let i = 0; i < n; i++) this.borde[l][i] = clamp(Math.max(9, this.g1[l][i] + 5), 1.5, Math.max(1.5, (this.libre[l][i] - w) * 0.56));
      this.borde[l] = this._alisar(this.borde[l], 5, true);
      for (let i = 0; i < n; i++) this.trans[l][i] = Math.min(Math.max(1, (this.libre[l][i] - w) * 0.92 - this.borde[l][i]), clamp((this.libre[l][i] - w) * 0.84 - this.borde[l][i], 3, 26));   // y acaba antes de llegar al otro tramo
      // Protecciones: al final de la grava, donde hay una escapatoria de verdad
      const v = M(); for (let i = 0; i < n; i++) v[i] = this.g1[l][i] > 13 && this.libre[l][i] - w > this.g1[l][i] + 6 ? 1 : 0;
      this._cerrar(v, 12, 14);
      const m = this._alisar(this.g1[l], 6); for (let i = 0; i < n; i++) this.valla[l][i] = v[i] ? Math.min(Math.max(m[i], 13) + 3, this.libre[l][i] - w - 2) : 0;
    }
  }

  _alisar(a, r, min = false) {
    const n = this.n, o = new Float64Array(n);
    for (let i = 0; i < n; i++) { let v = 0, m = 1e9; for (let j = -r; j <= r; j++) { const q = a[(i + j + n) % n]; v += q; if (q < m) m = q; } o[i] = v / (2 * r + 1); if (min) o[i] = Math.min(o[i], a[i]); }
    return o;
  }
  /** Une huecos cortos y borra tramos cortos de una máscara 0/1. */
  _cerrar(m, hueco, corto) {
    const n = this.n;
    for (const [v, len] of [[0, hueco], [1, corto]]) {
      for (let i = 0; i < n; i++) {
        if (m[i] !== v || m[(i + n - 1) % n] === v) continue;
        let c = 0; while (c < n && m[(i + c) % n] === v) c++;
        if (c < len) for (let j = 0; j < c; j++) m[(i + j) % n] = 1 - v;
      }
    }
  }

  /** Carril de boxes: polilínea suavizada con anchura propia. */
  _boxes() {
    const p = this.datos.pit; let q = p.map(a => a.slice());
    for (let k = 0; k < 3; k++) { const r = [q[0]]; for (let i = 0; i + 1 < q.length; i++) { const a = q[i], b = q[i + 1]; r.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } r.push(q[q.length - 1]); q = r; }
    // remuestreo cada 3 m
    const o = [q[0]]; let resto = 3;
    for (let i = 0; i + 1 < q.length; i++) { let a = q[i]; const b = q[i + 1]; let L = Math.hypot(b[0] - a[0], b[1] - a[1]); while (L >= resto && L > 0) { const t = resto / L; a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; o.push(a); L -= resto; resto = 3; } resto -= L; }
    this.pit = o; this.anchoPit = this.datos.boxes?.ancho ?? 4.2;
  }

  /** Lista de curvas (para el HUD, los carteles de frenada y los sectores). */
  _curvas() {
    const { n, k } = this, m = new Float64Array(n); for (let i = 0; i < n; i++) m[i] = Math.abs(k[i]) > 0.0042 ? Math.sign(k[i]) : 0;
    const c = []; let i0 = 0; while (m[i0] !== 0) i0++;
    for (let a = 0; a < n;) {
      const i = (i0 + a) % n; if (!m[i]) { a++; continue; }
      let b = a; while (b < n && m[(i0 + b) % n] === m[i]) b++;
      let giro = 0, kmax = 0, ap = i; for (let j = a; j < b; j++) { const q = (i0 + j) % n; giro += k[q] * this.L / n; if (Math.abs(k[q]) > kmax) { kmax = Math.abs(k[q]); ap = q; } }
      if (Math.abs(giro) > 0.2) c.push({ ini: this.s[i], fin: this.s[(i0 + b) % n], vertice: this.s[ap], i: ap, lado: Math.sign(giro), giro: Math.abs(giro) * 180 / Math.PI, radio: 1 / kmax });
      a = b;
    }
    c.sort((a, b) => a.vertice - b.vertice);
    for (let i = 0; i + 1 < c.length;) { const a = c[i], b = c[i + 1]; if (a.lado === b.lado && b.ini - a.fin < 75 && Math.min(a.giro, b.giro) < 30) { a.fin = b.fin; a.giro += b.giro; if (b.radio < a.radio) { a.radio = b.radio; a.vertice = b.vertice; a.i = b.i; } c.splice(i + 1, 1); } else i++; }
    c.forEach((q, i) => { q.num = i + 1; }); this.curvas = c;
  }

  // ------------------------------------------------------------------ consulta de la física
  /** Rellena S con altura, normal, agarre, tipo de suelo y resistencia a la rodadura en (px, py). */
  suelo(px, py, S) {
    const o = this._o ?? (this._o = {}); this.proyectar(px, py, o, S.hint);
    let l = o.d >= 0 ? 0 : 1;
    if (Math.abs(o.d) > this.v(this.libre[l], o)) { const q = this.cercano(px, py, 90); this.proyectar(px, py, o, q); l = o.d >= 0 ? 0 : 1; }
    S.hint = o.i; S.s = o.s; S.d = o.d;
    const d = o.d, ad = Math.abs(d), sg = l ? -1 : 1, w = this.v(this.w, o), f = ad - w;
    const zc = this.zEje(o), pz = this._pz, bk = this.v(this.b, o);
    let z = zc + bk * d, zd = bk, zs = pz + this.v(this.dbs, o) * d, mu = 1, tipo = 0, rr = 0.014, am = 0.0011, fr = 1, suelta = 0;
    if (f > 0) {
      const wp = this.v(this.piano[l], o), franja = this.v(this.borde[l], o), tr = this.v(this.trans[l], o);
      const c = f < franja ? 0 : suave(0, tr, f - franja);
      if (c > 0) { // fuera de la franja: transición al terreno natural (derivadas numéricas)
        const e = 0.6, zt = this.terreno(px, py), zx = (this.terreno(px + e, py) - zt) / e, zy = (this.terreno(px, py + e) - zt) / e;
        const ts = zx * o.ux + zy * o.uy, td = -zx * o.uy + zy * o.ux;
        const u = clamp((f - franja) / tr, 0, 1), dc = 6 * u * (1 - u) / tr * sg;
        zd = zd * (1 - c) + td * c + (zt - z) * dc; zs = zs * (1 - c) + ts * c; z = z * (1 - c) + zt * c;
      }
      if (wp > 0.1 && f < wp) { // piano: rampa con dientes suaves
        const u = f / wp, h = 0.034 * Math.min(1, wp / 0.8);
        z += h * Math.sin(u * Math.PI * 0.62); zd += sg * h * Math.PI * 0.62 / wp * Math.cos(u * Math.PI * 0.62);
        const a = 0.0035 * Math.min(1, f * 5), q = 2 * Math.PI / 0.62; z += a * Math.sin(o.s * q); zs += a * q * Math.cos(o.s * q) * 0.5;
        mu = 0.93; tipo = 1; am = 0.0006;
      } else {
        const g0 = this.v(this.g0[l], o), g1 = this.v(this.g1[l], o); fr = 0.8; suelta = 1;
        if (g1 > g0 + 0.3 && f > g0 && f < g1) { mu = 0.23; tipo = 3; rr = 0.27; am = 0.0085 + 0.0055 * suave(0, 0.7, Math.min(f - g0, g1 - f)); } else { mu = 0.57; tipo = 2; rr = 0.09; am = 0.0085; }   // grava: casi sin agarre; tierra, algo más de la mitad que el asfalto
        const talud = this.talud(wp, f); if (talud > 0) { z += talud; zd += sg * (this.talud(wp, f + 0.02) - talud) / 0.02; }
        if (tipo === 2 && f < 3.2 + wp) { suelta = suave(wp + 0.3, 3.2 + wp, f); am *= suelta; mu = 0.88 + (mu - 0.88) * suelta; }   // pegado al asfalto, tierra pisada: da una oportunidad de volver
      }
      if (tipo >= 2 && this.escape && f < this.v(this.escape[l], o)) { mu = 0.92; tipo = 4; rr = 0.014; am = 0.0015; suelta = 0; }
      if (tipo >= 2 && this.enBoxes(px, py)) { mu = 0.96; tipo = 4; rr = 0.014; am = 0.0015; suelta = 0; }
    } else {
      // Agarre: la trazada tiene goma; el resto, polvo del desierto
      const u = (d - this.v(this.traz, o)) / 2.3; mu = 0.955 + 0.05 * Math.exp(-u * u);
    }
    // Relieve fino (dos escalas), con su pendiente
    if (am > 0) {
      const a = 0.31 * fr, b = 1.27 * fr, e = 0.05, r0 = ruido(px * a, py * a), r1 = ruido(px * b + 7.3, py * b);
      const hx = 2.2 * (ruido((px + e) * a, py * a) - r0) + 0.5 * (ruido((px + e) * b + 7.3, py * b) - r1), hy = 2.2 * (ruido(px * a, (py + e) * a) - r0) + 0.5 * (ruido(px * b + 7.3, (py + e) * b) - r1);
      z += am * (2.2 * r0 + 0.5 * r1); const kx = am * hx / e, ky = am * hy / e;
      zs += kx * o.ux + ky * o.uy; zd += -kx * o.uy + ky * o.ux;
    }
    const nx = -zs * o.ux + zd * o.uy, ny = -zs * o.uy - zd * o.ux, h = 1 / Math.sqrt(nx * nx + ny * ny + 1);
    S.z = z; S.nx = nx * h; S.ny = ny * h; S.nz = h; S.mu = mu; S.tipo = tipo; S.rr = rr; S.suelta = suelta;
    S.empuja = tipo === 3 ? 0.13 * ruido(px * 0.55, py * 0.55 + 9.1) : tipo === 2 ? 0.05 * ruido(px * 0.55, py * 0.55 + 9.1) : 0;   // las piedras apartan la rueda: parte de la carga, hacia la izquierda
    return S;
  }

  /** La tierra se arrima al canto exterior del piano y baja poco a poco: al volver a la pista no hay un bordillo que saltar. */
  talud(wp, f) { return wp > 0.1 && f < wp + 2.2 ? 0.0316 * Math.min(1, wp / 0.8) * (1 - suave(0, 2.2, f - wp)) : 0; }

  /** ¿Es la calle de boxes, su acera, el garaje o lo que hay asfaltado entre el muro y la fachada? */
  enBoxes(px, py) {
    if (this.box?.pisa(px, py) || this.box?.explanada(px, py)) return true;
    const p = this.pit, b = this._bp ?? (this._bp = p.reduce((a, q) => [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[2], q[0]), Math.max(a[3], q[1])], [1e9, 1e9, -1e9, -1e9])), m = this.anchoPit;
    if (px < b[0] - m || py < b[1] - m || px > b[2] + m || py > b[3] + m) return false;
    for (let i = 0; i + 1 < p.length; i++) { const ax = p[i][0], ay = p[i][1], dx = p[i + 1][0] - ax, dy = p[i + 1][1] - ay, t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy), 0, 1); if ((px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2 < m * m) return true; }
    return false;
  }

  /** Altura visible del suelo (sin rugosidad fina), para colocar objetos y mallas. */
  altura(px, py) {
    const o = {}; const i = this.cercano(px, py, 95);
    if (i < 0) return this.terreno(px, py);
    this.proyectar(px, py, o, i);
    const l = o.d >= 0 ? 0 : 1, f = Math.abs(o.d) - this.v(this.w, o), franja = this.v(this.borde[l], o), z = this.zEje(o) + this.v(this.b, o) * o.d;
    const c = suave(0, this.v(this.trans[l], o), f - franja); return c > 0 ? z * (1 - c) + this.terreno(px, py) * c : z;
  }
}
