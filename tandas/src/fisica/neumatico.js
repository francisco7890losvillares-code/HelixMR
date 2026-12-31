/**
 * Neumático de moto: Fórmula Mágica con deslizamiento combinado, empuje por caída, longitudes de
 * relajación, temperatura en tres bandas (izquierda / centro / derecha), presión del aire y desgaste.
 *
 * La presión se pone en frío y sube con la carcasa. Pasada de la ideal, la corona se abomba: pisa menos
 * goma, agarra menos y se calienta menos. Corta, la goma se aplasta: la carcasa se mueve, responde tarde
 * y se calienta de más. Cada compuesto tiene además su ventana de temperatura (ver reglaje.js).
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

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), ATM = 1.013, FRIO = 293;
/** Presión de manómetro (bar) a T grados de una rueda que se infló a 20 °C, y al revés. */
export const enCaliente = (frio, T) => (frio + ATM) * (T + 273) / FRIO - ATM;
export const enFrio = (caliente, T) => (caliente + ATM) * FRIO / (T + 273) - ATM;

/** Lo que cambia con la presión. x = lo que se aparta de la ideal, en tanto por uno (+ = de más, abombada; - = de menos, aplastada). */
export function presion(x, o = {}) {
  const mas = Math.max(0, x), menos = Math.max(0, -x);
  o.agarre = Math.max(0.70, 1 - 1.5 * mas * mas - 1.25 * menos * menos);
  o.vertical = Math.max(0.42, 1 + 0.62 * x);                        // rigidez con la que apoya
  o.deriva = Math.max(0.5, 1 - 0.30 * mas - 0.60 * menos);          // y con la que gira
  o.retraso = clamp(1 - 0.35 * mas + 1.0 * menos, 0.75, 1.7);       // metros que tarda en responder
  o.huella = clamp(1 - 0.60 * x, 0.55, 1.45);                       // anchura de lo que pisa
  o.flexa = clamp(1 - 0.85 * x, 0.55, 1.7);                         // calor (y resistencia) por deformarse
  o.forma = clamp(x / 0.30, -1, 1);                                 // -1 aplastada, 1 abombada
  return o;
}
/** Agarre de un compuesto a T grados: una meseta alrededor de su punto, que cae por frío y por calor. */
export function ventana(p, T) { const d = T < p.tOpt ? (p.tOpt - T) / p.abreF : (T - p.tOpt) / p.abreC; return 1 - (T < p.tOpt ? p.caeF : p.caeC) * Math.min(1.5, d * d); }

/** Balance térmico: parte del deslizamiento que se queda en la goma, histéresis y refrigeración. */
export const CALOR = { desliza: 0.45, hist: 0.040, conv: 0.25, pista: 0.28, carcasa: 0.66 };
const BANDA = 0.66; // ángulo (rad) del centro de las bandas laterales
/** Tumbada, la rueda pisa con el hombro: empuja y frena peor que derecha. Parte del agarre a lo largo que pierde con mucha caída. */
export const HOMBRO = 0.38;

export class Neumatico {
  /** p: goma y carcasa (ver las fichas de moto y reglaje.js). p.frio = presión a la que se ha inflado, p.pOpt = la ideal ya caliente. */
  constructor(p) {
    this.p = p; this.ef = {};
    this.reset(70);
  }

  reset(temp = 70) {
    this.kappa = 0; this.alfa = 0;       // deslizamientos con relajación
    this.Fx = this.Fy = this.Mz = this.Fz = 0;
    this.rho = 0; this.mu = this.p.mu; this.goma = this.largo = 1; this.vDes = 0;
    this.T = [temp, temp, temp];         // superficie: izquierda, centro, derecha
    this.Tc = temp - 4;                  // carcasa
    this.desgaste = 0;
    this.peso = [0, 1, 0];
    this.infla();
  }

  /** Presión de ahora y lo que hace con la forma, el apoyo y la respuesta. Cambia despacio: basta calcularlo con las temperaturas. */
  infla() {
    const p = this.p; this.bar = enCaliente(p.frio, this.Tc); const x = this.x = this.bar / p.pOpt - 1, e = presion(x, this.ef);
    this.R = p.R + 0.006 * clamp(x, -0.6, 0.6); this.rc = p.rc * (1 - 0.12 * clamp(x, -0.6, 0.6)); this.k = p.k * e.vertical;
    this.kLat = p.kLat * e.deriva; this.relaj = p.relajLat * e.retraso; this.forma = e.forma;
  }

