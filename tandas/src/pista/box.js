/**
 * El box: un garaje abierto en la fachada, el suelo que lo une con el carril y el camino hasta la trazada.
 *
 * Tiene ejes propios: t, metros a lo largo de la fachada con el edificio a la izquierda (en el sentido de la marcha, o al revés si los
 * boxes están a la derecha de la pista: sent = 1 o −1), y e, metros hacia dentro del edificio.
 * Lo usan la física (qué se pisa), los choques (el hueco en el edificio) y el escenario (qué se dibuja).
 */
const G = 9.81, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const LIMITE = 60 / 3.6;                          // límite del carril de boxes (m/s)
const GIRO = 5.8, DENTRO = 2.9;                          // radio de la salida y eje trasero al empezar

export class Box {
  constructor(c) {
    const g = c.datos.garaje, [x, y] = g.desde, L = this.L = Math.hypot(g.hasta[0] - x, g.hasta[1] - y);
    this.c = c; this.x = x; this.y = y; this.ux = (g.hasta[0] - x) / L; this.uy = (g.hasta[1] - y) / L; this.nx = -this.uy; this.ny = this.ux;
    this.centro = g.puerta; this.t0 = g.puerta - g.ancho / 2; this.t1 = g.puerta + g.ancho / 2; this.fondo = g.fondo;
    const b = c.datos.boxes; this.lado = b.lado; this.sale = b.limite; this.entra = b.entra; this.meta = b.trazada;   // metros de pista: fin del límite, empieza a entrar y ya en la trazada
    const l = c.pit.map(q => this.local(q[0], q[1])), S = this.sent = l[l.length - 1][0] > l[0][0] ? 1 : -1, k = l.findIndex(q => (q[0] - g.puerta) * S > 0); this.carril = l[k - 1][1] + (l[k][1] - l[k - 1][1]) * (g.puerta - l[k - 1][0]) / (l[k][0] - l[k - 1][0]);   // e del centro del carril frente a la puerta
    const p = this.punto(g.puerta, DENTRO); this.sitio = { x: p[0], y: p[1], rumbo: Math.atan2(-this.ny, -this.nx) }; this._camino();
  }

  punto(t, e) { return [this.x + this.ux * t + this.nx * e, this.y + this.uy * t + this.ny * e]; }
  local(x, y) { const a = x - this.x, b = y - this.y; return [a * this.ux + b * this.uy, a * this.nx + b * this.ny]; }
  /** ¿Es suelo del garaje o la acera que hay entre las puertas y el carril? */
  pisa(x, y) { const [t, e] = this.local(x, y); return e < this.fondo && e > this.carril && t > -2 && t < this.L + 2 && (e < 0.05 || (t > this.t0 && t < this.t1)); }
  /** Asfalto entre el muro de boxes y la fachada: hasta qué separación del borde de la pista llega en s (−1 si ahí no hay). Sólo si el circuito lo trae. */
  ancho(s) { const E = this.c.datos.boxes.explanada; if (!E || s < E[0][0] || s > E[E.length - 1][0]) return -1; const k = Math.max(1, E.findIndex(q => q[0] >= s)), a = E[k - 1], b = E[k]; return a[1] + (b[1] - a[1]) * (s - a[0]) / (b[0] - a[0]); }
  explanada(x, y) { const { c, lado } = this, m = c.datos.boxes; if (!m.explanada) return false; const k = c.cercano(x, y, 40); if (k < 0) return false; const o = c.proyectar(x, y, this._o ??= {}, k), s = o.s > c.L / 2 ? o.s - c.L : o.s, f = o.d * lado - c.datos.ancho / 2; return f > Math.min(m.muro[2], .4) && f < this.ancho(s); }
  /** ¿Queda dentro del edificio, detrás de las puertas? */
  tapa(x, y) { const [t, e] = this.local(x, y); return e > 0.3 && e < 12 && t > 0.3 && t < this.L - 0.3; }
  /** Planta de un edificio con el garaje quitado, si la puerta da a una de sus paredes. */
  hueco(pol) {
    const C = this.punto(this.centro, 0), k = pol.findIndex((a, i) => { const b = pol[(i + 1) % pol.length], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, s = ((C[0] - a[0]) * dx + (C[1] - a[1]) * dy) / L; return s > 0 && s < L && Math.abs((C[0] - a[0]) * dy - (C[1] - a[1]) * dx) / L < 0.6; });
    if (k < 0) return pol; const a = pol[k], b = pol[(k + 1) % pol.length], va = (b[0] - a[0]) * this.ux + (b[1] - a[1]) * this.uy > 0, P = [[this.t0, 0], [this.t0, this.fondo], [this.t1, this.fondo], [this.t1, 0]].map(q => this.punto(...q)); if (!va) P.reverse();
    return [...pol.slice(0, k + 1), ...P, ...pol.slice(k + 1)];
  }

