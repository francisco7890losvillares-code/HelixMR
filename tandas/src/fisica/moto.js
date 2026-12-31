/**
 * Dinámica multicuerpo de una moto (11 grados de libertad + motor).
 *
 *   u = [vx vy vz | wx wy wz | dirección | horquilla | basculante | rueda del. | rueda tras.]
 *
 * Cuerpos: chasis, piloto (masa móvil), tija+manillar, conjunto delantero no suspendido,
 * basculante y rueda trasera. Las ecuaciones salen de proyectar Newton-Euler sobre las
 * velocidades generalizadas (método de Kane); cada paso se resuelve M·du = Q - b con Cholesky.
 *
 * Mundo: x = este, y = norte, z = arriba. Inclinación positiva = hacia la derecha,
 * dirección positiva = hacia la izquierda.
 */
import { Neumatico, inversa } from './neumatico.js';
import { Regulador } from './regulador.js';
import { aplica } from './reglaje.js';
import { TC, ABS, CAB, RED, SALVA, GASTA, RETIENE, SUAVIZA, POTENCIA, BASE, REDUCE } from './electronica.js';

const G = 9.81, N = 11;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mezcla = (a, b, t) => a + (b - a) * t;
/** Lo suelto que está el suelo: 0 asfalto o borde pisado, 1 tierra suelta o grava. */
const suelta = (S) => S.suelta ?? (S.tipo === 2 || S.tipo === 3 ? 1 : 0);

function tabla(c, x) {
  if (x <= c[0][0]) return c[0][1];
  for (let i = 1; i < c.length; i++) {
    if (x < c[i][0]) {
      const t = (x - c[i - 1][0]) / (c[i][0] - c[i - 1][0]);
      return c[i - 1][1] + t * (c[i][1] - c[i - 1][1]);
    }
  }
  return c[c.length - 1][1];
}

/** Estado de una rueda que interesa fuera de la física (sonido, humo, HUD...). */
class Rueda {
  constructor(pn) {
    this.neu = new Neumatico(pn); this.pn = pn;
    this.c = [0, 0, 0];          // contacto relativo a la referencia del chasis (mundo)
    this.n = [0, 0, 1]; this.xh = [1, 0, 0]; this.yh = [0, 1, 0];
    this.Fz = 0; this.F = [0, 0, 0]; this.caida = 0; this.V = 0; this.Vsx = 0; this.Vsy = 0;
    this.defl = 0; this.aire = 0; this.giro = 0; this.par = 0; this.abs = 1; this.r = pn.R;
    this.suelo = { z: 0, nx: 0, ny: 0, nz: 1, mu: 1, tipo: 0, rr: 0.015, hint: 0 };
  }
}

export class Moto {
  constructor(ficha, reglaje) {
    this.M = new Float64Array(N * N); this.Q = new Float64Array(N); this.du = new Float64Array(N);
    this.u = new Float64Array(N); this.p = new Float64Array(3); this.q = new Float64Array([1, 0, 0, 0]);
    this.R = new Float64Array(9);
    this.ayudas = { ...BASE, auto: true };                    // niveles de electronica.js y cambio automático
    this.ajusta(ficha, reglaje); this.reset(0, 0, 0, 0);
  }

  /** Toma los datos de una ficha con la puesta a punto de reglaje.js (sin ella, la de fábrica). Después hay que colocar la moto con reset. */
  ajusta(ficha, reglaje) {
    const f = this.f = aplica(ficha, reglaje), e = f.lanzamiento;
    this.ref = [0.65, 0.60];                       // punto de referencia en coordenadas de la moto
    this.sl = [-Math.sin(e), Math.cos(e)];
    this.ce = Math.cos(e);
    // Masa total y reparto
    const cuerpos = [f.chasis, f.horquilla, f.basculante, f.piloto,
      { m: f.ruedaDel.m, c: [f.batalla, f.neumaticos.del.R] }, { m: f.ruedaTras.m, c: [0, f.neumaticos.tras.R] }];
    this.m = cuerpos.reduce((a, b) => a + b.m, 0);
    const xg = cuerpos.reduce((a, b) => a + b.m * b.c[0], 0) / this.m;
    const zg = cuerpos.reduce((a, b) => a + b.m * b.c[1], 0) / this.m;
    this.cdg = [xg, zg];
    const Nf = this.m * G * xg / f.batalla, Nr = this.m * G - Nf;
    this.Nest = [Nf, Nr];
    this.zEjeDel = f.neumaticos.del.R - Nf / f.neumaticos.del.k;
    this.zEjeTras = f.neumaticos.tras.R - Nr / f.neumaticos.tras.k;
    // Punto del eje de dirección y rueda delantera respecto a él (horquilla en posición estática)
    const xs = f.batalla + f.avance, zA = f.direccion;
    this.A = [xs - zA * Math.tan(e) - this.ref[0], zA - this.ref[1]];
    this.rhoF = [f.batalla - this.ref[0] - this.A[0], this.zEjeDel - this.ref[1] - this.A[1]];
    this.rhoU = [f.horquilla.c[0] - this.ref[0] - this.A[0], f.horquilla.c[1] - this.ref[1] - this.A[1]];
    this.P = [f.pivote[0] - this.ref[0], f.pivote[1] - this.ref[1]];
    this.rhoW = [-f.pivote[0], this.zEjeTras - f.pivote[1]];
    this.rhoS = [f.basculante.c[0] - f.pivote[0], f.basculante.c[1] - f.pivote[1]];
    this.cC = [f.chasis.c[0] - this.ref[0], f.chasis.c[1] - this.ref[1]];
    this.cR = [f.piloto.c[0] - this.ref[0], f.piloto.c[1] - this.ref[1]];
    // Precargas: con los muelles de serie, la moto en reposo con piloto queda en la posición estática. Lo que se
    // toque después (muelle, precarga, altura) la sube, la baja o la inclina respecto a ella
    const sd = f.susp.del, st = f.susp.tras, S0 = f.serie.susp, d0 = S0.del, t0 = S0.tras;
    const Pd = (Nf - f.ruedaDel.m * G) * this.ce, Pt = Nr - f.ruedaTras.m * G - f.basculante.m * G * (f.pivote[0] - f.basculante.c[0]) / f.pivote[0];
    this.F0f = Math.max(20, (Pd - d0.k * d0.estatico - d0.k3 * d0.estatico ** 3) * sd.k / d0.k + sd.k * (sd.precarga ?? 0));
    this.F0r = Math.max(20, (Pt - t0.k * t0.estatico - t0.k3 * t0.estatico ** 3) * st.k / t0.k + st.k * (st.precarga ?? 0));
    this.alzaD = sd.alza ?? 0; this.alzaT = st.alza ?? 0;
    const asienta = (F0, q, P) => { let z = 0.03; for (let i = 0; i < 20; i++) z -= (F0 + q.k * z + q.k3 * z ** 3 - P) / (q.k + 3 * q.k3 * z * z); return clamp(z, 0.002, q.recorrido - 0.02); };
    this.zf0 = asienta(this.F0f, sd, Pd); this.zr0 = asienta(this.F0r, st, Pt);
    this.sube = [(sd.estatico + this.alzaD - this.zf0) * this.ce, st.estatico + this.alzaT - this.zr0];       // cuánto queda más alta delante y detrás
    // Cuanto menos avance, menos cuesta tirarla a la curva: levantar la trasera o bajar la delantera la hace más ágil
    const e2 = e + (this.sube[0] - this.sube[1]) / f.batalla, Rd = f.neumaticos.del.R, av = (Rd * Math.sin(e2) - (Rd * Math.sin(e) - f.avance * Math.cos(e))) / Math.cos(e2);
    this.avance = av; this.agil = clamp((f.avance / av) ** 4 * (1 - 0.012 * (f.amortDireccion - f.serie.amortDireccion)), 0.72, 1.32);
    // Inercia de balanceo respecto al centro de gravedad
    this.Iroll = f.chasis.I[0] + f.horquilla.I[0] + f.basculante.I[0] + f.piloto.I[0] + f.ruedaDel.It + f.ruedaTras.It
      + cuerpos.reduce((a, b) => a + b.m * (b.c[1] - zg) ** 2, 0);

    // Inercia de guiñada y reflejos del piloto (LQR por velocidades)
    this.Iyaw = f.chasis.I[2] + f.horquilla.I[2] + f.basculante.I[2] + f.piloto.I[2] + f.ruedaDel.It + f.ruedaTras.It
      + cuerpos.reduce((a, b) => a + b.m * (b.c[0] - xg) ** 2, 0);
    const pt = f.neumaticos.tras;
    this.reg = new Regulador({ m: this.m, h: zg, a: f.batalla - xg, b: xg, Ix: this.Iroll, Iz: this.Iyaw,
      Cr: pt.kLat * Nr, Gr: pt.kCamber * Nr, Hw: f.ruedaDel.Ia / f.neumaticos.del.R + f.ruedaTras.Ia / pt.R, sr: pt.relajLat, tau: 0.042 });

    this.del = new Rueda(f.neumaticos.del);
    this.tras = new Rueda(f.neumaticos.tras);
  }

  /** Coloca la moto derecha en (x, y) mirando hacia rumbo (rad, 0 = este), sobre un suelo con esa pendiente (tanto por uno). */
  reset(x, y, zSuelo, rumbo, v = 0, marcha = 1, pend = 0) {
    const f = this.f;
    this.u.fill(0); this.du.fill(0);
    const c = Math.cos(rumbo), s = Math.sin(rumbo);
    const [hD, hT] = this.sube, a = -Math.atan(pend) - (hD - hT) / f.batalla, ca = Math.cos(a), sa = Math.sin(a), h = this.ref[0] * ca + this.ref[1] * sa, c2 = Math.cos(a / 2), s2 = Math.sin(a / 2), c1 = Math.cos(rumbo / 2), s1 = Math.sin(rumbo / 2);
    this.p[0] = x + c * h; this.p[1] = y + s * h; this.p[2] = zSuelo - this.ref[0] * sa + this.ref[1] * ca + hT;
    this.q[0] = c1 * c2; this.q[1] = -s1 * s2; this.q[2] = c1 * s2; this.q[3] = s1 * c2;
    this.u[0] = v * c * ca; this.u[1] = v * s * ca; this.u[2] = -v * sa;
    this.u[9] = v / f.neumaticos.del.R; this.u[10] = v / f.neumaticos.tras.R;
    this.delta = 0; this.zf = this.zf0; this.zc = -hD / this.ce; this.th = -hT / f.pivote[0]; this.zr = this.zr0;
    this.we = Math.max(f.motor.ralenti * Math.PI / 30, this.u[10] * this.relacion(marcha));
    this.dwe = 0; this.marcha = marcha; this.acoplado = v > 3; this.embrague = v > 3 ? 1 : 0; this.salida = v <= 3; this.Tcl = 0; this._Tprev = 0;
    this.tCambio = 0; this.corteCambio = 0; this.corteTC = 0; this.corteCab = 0;
    this.Tdir = 0; this.Qdir = 0; this.apoyo = 0; this.Feq = 0; this.pideF = 0; this.TfPrev = 0; this.FzTot = this.m * G; this.FzMed = this.FzDir = this.FzPil = this.Nest[0]; this._cg = [this.cdg[0] - this.ref[0], 0, this.cdg[1] - this.ref[1]]; this.caida = false; this.tCaida = 0;
    this.lean = 0; this.leanRate = 0; this.refLean = 0; this.refRate = 0; this.refAcc = 0; this.topeLean = 0.95; this.intL = 0; this.red = 1; this.culpa = { freno: 0, gas: 0, tierra: 0 }; this.aguante = 1; this.sujeta = 1; this.sobra = 0; this.arrastra = 0; this.apuro = { nivel: 0, de: null };
    this.cuerpo = [0, 0, 0]; this.acople = 0; this.CdA = f.aero.CdA;
    this.gasEf = 0; this.parMotor = 0; this.frenoDelEf = 0; this.frenoTrasEf = 0; this.traba = 0;
    this.Tcad = 0; this.roce = []; this.vel = v; this.ax = 0; this.ay = 0; this.golpe = 0;
    this.limitador = false; this.tKm = 0; this.nTerm = 0;
    for (const r of [this.del, this.tras]) { r.abs = 1; r.aire = 0; r.neu.kappa = r.neu.alfa = 0; r.Fz = 0; r.F[0] = r.F[1] = r.F[2] = 0; r.suelo.hint = -1; }
    this.matriz();
  }