  /** Reparto de la huella entre las tres bandas según la inclinación (caida > 0 = a la derecha). */
  bandas(caida) {
    const w = this.peso, s = 1 / (0.34 * (0.4 + 0.6 * this.ef.huella));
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
    this.alfa = (this.alfa - dt * Vsy / this.relaj) / (1 + dt * V / this.relaj);
    if (this.kappa > 2.5) this.kappa = 2.5; else if (this.kappa < -2.5) this.kappa = -2.5;
    if (this.alfa > 1.2) this.alfa = 1.2; else if (this.alfa < -1.2) this.alfa = -1.2;

    const w = this.bandas(caida);
    const T = w[0] * this.T[0] + w[1] * this.T[1] + w[2] * this.T[2];
    const carga = 1 - p.sens * (Fz / p.Fz0 - 1);
    this.goma = ventana(p, T) * this.ef.agarre * (1 - 0.14 * this.desgaste);      // lo que da de sí la goma ahora mismo (1 = en su punto)
    const mu = this.mu = p.mu * Math.max(0.55, carga) * this.goma * muSuelo;

    // Suelos blandos: menos rigidez de deriva
    const kS = 0.35 + 0.65 * Math.min(1, muSuelo);
    // La caída empuja hacia el lado al que se inclina: a la derecha = -y
    const cai = Math.min(1, Math.max(0, (Math.abs(caida) - 0.30) / 0.60)), fl = this.largo = 1 - HOMBRO * cai * cai * (3 - 2 * cai);
    const sx = p.kLong * kS * this.kappa / (mu * fl);
    const sy = (this.kLat * kS * this.alfa - p.kCamber * caida) / mu;
    const rho = this.rho = Math.hypot(sx, sy);
    const g = rho > 1e-6 ? curva(rho) / rho : 1;
    this.Fz = Fz;
    this.Fx = mu * fl * Fz * g * sx;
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
    const Fa = Fz * g * this.kLat * kS * this.alfa;
    this.Mz = -tp * Fa - p.parCaida * Fz * caida * Math.max(0, 1 - rho / 3);
    this.vDes = Math.hypot(Vsx, Vsy);
    return this;
  }

  /** Balance térmico. Se llama a menor frecuencia que las fuerzas. */
  termico(dt, V, Tpista, Taire) {
    const Fd = Math.hypot(this.Fx, this.Fy);
    // Potencia disipada: deslizamiento + histéresis de rodadura
    const p = this.p, q = Math.min(Fd * this.vDes, 26000) * CALOR.desliza * (p.calienta ?? 1);
    const hist = this.Fz * V * CALOR.hist * this.ef.flexa * (p.calienta ?? 1);
    const w = this.peso, area = Math.pow(p.rc / 0.062, 0.75), conv = (5.5 + 1.55 * Math.pow(V, 0.72)) * area;     // la trasera, más ancha, se refresca mejor
    for (let i = 0; i < 3; i++) {
      const T = this.T[i];
      const flujo = w[i] * q + w[i] * hist * 0.6
        - conv * (T - Taire) * CALOR.conv
        - w[i] * Math.min(1, V / 8) * 30 * area * (T - Tpista) * CALOR.pista
        - 26 * (T - this.Tc);
      this.T[i] += dt * flujo / 620;
    }
    const m = (this.T[0] + this.T[1] + this.T[2]) / 3;
    this.Tc += dt * ((26 * 3 * (m - this.Tc)) + hist * CALOR.carcasa - 6.5 * area * (this.Tc - Taire)) / 5200;
    const sobre = Math.max(0, m - p.tOpt - 18) / 30;
    this.desgaste = Math.min(1, this.desgaste + dt * q * (1 + sobre) * 1.8e-7 * (p.gasta ?? 1));
    this.infla();
  }

  get temp() { const w = this.peso; return w[0] * this.T[0] + w[1] * this.T[1] + w[2] * this.T[2]; }
}
