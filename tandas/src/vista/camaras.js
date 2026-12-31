/** Cámaras del juego: tercera persona, dentro del casco, manillar y televisión. */
import * as THREE from 'three';
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ang = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
export const CAMARAS = [{ id: 'tercera', nombre: 'Tercera persona', corto: 'Tercera' }, { id: 'casco', nombre: 'Dentro del casco', corto: 'Casco' }, { id: 'manillar', nombre: 'Manillar' }, { id: 'tv', nombre: 'Televisión' }];

export class Camaras {
  constructor(circuito, altura) {
    this.cam = new THREE.PerspectiveCamera(60, 1, .12, 42000); this.calma = false; this.man = [.86, 1.165, -.17, 72]; this.mira = [.34, .32]; this.circuito(circuito, altura);
  }
  /** Otro circuito: otro suelo y otros puntos de televisión. */
  circuito(circuito, altura) {
    this.c = circuito; this.alt = altura; this.tv = []; this.corta();
    // puntos de televisión: por fuera de la pista, cada 230 m, algo elevados
    const c = circuito, w = c.datos.ancho / 2; for (let s = 60; s < c.L - 60; s += 233) { const i = c.indice(s) | 0; let k = 0; for (let q = -25; q <= 25; q++) k += c.k[(i + q + c.n) % c.n]; const l = k > 0 ? 1 : 0, f = Math.max(9, (c.valla[l][i] || 0) + 3.2, Math.min(c.libre[l][i] - w - 2, 15)), p = c.punto(i, (l ? -1 : 1) * (w + f)); this.tv.push({ s, p: V(p[0], altura(p[0], p[1]) + 2.6 + (s * 7 % 3), -p[1]) }); }
  }
  corta() { this.rum = null; this.vista = null; this.tiron = 0; this.zs = null; this.rolC = 0; this.sac = 0; this.iTV = -1; this.fov = null; }

  /** Campo visual vertical que mantiene un mínimo horizontal en pantallas estrechas. */
  _fov(v, minH) { const a = this.cam.aspect, h = 2 * Math.atan(Math.tan(v * Math.PI / 360) * a) * 180 / Math.PI; return h >= minH ? v : Math.min(100, 2 * Math.atan(Math.tan(minH * Math.PI / 360) / a) * 180 / Math.PI); }