  /** Camino hasta la trazada: recto hasta la puerta, giro al carril, carril y entrada en pista. Un punto por metro, con su curvatura y su velocidad. */
  _camino() {
    const c = this.c, tc = this.centro, ec = this.carril, S1 = this.sent, SALE = this.sale, ENTRA = this.entra, FIN = this.meta, o = {}, P = []; for (let e = DENTRO - .65; e > ec + GIRO; e -= .5) P.push(this.punto(tc, e)); for (let k = 0; k <= 14; k++) { const a = k / 14 * Math.PI / 2; P.push(this.punto(tc + S1 * GIRO * (1 - Math.cos(a)), ec + GIRO * (1 - Math.sin(a)))); }
    const d0 = [0, 0]; for (const q of c.pit) { if ((this.local(q[0], q[1])[0] - tc) * S1 < GIRO + 1) continue; c.proyectar(q[0], q[1], o, c.cercano(q[0], q[1])); if (o.s > ENTRA && o.s < c.L / 2) break; d0[0] = o.s; d0[1] = o.d; P.push(q); }
    // del carril a la trazada, con salida y llegada paralelas a cada uno (Hermite en metros de pista y separación del eje)
    const td = (s) => { const f = c.indice(s), i = f | 0; return c.traz[i] + (f - i) * (c.traz[(i + 1) % c.n] - c.traz[i]); }, h = FIN - d0[0], m0 = -.13 * this.lado * h, m1 = (td(FIN + 4) - td(FIN - 4)) / 8 * h;
    for (let s = d0[0] + 3; s < FIN + 170; s += 3) { const t = Math.min(1, (s - d0[0]) / h), t2 = t * t, t3 = t2 * t, d = s >= FIN ? td(s) : (2 * t3 - 3 * t2 + 1) * d0[1] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * td(FIN) + (t3 - t2) * m1, p = c.punto(c.indice(s), d); P.push([p[0], p[1]]); }
    let q = [P[0]], resto = 1; for (let i = 0; i + 1 < P.length; i++) { let a = P[i]; const b = P[i + 1]; let L = Math.hypot(b[0] - a[0], b[1] - a[1]); while (L >= resto && L > 0) { const t = resto / L; a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; q.push(a); L -= resto; resto = 1; } resto -= L; }
    for (let r = 0; r < 3; r++) q = q.map((a, i) => (i && i + 1 < q.length ? [(q[i - 1][0] + 2 * a[0] + q[i + 1][0]) / 4, (q[i - 1][1] + 2 * a[1] + q[i + 1][1]) / 4] : a));
    const n = this.n = q.length, A = () => new Float64Array(n), X = this.X = A(), Y = this.Y = A(), TX = this.TX = A(), TY = this.TY = A(), K = this.K = A(), S = this.S = A(), V = this.V = A(); q.forEach((a, i) => { X[i] = a[0]; Y[i] = a[1]; });
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), h = Math.hypot(X[b] - X[a], Y[b] - Y[a]); TX[i] = (X[b] - X[a]) / h; TY[i] = (Y[b] - Y[a]) / h; }
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 2), b = Math.min(n - 1, i + 2); K[i] = (TX[a] * TY[b] - TY[a] * TX[b]) / (b - a); c.proyectar(X[i], Y[i], o, c.cercano(X[i], Y[i])); S[i] = o.s; }
    this.enCarril = Math.round(DENTRO - .65 - ec - GIRO + GIRO * Math.PI / 2) + 3; this.libre = S.findIndex((s, i) => i > this.enCarril && s > SALE && s < c.L / 2); this.fin = S.findIndex((s, i) => i > this.libre && s >= FIN);
    for (let i = 0; i < n; i++) V[i] = Math.min(i < this.libre ? LIMITE : 60, Math.sqrt((i < this.libre ? 1.8 : 6) / (Math.abs(K[i]) + 1e-4))); for (let i = n - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 5)); for (let i = 1; i < n; i++) V[i] = Math.min(V[i], Math.sqrt(V[i - 1] ** 2 + (i < this.libre ? 5 : 14)));
  }
}