  relacion(m = this.marcha) { const f = this.f; return m > 0 ? f.primaria * f.marchas[m - 1] * f.final[0] / f.final[1] : 0; }
  get rpm() { return this.we * 30 / Math.PI; }

  matriz() {
    const [w, x, y, z] = this.q, R = this.R;
    R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - w * z); R[2] = 2 * (x * z + w * y);
    R[3] = 2 * (x * y + w * z); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - w * x);
    R[6] = 2 * (x * z - w * y); R[7] = 2 * (y * z + w * x); R[8] = 1 - 2 * (x * x + y * y);
  }

  /** Punto de la moto (coordenadas de diseño) en el mundo. */
  punto(x, y, z, out = [0, 0, 0]) {
    const R = this.R, a = x - this.ref[0], c = z - this.ref[1];
    out[0] = this.p[0] + R[0] * a + R[1] * y + R[2] * c;
    out[1] = this.p[1] + R[3] * a + R[4] * y + R[5] * c;
    out[2] = this.p[2] + R[6] * a + R[7] * y + R[8] * c;
    return out;
  }

  cambiar(d) {
    const n = this.marcha + d;
    if (n < 1 || n > this.f.marchas.length || this.tCambio > 0) return false;
    if (d < 0 && this.u[10] * this.relacion(n) > this.f.motor.corte * 1.02 * Math.PI / 30) return false; // protege el motor
    this.marcha = n;
    this.tCambio = d > 0 ? 0.055 : 0.11;
    this.corteCambio = d > 0 ? 0.055 : 0;
    this.golpeGas = d < 0 ? 0.11 : 0;
    this.acoplado = false;
    this.embrague = d > 0 ? 0.30 : 0.6;                // el embrague (y la goma de la corona) suavizan el golpe
    return true;
  }

  /**
   * Un paso de simulación (1 ms).
   * ctl: { gas, frenoDel, frenoTras, lean (rad, objetivo), giro (rad de manillar a paso de hombre, + izquierda; si falta, sale de lean) }
   * suelo(x, y, out): rellena out con altura, normal, agarre y tipo de superficie.
   */
  paso(dt, ctl, suelo) {
    const f = this.f, R = this.R, u = this.u, M = this.M, Q = this.Q;
    M.fill(0); Q.fill(0);
    this.matriz();
    const vx = u[0], vy = u[1], vz = u[2], wx = u[3], wy = u[4], wz = u[5];
    const dd = u[6], dzf = u[7], dth = u[8], Wf = u[9], Wr = u[10];
    const exx = R[0], exy = R[3], exz = R[6], eyx = R[1], eyy = R[4], eyz = R[7], ezx = R[2], ezy = R[5], ezz = R[8];

    // ---------- Cinemática ----------
    const s0 = this.sl[0], s1 = this.sl[1];
    const sx = s0 * exx + s1 * ezx, sy = s0 * exy + s1 * ezy, sz = s0 * exz + s1 * ezz; // eje de dirección
    const cd = Math.cos(this.delta), sd = Math.sin(this.delta);
    // Ejes de la horquilla: giran delta alrededor de s
    const sex = s0, sez = s1;
    const fxx = exx * cd + (sy * exz - sz * exy) * sd + sx * sex * (1 - cd);
    const fxy = exy * cd + (sz * exx - sx * exz) * sd + sy * sex * (1 - cd);
    const fxz = exz * cd + (sx * exy - sy * exx) * sd + sz * sex * (1 - cd);
    const fzx = ezx * cd + (sy * ezz - sz * ezy) * sd + sx * sez * (1 - cd);
    const fzy = ezy * cd + (sz * ezx - sx * ezz) * sd + sy * sez * (1 - cd);
    const fzz = ezz * cd + (sx * ezy - sy * ezx) * sd + sz * sez * (1 - cd);
    const ax = eyx * cd + (sy * eyz - sz * eyy) * sd; // eje de la rueda delantera
    const ay = eyy * cd + (sz * eyx - sx * eyz) * sd;
    const az = eyz * cd + (sx * eyy - sy * eyx) * sd;
    const Ax = this.A[0] * exx + this.A[1] * ezx, Ay = this.A[0] * exy + this.A[1] * ezy, Az = this.A[0] * exz + this.A[1] * ezz;
    const zc = this.zc = this.zf - f.susp.del.estatico - this.alzaD;
    const pFx = this.rhoF[0] * fxx + this.rhoF[1] * fzx + zc * sx;
    const pFy = this.rhoF[0] * fxy + this.rhoF[1] * fzy + zc * sy;
    const pFz = this.rhoF[0] * fxz + this.rhoF[1] * fzz + zc * sz;
    const Fx = Ax + pFx, Fy = Ay + pFy, Fz = Az + pFz;
    const pUx = this.rhoU[0] * fxx + this.rhoU[1] * fzx, pUy = this.rhoU[0] * fxy + this.rhoU[1] * fzy, pUz = this.rhoU[0] * fxz + this.rhoU[1] * fzz;
    const ct = Math.cos(this.th), st = Math.sin(this.th);
    const wlx = this.rhoW[0] * ct + this.rhoW[1] * st, wlz = -this.rhoW[0] * st + this.rhoW[1] * ct;
    const slx = this.rhoS[0] * ct + this.rhoS[1] * st, slz = -this.rhoS[0] * st + this.rhoS[1] * ct;
    const Px = this.P[0] * exx + this.P[1] * ezx, Py = this.P[0] * exy + this.P[1] * ezy, Pz = this.P[0] * exz + this.P[1] * ezz;
    const pWx = wlx * exx + wlz * ezx, pWy = wlx * exy + wlz * ezy, pWz = wlx * exz + wlz * ezz;
    const pSx = slx * exx + slz * ezx, pSy = slx * exy + slz * ezy, pSz = slx * exz + slz * ezz;
    const Wx = Px + pWx, Wy = Py + pWy, Wz = Pz + pWz;

    // Piloto: se descuelga hacia el interior y se acopla en recta
    this.moverPiloto(dt, ctl);
    const cu = this.cuerpo, rlx = this.cR[0] + cu[0], rly = cu[1], rlz = this.cR[1] + cu[2];
    const Rx = rlx * exx + rly * eyx + rlz * ezx, Ry = rlx * exy + rly * eyy + rlz * ezy, Rz = rlx * exz + rly * eyz + rlz * ezz;
    const Cx = this.cC[0] * exx + this.cC[1] * ezx, Cy = this.cC[0] * exy + this.cC[1] * ezy, Cz = this.cC[0] * exz + this.cC[1] * ezz;

    // ---------- Masa e inercias ----------
    const cuerpo = this._cuerpo;
    cuerpo.call(this, f.chasis.m, Cx, Cy, Cz, f.chasis.I[0], f.chasis.I[1], f.chasis.I[2], f.chasis.Ixz,
      exx, exy, exz, eyx, eyy, eyz, ezx, ezy, ezz, wx, wy, wz, 0, 0, 0, 0);
    cuerpo.call(this, f.piloto.m, Rx, Ry, Rz, f.piloto.I[0], f.piloto.I[1], f.piloto.I[2], 0,
      exx, exy, exz, eyx, eyy, eyz, ezx, ezy, ezz, wx, wy, wz, 0, 0, 0, 0);
    // w x s, para las aceleraciones aparentes
    const wsx = wy * sz - wz * sy, wsy = wz * sx - wx * sz, wsz = wx * sy - wy * sx;
    { // tija + manillar
      const jx = sy * pUz - sz * pUy, jy = sz * pUx - sx * pUz, jz = sx * pUy - sy * pUx;
      const kx = sy * jz - sz * jy, ky = sz * jx - sx * jz, kz = sx * jy - sy * jx;
      const bx = 2 * dd * (wy * jz - wz * jy) + dd * dd * kx, by = 2 * dd * (wz * jx - wx * jz) + dd * dd * ky, bz = 2 * dd * (wx * jy - wy * jx) + dd * dd * kz;
      const I = f.horquilla.I;
      cuerpo.call(this, f.horquilla.m, Ax + pUx, Ay + pUy, Az + pUz, I[0], I[1], I[2], 0,
        fxx, fxy, fxz, ax, ay, az, fzx, fzy, fzz,
        wx + dd * sx, wy + dd * sy, wz + dd * sz, bx, by, bz, 1,
        6, jx, jy, jz, sx, sy, sz, dd * wsx, dd * wsy, dd * wsz);
    }
    { // conjunto delantero no suspendido (rueda, pinzas, botellas)
      const jx = sy * pFz - sz * pFy, jy = sz * pFx - sx * pFz, jz = sx * pFy - sy * pFx;
      const kx = sy * jz - sz * jy, ky = sz * jx - sx * jz, kz = sx * jy - sy * jx;
      const qx = dd * jx + dzf * sx, qy = dd * jy + dzf * sy, qz = dd * jz + dzf * sz;
      const bx = 2 * (wy * qz - wz * qy) + dd * dd * kx, by = 2 * (wz * qx - wx * qz) + dd * dd * ky, bz = 2 * (wx * qy - wy * qx) + dd * dd * kz;
      const ox = wx + dd * sx, oy = wy + dd * sy, oz = wz + dd * sz;
      this._rueda(f.ruedaDel, Fx, Fy, Fz, ax, ay, az, ox, oy, oz, Wf, bx, by, bz,
        dd * wsx, dd * wsy, dd * wsz, 9, 6, jx, jy, jz, sx, sy, sz, 7, sx, sy, sz);
    }
    const wex = wy * eyz - wz * eyy, wey = wz * eyx - wx * eyz, wez = wx * eyy - wy * eyx;
    { // basculante
      const jx = eyy * pSz - eyz * pSy, jy = eyz * pSx - eyx * pSz, jz = eyx * pSy - eyy * pSx;
      const bx = 2 * dth * (wy * jz - wz * jy) - dth * dth * pSx, by = 2 * dth * (wz * jx - wx * jz) - dth * dth * pSy, bz = 2 * dth * (wx * jy - wy * jx) - dth * dth * pSz;
      const I = f.basculante.I;
      cuerpo.call(this, f.basculante.m, Px + pSx, Py + pSy, Pz + pSz, I[0], I[1], I[2], 0,
        exx, exy, exz, eyx, eyy, eyz, ezx, ezy, ezz,
        wx + dth * eyx, wy + dth * eyy, wz + dth * eyz, bx, by, bz, 1,
        8, jx, jy, jz, eyx, eyy, eyz, dth * wex, dth * wey, dth * wez);
    }
    const jWx = eyy * pWz - eyz * pWy, jWy = eyz * pWx - eyx * pWz, jWz = eyx * pWy - eyy * pWx;
    { // rueda trasera
      const bx = 2 * dth * (wy * jWz - wz * jWy) - dth * dth * pWx, by = 2 * dth * (wz * jWx - wx * jWz) - dth * dth * pWy, bz = 2 * dth * (wx * jWy - wy * jWx) - dth * dth * pWz;
      this._rueda(f.ruedaTras, Wx, Wy, Wz, eyx, eyy, eyz, wx + dth * eyx, wy + dth * eyy, wz + dth * eyz, Wr, bx, by, bz,
        dth * wex, dth * wey, dth * wez, 10, 8, jWx, jWy, jWz, eyx, eyy, eyz, -1, 0, 0, 0);
    }

    // ---------- Suspensiones ----------
    const SD = f.susp.del, ST = f.susp.tras;
    const fric = (v, F) => F * Math.tanh(v / 0.012);
    // hidráulico de una sola pendiente, o de dos: [a baja, a alta velocidad] con el cambio en s.umbral
    const amort = (v, s) => {
      const c = v > 0 ? s.comp : s.reb; if (!c.length) return c * v / Math.sqrt(1 + v * v * 0.35);
      const a = Math.abs(v), u = s.umbral; return Math.sign(v) * (a < u ? c[0] * a : c[0] * u + c[1] * (a - u));
    };
    let Ff = this.F0f + SD.k * this.zf + SD.k3 * this.zf ** 3 + amort(dzf, SD) + fric(dzf, SD.fric);
    if (this.zf < 0.004) Ff += 160e3 * (this.zf - 0.004) + 900 * Math.min(0, dzf);
    if (this.zf > SD.recorrido - 0.012) { const g = this.zf - SD.recorrido + 0.012; Ff += 9e6 * g * g + 1200 * Math.max(0, dzf); }
    Q[7] -= Ff; this.FspringF = Ff;
    const brz = -this.rhoW[0] * ct - this.rhoW[1] * st;
    const zr = ST.estatico + this.alzaT + wlz - this.rhoW[1], dzr = brz * dth;
    let Fr = this.F0r + ST.k * zr + ST.k3 * Math.max(0, zr) ** 3 + amort(dzr, ST) + fric(dzr, ST.fric);
    if (zr < 0.004) Fr += 160e3 * (zr - 0.004) + 900 * Math.min(0, dzr);
    if (zr > ST.recorrido - 0.015) { const g = zr - ST.recorrido + 0.015; Fr += 9e6 * g * g + 1500 * Math.max(0, dzr); }
    Q[8] -= Fr * brz; this.zr = zr; this.dzf = dzf; this.dzr = dzr;

    // ---------- Neumáticos ----------
    const cont = this._contacto;
    cont.call(this, this.del, Fx, Fy, Fz, ax, ay, az, wx + dd * sx, wy + dd * sy, wz + dd * sz,
      vx + wy * Fz - wz * Fy + dd * (sy * pFz - sz * pFy) + dzf * sx,
      vy + wz * Fx - wx * Fz + dd * (sz * pFx - sx * pFz) + dzf * sy,
      vz + wx * Fy - wy * Fx + dd * (sx * pFy - sy * pFx) + dzf * sz, Wf, suelo, dt);
    cont.call(this, this.tras, Wx, Wy, Wz, eyx, eyy, eyz, wx + dth * eyx, wy + dth * eyy, wz + dth * eyz,
      vx + wy * Wz - wz * Wy + dth * jWx, vy + wz * Wx - wx * Wz + dth * jWy, vz + wx * Wy - wy * Wx + dth * jWz, Wr, suelo, dt);
    let Qdir = 0;
    { // fuerza delantera en coordenadas generalizadas
      const r = this.del, F = r.F, c = r.c, m = r.neu.Mz;
      const mx = m * r.n[0], my = m * r.n[1], mz = m * r.n[2];
      Q[0] += F[0]; Q[1] += F[1]; Q[2] += F[2];
      Q[3] += c[1] * F[2] - c[2] * F[1] + mx; Q[4] += c[2] * F[0] - c[0] * F[2] + my; Q[5] += c[0] * F[1] - c[1] * F[0] + mz;
      const dx = c[0] - Ax, dy = c[1] - Ay, dz = c[2] - Az;
      Qdir = sx * (dy * F[2] - dz * F[1] + mx) + sy * (dz * F[0] - dx * F[2] + my) + sz * (dx * F[1] - dy * F[0] + mz);
      Q[6] += Qdir;
      Q[7] += sx * F[0] + sy * F[1] + sz * F[2];
      const rx = c[0] - Fx, ry = c[1] - Fy, rz = c[2] - Fz;
      Q[9] += ax * (ry * F[2] - rz * F[1]) + ay * (rz * F[0] - rx * F[2]) + az * (rx * F[1] - ry * F[0]) + m * (ax * r.n[0] + ay * r.n[1] + az * r.n[2]);
      Q[9] -= Math.tanh(Wf) * r.Fz * r.suelo.rr * (0.6 + 0.4 * r.neu.ef.flexa) * r.r;
    }
    {
      const r = this.tras, F = r.F, c = r.c, m = r.neu.Mz;
      const mx = m * r.n[0], my = m * r.n[1], mz = m * r.n[2];
      Q[0] += F[0]; Q[1] += F[1]; Q[2] += F[2];
      Q[3] += c[1] * F[2] - c[2] * F[1] + mx; Q[4] += c[2] * F[0] - c[0] * F[2] + my; Q[5] += c[0] * F[1] - c[1] * F[0] + mz;
      const dx = c[0] - Px, dy = c[1] - Py, dz = c[2] - Pz;
      Q[8] += eyx * (dy * F[2] - dz * F[1] + mx) + eyy * (dz * F[0] - dx * F[2] + my) + eyz * (dx * F[1] - dy * F[0] + mz);
      const rx = c[0] - Wx, ry = c[1] - Wy, rz = c[2] - Wz;
      Q[10] += eyx * (ry * F[2] - rz * F[1]) + eyy * (rz * F[0] - rx * F[2]) + eyz * (rx * F[1] - ry * F[0]) + m * (eyx * r.n[0] + eyy * r.n[1] + eyz * r.n[2]);
      Q[10] -= Math.tanh(Wr) * r.Fz * r.suelo.rr * (0.6 + 0.4 * r.neu.ef.flexa) * r.r;
    }

    // ---------- Aerodinámica ----------
    const V = Math.hypot(vx, vy, vz);
    const Vl = vx * exx + vy * exy + vz * exz;            // velocidad longitudinal
    this.vel = Vl;
    {
      const q = 0.5 * 1.16 * V, D = q * this.CdA, L = q * V * f.aero.ClA;
      const fx = -D * vx + L * ezx, fy = -D * vy + L * ezy, fz = -D * vz + L * ezz;
      const a = f.aero.x - this.ref[0], c = f.aero.altura - 0.05 * this.acople - this.ref[1];
      const cx = a * exx + c * ezx, cy = a * exy + c * ezy, cz = a * exz + c * ezz;
      Q[0] += fx; Q[1] += fy; Q[2] += fz;
      Q[3] += cy * fz - cz * fy; Q[4] += cz * fx - cx * fz; Q[5] += cx * fy - cy * fx;
    }

    // ---------- Transmisión, frenos ----------
    this._transmision(dt, ctl, Wr, dth, wlx, wlz);
    // Efecto giroscópico del cigüeñal y reacción a su aceleración
    {
      const H = f.motor.inercia * this.we * f.motor.sentido, a = f.motor.inercia * this.dwe * f.motor.sentido;
      Q[3] -= H * wex + a * eyx; Q[4] -= H * wey + a * eyy; Q[5] -= H * wez + a * eyz;
    }

    // ---------- Piloto: equilibrio y manillar ----------
    this.lean = Math.asin(clamp(eyz, -1, 1));
    const hd = 1 / Math.max(1e-6, Math.hypot(eyx, eyy)), dirx = eyy * hd, diry = -eyx * hd;
    this.leanRate = wx * dirx + wy * diry;
    this._referencia(dt, ctl, Vl);
    if (!this.caida) this._piloto(dt, ctl, Vl, dirx, diry, sx, sy, sz, ax, ay, az, Fx, Fy, Fz, Wx, Wy, Wz, Cx, Cy, Cz, Rx, Ry, Rz, wex, wey, wez, Wf, Wr, dd, Qdir);
    else this.Tdir = -2 * dd;
    this.sosten = 0;
    if (this.red > 0.01 && !this.caida && Math.abs(Vl) > 4) {
      // Rodilla y codo: si la moto se tumba más de lo que aguanta la goma, o no obedece al levantarla, el piloto la sostiene.
      // Con el gas o el freno puestos no da abasto (ver _red), y ahí es donde uno se cae
      const sg = this.lean < 0 ? -1 : 1, i = Math.abs(this.lean), cae = Math.max(0, sg * this.leanRate), e1 = i - this.topeLean - 0.03, e2 = i - Math.max(0, sg * this.refLean) - 0.13;
      const T = -sg * this.red * Math.max(e1 > 0 ? clamp(e1 * 9000 + cae * 320 * Math.min(1, e1 / 0.04), 0, 1300) : 0, e2 > 0 ? clamp(e2 * 3200, 0, 700) : 0) * (1 + 0.7 * Math.min(1, Math.max(suelta(this.del.suelo), suelta(this.tras.suelo))));
      Q[3] += T * dirx; Q[4] += T * diry; this.sosten = T;
    }
    Q[6] += this.Tdir - f.amortDireccion * dd * (1 + Math.abs(dd) * 0.25);
    const top = f.topeDireccion;
    if (Math.abs(this.delta) > top) Q[6] -= 6000 * (this.delta - Math.sign(this.delta) * top) + 40 * dd;

    // ---------- Contacto de la carrocería con el suelo ----------
    this._topes(dt, suelo, vx, vy, vz, wx, wy, wz, exx, exy, exz, eyx, eyy, eyz, ezx, ezy, ezz);

    // ---------- Resolver e integrar ----------
    this._resolver();
    const du = this.du;
    for (let i = 0; i < N; i++) u[i] += dt * du[i];
    this.ax = du[0] * exx + du[1] * exy + (du[2] + G) * exz;
    this.ay = du[0] * dirx * 0 + (-du[0] * diry + du[1] * dirx);
    this.p[0] += dt * u[0]; this.p[1] += dt * u[1]; this.p[2] += dt * u[2];
    const q = this.q, h = 0.5 * dt;
    const a = u[3] * h, b = u[4] * h, c = u[5] * h, q0 = q[0], q1 = q[1], q2 = q[2], q3 = q[3];
    q[0] = q0 - a * q1 - b * q2 - c * q3;
    q[1] = q1 + a * q0 + b * q3 - c * q2;
    q[2] = q2 - a * q3 + b * q0 + c * q1;
    q[3] = q3 + a * q2 - b * q1 + c * q0;
    const k = 1 / Math.hypot(q[0], q[1], q[2], q[3]);
    q[0] *= k; q[1] *= k; q[2] *= k; q[3] *= k;
    this.delta += dt * u[6]; this.zf += dt * u[7]; this.th += dt * u[8];
    this.del.giro = (this.del.giro + dt * u[9]) % (Math.PI * 200);
    this.tras.giro = (this.tras.giro + dt * u[10]) % (Math.PI * 200);
    // Temperaturas a 50 Hz
    if (++this.nTerm >= 20) {
      this.nTerm = 0;
      this.del.neu.termico(dt * 20, Math.abs(Vl), this.Tpista ?? 38, this.Taire ?? 24);
      this.tras.neu.termico(dt * 20, Math.abs(Vl), this.Tpista ?? 38, this.Taire ?? 24);
    }
    if (this.caida) this.tCaida += dt;
    else if (V > 5) { // cruzada del todo, o lanzada por los aires al volver a agarrar la trasera, ya no se salva
      const h = Math.hypot(exx, exy) * Math.hypot(vx, vy), cr = h > 1 ? (exx * vx + exy * vy) / h : 1;
      if (cr < 0.62 || (cr < 0.86 && this.del.aire > 0.10 && this.tras.aire > 0.10)) this.tirar(this.del.Fz + this.tras.Fz < 200 ? 'latigazo' : 'carenado');
    }
  }

  /** Añade un cuerpo rígido general a M y b. Las columnas de articulación son opcionales. */
  _cuerpo(m, rx, ry, rz, I1, I2, I3, I13, xx, xy, xz, yx, yy, yz, zx, zy, zz, ox, oy, oz, bx, by, bz, nj,
    j, jx, jy, jz, kx, ky, kz, alx = 0, aly = 0, alz = 0) {
    const M = this.M, Q = this.Q, u = this.u;
    // Inercia en el mundo: I = R diag R^T + producto xz
    const a = I1, b = I2, c = I3, d = I13;
    const Ixx = a * xx * xx + b * yx * yx + c * zx * zx + 2 * d * xx * zx;
    const Iyy = a * xy * xy + b * yy * yy + c * zy * zy + 2 * d * xy * zy;
    const Izz = a * xz * xz + b * yz * yz + c * zz * zz + 2 * d * xz * zz;
    const Ixy = a * xx * xy + b * yx * yy + c * zx * zy + d * (xx * zy + xy * zx);
    const Ixz = a * xx * xz + b * yx * yz + c * zx * zz + d * (xx * zz + xz * zx);
    const Iyz = a * xy * xz + b * yy * yz + c * zy * zz + d * (xy * zz + xz * zy);
    // Aceleración aparente: w x (w x r) + términos de articulación + gravedad
    const wx = u[3], wy = u[4], wz = u[5];
    const cx = wy * rz - wz * ry, cy = wz * rx - wx * rz, cz = wx * ry - wy * rx;
    const Ax = m * (wy * cz - wz * cy + bx), Ay = m * (wz * cx - wx * cz + by), Az = m * (wx * cy - wy * cx + bz + G);
    const Lx = Ixx * ox + Ixy * oy + Ixz * oz, Ly = Ixy * ox + Iyy * oy + Iyz * oz, Lz = Ixz * ox + Iyz * oy + Izz * oz;
    const Tx = oy * Lz - oz * Ly + Ixx * alx + Ixy * aly + Ixz * alz;
    const Ty = oz * Lx - ox * Lz + Ixy * alx + Iyy * aly + Iyz * alz;
    const Tz = ox * Ly - oy * Lx + Ixz * alx + Iyz * aly + Izz * alz;
    this._base(m, rx, ry, rz, Ixx, Iyy, Izz, Ixy, Ixz, Iyz, Ax, Ay, Az, Tx, Ty, Tz);
    if (nj) {
      const hx = Ixx * kx + Ixy * ky + Ixz * kz, hy = Ixy * kx + Iyy * ky + Iyz * kz, hz = Ixz * kx + Iyz * ky + Izz * kz;
      M[j * N] += m * jx; M[j * N + 1] += m * jy; M[j * N + 2] += m * jz;
      M[j * N + 3] += m * (ry * jz - rz * jy) + hx; M[j * N + 4] += m * (rz * jx - rx * jz) + hy; M[j * N + 5] += m * (rx * jy - ry * jx) + hz;
      M[j * N + j] += m * (jx * jx + jy * jy + jz * jz) + kx * hx + ky * hy + kz * hz;
      Q[j] -= jx * Ax + jy * Ay + jz * Az + kx * Tx + ky * Ty + kz * Tz;
    }
  }

  _base(m, rx, ry, rz, Ixx, Iyy, Izz, Ixy, Ixz, Iyz, Ax, Ay, Az, Tx, Ty, Tz) {
    const M = this.M, Q = this.Q;
    M[0] += m; M[N + 1] += m; M[2 * N + 2] += m;
    // bloque w-v = m [r]x  (triángulo inferior: fila w, columna v)
    M[3 * N + 1] -= m * rz; M[3 * N + 2] += m * ry;
    M[4 * N] += m * rz; M[4 * N + 2] -= m * rx;
    M[5 * N] -= m * ry; M[5 * N + 1] += m * rx;
    M[3 * N + 3] += Ixx + m * (ry * ry + rz * rz); M[4 * N + 4] += Iyy + m * (rx * rx + rz * rz); M[5 * N + 5] += Izz + m * (rx * rx + ry * ry);
    M[4 * N + 3] += Ixy - m * rx * ry; M[5 * N + 3] += Ixz - m * rx * rz; M[5 * N + 4] += Iyz - m * ry * rz;
    Q[0] -= Ax; Q[1] -= Ay; Q[2] -= Az;
    Q[3] -= ry * Az - rz * Ay + Tx; Q[4] -= rz * Ax - rx * Az + Ty; Q[5] -= rx * Ay - ry * Ax + Tz;
  }

  /** Rueda: cuerpo de revolución alrededor de (ax, ay, az) que gira a W respecto a su soporte. */
  _rueda(p, rx, ry, rz, ax, ay, az, ox, oy, oz, W, bx, by, bz, alx, aly, alz, js, j, jx, jy, jz, kx, ky, kz, j2, lx, ly, lz) {
    const M = this.M, Q = this.Q, u = this.u, m = p.m, It = p.It, d = p.Ia - p.It;
    const Ixx = It + d * ax * ax, Iyy = It + d * ay * ay, Izz = It + d * az * az, Ixy = d * ax * ay, Ixz = d * ax * az, Iyz = d * ay * az;
    const wx = u[3], wy = u[4], wz = u[5];
    const cx = wy * rz - wz * ry, cy = wz * rx - wx * rz, cz = wx * ry - wy * rx;
    const Ax = m * (wy * cz - wz * cy + bx), Ay = m * (wz * cx - wx * cz + by), Az = m * (wx * cy - wy * cx + bz + G);
    // aceleración angular aparente: la del soporte + W (o x a)
    const gx = alx + W * (oy * az - oz * ay), gy = aly + W * (oz * ax - ox * az), gz = alz + W * (ox * ay - oy * ax);
    const tx = ox + W * ax, ty = oy + W * ay, tz = oz + W * az;
    const Lx = Ixx * tx + Ixy * ty + Ixz * tz, Ly = Ixy * tx + Iyy * ty + Iyz * tz, Lz = Ixz * tx + Iyz * ty + Izz * tz;
    const Tx = ty * Lz - tz * Ly + Ixx * gx + Ixy * gy + Ixz * gz;
    const Ty = tz * Lx - tx * Lz + Ixy * gx + Iyy * gy + Iyz * gz;
    const Tz = tx * Ly - ty * Lx + Ixz * gx + Iyz * gy + Izz * gz;
    this._base(m, rx, ry, rz, Ixx, Iyy, Izz, Ixy, Ixz, Iyz, Ax, Ay, Az, Tx, Ty, Tz);
    // articulación giratoria (dirección o basculante)
    const hx = Ixx * kx + Ixy * ky + Ixz * kz, hy = Ixy * kx + Iyy * ky + Iyz * kz, hz = Ixz * kx + Iyz * ky + Izz * kz;
    M[j * N] += m * jx; M[j * N + 1] += m * jy; M[j * N + 2] += m * jz;
    M[j * N + 3] += m * (ry * jz - rz * jy) + hx; M[j * N + 4] += m * (rz * jx - rx * jz) + hy; M[j * N + 5] += m * (rx * jy - ry * jx) + hz;
    M[j * N + j] += m * (jx * jx + jy * jy + jz * jz) + kx * hx + ky * hy + kz * hz;
    Q[j] -= jx * Ax + jy * Ay + jz * Az + kx * Tx + ky * Ty + kz * Tz;
    // giro propio
    const Ia = p.Ia;
    M[js * N + 3] += Ia * ax; M[js * N + 4] += Ia * ay; M[js * N + 5] += Ia * az;
    M[js * N + j] += Ia * (ax * kx + ay * ky + az * kz);
    M[js * N + js] += Ia;
    Q[js] -= ax * Tx + ay * Ty + az * Tz;
    if (j2 >= 0) { // deslizamiento de la horquilla
      M[j2 * N] += m * lx; M[j2 * N + 1] += m * ly; M[j2 * N + 2] += m * lz;
      M[j2 * N + 3] += m * (ry * lz - rz * ly); M[j2 * N + 4] += m * (rz * lx - rx * lz); M[j2 * N + 5] += m * (rx * ly - ry * lx);
      M[j2 * N + j] += m * (jx * lx + jy * ly + jz * lz);
      M[j2 * N + j2] += m;
      Q[j2] -= lx * Ax + ly * Ay + lz * Az;
    }
  }

  /** Contacto rueda-suelo: toro de radio de corona rc sobre el plano local. */
  _contacto(r, wx, wy, wz, ax, ay, az, ox, oy, oz, vx, vy, vz, W, suelo, dt) {
    const p = r.neu, S = r.suelo, P = this.p;
    let nx = S.nx, ny = S.ny, nz = S.nz;
    const an = ax * nx + ay * ny + az * nz;
    let dx = an * ax - nx, dy = an * ay - ny, dz = an * az - nz;
    const k = 1 / Math.max(1e-6, Math.hypot(dx, dy, dz)); dx *= k; dy *= k; dz *= k;
    const a = p.R - p.rc;
    const tx = wx + dx * a, ty = wy + dy * a, tz = wz + dz * a;      // centro de la sección
    let cx = tx - nx * p.rc, cy = ty - ny * p.rc, cz = tz - nz * p.rc;
    suelo(P[0] + cx, P[1] + cy, S);
    nx = S.nx; ny = S.ny; nz = S.nz;
    // distancia del centro de la sección al plano del suelo bajo el contacto
    const h = (tx - cx) * nx + (ty - cy) * ny + (P[2] + tz - S.z) * nz;
    const defl = p.rc - h;
    r.defl = defl; r.n[0] = nx; r.n[1] = ny; r.n[2] = nz;
    const hc = Math.min(h, p.rc);
    cx = tx - nx * hc; cy = ty - ny * hc; cz = tz - nz * hc;
    r.c[0] = cx; r.c[1] = cy; r.c[2] = cz;
    const sg = clamp(ax * nx + ay * ny + az * nz, -1, 1);
    r.caida = Math.asin(sg);
    // ejes de rodadura
    let xx = ay * nz - az * ny, xy = az * nx - ax * nz, xz = ax * ny - ay * nx;
    const kx = 1 / Math.max(1e-6, Math.hypot(xx, xy, xz)); xx *= kx; xy *= kx; xz *= kx;
    const yx = ny * xz - nz * xy, yy = nz * xx - nx * xz, yz = nx * xy - ny * xx;
    r.xh[0] = xx; r.xh[1] = xy; r.xh[2] = xz; r.yh[0] = yx; r.yh[1] = yy; r.yh[2] = yz;
    // velocidad del punto de contacto sin el giro de la rueda
    const qx = cx - wx, qy = cy - wy, qz = cz - wz;
    const ux = vx + oy * qz - oz * qy, uy = vy + oz * qx - ox * qz, uz = vz + ox * qy - oy * qx;
    const Vx = ux * xx + uy * xy + uz * xz, Vy = ux * yx + uy * yy + uz * yz, Vn = ux * nx + uy * ny + uz * nz;
    r.r = a + p.rc * Math.cos(r.caida) - Math.max(0, defl) / 3;
    r.V = Vx; r.Vsx = Vx - W * r.r; r.Vsy = Vy;
    if (defl <= 0) {
      r.Fz = 0; r.F[0] = r.F[1] = r.F[2] = 0; r.aire += dt;
      r.neu.kappa *= 0.99; r.neu.alfa *= 0.99; r.neu.Fx = r.neu.Fy = r.neu.Mz = r.neu.Fz = 0; r.neu.vDes = 0; r.neu.rho = 0;
      return;
    }
    r.aire = 0;
    let Fz = p.k * defl - r.pn.c * Vn;
    if (Fz < 0) Fz = 0; else if (Fz > 14000) Fz = 14000;
    r.Fz = Fz;
    // La red del límite de inclinación: si sólo se tumba, la goma perdona un poco al pasarse del pico
    const t = r.neu.fuerzas(Fz, Vx, r.Vsx, r.Vsy, r.caida, S.mu * (1 + 0.24 * this.red * suave(0.92, 1.45, r.neu.rho)), dt);
    // Suelos blandos: la rueda se hunde y va apartando piedras, que además la empujan a un lado y a otro. Frena sin gastar agarre
    // (el par que le toca al giro de la rueda lo resta paso() con la resistencia a rodar); despacio cuesta menos, para poder salir
    let fx = t.Fx, fy = t.Fy;
    if (S.tipo === 2 || S.tipo === 3) {
      const V = Math.hypot(Vx, Vy); S.rr *= 0.35 + 0.65 * Math.min(1, V / 8);
      const h = Fz * S.rr / Math.max(1.5, V); fx -= h * Vx; fy += Fz * (S.empuja ?? 0) * Math.min(1, V / 8) - h * Vy;
    }
    r.F[0] = fx * xx + fy * yx + Fz * nx;
    r.F[1] = fx * xy + fy * yy + Fz * ny;
    r.F[2] = fx * xz + fy * yz + Fz * nz;
  }

  /** Motor, embrague, cambio, cadena, control de tracción, ABS y frenos. */
  _transmision(dt, ctl, Wr, dth, wlx, wlz) {
    const f = this.f, mo = f.motor, Q = this.Q, ay = this.ayudas, tr = this.tras, de = this.del;
    const rel = this.relacion(), wIn = rel * (Wr + dth);
    const V = Math.abs(this.vel);
    let gas = this._pide = this.caida ? 0 : clamp(ctl.gas, 0, 1);
    if (this.tCambio > 0) this.tCambio -= dt;
    if (this.corteCambio > 0) { this.corteCambio -= dt; gas = 0; }
    if (this.golpeGas > 0) { this.golpeGas -= dt; if (this.we < wIn) gas = Math.max(gas, 0.75); }

    // Control de tracción: recorta par cuando la trasera patina más de lo previsto
    const inc = Math.abs(this.lean), sj = this.sujeta;
    let corte = 0, tarda = 1;
    if (ay.tc > 0 && V > 2) {
      const obj = TC.desliza[ay.tc] * (1 - 0.35 * Math.min(1, inc / 0.95)), g = 0.65 * sj * suave(0.25, 0.55, inc), mas = Math.min(5, ay.tc + 1);       // mientras aguanta, el piloto afloja el gas: tumbado, es como llevar casi un nivel más
      corte = Math.min(mezcla(TC.quita[ay.tc], TC.quita[mas], g), Math.max(0, tr.neu.kappa - obj) * TC.fuerza[ay.tc] + (tr.neu.kappa > 0.012 ? Math.max(0, tr.neu.rho - mezcla(TC.agarre[ay.tc], TC.agarre[mas], g)) * mezcla(TC.curva[ay.tc], TC.curva[mas], g) : 0));
      tarda = mezcla(TC.tarda[ay.tc], TC.tarda[mas], g);
    }
    this.corteTC += (corte - this.corteTC) * Math.min(1, dt / (corte > this.corteTC ? tarda : 0.13));
    // Anticaballitos: según el nivel, deja la rueda en el suelo, a unos centímetros o a un palmo
    corte = 0;
    if (ay.cab > 0 && V > 1.5) {
      const alza = Math.max(0, -de.defl), sube = -this._cabeceo(), h = CAB.alza[ay.cab];
      if (de.Fz < 220) corte = clamp(5.5 * (alza - h) + 0.9 * sube * (1 - de.Fz / 220) * suave(0.35 * h - 0.03, h, alza), 0, 0.95);
      // al tumbar o levantar la moto hace falta apoyo delante para dirigirla: se recorta gas hasta tenerlo
      const gira = CAB.guia[ay.cab] * Math.min(1, suave(0.10, 0.35, inc) + suave(0.05, 0.16, Math.abs(this.refLean - this.lean)) + suave(0.30, 0.90, Math.abs(this.refRate)));
      const pide = CAB.carga[ay.cab] + 300 * gira + CAB.guia[ay.cab] * 2600 * Math.max(0, Math.abs(this.refLean - this.lean) - 0.06);
      this.FzDir += (de.Fz - this.FzDir) * Math.min(1, dt / 0.05); corte = Math.max(corte, clamp((pide - this.FzDir) / 900 + 2.6 * gira * Math.max(0, de.aire - 0.06), 0, 0.92));
    }
    this.corteCab += (corte - this.corteCab) * Math.min(1, dt / (corte > this.corteCab ? 0.015 : 0.09));
    gas *= 1 - Math.max(this.corteTC, this.corteCab);

    // Retención controlada: tumbado, un hilo de gas evita que el freno motor saque la rueda trasera
    if (ay.tc > 0 && inc > 0.45 && V > 6) {
      const s = suave(0.45, 0.85, inc) * clamp(0.55 + (tr.neu.rho - 0.8) * 1.6, 0.3, 1.5) * (0.4 + 0.6 * clamp(this.rpm / 12000, 0, 1));
      gas = Math.max(gas, 0.135 * s * SUAVIZA[ay.fm]);
    }
    if (ay.tc > 0 && V > 6 && inc > 0.08) gas = Math.max(gas, clamp((-tr.neu.kappa - 0.045) * 7, 0, 0.32) * SUAVIZA[ay.fm]);
    // y el piloto, mientras aguanta, acompaña con el embrague y el gas: si la trasera se clava tumbado y vuelve a agarrar de golpe, lo lanza
    if (sj > 0 && V > 6) gas = Math.max(gas, sj * suave(0.25, 0.55, inc) * clamp((-tr.neu.kappa - SALVA.clava[0]) * SALVA.clava[1], 0, 0.36));

    // Limitador y ralentí
    const rpm = this.rpm;
    if (rpm > mo.corte) this.limitador = true; else if (rpm < mo.corte - 250) this.limitador = false;
    if (this.limitador) gas = 0;
    if (rpm < mo.ralenti + 200 && !this.caida) gas = Math.max(gas, clamp((mo.ralenti + 200 - rpm) / 600, 0, 0.5));
    this.gasEf += (gas - this.gasEf) * Math.min(1, dt / (gas > this.gasEf ? POTENCIA.retardo[ay.pot] : 0.018));
    const lleno = tabla(mo.curva, rpm) * POTENCIA.par[ay.pot], freno = -(mo.freno[0] + mo.freno[1] * rpm / 1000) * RETIENE[ay.fm];
    // El par no es lineal con el puño: a bajo régimen el motor llena antes
    const g = Math.pow(this.gasEf, 0.75 + 0.45 * Math.min(1, rpm / 12000) + POTENCIA.puno[ay.pot]);
    const Te = this.parMotor = freno * (1 - g) * clamp((rpm - 700) / 900, 0, 1) + lleno * g;

    // Embrague automático: al salir patina manteniendo el motor en la zona buena hasta que
    // la rueda alcanza al cigüeñal; tras un cambio de marcha se cierra de forma progresiva.
    const wRal = mo.ralenti * Math.PI / 30;
    if (wIn < wRal * 1.3) this.salida = true;
    if (this.salida) {
      if (ctl.gas > 0.03 && !this.caida) {
        const obj = (2600 + 6300 * ctl.gas) * Math.PI / 30;
        this.embrague = clamp(0.06 + (this.we - obj * 0.72) / (obj * 0.55), 0, 0.62);
      } else if (wIn > wRal * 1.5 && !this.caida) this.embrague = Math.min(0.5, this.embrague + dt * 1.5);
      else this.embrague = Math.max(0, this.embrague - dt * 12);
    } else this.embrague = Math.min(1, this.embrague + dt * 9);
    const cap = mo.embrague * this.embrague, capNeg = Math.min(cap, mo.antirrebote);

    // Par que haría falta para igualar giros en este paso (implícito: no traquetea)
    const Ie = mo.inercia, Iw = f.ruedaTras.Ia, eta0 = f.rendimiento;
    const otra = this.du[10] - this._Tprev * rel * eta0 / Iw;
    let sinc = this.acoplado ? this.Tcl
      : ((this.we - wIn) / dt + Te / Ie - rel * otra) / (1 / Ie + rel * rel * eta0 / Iw);
    if (this.embrague > 0.02 && rel > 0 && this.tCambio <= 0.03 && sinc <= cap * 1.02 && sinc >= -capNeg * 1.02) {
      if (!this.acoplado) this.Tcl = sinc;
      this.acoplado = true;
      if (this.salida && wIn > wRal * 1.3) this.salida = false;
      this.M[10 * N + 10] += Ie * rel * rel;
      this.Q[10] += Ie * rel * (this.we - wIn) / dt;      // absorbe la diferencia de giro que quede
      this._cadena(Te * rel, this.Tcl * rel, wlx, wlz);
    } else {
      this.acoplado = false;
      // Al subir de marcha, la electrónica corta el encendido y frena el cigüeñal: a la rueda le llega un bache corto de par
      // y luego el mismo que llevaba, no la inercia de golpe del motor, que tumbado la haría derrapar
      const sube = !this.salida && this.we > wIn, tira = Math.max(10, 1.1 * lleno * Math.pow(this._pide * (1 - Math.max(this.corteTC, this.corteCab)), 1.1));
      // Al reducir, el golpe de gas pone el cigüeñal al régimen de la marcha nueva y a la rueda le llega poco más que la retención
      // de siempre: con la trasera casi sin peso, el tirón del embrague la bloquearía. Con mucho freno motor (FM 4 y 5) sí se nota
      const baja = !this.salida && this.we < wIn, frena = Math.max(4, -1.1 * freno) + REDUCE[ay.fm];
      const Tc = sinc <= 0 ? -(baja ? Math.min(capNeg, frena) : capNeg) : sube ? Math.min(cap, this.tCambio > 0.022 ? 0.25 * tira : tira) : cap;
      this.Tcl = Tc;
      this.dwe = (Te - Tc) / Ie - (sube ? Math.min(5200, (this.we - wIn) / (4 * dt)) : baja ? -Math.min(4200, (wIn - this.we) / (4 * dt)) : 0);
      this.we = Math.max(this.we + dt * this.dwe, 40);
      this._Tprev = Tc;
      this._cadena(Tc * rel, Tc * rel, wlx, wlz);
    }
    this._acop = this.acoplado; this._rel = rel; this._Te = Te; this._dt = dt;

    // Frenos: ABS por deslizamiento y control para que no se levante la rueda trasera
    let Tf = this.caida ? 0 : clamp(ctl.frenoDel, 0, 1) * f.frenos.del, Tr = this.caida ? 0 : clamp(ctl.frenoTras, 0, 1) * f.frenos.tras;
    if (ay.abs > 0) {
      for (const r of [de, tr]) {
        const obj = ABS.desliza[ay.abs] * (1 - 0.3 * Math.min(1, inc / 0.95)) * (1 + 3 * suelta(r.suelo)), k = -r.neu.kappa;   // en la grava el ABS llega tarde
        let q = 1;
        if (V > 2.5 && r.Fz > 0 && (r === de || ABS.tras[ay.abs])) q = clamp(1 - (k - obj) * 9 - Math.max(0, r.neu.rho - ABS.agarre[ay.abs]) * (k > 0.02 ? 0.8 : 0), 0.04, 1);
        r.abs += (q - r.abs) * Math.min(1, dt / (q < r.abs ? 0.008 : 0.11));
      }
      Tf *= de.abs; Tr *= tr.abs;
      this.sobra = 0;
      if (V > 3 && Tf > 0 && de.Fz > 0) {
        // frenada máxima antes de despegar la trasera, por geometría, menos un término de cabeceo
        const R = this.R, c = de.c, cz = this._cg;
        const hx = R[0], hy = R[3], hh = 1 / Math.max(0.2, Math.hypot(hx, hy));
        const dx = ((c[0] - cz[0]) * hx + (c[1] - cz[1]) * hy) * hh, dz = Math.max(0.3, cz[2] - c[2]);
        const n = ay.abs, pl = Math.max(inc, Math.abs(this.refLean)), entra = suave(0.05, 0.40, pl), quieta = 1 - suave(0.12, 0.50, Math.abs(this.refRate)), lado = Math.min(1, Math.tan(Math.min(1.1, pl)) / (0.95 * tr.neu.mu));
        this.FzTot += (Math.min(this.m * G, de.Fz + tr.Fz) - this.FzTot) * Math.min(1, dt / 0.05);
        // en pleno cambio de dirección la moto se aligera: menos freno
        const agil = 1 - 0.6 * suave(0.7, 1.7, Math.abs(this.leanRate)) * (tr.Fz < 500 ? 1 : 0.4), cab = 260 * Math.max(0, this._cabeceo()), alza = ABS.alza[n] * dx / dz * de.r;
        // Agarre que reserva cada rueda para el apoyo lateral que pide la inclinación. Entero, sólo el ABS más alto, o el piloto mientras aguanta
        const cede = (r, Fz, Fy, min, q) => { const g = Math.max(ABS.guarda[n], q), M = r.neu.mu * Fz, y = Math.min(1, Fy / Math.max(1, M)); return inc > 0.12 && g > 0 ? Math.max(min, mezcla(ABS.curva[n], Math.min(ABS.curva[n], 0.85), q) * M * r.neu.largo * r.r * (1 - g * (1 - Math.sqrt(Math.max(0, 1 - (y / 0.92) ** 2))))) : 1e9; };
        // Freno que cabe delante cuidando la moto: q = 0, lo que la cuida el ABS por su cuenta; q = 1, lo que la cuida el piloto que la lleva bien.
        // Entrando en la curva tiene que quedar peso detrás, que si no la trasera se descoloca (y en un cambio de rasante o al tumbar deprisa la moto
        // pesa menos: cuenta la carga que hay). Tumbada, la trasera aguanta de lado su parte: cuanta más inclinación, menos se la puede descargar
        const cabe = (q) => {
          const cura = Math.max(ABS.peso[n], 520 * q), carga = cura > 0 ? this.m * G * (1 - entra) + this.FzTot * entra : this.m * G, apoyo = 1 - Math.max(ABS.apoya[n] * (1 - 0.6 * quieta), SALVA.apoya * q) * lado;
          return Math.min(Math.max(60, carga * alza * apoyo - cab - Math.max(0, 90 + cura * entra - tr.Fz) * 1.2) * agil * (1 - Math.max(ABS.tumba[n], 0.10 * q) * entra), cede(de, Math.min(this.FzMed, de.Fz * 1.1), this.pideF, 20, q));
        };
        const bien = cabe(1); if (inc > 0.30) this.sobra = Math.min(Tf, Math.max(60, this.m * G * alza)) / Math.max(30, bien);      // cuántas veces más freno se pide del que cabe
        Tf = Math.min(Tf, sj > 0.999 ? bien : cabe(sj)); Tr = Math.min(Tr, cede(tr, tr.Fz, Math.abs(tr.neu.Fy), 0, sj)) * (1 - sj * suave(0.25, 0.55, inc) * suave(SALVA.clava[0], SALVA.clava[0] + 0.03, -tr.neu.kappa));
      }
      // tumbado, el freno entra progresivo para que la horquilla cargue la rueda antes de pedirle nada
      const sube = f.frenos.del * (14 - (14 - Math.min(ABS.sube[ay.abs], 14 - 10.5 * sj)) * Math.min(1, inc / 0.7)) * dt;
      Tf = Math.min(Tf, this.TfPrev + sube);
    } else de.abs = tr.abs = 1;
    this.TfPrev = Tf; this.FzMed += (de.Fz - this.FzMed) * Math.min(1, dt / 0.12);
    this.frenoDelEf = Tf / f.frenos.del; this.frenoTrasEf = Tr / f.frenos.tras;
    // El par de freno nunca invierte el giro en un paso
    Q[9] -= clamp(this.u[9] * f.ruedaDel.Ia / dt * 0.5, -Tf, Tf);
    Q[10] -= clamp(Wr * f.ruedaTras.Ia / dt * 0.5, -Tr, Tr);
    de.par = Tf; tr.par = Tr;
    if (!this.caida && V < 0.6 && this._pide < 0.03) { Q[9] -= clamp(this.u[9] * 60, -80, 80); Q[10] -= clamp(Wr * 60, -80, 80); }
    // Parada con el freno puesto, la pastilla sujeta el disco como un muelle: sin esto se escurriría cuesta abajo muy despacio
    if (!this.caida && V < 0.3 && this._pide < 0.03) { this.traba = clamp(this.traba + Wr * dt, -0.04, 0.04); Q[10] -= clamp(this.traba * 4000, -Tr, Tr); } else this.traba = 0;
  }

  /** Velocidad de cabeceo (positiva = hunde el morro). */
  _cabeceo() { const R = this.R, u = this.u; return u[3] * R[1] + u[4] * R[4] + u[5] * R[7]; }

  /** Tiro de cadena: par sobre la rueda y momento sobre el basculante (antihundimiento). */
  _cadena(Tq, Treal, wlx, wlz) {
    const f = this.f, Q = this.Q, eta = Tq > 0 ? f.rendimiento : 1 / Math.max(0.8, f.rendimiento);
    Q[10] += Tq * eta;
    const rs = f.coronaR, rp = f.pinon.r;
    // centros en el plano de la moto, respecto al pivote
    const kx = f.pinon.c[0] - f.pivote[0], kz = f.pinon.c[1] - f.pivote[1];
    const dx = kx - wlx, dz = kz - wlz, D = Math.hypot(dx, dz), beta = Math.atan2(dz, dx), al = Math.asin((rs - rp) / D);
    const T = Treal * eta / rs;
    this.Tcad = T;
    let Mp;
    if (T >= 0) {
      const t = beta - al, c = Math.cos(t), s = Math.sin(t);
      Mp = T * ((wlz + rs * c) * c - (wlx - rs * s) * s);
    } else {
      const t = beta + al, c = Math.cos(t), s = Math.sin(t);
      Mp = -T * ((wlz - rs * c) * c - (wlx + rs * s) * s);
    }
    Q[8] += Mp;
  }

  /** El piloto se mueve: cuelga hacia dentro, se acopla en recta y se yergue al frenar. */
  moverPiloto(dt, ctl) {
    const c = this.cuerpo, V = Math.abs(this.vel), a = this.f.aero;
    if (this.caida) return;
    const l = clamp(this.refLean / 0.87, -1, 1), act = suave(5, 14, V);
    const fr = Math.min(1, this.frenoDelEf * 1.3 + 0.0), acop = suave(28, 50, V) * suave(0.55, 0.9, ctl.gas) * (1 - Math.min(1, Math.abs(l) * 2.2)) * (1 - fr);
    this.acople += (acop - this.acople) * Math.min(1, dt / 0.28);
    const oy = -0.175 * act * Math.sign(l) * Math.pow(Math.abs(l), 0.8);
    const ox = 0.03 * act + 0.055 * this.acople - 0.075 * fr, oz = -0.03 * Math.abs(l) * act - 0.075 * this.acople + 0.035 * fr;
    const k = Math.min(1, dt / 0.17);
    c[0] += (ox - c[0]) * k; c[1] += (oy - c[1]) * k; c[2] += (oz - c[2]) * k;
    this.CdA = a.CdA + (a.CdAacoplado - a.CdA) * this.acople + (a.CdAerguido - a.CdA) * fr;
  }

  /**
   * Límite de inclinación, siempre puesto, y su red. Tumbar, por sí solo, no tira: el piloto no pide más de lo que aguantan
   * las gomas de lado (con la temperatura y la presión que llevan) y la red perdona los picos. Pero el límite no descuenta lo
   * que gasten el gas o el freno: lo que se pide en curva sale del mismo agarre, y según se usa la red desaparece.
   * Fuera del asfalto no hay red ninguna.
   */
  _limite(dt) {
    const d = this.del, t = this.tras, nd = d.neu, nt = t.neu, tierra = Math.max(suelta(d.suelo), suelta(t.suelo));
    const ud = d.Fz > 60 ? Math.abs(nd.Fx) / (nd.mu * nd.largo * d.Fz) : 0, ut = t.Fz > 60 ? Math.max(nt.Fx, t.par > 20 ? -nt.Fx : 0) / (nt.mu * nt.largo * t.Fz) : 0;
    this._salvada(dt, tierra, ud, ut);
    const meta = Math.max(this.sujeta, (1 - Math.min(1, 1.6 * tierra)) * (1 - suave(RED.freno[0], RED.freno[1], ud)) * (1 - suave(RED.gas[0], RED.gas[1], ut)));
    this.red += (meta - this.red) * Math.min(1, dt / (meta < this.red ? 0.06 : 0.12));
    const bl = 0.885 * (1 - 0.22 * this.red * suave(0.98, 1.35, Math.max(nd.rho, nt.rho * 0.9))) * (1 + 0.186 * tierra);
    const x = Math.min(1.06, Math.atan(bl * Math.min(d.Fz > 80 ? nd.mu : 9, t.Fz > 80 ? nt.mu : 9, 1.85)) * 1.02);
    this.topeLean += (x - this.topeLean) * Math.min(1, dt / (x < this.topeLean ? 0.10 : 0.25));
    // de qué se está pasando, para poder decir por qué se ha caído
    const q = this.culpa, sube = (k, si) => { q[k] = clamp(q[k] + (si ? dt / 0.10 : -dt / 0.9), 0, 1); };
    sube('freno', ud > 0.18 && nd.Fx < 0 && nd.rho > 1.15); sube('gas', nt.Fx > 0 && ut > 0.22 && nt.rho > 1.25); sube('tierra', tierra > 0.12);
  }

  /**
   * Lo que le queda de aguante al piloto (1 = todo). Lo gasta pedir de más con la moto tumbada: freno que no cabe (this.sobra), gas que
   * ya hace deslizar la trasera, ir tumbado o frenando fuera del asfalto, o empeñarse en girar en la grava. Mientras le queda, sujeta la moto; en cuanto se suelta, lo recupera.
   */
  _salvada(dt, tierra, ud, ut) {
    const a = this.ayudas, n = a.salva ?? 0, dura = SALVA.aguanta[n], d = this.del, t = this.tras, inc = Math.abs(this.lean), q = this.apuro;
    if (!dura || this.caida) { this.aguante = this.sujeta = 0; q.nivel = 0; return; }
    const freno = a.abs ? clamp((this.sobra - 1.25) / 0.9, 0, 1) * GASTA[a.abs] : ud > 0.3 && inc > 0.3 ? GASTA[0] : 0, gas = t.neu.Fx > 0 && ut > 0.2 && inc > 0.3 ? clamp((t.neu.rho - SALVA.patina[0]) / SALVA.patina[1], 0, 1) : 0;
    const mu = Math.min(d.Fz > 80 ? d.neu.mu : 9, t.Fz > 80 ? t.neu.mu : 9), lado = Math.tan(Math.min(1.2, inc)) / mu, H = SALVA.hunde, hunde = ((d.suelo.tipo === 3 ? 0.5 : 0) + (t.suelo.tipo === 3 ? 0.5 : 0)) * H[2] * clamp((this.pideLean - H[0]) / H[1], 0, 1) * suave(H[3], H[4], Math.abs(this.vel));   // en la grava, seguir tumbando la clava
    const suelo = Math.max(hunde, tierra > 0.12 ? tierra * clamp((Math.hypot(lado, 1.6 * ud) - 1.25) / 1.0, 0, 1) : 0);
    const roza = clamp((this.arrastra - 500) / 1500, 0, 1), e = Math.max(freno, gas, suelo, roza); this.aguante = clamp(this.aguante + dt * (e > 0.02 ? -e / dura : 1 / SALVA.repone[n]), 0, 1); this.sujeta = suave(0, 0.2, this.aguante); if (hunde > 0.3 && !this.aguante) this.tirar('tierra');
    q.nivel = e > 0.02 ? 1 - this.aguante : 0; if (e > 0.02) q.de = roza >= e ? 'carenado' : suelo >= e ? (1.6 * ud > lado ? 'freno' : 'tierra') : freno >= e ? 'freno' : 'gas';   // lo que hay que soltar
  }

  /** Suaviza la inclinación pedida para que sea alcanzable por una moto de verdad. */
  _referencia(dt, ctl, V) {
    this.pideLean = Math.abs(ctl.lean); this._limite(dt);
    const tope = this.topeLean, obj = this.caida ? this.lean : clamp(ctl.lean, -tope, tope);
    // unos 80 grados por segundo, y algo menos muy deprisa: tumbando más de golpe la moto cae, pesa menos y patina
    const w = 4.6 * this.agil, vmax = (1.40 - 0.50 * suave(35, 75, V)) * this.agil, amax = (8.5 - 3 * suave(35, 75, V)) * this.agil;
    let acc = w * w * (obj - this.refLean) - 2 * w * this.refRate;
    acc = clamp(acc, -amax, amax);
    const nv = clamp(this.refRate + acc * dt, -vmax, vmax);
    this.refAcc = (nv - this.refRate) / dt; this.refRate = nv; this.refLean += nv * dt;
  }

  /**
   * Piloto virtual. A partir de la inclinación pedida decide cuánta fuerza lateral tiene que dar
   * la rueda delantera (equilibrio + reflejos LQR) y mueve el manillar para conseguirla. El
   * contramanillar no está programado: sale solo de la dinámica.
   */
  _piloto(dt, ctl, V, dx, dy, sx, sy, sz, ax, ay, az, Fx, Fy, Fz, Wx, Wy, Wz, Cx, Cy, Cz, Rx, Ry, Rz, wex, wey, wez, Wf, Wr, dd, Qdir) {
    const f = this.f, de = this.del, tr = this.tras, u = this.u, Q = this.Q, cg = this._cg;
    const Va = Math.abs(V);
    // centro de gravedad (chasis + piloto + ruedas)
    const mc = f.chasis.m + f.horquilla.m + f.basculante.m, mr = f.piloto.m, ma = f.ruedaDel.m, mb = f.ruedaTras.m, mt = 1 / (mc + mr + ma + mb);
    const gx = cg[0] = (mc * Cx + mr * Rx + ma * Fx + mb * Wx) * mt, gy = cg[1] = (mc * Cy + mr * Ry + ma * Fy + mb * Wy) * mt, gz = cg[2] = (mc * Cz + mr * Rz + ma * Fz + mb * Wz) * mt;
    // momento de balanceo respecto al c.d.g. de una fuerza en un punto, proyectado en la marcha
    const mom = (c, x, y, z) => { const a = c[0] - gx, b = c[1] - gy, e = c[2] - gz; return (b * z - e * y) * dx + (e * x - a * z) * dy; };
    // efectos giroscópicos de las ruedas y el cigüeñal
    const Hf = f.ruedaDel.Ia * Wf, Hr = f.ruedaTras.Ia * Wr + f.motor.inercia * f.motor.sentido * this.we;
    const ox = u[3] + dd * sx, oy = u[4] + dd * sy, oz = u[5] + dd * sz;
    const gir = -(Hr * wex + Hf * (oy * az - oz * ay)) * dx - (Hr * wey + Hf * (oz * ax - ox * az)) * dy;
    const vert = mom(de.c, de.Fz * de.n[0] + de.neu.Fx * de.xh[0], de.Fz * de.n[1] + de.neu.Fx * de.xh[1], de.Fz * de.n[2] + de.neu.Fx * de.xh[2])
      + mom(tr.c, tr.Fz * tr.n[0] + tr.neu.Fx * tr.xh[0], tr.Fz * tr.n[1] + tr.neu.Fx * tr.xh[1], tr.Fz * tr.n[2] + tr.neu.Fx * tr.xh[2]);
    const brazo = Math.max(0.2, 0.5 * (mom(de.c, de.yh[0], de.yh[1], de.yh[2]) + mom(tr.c, tr.yh[0], tr.yh[1], tr.yh[2])));
    // el término integral quita el error fijo que dejan pendientes, peraltes y frenadas
    const e0 = this.refLean - this.lean, errV = this.refRate - this.leanRate;
    if (Va > 6 && de.Fz > 200 && de.neu.rho < 1.5) this.intL = clamp(this.intL + e0 * dt * 1.8 * Math.max(0, 1 - Math.abs(this.refRate) / 0.3) * Math.max(0, 1 - Math.abs(e0) / 0.22), -0.14, 0.14); else this.intL *= 1 - dt * 2;
    const errL = e0 + this.intL;

    // --- Fuerza lateral de equilibrio para la inclinación actual, con filtro de baches ---
    const eq = -(vert + gir) / brazo;
    this.Feq += (eq - this.Feq) * Math.min(1, dt / 0.03);
    const xr = (tr.c[0] - gx) * dx + (tr.c[1] - gy) * dy, xf = (de.c[0] - gx) * dx + (de.c[1] - gy) * dy;
    const parte = clamp(-xr / Math.max(0.5, xf - xr), 0.2, 0.8), Ef = this.Feq * parte, Er = this.Feq - Ef;
    // guiñada y deriva que corresponden a ese equilibrio
    const Vs = Math.max(3, Va), rss = this.Feq / (this.m * Vs);
    const nt = tr.neu, pt = nt.p, kSr = 0.35 + 0.65 * Math.min(1, tr.suelo.mu);
    let vss = 0;
    if (tr.Fz > 60) vss = -Vs * (inversa(clamp(Er / (nt.mu * tr.Fz), -0.97, 0.97)) * nt.mu + pt.kCamber * tr.caida) / (nt.kLat * kSr);
    vss += -xr * rss;
    const cvx = u[0] + u[4] * gz - u[5] * gy, cvy = u[1] + u[5] * gx - u[3] * gz;
    const vlat = -cvx * dy + cvy * dx;
    const k = this.reg.ganancias(Va), esc = clamp(this.cdg[1] / brazo, 1, 2.2);
    const eF = de.neu.Fy - Ef, eR = tr.neu.Fy - Er;
    const guin = u[5];
    const pide = Ef + esc * (k[0] * errL + k[1] * errV) - k[2] * (vlat - vss) - k[3] * (guin - rss) - k[4] * eF - k[5] * eR
      + this.Iroll * this.refAcc * 0.8 / brazo;
    this.pideF += (Math.abs(pide) - this.pideF) * Math.min(1, dt / 0.05);

    // --- Manillar ---
    const cosl = Math.max(0.3, Math.cos(this.lean));
    let corr = 0, auth = 0;
    if (de.Fz > 40) {
      // Carga con la que cuenta el piloto: sigue los cambios de peso, pero no el rebote de la rueda (unos 11 Hz),
      // que con mucha inclinación volvería a la horquilla a través del manillar y la pondría a patear
      const eFz = de.Fz - this.FzPil; this.FzPil += eFz * Math.min(1, dt / 0.10 * (1 + (eFz / (0.35 * this.FzPil + 80)) ** 2));
      const n = de.neu, p = n.p, muF = n.mu * this.FzPil;
      const x = clamp(n.Fx / muF, -0.98, 0.98), lim = (0.93 + 0.07 * (1 - this.red)) * Math.sqrt(Math.max(0.03, 1 - x * x));
      const y = clamp(pide / muF, -lim, lim);
      const m = Math.max(1e-6, Math.hypot(x, y));
      const kS = 0.35 + 0.65 * Math.min(1, de.suelo.mu);
      const des = (inversa(m) * y / m * n.mu + p.kCamber * de.caida) / (n.kLat * kS);
      // deslizamiento actual sin contar la velocidad de giro del manillar
      const alfaK = -(de.Vsy - dd * this._brazoDir(de, sx, sy, sz)) / Math.max(2.2, Math.abs(de.V));
      corr = clamp((des - alfaK) * cosl / this.ce, -0.30, 0.30);
      auth = suave(40, 260, de.Fz);
    }
    if (auth < 0.35 && Va > 4) { // rueda en el aire (o casi): el manillar, apuntando hacia donde va la moto, para que apoye sin sacudida
      const recta = clamp((de.Vsy - dd * this._brazoDir(de, sx, sy, sz)) / Math.max(4, Math.abs(de.V)) * cosl / this.ce, -0.30, 0.30);
      corr = (corr * auth + recta * (0.35 - auth)) / 0.35; auth = 0.35;
    }
    const lento = 1 - (ctl.giro === undefined ? suave(1.6, 5.0, Va) : suave(3.2, 6.5, Va));      // la salida del box pide un manillar concreto, y manda hasta algo más de velocidad
    if (lento > 0) { // a paso de hombre se gira el manillar directamente
      const obj = ctl.giro ?? clamp(-ctl.lean * 0.9, -0.42, 0.42);
      corr = corr * (1 - lento) + lento * (obj - this.delta);
      auth = Math.max(auth, lento);
    }
    // Rigidez y amortiguación de los brazos; el resto del par lo compensa con retraso humano
    this.Qdir += (Qdir - this.Qdir) * Math.min(1, dt / 0.015);
    const Ka = 800, Ca = 34;
    this.Tdir = clamp(auth * (Ka * corr - this.Qdir) - Ca * dd * (0.3 + 0.7 * auth), -220, 220);

    if (tr.Fz < 60 && Va > 4) Q[5] += clamp(-130 * (guin - rss), -300, 300); // trasera en el aire: que caiga recta
    // Mientras aguanta, el piloto también evita que se le cruce: en la tierra, en cuanto empieza; en el asfalto, sólo si se va mucho
    if (this.sujeta > 0 && Va > 5) {
      const R = this.R, h = Math.hypot(R[0], R[3]) * Math.hypot(u[0], u[1]), be = h > 1 ? (R[0] * u[1] - R[3] * u[0]) / h : 0, k = this.sujeta * Math.max(Math.min(1, Math.max(suelta(de.suelo), suelta(tr.suelo))), 0.6 * suave(0.14, 0.30, Math.abs(be)));
      if (k > 0) Q[5] += k * clamp(2500 * be - 350 * (guin - rss), -SALVA.endereza, SALVA.endereza);
    }

    // --- Apoyo: pies en el suelo al ir parado y cuerpo cuando la delantera va por el aire ---
    let ap = 1 - suave(2.0, 5.5, Va);
    if (tr.Fz > 50) ap = Math.max(ap, 0.55 * (1 - suave(60, 320, de.Fz)));
    this.apoyo = ap;
    if (ap > 0) {
      const I = 140, T = clamp(ap * (I * (36 * errL + 11 * errV) + this.m * G * 0.62 * Math.sin(this.lean) * -1), -2600, 2600);
      Q[3] += T * dx; Q[4] += T * dy;
      if (de.Fz < 60 && Va > 4) Q[5] += clamp(-90 * ap * (guin - rss), -200, 200); // que no se cruce en pleno caballito
    }
  }

  /** Velocidad lateral que mete en el contacto cada rad/s de manillar. */
  _brazoDir(r, sx, sy, sz) {
    const R = this.R, A = this.A;
    const Ax = A[0] * R[0] + A[1] * R[2], Ay = A[0] * R[3] + A[1] * R[5], Az = A[0] * R[6] + A[1] * R[8];
    const x = r.c[0] - Ax, y = r.c[1] - Ay, z = r.c[2] - Az;
    return (sy * z - sz * y) * r.yh[0] + (sz * x - sx * z) * r.yh[1] + (sx * y - sy * x) * r.yh[2];
  }

  /** Puntos duros: estriberas, puños, carenado... Si apoyan fuerte, al suelo. */
  _topes(dt, suelo, vx, vy, vz, wx, wy, wz, exx, exy, exz, eyx, eyy, eyz, ezx, ezy, ezz) {
    this.roce.length = 0; this.arrastra = 0;
    this.golpe *= 0.98;
    if (!this.caida && Math.abs(this.lean) < 0.78 && Math.abs(exz) < 0.6) return;
    const t = this.f.topes, Q = this.Q, S = this._S ?? (this._S = { z: 0, nx: 0, ny: 0, nz: 1, mu: 1, tipo: 0, rr: 0, hint: -1 });
    for (let i = 0; i < t.length; i++) {
      const a = t[i][0] - this.ref[0], b = t[i][1], c = t[i][2] - this.ref[1];
      const rx = a * exx + b * eyx + c * ezx, ry = a * exy + b * eyy + c * ezy, rz = a * exz + b * eyz + c * ezz;
      S.hint = this.tras.suelo.hint;
      suelo(this.p[0] + rx, this.p[1] + ry, S);
      const pen = S.z - (this.p[2] + rz);
      if (pen <= 0) continue;
      const ux = vx + wy * rz - wz * ry, uy = vy + wz * rx - wx * rz, uz = vz + wx * ry - wy * rx;
      const un = ux * S.nx + uy * S.ny + uz * S.nz;
      const estribera = i === 2 || i === 3;
      let Fn = Math.max(0, 42e3 * pen - 900 * un);
      if (Fn > 9000) Fn = 9000;
      if (estribera && !this.caida) Fn = Math.min(Fn, 110);   // la estribera se pliega al rozar
      const tx = ux - un * S.nx, ty = uy - un * S.ny, tz = uz - un * S.nz, vt = Math.hypot(tx, ty, tz);
      const mu = (S.tipo >= 2 ? 0.75 : 0.42) * Fn / Math.max(0.35, vt);
      const fx = Fn * S.nx - mu * tx, fy = Fn * S.ny - mu * ty, fz = Fn * S.nz - mu * tz;
      Q[0] += fx; Q[1] += fy; Q[2] += fz;
      Q[3] += ry * fz - rz * fy; Q[4] += rz * fx - rx * fz; Q[5] += rx * fy - ry * fx;
      this.roce.push({ x: this.p[0] + rx, y: this.p[1] + ry, z: S.z, F: Fn, v: vt, tipo: S.tipo, i });
      if (!this.caida && !estribera) { this.arrastra = Math.max(this.arrastra, Fn); if (Fn > 700 + SALVA.roza * this.sujeta) this.tirar('carenado'); }   // un roce (el canto de un piano) no tira si el piloto aguanta
    }
  }

  /** Al suelo. El motivo es lo que se estaba haciendo de más: freno, gas, tierra, vuelco (hacia atrás), volteo (hacia delante) o protecciones. */
  tirar(motivo) {
    if (this.caida) return;
    if (motivo !== 'protecciones') {
      const q = this.culpa, m = Math.max(q.freno, q.gas), recta = Math.abs(this.lean) < 0.7, morro = this.R[6];             // R[6] = seno del cabeceo: + morro arriba
      if (recta && Math.abs(morro) > 0.55) motivo = morro > 0 ? 'vuelco' : 'volteo';
      else if (motivo === 'carenado') motivo = q.tierra > 0.05 ? 'tierra' : m < 0.05 ? 'carenado' : q.freno >= q.gas ? 'freno' : 'gas';
    }
    this.caida = true; this.tCaida = 0; this.motivo = motivo;
  }

  /** Factorización de Cholesky de la parte inferior de M y resolución. */
  _resolver() {
    const M = this.M, x = this.du, Q = this.Q;
    for (let j = 0; j < N; j++) {
      let d = M[j * N + j];
      for (let k = 0; k < j; k++) d -= M[j * N + k] * M[j * N + k];
      d = Math.sqrt(Math.max(d, 1e-9)); M[j * N + j] = d;
      const inv = 1 / d;
      for (let i = j + 1; i < N; i++) {
        let s = M[i * N + j];
        for (let k = 0; k < j; k++) s -= M[i * N + k] * M[j * N + k];
        M[i * N + j] = s * inv;
      }
    }
    for (let i = 0; i < N; i++) {
      let s = Q[i];
      for (let k = 0; k < i; k++) s -= M[i * N + k] * x[k];
      x[i] = s / M[i * N + i];
    }
    for (let i = N - 1; i >= 0; i--) {
      let s = x[i];
      for (let k = i + 1; k < N; k++) s -= M[k * N + i] * x[k];
      x[i] = s / M[i * N + i];
    }
    if (this._acop) { // motor solidario a la rueda: nuevo giro y par que ha pasado por el embrague
      const dt = this._dt, w = Math.max(20, this._rel * (this.u[10] + dt * x[10] + this.u[8]));
      this.dwe = clamp((w - this.we) / dt, -2e4, 2e4);
      this.we = w;
      const T = this._Te - this.f.motor.inercia * this.dwe;
      this.Tcl += (T - this.Tcl) * Math.min(1, dt / 0.004);
      this._Tprev = T;
    }
  }
}
