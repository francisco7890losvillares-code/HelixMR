/** Constructores de geometría estática: volúmenes de color y placas con textura de un atlas. */
import * as THREE from 'three';
const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

/** Volúmenes pintados por vértice. Coordenadas del circuito (x este, y norte, z arriba). */
export class Obra {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.color = lin; }
  quad(a, b, c, d, n, col) { const k = this.p.length / 3; for (const q of [a, b, c, d]) { this.p.push(q[0], q[2], -q[1]); this.n.push(n[0], n[2], -n[1]); this.c.push(...col); } this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  /** Caja centrada en planta, apoyada en z; rumbo = dirección de lx. */
  caja(x, y, z, lx, ly, lz, rumbo, color, techo) {
    const c = Math.cos(rumbo), s = Math.sin(rumbo), P = (u, v, w) => [x + c * u - s * v, y + s * u + c * v, z + w], a = lx / 2, b = ly / 2, k = lin(color), t = techo ? lin(techo) : k;
    this.quad(P(a, -b, 0), P(a, b, 0), P(a, b, lz), P(a, -b, lz), [c, s, 0], k); this.quad(P(-a, b, 0), P(-a, -b, 0), P(-a, -b, lz), P(-a, b, lz), [-c, -s, 0], k);
    this.quad(P(a, b, 0), P(-a, b, 0), P(-a, b, lz), P(a, b, lz), [-s, c, 0], k); this.quad(P(-a, -b, 0), P(a, -b, 0), P(a, -b, lz), P(-a, -b, lz), [s, -c, 0], k);
    this.quad(P(-a, -b, lz), P(a, -b, lz), P(a, b, lz), P(-a, b, lz), [0, 0, 1], t); if (z > 0.5) this.quad(P(-a, b, 0), P(a, b, 0), P(a, -b, 0), P(-a, -b, 0), [0, 0, -1], k);
    return this;
  }
  /** Prisma de planta poligonal cualquiera. Las alturas pueden ser funciones de (x, y), para seguir la pendiente; con suelo = color se cierra por debajo. */
  prisma(pol, z0, z1, color, techo, suelo) {
    const A = (z, a) => (typeof z === 'function' ? z(a[0], a[1]) : z);
    let q = pol.slice(); if (THREE.ShapeUtils.area(q.map(a => new THREE.Vector2(a[0], a[1]))) < 0) q.reverse();
    const k = lin(color), t = lin(techo ?? color); q.forEach((a, i) => { const b = q[(i + 1) % q.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; this.quad([a[0], a[1], A(z0, a)], [b[0], b[1], A(z0, b)], [b[0], b[1], A(z1, b)], [a[0], a[1], A(z1, a)], [(b[1] - a[1]) / L, -(b[0] - a[0]) / L, 0], k); });
    const V = q.map(a => new THREE.Vector2(a[0], a[1])), F = THREE.ShapeUtils.triangulateShape(V, []), tapa = (z, n, col, orden) => { const b0 = this.p.length / 3; for (const a of q) { this.p.push(a[0], A(z, a), -a[1]); this.n.push(0, n, 0); this.c.push(...col); } for (const f of F) this.i.push(...orden.map(k => b0 + f[k])); };
    tapa(z1, 1, t, [0, 1, 2]); if (suelo) tapa(z0, -1, lin(suelo), [0, 2, 1]); return this;
  }
  /** Tejado a cuatro aguas / carpa sobre una planta rectangular. */
  carpa(x, y, z, lx, ly, h, rumbo, color) {
    const c = Math.cos(rumbo), s = Math.sin(rumbo), P = (u, v, w) => [x + c * u - s * v, y + s * u + c * v, z + w], a = lx / 2, b = ly / 2, k = lin(color), O = P(0, 0, h), e = [P(a, -b, 0), P(a, b, 0), P(-a, b, 0), P(-a, -b, 0)];
    e.forEach((p, i) => { const q = e[(i + 1) % 4], u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [O[0] - p[0], O[1] - p[1], O[2] - p[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], L = Math.hypot(...n); this.quad(p, q, O, O, n.map(w => w / L), k); }); return this;
  }
  cilindro(x, y, z, r, h, color, lados = 8, r2 = r) {
    const k = lin(color); for (let i = 0; i < lados; i++) { const a = i / lados * 6.28318, b = (i + 1) / lados * 6.28318, m = (a + b) / 2; this.quad([x + r * Math.cos(a), y + r * Math.sin(a), z], [x + r * Math.cos(b), y + r * Math.sin(b), z], [x + r2 * Math.cos(b), y + r2 * Math.sin(b), z + h], [x + r2 * Math.cos(a), y + r2 * Math.sin(a), z + h], [Math.cos(m), Math.sin(m), 0], k); } return this;
  }
  malla(mat) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i);
    return new THREE.Mesh(g, mat ?? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide }));
  }
}

/** Placas rectangulares que toman su dibujo de una región [x, y, ancho, alto] (píxeles) del atlas. */
export class Placas {
  constructor(W, H) { this.W = W; this.H = H; this.dos = null; this.p = []; this.n = []; this.t = []; this.i = []; }
  /** Esquinas inferiores a → b (vistas de frente, de izquierda a derecha) y alturas z. */
  placa(a, b, za, zb, alto, reg, doble = false) {
    if (doble) { const D = this.dos ??= new Placas(this.W, this.H); D.placa(a, b, za, zb, alto, reg); D.placa(b, a, zb, za, alto, reg); return; }   // dos caras: cada una se lee por su lado
    const k = this.p.length / 3, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L, u0 = (reg[0] + 1) / this.W, u1 = (reg[0] + reg[2] - 1) / this.W, v1 = 1 - (reg[1] + 1) / this.H, v0 = 1 - (reg[1] + reg[3] - 1) / this.H;
    for (const [q, z, u, v] of [[a, za, u0, v0], [b, zb, u1, v0], [b, zb + alto, u1, v1], [a, za + alto, u0, v1]]) { this.p.push(q[0], z, -q[1]); this.n.push(nx, 0, -ny); this.t.push(u, v); }
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  /** Repite un módulo a lo largo de a → b. */
  serie(a, b, z, alto, modulo, regs) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / modulo)); for (let i = 0; i < n; i++) { const P = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; this.placa(P(i / n), P((i + 1) / n), z, z, alto, Array.isArray(regs[0]) ? regs[i % regs.length] : regs); } }
  malla(mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2)); g.setIndex(this.i); return new THREE.Mesh(g, mat); }
}
