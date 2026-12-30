/**
 * Neumático de moto: Fórmula Mágica con deslizamiento combinado, empuje por caída,
 * longitudes de relajación, temperatura en tres bandas (izquierda / centro / derecha) y desgaste.
 */
const C = 1.45, E = -2.0, B = 1 / C;

/** Curva de agarre normalizada: pendiente 1 en el origen, máximo 1 en RHO_PICO. */
export function curva(r) {
  const x = B * r;
  return Math.sin(C * Math.atan(x - E * (x - Math.atan(x))));
}
export const RHO_PICO = 1.77;

// Inversa de la curva hasta el pico, para que el piloto sepa cuánto girar la rueda.
const NI = 64, INV = new Float64Array(NI + 1);
for (let i = 0, r = 0; i <= NI; i++) {
  const y = i / NI;
  while (r < RHO_PICO && curva(r) < y) r += 0.001;
  INV[i] = r;
}
export function inversa(y) {
  const s = y < 0 ? -1 : 1, a = Math.min(Math.abs(y), 1) * NI, i = Math.min(a | 0, NI - 1);
  return s * (INV[i] + (INV[i + 1] - INV[i]) * (a - i));
}

/** Balance térmico: parte del deslizamiento que se queda en la goma, histéresis y refrigeración. */
export const CALOR = { desliza: 0.45, hist: 0.040, conv: 0.25, pista: 0.28, carcasa: 0.66 };
const BANDA = 0.66; // ángulo (rad) del centro de las bandas laterales

export class Neumatico {
  constructor(p) {
    this.p = p;
    this.reset(70);
  }

  reset(temp = 70) {
    this.kappa = 0; this.alfa = 0;       // deslizamientos con relajación
    this.Fx = this.Fy = this.Mz = this.Fz = 0;
    this.rho = 0; this.mu = this.p.mu; this.vDes = 0;
    this.T = [temp, temp, temp];         // superficie: izquierda, centro, derecha
    this.Tc = temp - 4;                  // carcasa
    this.desgaste = 0;
    this.peso = [0, 1, 0];
  }

  /** Agarre según temperatura: meseta alrededor de la óptima. */
  fTemp(T) {
    const d = (T - this.p.tOpt) / (T < this.p.tOpt ? 62 : 52);
    return 1 - 0.20 * Math.min(1.6, d * d) ;
  }

  /** Reparto de la huella entre las tres bandas según la inclinación (caida > 0 = a la derecha). */
  bandas(caida) {
    const w = this.peso, s = 1 / 0.34;
    let a = (caida + BANDA) * s, b = caida * s, c = (caida - BANDA) * s;
    if (caida < -BANDA) a = 0; if (caida > BANDA) c = 0;
    w[0] = Math.exp(-0.5 * a * a); w[1] = Math.exp(-0.5 * b * b); w[2] = Math.exp(-0.5 * c * c);
    const t = 1 / (w[0] + w[1] + w[2]);
    w[0] *= t; w[1] *= t; w[2] *= t;
    return w;
  }

  /**
   * Fuerzas en la huella.
   * @param Fz carga vertical (N)  @param Vx velocidad de avance (m/s)
   * @param Vsx, Vsy velocidad de deslizamiento de la goma respecto al suelo
   * @param caida inclinación de la rueda respecto al suelo (rad, + = a la derecha)
   * @param muSuelo factor de agarre de la superficie
   */
  fuerzas(Fz, Vx, Vsx, Vsy, caida, muSuelo, dt) {
    const p = this.p, V = Math.abs(Vx);
    // Relajación (Euler implícito: estable a cualquier velocidad)
    this.kappa = (this.kappa - dt * Vsx / p.relajLong) / (1 + dt * V / p.relajLong);
    this.alfa = (this.alfa - dt * Vsy / p.relajLat) / (1 + dt * V / p.relajLat);
    if (this.kappa > 2.5) this.kappa = 2.5; else if (this.kappa < -2.5) this.kappa = -2.5;
    if (this.alfa > 1.2) this.alfa = 1.2; else if (this.alfa < -1.2) this.alfa = -1.2;

    const w = this.bandas(caida);
    const T = w[0] * this.T[0] + w[1] * this.T[1] + w[2] * this.T[2];
    const carga = 1 - p.sens * (Fz / p.Fz0 - 1);
    const mu = this.mu = p.mu * Math.max(0.55, carga) * this.fTemp(T) * (1 - 0.12 * this.desgaste) * muSuelo;

    // Suelos blandos: menos rigidez de deriva
    const kS = 0.35 + 0.65 * Math.min(1, muSuelo);
    // La caída empuja hacia el lado al que se inclina: a la derecha = -y
    const sx = p.kLong * kS * this.kappa / mu;
    const sy = (p.kLat * kS * this.alfa - p.kCamber * caida) / mu;
    const rho = this.rho = Math.hypot(sx, sy);
    const g = rho > 1e-6 ? curva(rho) / rho : 1;
    this.Fz = Fz;
    this.Fx = mu * Fz * g * sx;
    this.Fy = mu * Fz * g * sy;
    // A muy baja velocidad, amortiguación para que no vibre parada
    if (V < 3) {
      const c = 0.10 * Fz * (1 - V / 3), lim = 0.5 * mu * Fz;
      this.Fx -= Math.max(-lim, Math.min(lim, c * Vsx));
      this.Fy -= Math.max(-lim, Math.min(lim, c * Vsy));
      const m = Math.hypot(this.Fx, this.Fy), tope = mu * Fz;
      if (m > tope && m > 0) { this.Fx *= tope / m; this.Fy *= tope / m; }
    }
    // Par autoalineante (avance neumático que se pierde al deslizar) y par de caída
    const tp = p.avanceNeu * Math.max(0, 1 - rho / 2.2);
    const Fa = mu * Fz * g * p.kLat * kS * this.alfa / mu;
    this.Mz = -tp * Fa - p.parCaida * Fz * caida * Math.max(0, 1 - rho / 3);
    this.vDes = Math.hypot(Vsx, Vsy);
    return this;
  }

  /** Balance térmico. Se llama a menor frecuencia que las fuerzas. */
  termico(dt, V, Tpista, Taire) {
    const Fd = Math.hypot(this.Fx, this.Fy);
    // Potencia disipada: deslizamiento + histéresis de rodadura
    const q = Math.min(Fd * this.vDes, 26000) * CALOR.desliza;
    const hist = this.Fz * V * CALOR.hist;
    const w = this.peso, conv = 5.5 + 1.55 * Math.pow(V, 0.72);
    for (let i = 0; i < 3; i++) {
      const T = this.T[i];
      const flujo = w[i] * q + w[i] * hist * 0.6
        - conv * (T - Taire) * CALOR.conv
        - w[i] * Math.min(1, V / 8) * 30 * (T - Tpista) * CALOR.pista
        - 26 * (T - this.Tc);
      this.T[i] += dt * flujo / 620;
    }
    const m = (this.T[0] + this.T[1] + this.T[2]) / 3;
    this.Tc += dt * ((26 * 3 * (m - this.Tc)) + hist * CALOR.carcasa - 6.5 * (this.Tc - Taire)) / 5200;
    const sobre = Math.max(0, m - this.p.tOpt - 18) / 30;
    this.desgaste = Math.min(1, this.desgaste + dt * q * (1 + sobre) * 2.4e-8);
  }

  get temp() { const w = this.peso; return w[0] * this.T[0] + w[1] * this.T[1] + w[2] * this.T[2]; }
}
