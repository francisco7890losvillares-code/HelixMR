/**
 * Mallas del circuito (sin depender de three.js, para poder probarlas en Node).
 * Devuelve arrays listos para BufferGeometry, en coordenadas de three: (x, z, -y).
 */
import Delaunator from 'delaunator';

class Malla {
  constructor(attrs) { this.pos = []; this.nor = []; this.idx = []; this.attrs = attrs; this.a = {}; for (const k in attrs) this.a[k] = []; this.n = 0; }
  v(x, y, z, nx, ny, nz, a) { this.pos.push(x, z, -y); this.nor.push(nx, nz, -ny); for (const k in this.attrs) this.a[k].push(...a[k]); return this.n++; }
  tri(a, b, c) { this.idx.push(a, b, c); }
  fin() { const o = { pos: new Float32Array(this.pos), nor: new Float32Array(this.nor), idx: new Uint32Array(this.idx), attrs: {} }; for (const k in this.attrs) o.attrs[k] = { t: this.attrs[k], v: new Float32Array(this.a[k]) }; return o; }
}

/** Une filas de vértices (cada fila = una sección) en triángulos mirando hacia arriba. */
function cose(m, filas, girar) {
  for (let i = 0; i + 1 < filas.length; i++) {
    const a = filas[i], b = filas[i + 1];
    for (let j = 0; j + 1 < a.length; j++) {
      if (girar) { m.tri(a[j], b[j], a[j + 1]); m.tri(a[j + 1], b[j], b[j + 1]); } else { m.tri(a[j], a[j + 1], b[j]); m.tri(a[j + 1], b[j + 1], b[j]); }
    }
  }
}

export const TROZOS = 24;

/** Fin de la franja modelada por secciones; a partir de ahí sigue la triangulación del terreno. */
export const finFranja = (c, l, i) => c.borde[l][i] + c.trans[l][i] * 0.5;

