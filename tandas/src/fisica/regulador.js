/**
 * Reflejos del piloto: regulador lineal óptimo (LQR) para la dinámica lateral de la moto,
 * calculado al cargar para una rejilla de velocidades a partir de la ficha de cada moto.
 *
 * Estados: inclinación, vel. de inclinación, vel. lateral, guiñada, fuerza lateral del., fuerza lateral tras.
 * Mando: fuerza lateral que se le pide a la rueda delantera.
 */
const n = 6;
const mul = (A, B, r, k, c) => {
  const C = new Float64Array(r * c);
  for (let i = 0; i < r; i++) for (let l = 0; l < k; l++) { const a = A[i * k + l]; if (a) for (let j = 0; j < c; j++) C[i * c + j] += a * B[l * c + j]; }
  return C;
};

/** Discretiza (A, B) con exponencial de matriz por serie y duplicación. */
function discretizar(A, B, dt) {
  const N = n + 1, M = new Float64Array(N * N);
  for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) M[i * N + j] = A[i * n + j] * dt / 64; M[i * N + n] = B[i] * dt / 64; }
  let E = new Float64Array(N * N), T = new Float64Array(N * N);
  for (let i = 0; i < N; i++) E[i * N + i] = T[i * N + i] = 1;
  for (let k = 1; k < 9; k++) { T = mul(T, M, N, N, N).map(v => v / k); E = E.map((v, i) => v + T[i]); }
  for (let k = 0; k < 6; k++) E = mul(E, E, N, N, N);
  const Ad = new Float64Array(n * n), Bd = new Float64Array(n);
  for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) Ad[i * n + j] = E[i * N + j]; Bd[i] = E[i * N + n]; }
  return [Ad, Bd];
}

function lqr(A, B, Q, R) {
  let P = Q.slice(), K = new Float64Array(n);
  for (let it = 0; it < 4000; it++) {
    const PA = mul(P, A, n, n, n), PB = mul(P, B, n, n, 1);
    let s = R; for (let i = 0; i < n; i++) s += B[i] * PB[i];
    const BPA = mul(B, PA, 1, n, n);
    let d = 0;
    for (let i = 0; i < n; i++) { const k = BPA[i] / s; d = Math.max(d, Math.abs(k - K[i]) / (1 + Math.abs(k))); K[i] = k; }
    const X = new Float64Array(n * n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      let v = Q[i * n + j]; for (let k = 0; k < n; k++) v += A[k * n + i] * PA[k * n + j];
      X[i * n + j] = v - BPA[i] * K[j];
    }
    P = X;
    if (it > 50 && d < 1e-7) break;
  }
  return K;
}

/** Modelo lineal de la moto rodando recta a velocidad V. */
export function modelo(o, V) {
  const { m, h, a, b, Ix, Iz, Cr, Gr, Hw, sr, tau } = o;
  const A = new Float64Array(n * n), H = Hw * V, g = 9.81, k = V / sr;
  A[1] = 1;
  A[n] = m * g * h / Ix; A[n + 3] = H / Ix; A[n + 4] = h / Ix; A[n + 5] = h / Ix;
  A[2 * n + 3] = -V; A[2 * n + 4] = 1 / m; A[2 * n + 5] = 1 / m;
  A[3 * n + 1] = -H / Iz; A[3 * n + 4] = a / Iz; A[3 * n + 5] = -b / Iz;
  A[4 * n + 4] = -1 / tau;
  A[5 * n] = -Gr * k; A[5 * n + 1] = -Cr * h / V * k; A[5 * n + 2] = -Cr / V * k; A[5 * n + 3] = Cr * b / V * k; A[5 * n + 5] = -k;
  return [A, new Float64Array([0, 0, 0, 0, 1 / tau, 0])];
}

export class Regulador {
  constructor(o, pesos = {}) {
    const w = { lean: 0.045, rate: 0.42, guin: 0.10, deriva: 0.030, F: 420, ...pesos };
    this.V = [4, 6, 9, 13, 18, 25, 34, 46, 62, 85];
    this.K = this.V.map(V => {
      const [A, B] = modelo(o, V), dt = 0.004, [Ad, Bd] = discretizar(A, B, dt);
      const { m, h, a, b, Cr, Gr, Hw } = o, g = 9.81, p = a + b;
      // estado estacionario por radián de inclinación
      const Ft = -(m * g) / (1 + Hw / (m * h)), r = Ft / (m * V);
      const Ff = Ft * b / p, Fr = Ft * a / p, alr = (Fr + Gr) / Cr, v = -alr * V + b * r;
      const ss = [1, 0, v, r, Ff, Fr];
      // penaliza: error de inclinación, su velocidad, guiñada y deriva trasera fuera de equilibrio
      const Q = new Float64Array(n * n), add = (c, q) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) Q[i * n + j] += c[i] * c[j] * q * dt; };
      add([1, 0, 0, 0, 0, 0], 1 / w.lean ** 2); add([0, 1, 0, 0, 0, 0], 1 / w.rate ** 2);
      add([-r, 0, 0, 1, 0, 0], 1 / w.guin ** 2);
      add([-(v / V - b * r / V), 0, 1 / V, -b / V, 0, 0], 1 / w.deriva ** 2);
      const K = lqr(Ad, Bd, Q, dt / w.F ** 2);
      let ka = Ff; for (let i = 0; i < n; i++) ka += K[i] * ss[i];
      return [ka, K[1], K[2], K[3], K[4], K[5]];
    });
    this.k = new Float64Array(6);
  }

  ganancias(V) {
    const g = this.V; let i = 0;
    while (i < g.length - 2 && V > g[i + 1]) i++;
    const t = Math.max(0, Math.min(1, (V - g[i]) / (g[i + 1] - g[i]))), a = this.K[i], b = this.K[i + 1];
    for (let j = 0; j < 6; j++) this.k[j] = a[j] + (b[j] - a[j]) * t;
    return this.k;
  }
}