  actualiza(dt, id, m, M, s, { atras = false, sube = 0 } = {}) {
    const cam = this.cam, c = this.c, vel = Math.max(0, m.vel), R = m.R, B = m.punto(.65, 0, 0), dir0 = Math.atan2(R[3], R[0]), dirV = vel > 2.5 ? Math.atan2(m.u[1], m.u[0]) : dir0, hd = Math.abs(ang(dirV - dir0)) > 1.2 ? dir0 : dirV;
    if (this.rum === null) { this.rum = hd; this.zs = B[2]; this.vista = 0; } this.rum = ang(this.rum + ang(hd - this.rum) * (1 - Math.exp(-dt * (4.5 + vel * .10)))); this.zs += (B[2] - this.zs) * (1 - Math.exp(-dt * 14));
    const n = c.n, i = c.indice(s) | 0, j = (i + Math.round((vel * .85 + 4) * n / c.L)) % n, giro = ang(Math.atan2(c.ty[j], c.tx[j]) - Math.atan2(c.ty[i], c.tx[i])), cae = m.caida; this.vista += ((cae ? 0 : giro) - this.vista) * (1 - Math.exp(-dt * 3.2)); let fov = 60, near = .12;
    if (cae && id !== 'tv') id = 'tercera';
    if (id === 'tercera') {
      this.tiron += (clamp(m.ax * .034, -.34, .40) - this.tiron) * (1 - Math.exp(-dt * 3.5)); const h = this.rum + clamp(this.vista, -.7, .7) * .30 + (atras ? Math.PI : 0), dist = 3.15 + .55 * suave(15, 70, vel) + (atras ? .5 : this.tiron) + (cae ? 2.2 : 0), cx = Math.cos(h), sy = Math.sin(h), lat = m.lean * .30;
      const x = B[0] - cx * dist + sy * lat * .8, y = B[1] - sy * dist - cx * lat * .8; let z = this.zs + 1.40 + (cae ? .8 : 0); const suelo = this.alt(x, y); z = Math.max(z, suelo + .45); this.sac += ((z - this.zs) - this.sac) * (this.sac ? 1 - Math.exp(-dt * 8) : 1); z = Math.max(this.zs + this.sac, suelo + .40);
      cam.position.set(x, z, -y); const mz = cae ? .5 : .70; cam.up.set(0, 1, 0); cam.lookAt(B[0] + cx * 2.4 + sy * lat, this.zs + mz, -(B[1] + sy * 2.4 - cx * lat)); this.rolC += ((atras || cae ? 0 : m.lean) * .20 - this.rolC) * (1 - Math.exp(-dt * 6)); cam.rotateZ(-this.rolC); fov = this._fov(50 + 15 * suave(12, 72, vel), 46);
    } else if (id === 'casco') {
      const ac = suave(.36, 1, M.ac), o = V(-.125, 0, -.015).applyQuaternion(M.qCab).add(M.pCab); M.piloto.updateWorldMatrix(true, false); const P = V(o.x, o.z, -o.y).applyMatrix4(M.piloto.matrixWorld); cam.position.copy(P);
      // la mirada va hacia la salida de la curva, sin perder de vista la moto; el cuello endereza parte de la inclinación
      const y = this.rum + clamp(this.vista * this.mira[0], -this.mira[1], this.mira[1]) + (atras ? Math.PI : 0), pend = clamp((c.z[j] - c.z[i]) / Math.max(12, vel * .85 + 4), -.10, .10), cab = -.245 + .16 * ac + pend * .8 + .03 * M.pose.fr; const f = V(Math.cos(y) * Math.cos(cab), Math.sin(cab), -Math.sin(y) * Math.cos(cab)); cam.up.set(0, 1, 0); cam.lookAt(P.clone().add(f)); this.rolC += (m.lean * (this.calma ? .25 : .52) - this.rolC) * (1 - Math.exp(-dt * 9)); cam.rotateZ(atras ? this.rolC : -this.rolC); fov = this._fov(74 + 5 * suave(20, 72, vel), 60); near = .10;
    } else if (id === 'manillar') {
      M.chasis.updateWorldMatrix(true, false); const q = new THREE.Quaternion(), p = V(), e = V(); M.chasis.matrixWorld.decompose(p, q, e); cam.position.copy(V(this.man[0], this.man[1], 0).applyMatrix4(M.chasis.matrixWorld)); const b = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.man[2], -Math.PI / 2 + (atras ? Math.PI : 0), 0, 'YXZ')); cam.quaternion.copy(q).multiply(b); cam.updateMatrixWorld(); fov = this._fov(this.man[3] + 5 * suave(20, 72, vel), 60); near = .08; this.rolC = m.lean;
    } else {
      let b = this.iTV, d = b < 0 ? 1e9 : Math.abs(((this.tv[b].s - s + 1.5 * c.L) % c.L) - .5 * c.L); if (b < 0 || d > 150) { let mejor = 1e9; this.tv.forEach((q, k) => { const e = ((q.s - s + 1.5 * c.L) % c.L) - .5 * c.L, f = Math.abs(e - 62); if (f < mejor) { mejor = f; b = k; } }); this.iTV = b; }
      const P = this.tv[b].p, T = V(B[0], B[2] + .7, -B[1]); this.mTV = this.mTV && this.bTV === b ? this.mTV.lerp(T, 1 - Math.exp(-dt * 16)) : T.clone(); this.bTV = b; cam.position.copy(P); cam.up.set(0, 1, 0); cam.lookAt(this.mTV); fov = clamp(2 * Math.atan(3.6 / P.distanceTo(T)) * 180 / Math.PI * 1.15, 4.5, 58); near = 1;
    }
    this.fov = this.fov === null || id === 'tv' ? fov : this.fov + (fov - this.fov) * (1 - Math.exp(-dt * 5)); if (this.ult !== id) { this.fov = fov; this.ult = id; } cam.fov = this.fov; cam.near = near; if (sube > 0 && id !== 'tv') cam.setViewOffset(1000 * cam.aspect, 1000, 0, 1000 * sube, 1000 * cam.aspect, 1000); else if (cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }

  /** Moto en el expositor: se gira con el dedo, el ratón o el stick derecho. v = { az, el, d } alrededor de la moto (d = 1 la encaja en la pantalla), alto = 0..1 al enseñar el piloto y tapa = parte de abajo que ocupa el panel. */
  vitrina(v, m) {
    const cam = this.cam, E = cam.aspect, fov = E < .9 ? 50 : 36, t = Math.tan(fov * Math.PI / 360), D = v.d * Math.max((.80 + .17 * v.alto) / (t * (1 - v.tapa)), 1.10 / (t * E)), a = Math.atan2(m.R[3], m.R[0]) + v.az, ce = Math.cos(v.el), cer = clamp((1 - v.d) / .6, 0, 1), B = m.punto(.68 + .36 * cer * Math.cos(v.az), 0, .55 + .10 * cer + .19 * v.alto * (1 - cer)), x = B[0] + Math.cos(a) * ce * D, y = B[1] + Math.sin(a) * ce * D;
    cam.position.set(x, Math.max(B[2] + Math.sin(v.el) * D, this.alt(x, y) + .10), -y); cam.up.set(0, 1, 0); cam.lookAt(B[0], B[2], -B[1]); cam.fov = fov; cam.near = .05; cam.setViewOffset(1000 * E, 1000, 0, 500 * v.tapa, 1000 * E, 1000); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }

  /** Paseo alrededor de la moto parada (menú). */
  paseo(t, M, m) {
    const cam = this.cam, a = Math.atan2(m.R[3], m.R[0]) + .62 + Math.sin(t * .11) * .55, h = .62 + .26 * Math.sin(t * .083 + 1), d = 3.35 + .35 * Math.sin(t * .07), B = m.punto(.66, 0, .56), E = cam.aspect, an = E < .8;
    const D = d * (an ? 1.5 : 1), x = B[0] + Math.cos(a) * D, y = B[1] + Math.sin(a) * D; cam.position.set(x, Math.max(B[2] + h * .8, this.alt(x, y) + .25), -y); cam.up.set(0, 1, 0); cam.lookAt(B[0], B[2] + .02, -B[1]); cam.fov = this._fov(38, 34); cam.near = .12; cam.updateProjectionMatrix();
    // deja sitio al menú: la moto queda a la derecha (o arriba en vertical)
    const W = 1000 * E, H = 1000; if (an) cam.setViewOffset(W, H, 0, H * .20, W, H); else cam.setViewOffset(W, H, -W * .17, 0, W, H); cam.updateMatrixWorld();
  }
}