export function mallaPista(c) {
  const n = c.n, por = Math.ceil(n / TROZOS), asfalto = [], borde = [], piano = [];
  // Goma: más marcada donde se frena, se tumba o se acelera fuerte
  const goma = new Float64Array(n); for (let i = 0; i < n; i++) { let v = 0; for (let j = -8; j <= 34; j++) v = Math.max(v, Math.abs(c.k[(i + j + n) % n]) * (j > 0 ? 1 - j / 60 : 1)); goma[i] = Math.min(1, 0.30 + v * 55); }
  const gs = c._alisar(goma, 10), w = c.datos.ancho / 2, p = [0, 0, 0];
  const nrm = (i, d) => { const zs = c.dzs[i] + c.dbs[i] * d, zd = c.b[i], ux = c.tx[i], uy = c.ty[i], x = -zs * ux + zd * uy, y = -zs * uy - zd * ux, h = 1 / Math.hypot(x, y, 1); return [x * h, y * h, h]; };
  const e = 0.7, nTer = (x, y) => { const z = c.altura(x, y), a = -(c.altura(x + e, y) - z) / e, b = -(c.altura(x, y + e) - z) / e, h = 1 / Math.hypot(a, b, 1); return [a * h, b * h, h]; };
  for (let t = 0; t < TROZOS; t++) {
    const i0 = t * por, i1 = Math.min(n, i0 + por);
    // --- asfalto: aP = (s, d, d - trazada, goma)
    const A = new Malla({ aP: 4 }), fA = [];
    for (let k = i0; k <= i1; k++) { const i = k % n, s = k === n ? c.L : c.s[i], f = []; for (const u of [1, .5, 0, -.5, -1]) { const d = u * w; c.punto(i, d, p); f.push(A.v(p[0], p[1], p[2], ...nrm(i, d), { aP: [s, d, d - c.traz[i], gs[i]] })); } fA.push(f); }
    cose(A, fA, false); asfalto.push(A.fin());
    // --- franja lateral: aG = (distancia con signo a la grava, separación del asfalto, s, lado)
    const B = new Malla({ aG: 4 });
    for (let l = 0; l < 2; l++) {
      const sg = l ? -1 : 1, fB = [];
      for (let k = i0; k <= i1; k++) {
        const i = k % n, s = k === n ? c.L : c.s[i], g0 = c.g0[l][i], g1 = c.g1[l][i], bo = c.borde[l][i], tr = c.trans[l][i], hay = g1 > g0 + 0.3, fin = finFranja(c, l, i);
        // columnas: borde, pie del piano, inicio, centro y fin de la grava (o reparto regular), franja y transición
        const m = Math.min(g0, bo * 0.45), a = hay ? g1 : bo * 0.72, cols = [0, 1.25, m, (m + a) / 2, a, Math.max(a + 0.4, bo), bo + tr * 0.25, fin], wp = c.piano[l][i];
        for (let j = 1; j < cols.length; j++) cols[j] = Math.max(cols[j], cols[j - 1] + (j < 7 ? 0.08 : 0));
        const f = [];
        for (const q of cols) {
          const d = sg * (w + q); c.punto(i, d, p);
          const llano = q <= bo; if (!llano) p[2] = c.altura(p[0], p[1]) - (c.box?.tapa(p[0], p[1]) ? 0.16 : 0);      // dentro del edificio de boxes se hunde: así no asoma por el suelo del garaje ni por la acera
          if (q > wp) p[2] += c.talud(wp, q);                                          // la tierra, arrimada al canto del piano
          const N = llano ? nrm(i, d) : nTer(p[0], p[1]); const sdf = hay ? Math.min(q - g0, g1 - q) : -6;
          f.push(B.v(p[0], p[1], p[2], N[0], N[1], N[2], { aG: [sdf, q, s, l] }));
        }
        fB.push(f);
      }
      cose(B, fB, l === 0);
    }
    borde.push(B.fin());
    // --- pianos: aK = (s, u, anchura, lado)
    const K = new Malla({ aK: 4 }), U = [0, .1, .25, .5, .75, .93, 1];
    for (let l = 0; l < 2; l++) {
      const sg = l ? -1 : 1; let filas = [], lat = [];
      const cierra = () => { if (filas.length > 1) { cose(K, filas, l === 0); cose(K, lat, l === 0); } filas = []; lat = []; };
      for (let k = i0; k <= i1; k++) {
        const i = k % n, wp = c.piano[l][i]; if (wp < 0.1) { cierra(); continue; }
        const s = k === n ? c.L : c.s[i], h = 0.034 * Math.min(1, wp / 0.8), f = [], N0 = nrm(i, sg * w); let z1;
        for (const u of U) {
          const d = sg * (w + u * wp); c.punto(i, d, p); const dz = h * Math.sin(u * Math.PI * 0.62), sl = -sg * h * Math.PI * 0.62 / wp * Math.cos(u * Math.PI * 0.62); z1 = p[2] + dz;
          const x = N0[0] - c.ty[i] * sl, y = N0[1] + c.tx[i] * sl, H = 1 / Math.hypot(x, y, N0[2]);
          f.push(K.v(p[0], p[1], z1 + 0.004, x * H, y * H, N0[2] * H, { aK: [s, u, wp, l] }));
        }
        const ox = -c.ty[i] * sg, oy = c.tx[i] * sg; filas.push(f); lat.push([K.v(p[0], p[1], z1 + 0.004, ox, oy, 0.2, { aK: [s, 1, wp, l] }), K.v(p[0] + ox * 0.04, p[1] + oy * 0.04, z1 - 0.12, ox, oy, 0.1, { aK: [s, 1.1, wp, l] })]);
      }
      cierra();
    }
    piano.push(K.fin());
  }
  return { asfalto, borde, piano };
}

