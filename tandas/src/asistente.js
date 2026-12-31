/**
 * Del jugador a la moto. Da forma a lo que llega del teclado, el mando o la pantalla y aplica las
 * ayudas de conducción que estén puestas. No toca la física: sólo decide gas, frenos e inclinación.
 */
import { Autopiloto } from './pista/autopiloto.js';
import { Salida } from './pista/box.js';
import { ABS } from './fisica/electronica.js';

const G = 9.81, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lleva = (x, obj, sube, baja, dt) => (obj > x ? Math.min(obj, x + sube * dt) : Math.max(obj, x - baja * dt));

/** Lo que afloja solo un freno o un gas de todo o nada (tecla o pedal en pantalla) al tumbar, qué parte de eso aflojan los gatillos de un mando, y lo que corrige de golpe una tecla de dirección (m/s² de lado, y más si se mantiene). */
export const DOSIS = { freno: [0.45, 0.25], gas: [0.10], mando: 0.6, corrige: [6, 6] };

export class Asistente {
  constructor(circuito, moto) {
    this.c = circuito; this.m = moto; this.guia = new Autopiloto(circuito, moto, 0.9); this.pide = { gas: 0, frenoDel: 0, frenoTras: 0, lean: 0 }; this.reset();
  }

  reset() { this.dura = 0; this._g = 0; this.pulsa = 0; this.lado = 0; this.obj = 0; this.gas = 0; this.freno = 0; this.tras = 0; this.salida = null; this.guia.reset(); }
  /** La moto está en el garaje: hasta la trazada, la dirección la lleva la salida de boxes. */
  desdeBox() { this.reset(); this.salida = new Salida(this.c.box, this.m); }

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
    const tope = DOSIS.corrige[0] + DOSIS.corrige[1] * Math.min(1.2, this.pulsa), dentro = -g * Math.sign(k), f = 0.66 + 0.38 * Math.max(0, dentro) - 0.36 * Math.max(0, -dentro), ay = f * V * V * k - clamp(1.75 * V * clamp(psi - meta, -0.5, 0.5), -tope, tope);
    return clamp(-Math.atan(ay / G) * 1.03, -1.02, 1.02);
  }

  /** Dirección libre con teclas: el tope sigue a la curva que viene, con margen para corregir. */
  teclas(dt, g, V) {
    this.dura = g !== 0 && g === this._g ? this.dura + dt : 0; this._g = g; if (!g) return 0; const nec = this.necesaria()[g > 0 ? 0 : 1];
    const base = Math.min(0.46 - 0.31 * suave(10, 60, V), Math.atan((0.34 + 0.55 * clamp(this.dura - 0.5, 0, 1.6)) * Math.max(V, 1.2) / G));   // despacio, sin volantazos
    return g * Math.min(1.02, base + 1.12 * nec);
  }

  /**
   * ent: { giro: -1..1 (+ derecha), analogico, dedo (pantalla táctil), gas, freno, tras } · op: { guiado, asistida, frenada }
   * Rellena ctl { gas, frenoDel, frenoTras, lean }.
   */
  paso(dt, ent, ctl, op) {
    const { m, guia } = this, V = Math.max(0, m.vel), g = ent.giro, inc = Math.abs(m.lean);
    const lado = Math.abs(g) < 0.1 ? 0 : Math.sign(g); this.pulsa = lado && lado === this.lado ? this.pulsa + dt : 0; this.lado = lado;       // lo que se lleva empujando hacia el mismo lado
    if (op.guiado && !this.salida) { const w = this.c.datos.ancho / 2 - 0.45, z = this.c.traz[guia.o.i ?? 0]; guia.desvio = clamp(lleva(guia.desvio, -4.2 * g, 3.4, 3.4, dt), Math.min(0, -w - z), Math.max(0, w - z)); }          // el jugador elige la línea, sin salirse; la moto la sigue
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
    if ((op.guiado || op.asistida) && (m.del.suelo.tipo === 3 || m.tras.suelo.tipo === 3)) { const x = 0.32 + (op.guiado ? 0 : 0.75 * Math.abs(g)); this.obj = clamp(this.obj, -x, x); }   // en la grava, la ayuda no tumba por su cuenta
    ctl.lean = this.obj; if (!op.guiado) guia.pide = this.obj;

    // --- gas y frenos
    const dig = !ent.analogico; let gas = ent.gas, fre = ent.freno; if (m.ayudas.abs === 0 && (dig || ent.dedo)) fre *= 0.62;   // sin ABS, una tecla no estruja la maneta: volcaría siempre
    if (m.ayudas.cab === 0 && (dig || ent.dedo)) gas *= 1 - clamp(2.4 * (-m.del.defl - 0.42) + 0.5 * Math.max(0, -m._cabeceo()) * suave(0.10, 0.4, -m.del.defl), 0, 1);   // ni deja el gas a fondo volcando hacia atrás
    // Una tecla o un pedal en la pantalla no miden: tumbado, el gas y el freno entran más despacio, para poder soltar a tiempo, y el
    // freno aprieta menos, ya desde que se pide la curva. No llega a salvar: si no se suelta, la rueda se va igual
    const todo = dig || ent.dedo, tumba = suave(0.30, 0.80, inc), D = DOSIS;
    const bl = todo ? 1 : op.guiado || op.asistida ? D.mando : 0;
    if (bl) { fre *= 1 - bl * (D.freno[0] * suave(0.26, 0.80, Math.max(inc, 0.9 * Math.abs(this.obj))) + D.freno[1] * suave(0.78, 1.0, inc)); gas *= 1 - bl * D.gas[0] * suave(0.62, 0.95, inc); }
    this.gas = lleva(this.gas, gas, todo ? 4.2 - 2.0 * tumba : 12, todo ? 9 : 14, dt); this.freno = lleva(this.freno, fre, todo ? 4.5 - 3.1 * tumba : 12, todo ? 9 : 14, dt); this.tras = lleva(this.tras, ent.tras, 5, 9, dt);
    gas = this.gas; fre = this.freno;
    if (op.frenada && V > 8) { // frena y corta gas cuando se llega pasado a la curva
      const auto = this.pide.frenoDel; if (auto > 0.04 || guia.vObj < V - 0.8) { gas = Math.min(gas, this.pide.gas); fre = Math.max(fre, auto); }
    }
    fre *= 1 - ABS.reparto[m.ayudas.abs] * clamp((inc - 0.30) / 0.55, 0, 1);           // ABS de curva: tumbado reparte agarre
    ctl.gas = fre > 0.05 ? 0 : gas; ctl.frenoDel = fre; ctl.frenoTras = Math.max(this.tras, fre * 0.26); ctl.giro = undefined;
    if (this.salida) { if (!this.salida.paso(dt, ent, ctl, op)) this.salida = null; this.obj = ctl.lean; guia.pide = ctl.lean; }
    if (V < 0.4 && ctl.gas < 0.02) ctl.frenoTras = Math.max(ctl.frenoTras, 0.35);           // parado en cuesta, el piloto pisa el freno
    return ctl;
  }
}
