/**
 * Piloto automático: perfil de velocidad sobre la trazada y seguimiento de línea.
 * Sirve para la vuelta de demostración, la línea de ayuda y las pruebas sin jugador.
 */
import { GOMAS } from '../fisica/reglaje.js';

const G = 9.81, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

export class Autopiloto {
  /** nivel: 1 = ritmo rápido de tandas; menos = más tranquilo. */
  constructor(circuito, moto, nivel = 1) {
    this.c = circuito; this.m = moto; this.nivel = nivel; this.o = {}; this.hint = -1; this.pide = 0; this.desvio = 0;   // desvio: metros a la izquierda de la trazada
    this.ritmo = 1; this.goma = 1;                   // parte de la velocidad del perfil a la que se quiere ir, y la que permiten las gomas ahora
    this._linea(); this._perfil();
  }

  /** Trazada en el plano, suavizada, con su curvatura y su longitud. */
  _linea() {
    const c = this.c, n = c.n, X = this.X = new Float64Array(n), Y = this.Y = new Float64Array(n), p = [0, 0, 0];
    for (let i = 0; i < n; i++) { c.punto(i, c.traz[i], p); X[i] = p[0]; Y[i] = p[1]; }
    const TX = this.TX = new Float64Array(n), TY = this.TY = new Float64Array(n), k = new Float64Array(n), h = this.h = new Float64Array(n);
    for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, b = (i + 1) % n, dx = X[b] - X[a], dy = Y[b] - Y[a], L = Math.hypot(dx, dy); TX[i] = dx / L; TY[i] = dy / L; h[i] = Math.hypot(X[b] - X[i], Y[b] - Y[i]); }
    for (let i = 0; i < n; i++) { const a = (i + n - 2) % n, b = (i + 2) % n; k[i] = (TX[a] * TY[b] - TY[a] * TX[b]) / (h[a] + h[(a + 1) % n] + h[i] + h[(i + 1) % n]); }
    this.k = c._alisar(k, 3);
  }

  /** Velocidad máxima en cada punto: agarre lateral (el del compuesto que lleve), frenada y aceleración con círculo de fricción. Hay que rehacerlo al cambiar el reglaje. */
  _perfil() {
    const { c, k, h } = this, n = c.n, f = this.m.f, m = this.m.m, niv = this.nivel, v = this.v = new Float64Array(n);
    const ayMax = 1.0 * G * niv * GOMAS[f.reglaje.goma].agarre, axFr = 0.80 * G * niv, w = c.datos.ancho / 2;
    for (let i = 0; i < n; i++) {
      const sg = Math.sign(k[i]) || 1, pend = c.b[i] * -sg;             // peralte a favor (+)
      const vert = c.dzs[(i + 6) % n] - c.dzs[(i + n - 6) % n], kv = vert / (12 * c.L / n); // cresta < 0
      let a = ayMax + G * pend * 1.0; const den = Math.abs(k[i]) - Math.min(0, kv) * 0 + 1e-5;
      v[i] = Math.min(75, Math.sqrt(a / den)); if (kv < 0) v[i] = Math.min(v[i], Math.sqrt((a) / (den + 1.1 * -kv * a / G)));
    }
    // tumbar también lleva tiempo: velocidad límite según lo deprisa que cambia la curvatura
    for (let i = 0; i < n; i++) { const dk = Math.abs(k[(i + 3) % n] - k[(i + n - 3) % n]) / (6 * c.L / n) + 1e-7; v[i] = Math.min(v[i], Math.cbrt(1.02 * niv * G / dk)); }
    const lat = (i, V) => Math.min(1, V * V * Math.abs(k[i]) / ayMax);
    for (let r = 0; r < 2; r++) for (let j = n - 1; j >= 0; j--) { const i = j, q = (i + 1) % n, l = lat(q, v[q]); const a = axFr * Math.max(0.10, (1 - l) ** 0.75) - G * c.dzs[i] * -1 * 1 + 0.5 * 1.16 * f.aero.CdAerguido * v[q] ** 2 / m; v[i] = Math.min(v[i], Math.sqrt(v[q] ** 2 + 2 * Math.max(1, a) * h[i])); }
    for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const q = (i + 1) % n, V = Math.max(8, v[i]), l = lat(i, V); const P = f.potenciaCV * 735 * (f.rendimiento - 0.01); const a = Math.min(0.80 * G, P / (m * V)) * Math.sqrt(Math.max(0.02, 1 - l ** 2)) - G * c.dzs[i] - 0.5 * 1.16 * f.aero.CdA * V * V / m; v[q] = Math.min(v[q], Math.sqrt(Math.max(9, v[i] ** 2 + 2 * a * h[i]))); }
    let t = 0; for (let i = 0; i < n; i++) t += h[i] / v[i]; this.tiempoIdeal = t;
  }

  reset() { this.hint = -1; this.pide = 0; this.desvio = 0; this.gas = 0; this.fre = 0; this.goma = this._goma(); }
  /** Con la goma fría, gastada o mal de presión se va más despacio: la velocidad en curva va con la raíz del agarre. */
  _goma() { const a = Math.min(this.m.del.neu.goma, this.m.tras.neu.goma); return Math.sqrt(clamp(a / 0.98, 0.4, 1)); }

  /** Decide los mandos. Rellena ctl { gas, frenoDel, frenoTras, lean }. */
  mandos(dt, ctl) {
    const { c, m, X, Y, TX, TY, k, v } = this, n = c.n, V = Math.max(1, m.vel);
    const pie = m.punto(0.65, 0, 0, this.pie ?? (this.pie = [0, 0, 0])), px = pie[0], py = pie[1]; // huella, no el cuerpo
    c.proyectar(px, py, this.o, this.hint); this.hint = this.o.i;
    let i = this.o.i; { let f = (px - X[i]) * TX[i] + (py - Y[i]) * TY[i]; for (let q = 0; q < 6 && f > h2(this.h[i]); q++) { i = (i + 1) % n; f = (px - X[i]) * TX[i] + (py - Y[i]) * TY[i]; } }
    // error lateral respecto a la trazada y rumbo, anticipados: la moto tarda en tumbar
    const ds = c.L / n, ex = -(px - X[i]) * TY[i] + (py - Y[i]) * TX[i] - this.desvio;
    const vx = m.u[0], vy = m.u[1], hh = 1 / Math.max(1, Math.hypot(vx, vy)), er = (-vx * TY[i] + vy * TX[i]) * hh;
    // La moto tarda ~0,5 s en obedecer: se predice dónde estará con lo ya pedido (predictor de
    // Smith) y se corrige el error que tendrá entonces, no el que tiene ahora.
    const lag = 0.08 + 0.004 * V, T = 0.44 + lag, N = 6, hT = T / N; let L = m.lean, rl = m.refLean, rr = m.refRate, e1 = ex, v1 = er * V, sq = 0; const u = this.pide ?? 0;
    for (let q = 0; q < N; q++) {
      const ka = k[(i + Math.round(V * (q + 0.5) * hT / ds)) % n];
      for (let r = 0; r < 4; r++) { const h = hT / 4, ac = clamp(21.2 * (u - rl) - 9.2 * rr, -8.5, 8.5); rr = clamp(rr + ac * h, -1.4, 1.4); rl += rr * h; L += (rl - L) * h / lag; }
      const al = -G * Math.tan(clamp(L / 1.03, -1, 1)) - V * V * ka; e1 += v1 * hT + 0.5 * al * hT * hT; v1 += al * hT;
    }
    const j = (i + Math.round(V * T / ds)) % n;
    let kk = 0, w = 0; for (let q = -2; q <= 2; q++) { const g = 3 - Math.abs(q); kk += g * k[(j + q * 2 + n) % n]; w += g; } kk /= w;
    const wn = 1.7, kcor = (-wn * wn * clamp(e1, -2.5, 2.5) - 2 * 0.95 * wn * clamp(v1, -4, 4)) / (V * V);
    const ay = V * V * (kk + clamp(kcor, -0.02, 0.02)), al = Math.atan(ay / G);
    // inclinación geométrica + lo que pide el ancho del neumático - lo que ahorra el cuerpo descolgado
    let lean = -al * 1.03; const ge = 1 + clamp(V * V * (c.dzs[(j + 5) % n] - c.dzs[(j + n - 5) % n]) / (10 * ds) / G, -0.4, 0.2), lim = Math.atan(1.18 * Math.max(0.6, ge)) * (m.tras.neu.rho > 1.35 || m.del.neu.rho > 1.35 ? 0.9 : 1); ctl.lean = this.pide = clamp(lean, -lim, lim);
    // velocidad objetivo un poco por delante
    this.goma += (this._goma() - this.goma) * Math.min(1, dt / 1.5); const jv = (i + Math.max(1, Math.round(V * 0.10 / ds))) % n, ri = this.ritmo * this.goma, vo = v[jv] * ri - clamp(Math.abs(ex) - 1.5, 0, 4) * 1.0, e = vo - V;
    const inc = Math.abs(m.lean), ahead = v[(i + Math.round(V * 0.55 / ds)) % n] * ri;
    let gas = clamp(0.24 + e * 0.32 + (ahead - v[jv] * ri) * 0.10, 0, 1), fre = clamp((-e - 0.35) * 0.17 + clamp((v[jv] * ri - ahead) / (0.45 * 10.5), 0, 1.1) * 0.52, 0, 1);
    const sost = 0.20 * clamp((inc - 0.45) / 0.25, 0, 1) * clamp((e + 1.7) / 1.0, 0, 1); // hilo de gas en apoyo
    if (fre > 0.06 && sost < 0.05) gas = 0; else if (sost > 0) { gas = Math.max(gas, sost); fre *= 1 - 4 * sost; } gas *= 1 - 0.35 * clamp((inc - 0.62) / 0.3, 0, 1);
    this.gas = (this.gas ?? 0) + clamp(gas - (this.gas ?? 0), -8 * dt, 3.2 * dt); this.fre = (this.fre ?? 0) + clamp(fre - (this.fre ?? 0), -6 * dt, 6 * dt);
    ctl.gas = this.gas; ctl.frenoDel = this.fre * (1 - 0.55 * clamp((inc - 0.35) / 0.5, 0, 1)); ctl.frenoTras = this.fre * 0.28;
    this.ex = ex; this.vObj = vo; return ctl;
  }
}
const h2 = (h) => h * 0.999;