/** Terreno cercano: triangulación de Delaunay que encaja con el borde de la franja y con la rejilla media. */
export function mallaTerreno(c) {
  const r = c.relieve[0], h = 2 * r.mitad / (r.n - 1), ox = c.centro[0] - r.mitad, oy = c.centro[1] - r.mitad, w = c.datos.ancho / 2;
  const X0 = Math.min(...c.x) - 230, X1 = Math.max(...c.x) + 230, Y0 = Math.min(...c.y) - 210, Y1 = Math.max(...c.y) + 210;
  const i0 = Math.floor((X0 - ox) / h), i1 = Math.ceil((X1 - ox) / h), j0 = Math.floor((Y0 - oy) / h), j1 = Math.ceil((Y1 - oy) / h);
  const P = [], tipo = [], x0 = ox + i0 * h, x1 = ox + i1 * h, y0 = oy + j0 * h, y1 = oy + j1 * h;
  for (let i = i0; i <= i1; i++) { P.push(ox + i * h, y0, ox + i * h, y1); tipo.push(1, 1); }
  for (let j = j0 + 1; j < j1; j++) { P.push(x0, oy + j * h, x1, oy + j * h); tipo.push(1, 1); }
  const p = [0, 0, 0];
  for (let l = 0; l < 2; l++) for (let i = 0; i < c.n; i++) { c.punto(i, (l ? -1 : 1) * (w + finFranja(c, l, i)), p); P.push(p[0], p[1]); tipo.push(2); }
  // puntos interiores con densidad según la distancia a la pista
  let a = 99; const rnd = () => (a = (a * 48271) % 2147483647) / 2147483647, q = 7, o = {};
  for (let j = 0, y = y0 + q; y < y1 - 6; y += q, j++) for (let i = 0, x = x0 + q; x < x1 - 6; x += q, i++) {
    const k = c.cercano(x, y, 130); let D = 200; if (k >= 0) D = Math.hypot(c.x[k] - x, c.y[k] - y);
    const niv = D < 62 ? 1 : D < 128 ? 2 : 4; if (i % niv || j % niv) continue;
    const px = x + (rnd() - .5) * q * niv * 0.6, py = y + (rnd() - .5) * q * niv * 0.6;
    if (px < x0 + 5 || px > x1 - 5 || py < y0 + 5 || py > y1 - 5) continue;
    if (k >= 0 && D < 60) { c.proyectar(px, py, o, k); const l = o.d >= 0 ? 0 : 1, i2 = (o.i + 1) % c.n, lim = Math.max(finFranja(c, l, o.i), finFranja(c, l, i2)); if (Math.abs(o.d) < w + lim + 3) continue; }
    P.push(px, py); tipo.push(0);
  }
  const T = new Delaunator(Float64Array.from(P)).triangles;
  const m = new Malla({ aG: 4 }), e = 0.9;
  for (let i = 0; i < tipo.length; i++) {
    const x = P[2 * i], y = P[2 * i + 1], z = tipo[i] === 1 ? c.terreno(x, y) : c.altura(x, y), nx = -(c.altura(x + e, y) - z) / e, ny = -(c.altura(x, y + e) - z) / e, H = 1 / Math.hypot(nx, ny, 1);
    m.v(x, y, z, nx * H, ny * H, H, { aG: [-6, 40, 0, 0] });
  }
  for (let t = 0; t < T.length; t += 3) {
    const a = T[t], b = T[t + 1], d = T[t + 2];
    if (tipo[a] === 2 && tipo[b] === 2 && tipo[d] === 2) {
      const x = (P[2 * a] + P[2 * b] + P[2 * d]) / 3, y = (P[2 * a + 1] + P[2 * b + 1] + P[2 * d + 1]) / 3, k = c.cercano(x, y, 70);
      if (k >= 0) { c.proyectar(x, y, o, k); const l = o.d >= 0 ? 0 : 1, i2 = (o.i + 1) % c.n, f = finFranja(c, l, o.i) * (1 - o.t) + finFranja(c, l, i2) * o.t; if (Math.abs(o.d) < w + f + 0.02) continue; }
    }
    m.tri(a, d, b);
  }
  // altura de la malla dibujada (no de la función), para que los objetos no floten
  const M = m.fin(), g = 24, nx = Math.ceil((x1 - x0) / g), ny = Math.ceil((y1 - y0) / g), G = Array.from({ length: nx * ny }, () => []), I = M.idx, V = M.pos;
  for (let t = 0; t < I.length; t += 3) {
    const X = [V[I[t] * 3], V[I[t + 1] * 3], V[I[t + 2] * 3]], Y = [-V[I[t] * 3 + 2], -V[I[t + 1] * 3 + 2], -V[I[t + 2] * 3 + 2]], f = (v, o2, n) => Math.max(0, Math.min(n - 1, Math.floor((v - o2) / g)));
    for (let j = f(Math.min(...Y), y0, ny); j <= f(Math.max(...Y), y0, ny); j++) for (let i = f(Math.min(...X), x0, nx); i <= f(Math.max(...X), x0, nx); i++) G[j * nx + i].push(t);
  }
  const altura = (x, y) => {
    if (x > x0 && x < x1 && y > y0 && y < y1) for (const t of G[Math.floor((y - y0) / g) * nx + Math.floor((x - x0) / g)] ?? []) {
      const a = I[t] * 3, b = I[t + 1] * 3, d = I[t + 2] * 3, ax = V[a], ay = -V[a + 2], bx = V[b] - ax, by = -V[b + 2] - ay, dx = V[d] - ax, dy = -V[d + 2] - ay, D = bx * dy - by * dx, u = ((x - ax) * dy - (y - ay) * dx) / D, v = ((y - ay) * bx - (x - ax) * by) / D;
      if (u >= -1e-4 && v >= -1e-4 && u + v <= 1.0001) return V[a + 1] + u * (V[b + 1] - V[a + 1]) + v * (V[d + 1] - V[a + 1]);
    }
    return c.altura(x, y);
  };
  return { malla: M, hueco: [i0, i1, j0, j1], altura };
}

