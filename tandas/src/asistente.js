/**
 * Del jugador a la moto. Da forma a lo que llega del teclado, el mando o la pantalla y aplica las
 * ayudas de conducción que estén puestas. No toca la física: sólo decide gas, frenos e inclinación.
 */
import { Autopiloto } from './pista/autopiloto.js';
import { ABS } from './fisica/electronica.js';

const G = 9.81, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lleva = (x, obj, sube, baja, dt) => (obj > x ? Math.min(obj, x + sube * dt) : Math.max(obj, x - baja * dt));

export class Asistente {
  constructor(circuito, moto) {
    this.c = circuito; this.m = moto; this.guia = new Autopiloto(circuito, moto, 0.9); this.pide = { gas: 0, frenoDel: 0, frenoTras: 0, lean: 0 }; this.reset();
  }

  reset() { this.dura = 0; this._g = 0; this.obj = 0; this.gas = 0; this.freno = 0; this.tras = 0; this.guia.reset(); }

  /** Inclinación que pide la pista un poco por delante, a la velocidad actual (con signo; + derecha). */
  necesaria() {
    const { guia, c, m } = this, n = c.n, V = m.vel, i = guia.o.i ?? 0, N = Math.ceil(V * 1.15 / (c.L / n)); let mn = 0, mx = 0;
    for (let q = 0; q <= N; q += 2) { const k = guia.k[(i + q) % n]; if (k < mn) mn = k; if (k > mx) mx = k; }
    return [Math.atan(V * V * -mn / G), Math.atan(V * V * mx / G)];   // [derecha, izquierda]
  }

  /**
   * Dirección asistida: el jugador no pide inclinación, pide hacia dónde moverse dentro de la pista.
   * Sin tocar nada la moto sigue a medias la curva y se queda paralela al trazado; al pulsar, apunta
   * hacia ese lado (hasta unos 6 m/s de lado) con toda la inclinación que haga falta.
   */
  sigue(g = 0) {
    const { guia, c, m } = this, n = c.n, V = Math.max(1, m.vel), i = guia.o.i ?? 0, ds = c.L / n, j = (i + Math.round(V * 0.55 / ds)) % n;
    const cr = -m.u[0] * guia.TY[j] + m.u[1] * guia.TX[j], pt = m.u[0] * guia.TX[j] + m.u[1] * guia.TY[j]; if (pt < 0) return null;            // va en sentido contrario
    let k = 0; for (let q = -2; q <= 2; q++) k += guia.k[(j + q * 2 + n) % n] / 5;
    const psi = Math.atan2(cr, pt) - G * Math.tan(clamp(m.lean, -1.1, 1.1)) / V * 0.45, fuera = Math.abs(guia.o.d ?? 0) > c.datos.ancho / 2 + 5, meta = -g * Math.min(fuera ? 0.6 : 0.36, 6.2 / V);
    const dentro = -g * Math.sign(k), f = 0.66 + 0.38 * Math.max(0, dentro) - 0.36 * Math.max(0, -dentro), ay = f * V * V * k - 1.75 * V * clamp(psi - meta, -0.5, 0.5);
    return clamp(-Math.atan(ay / G) * 1.03, -1.02, 1.02);
  }

  /** Dirección libre con teclas: el tope sigue a la curva que viene, con margen para corregir. */
  teclas(dt, g, V) {
    this.dura = g !== 0 && g === this._g ? this.dura + dt : 0; this._g = g; if (!g) return 0; const nec = this.necesaria()[g > 0 ? 0 : 1];
    const base = Math.min(0.46 - 0.31 * suave(10, 60, V), Math.atan((0.34 + 0.55 * clamp(this.dura - 0.5, 0, 1.6)) * Math.max(V, 1.2) / G));   // despacio, sin volantazos
    return g * Math.min(this.m.ayudas.limite ? 1.02 : Math.min(0.90, this.m.topeLean - 0.05), base + 1.12 * nec);       // una tecla no mide: sin límite, tampoco pide más de lo que hay
  }

  /**
   * ent: { giro: -1..1 (+ derecha), analogico, dedo (pantalla táctil), gas, freno, tras } · op: { guiado, asistida, frenada }
   * Rellena ctl { gas, frenoDel, frenoTras, lean }.
   */
  paso(dt, ent, ctl, op) {
    const { m, guia } = this, V = Math.max(0, m.vel), g = ent.giro, inc = Math.abs(m.lean);
    if (op.guiado) guia.desvio = lleva(guia.desvio, -4.2 * g, 3.4, 3.4, dt);          // el jugador elige la línea; la moto la sigue
    guia.ritmo = op.guiado ? 1 : op.asistida ? 0.93 : 0.96;                            // sin guía hace falta margen para corregir
    guia.mandos(dt, this.pide);

    // --- inclinación
    let obj;
    const tope = 1.02 - 0.40 * suave(40, 76, V), directo = ent.analogico ? Math.sign(g) * Math.pow(Math.abs(g), ent.curva ?? 1.3) * tope : this.teclas(dt, g, V);
    if (op.guiado && V > 4) { obj = this.pide.lean + 0.10 * g; this.obj = lleva(this.obj, obj, 5, 5, dt); }
    else {
      const s = op.asistida && V > 3 ? this.sigue(g) : null; obj = s === null ? directo : directo + (s - directo) * suave(4, 9, V);
      const r = ent.analogico || s !== null ? 5 : g === 0 ? 2.2 : obj * this.obj < 0 ? 3.4 : 2.0; this.obj = lleva(this.obj, obj, r, r, dt);
    }
    ctl.lean = this.obj; if (!op.guiado) guia.pide = this.obj;

    // --- gas y frenos
    const dig = !ent.analogico; let gas = ent.gas, fre = ent.freno; if (m.ayudas.abs === 0 && (dig || ent.dedo)) fre *= 0.62;   // sin ABS, una tecla no estruja la maneta: volcaría siempre
    if (m.ayudas.cab === 0 && (dig || ent.dedo)) gas *= 1 - clamp(2.4 * (-m.del.defl - 0.42) + 0.5 * Math.max(0, -m._cabeceo()) * suave(0.10, 0.4, -m.del.defl), 0, 1);   // ni deja el gas a fondo volcando hacia atrás
    this.gas = lleva(this.gas, gas, dig ? 4.2 : 12, dig ? 9 : 14, dt); this.freno = lleva(this.freno, fre, dig ? 4.5 : 12, dig ? 9 : 14, dt); this.tras = lleva(this.tras, ent.tras, 5, 9, dt);
    gas = this.gas; fre = this.freno;
    if (op.frenada && V > 8) { // frena y corta gas cuando se llega pasado a la curva
      const auto = this.pide.frenoDel; if (auto > 0.04 || guia.vObj < V - 0.8) { gas = Math.min(gas, this.pide.gas); fre = Math.max(fre, auto); }
    }
    fre *= 1 - ABS.reparto[m.ayudas.abs] * clamp((inc - 0.30) / 0.55, 0, 1);           // ABS de curva: tumbado reparte agarre
    ctl.gas = fre > 0.05 ? 0 : gas; ctl.frenoDel = fre; ctl.frenoTras = Math.max(this.tras, fre * 0.26);
    return ctl;
  }
}