/** Saca la moto del box: lleva la dirección hasta la trazada y no deja pasar del límite. El gas y el freno son del jugador. */
export class Salida {
  constructor(box, moto) { this.b = box; this.m = moto; this.i = 0; this.lean = 0; this.k = 0; this.desvio = 0; this.suya = false; this.pie = [0, 0, 0]; }
  /** ¿Sigue en vigor el límite de velocidad? */
  get limitada() { return this.i < this.b.libre; }

  /** Rellena ctl.lean y ctl.giro (y recorta el gas). ent, op: como en asistente.js; ctl.gas y los frenos llegan ya puestos. Devuelve false al llegar a la trazada. */
  paso(dt, ent, ctl, op) {
    const { b, m } = this, { X, Y, TX, TY, K, n } = b, V = Math.max(0, m.vel), p = m.punto(0.65, 0, 0, this.pie); let i = this.i;
    while (i + 1 < n && (p[0] - X[i + 1]) * TX[i + 1] + (p[1] - Y[i + 1]) * TY[i + 1] > 0) i++; this.i = i; if (i >= b.fin) { ctl.giro = undefined; return false; }
    const g = Math.abs(ent.giro) < 0.12 ? 0 : ent.giro; if (g && !op.guiado && !op.asistida && i > b.enCarril) this.suya = true;           // en libre, en cuanto se toca la dirección ya en el carril, es del jugador
    const tope = i > b.enCarril ? 1.9 : 0.3; this.desvio += clamp(-g * tope - this.desvio, -1.6 * dt, 1.6 * dt);
    const vo = Math.min(b.V[i], b.V[Math.min(n - 1, i + 1 + Math.round(V * 0.35))]), corto = i < b.enCarril + 6;
    if (this.limitada || !this.suya) ctl.gas = Math.min(ctl.gas, clamp((vo - V) * 0.4 + 0.05, 0, corto ? 0.28 : 1)); if (op.frenada && V > vo + 1) { ctl.frenoDel = Math.max(ctl.frenoDel, clamp((V - vo - 1) * 0.12, 0, 0.4)); ctl.gas = 0; }
    if (this.suya) { ctl.giro = undefined; return true; }
    // La moto tarda en obedecer: se corrige lo que se va a apartar del camino dentro de T segundos, con la curvatura que lleva y la ya pedida
    const at = (q) => Math.max(0, Math.min(n - 1, i + Math.round(q))), h = Math.hypot(m.u[0], m.u[1]) || 1, w = suave(2, 5, V); let hx = m.R[0] * (1 - w) + m.u[0] / h * w, hy = m.R[3] * (1 - w) + m.u[1] / h * w; const z = Math.hypot(hx, hy) || 1; hx /= z; hy /= z;
    const e = -(p[0] - X[i]) * TY[i] + (p[1] - Y[i]) * TX[i] - this.desvio, psi = Math.asin(clamp(TX[i] * hy - TY[i] * hx, -1, 1)), T = 0.12 + 0.42 * suave(1.2, 4.5, V), D = V * T, k0 = V > 1 ? clamp(m.u[5] / V, -0.35, 0.35) : this.k;
    let km = 0; for (let q = 0; q < 5; q++) km += K[at(D * (q + 0.5) / 5)] / 5; const psi1 = psi + D * (0.5 * (k0 + this.k) - km), e1 = e + D * 0.5 * (psi + psi1), l = Math.max(2.3, V / 1.25);
    const k = this.k = clamp(K[at(D + 0.3)] - 1.7 / l * clamp(psi1, -0.7, 0.7) - clamp(e1, -2, 2) / (l * l), -0.30, 0.30);
    const lean = clamp(-Math.atan(V * V * k / G) * 1.03, -0.7, 0.7); this.lean += clamp(lean - this.lean, -2.6 * dt, 2.6 * dt); ctl.lean = this.lean; ctl.giro = clamp(Math.atan(1.4 * k) / 0.91, -0.42, 0.42); return true;
  }
}