/** Rejilla regular del relieve k (0 = media, 1 = lejana), con un hueco donde ya hay malla más fina. */
export function mallaRelieve(c, k, hueco) {
  const r = c.relieve[k], n = r.n, h = 2 * r.mitad / (n - 1), ox = c.centro[0] - r.mitad, oy = c.centro[1] - r.mitad;
  const alt = (i, j) => { const x = ox + i * h, y = oy + j * h; if (k === 0) return c.terreno(x, y); const m = c.relieve[0].mitad - 40, dentro = Math.abs(x - c.centro[0]) < m && Math.abs(y - c.centro[1]) < m; return r.z[j * n + i] - (dentro ? 25 : 0) - (k ? Math.max(0, Math.hypot(x - c.centro[0], y - c.centro[1]) - 2000) ** 2 / (2 * 7.3e6) : 0); };
  const Z = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) Z[j * n + i] = alt(i, j);
  const m = new Malla({ aG: 4 });
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = Z[j * n + Math.max(0, i - 1)], b = Z[j * n + Math.min(n - 1, i + 1)], d = Z[Math.max(0, j - 1) * n + i], e = Z[Math.min(n - 1, j + 1) * n + i], nx = -(b - a) / (2 * h), ny = -(e - d) / (2 * h), H = 1 / Math.hypot(nx, ny, 1);
    m.v(ox + i * h, oy + j * h, Z[j * n + i], nx * H, ny * H, H, { aG: [-6, 60, 0, 0] });
  }
  for (let j = 0; j + 1 < n; j++) for (let i = 0; i + 1 < n; i++) {
    if (hueco && i >= hueco[0] && i < hueco[1] && j >= hueco[2] && j < hueco[3]) continue;
    const a = j * n + i; m.tri(a, a + 1, a + n); m.tri(a + 1, a + n + 1, a + n);
  }
  return m.fin();
}
