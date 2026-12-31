/**
 * Choques con lo que rodea la pista: protecciones de ruedas, muro de boxes, apoyos del pórtico y edificios.
 * La moto se toma como dos discos (delante y detrás) que reciben un impulso al tocar.
 */
const dentro = (pol, x, y) => { let r = false; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) { const a = pol[i], b = pol[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };

export class Choques {
  constructor(c, edificios) {
    const w = c.datos.ancho / 2, { lado, muro, portico } = c.datos.boxes; this.c = c; this.w = w; this.muro = { a: c.L + muro[0], b: muro[1], d: lado * (w + muro[2]), e: 0.14 };
    this.postes = portico.map(d => { const p = c.punto(c.indice(2), d); return [p[0], p[1], 0.32]; });
    this.casas = edificios.map(e => c.box?.hueco(e) ?? e).map(p => ({ p, x0: Math.min(...p.map(q => q[0])) - 1, x1: Math.max(...p.map(q => q[0])) + 1, y0: Math.min(...p.map(q => q[1])) - 1, y1: Math.max(...p.map(q => q[1])) + 1 }));
    this.o = {}; this.r = { pen: 0, nx: 0, ny: 0 };
  }

  /** ¿Toca algo un disco de radio r en (x, y)? Devuelve { pen, nx, ny } con la normal hacia fuera del obstáculo, o null. */
  mira(x, y, r, hint = -1) {
    const { c, o, w, muro, r: R } = this; c.proyectar(x, y, o, hint);
    let l = o.d >= 0 ? 0 : 1; if (Math.abs(o.d) > c.v(c.libre[l], o)) { c.proyectar(x, y, o, c.cercano(x, y, 90)); l = o.d >= 0 ? 0 : 1; }
    const ad = Math.abs(o.d), sg = l ? -1 : 1, lado = (pen, s) => { R.pen = pen; R.nx = -o.uy * s; R.ny = o.ux * s; return R; };
    const v = c.valla[l][o.i], v2 = c.valla[l][(o.i + 1) % c.n]; if (v > 0 && v2 > 0) { // el muro puede abrirse o cerrarse respecto a la pista: se empuja de través al muro, no a la pista
      const m = (v2 - v) / (c.s[o.i + 1] - c.s[o.i]), q = 1 / Math.sqrt(1 + m * m), pen = (ad + r / q - (w + v + o.t * (v2 - v))) * q; if (pen > 0 && pen < 1.6) { R.pen = pen; R.nx = (o.ux * m + o.uy * sg) * q; R.ny = (o.uy * m - o.ux * sg) * q; return R; } }
    if ((o.s > muro.a || o.s < muro.b) && Math.abs(o.d - muro.d) < r + muro.e) { const s = o.d < muro.d ? -1 : 1; return lado(r + muro.e - Math.abs(o.d - muro.d), s); }
    for (const p of this.postes) { const dx = x - p[0], dy = y - p[1], q = Math.hypot(dx, dy); if (q < r + p[2] && q > 1e-3) { R.pen = r + p[2] - q; R.nx = dx / q; R.ny = dy / q; return R; } }
    for (const e of this.casas) {
      if (x < e.x0 || x > e.x1 || y < e.y0 || y > e.y1 || !dentro(e.p, x, y)) continue; let m = 1e9;
      e.p.forEach((a, i) => { const b = e.p[(i + 1) % e.p.length], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (L * L))), qx = a[0] + dx * t - x, qy = a[1] + dy * t - y, q = Math.hypot(qx, qy); if (q < m) { m = q; R.pen = q + r; R.nx = qx / (q || 1); R.ny = qy / (q || 1); } }); return R;
    }
    return null;
  }

  /** Aparta la moto y le da el rebote. Devuelve la velocidad (m/s) con la que ha dado contra el obstáculo. */
  moto(m, hint = -1) {
    let golpe = 0; const u = m.u, P = this._p ?? (this._p = [0, 0, 0]), e = 0.22, f = m.caida ? 0.45 : 0.18;
    for (const x of [1.42, -0.12]) {
      m.punto(x, 0, 0.45, P); const q = this.mira(P[0], P[1], 0.30, hint); if (!q) continue; const { nx, ny, pen } = q, rx = P[0] - m.p[0], ry = P[1] - m.p[1];
      m.p[0] += nx * pen; m.p[1] += ny * pen; const vx = u[0] - u[5] * ry, vy = u[1] + u[5] * rx, vn = vx * nx + vy * ny; if (vn >= 0) continue; golpe = Math.max(golpe, -vn);
      const tx = -ny, ty = nx, vt = vx * tx + vy * ty, rn = rx * ny - ry * nx, rt = rx * ty - ry * tx, J = -(1 + e) * vn / (1 / m.m + rn * rn / m.Iyaw), T = Math.max(-f * J, Math.min(f * J, -vt / (1 / m.m + rt * rt / m.Iyaw)));
      u[0] += (nx * J + tx * T) / m.m; u[1] += (ny * J + ty * T) / m.m; u[5] += (rn * J + rt * T) / m.Iyaw;
    }
    return golpe;
  }

  /** Lo mismo para el piloto que rueda por el suelo (coordenadas de three). */
  cuerpo(S) { const q = this.mira(S.C.x, -S.C.z, 0.30); if (!q) return; S.C.x += q.nx * q.pen; S.C.z -= q.ny * q.pen; const vn = S.v.x * q.nx - S.v.z * q.ny; if (vn < 0) { S.v.x -= 1.25 * vn * q.nx; S.v.z += 1.25 * vn * q.ny; S.v.x *= .8; S.v.z *= .8; } }
}
