/** Humo, polvo, chispas, marcas de goma, línea de trazada y visera del casco. */
import * as THREE from 'three';
import { SOL, lienzoTextura } from './nucleo.js';
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

/** Partículas en un búfer circular: la CPU sólo escribe las que nacen; el movimiento lo hace la GPU. */
export class Particulas {
  constructor(escena, n = 700) {
    const g = new THREE.BufferGeometry(), A = (k, t) => { const a = new THREE.BufferAttribute(new Float32Array(n * t), t); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }; this.n = n; this.i = 0; this.a = [A('position', 3), A('aV', 3), A('aT', 4), A('aC', 4)]; this.a[2].array.fill(-100);
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uE: { value: 1 } },
      vertexShader: `attribute vec3 aV; attribute vec4 aT, aC; uniform float uT, uE; varying vec4 vC; varying float vG;
void main() { float e = uT - aT.x, k = e / aT.y; if (k < 0. || k > 1.) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
  float r = aT.w < 0. ? 0.35 : 2.1; vec3 p = position + aV * (1. - exp(-r * e)) / r; if (aT.w < 0.) p.y -= 4.9 * e * e; vec4 q = modelViewMatrix * vec4(p, 1.);
  float s = aT.w < 0. ? aT.z : mix(aT.z, aT.w, sqrt(k)); gl_PointSize = clamp(s * uE / -q.z, 1., 420.); vC = vec4(aC.rgb, aC.a * smoothstep(0., .035, e) * pow(1. - k, 1.6) * smoothstep(.2, 1.2, -q.z)); vG = aT.w < 0. ? 1. : 0.; gl_Position = projectionMatrix * q; }`,
      fragmentShader: `varying vec4 vC; varying float vG; void main() { vec2 p = gl_PointCoord * 2. - 1.; float d = length(p); if (d > 1.) discard; float a = mix(smoothstep(1., .0, d) * (0.75 + .25 * sin(p.x * 5. + vC.r * 40.) * sin(p.y * 4. + vC.g * 30.)), 1. - d * .5, vG); gl_FragColor = vec4(vC.rgb, vC.a * a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    this.p = new THREE.Points(g, this.m); this.p.frustumCulled = false; this.p.renderOrder = 6; escena.add(this.p); this.min = n; this.max = -1;
  }
  /** x,y,z en el mundo físico; v velocidad; t0/t1 tamaño inicial y final (t1 < 0 = chispa). */
  nace(x, y, z, vx, vy, vz, vida, t0, t1, r, g, b, a) { const i = this.i, [P, U, T, C] = this.a; this.i = (i + 1) % this.n; P.setXYZ(i, x, z, -y); U.setXYZ(i, vx, vz, -vy); T.setXYZW(i, this.m.uniforms.uT.value, vida, t0, t1); C.setXYZW(i, r, g, b, a); this.min = Math.min(this.min, i); this.max = Math.max(this.max, i); }
  actualiza(dt, alto, fov) { this.m.uniforms.uT.value += dt; this.m.uniforms.uE.value = alto / (2 * Math.tan(fov * Math.PI / 360)); if (this.max >= 0) { for (const a of this.a) { a.addUpdateRange(this.min * a.itemSize, (this.max - this.min + 1) * a.itemSize); a.needsUpdate = true; } this.min = this.n; this.max = -1; } }
}

/** Marcas negras en el asfalto: una cinta circular de tramos por rueda. */
export class Marcas {
  constructor(escena, n = 900) {
    this.n = n; this.i = 0; const g = new THREE.BufferGeometry(); this.P = new THREE.BufferAttribute(new Float32Array(n * 12), 3); this.C = new THREE.BufferAttribute(new Float32Array(n * 16), 4); const I = new Uint32Array(n * 6); for (let k = 0; k < n; k++) I.set([k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3], k * 6); g.setAttribute('position', this.P); g.setAttribute('color', this.C); g.setIndex(new THREE.BufferAttribute(I, 1));
    this.o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); this.o.frustumCulled = false; this.o.renderOrder = 2; escena.add(this.o); this.ult = [null, null]; this.toca = false;
  }
  /** Rueda k en (x,y,z) con ancho w, dirección (dx,dy) e intensidad a (0 = no marca). */
  pisa(k, x, y, z, dx, dy, w, a) {
    const u = this.ult[k]; if (a <= .02) { this.ult[k] = null; return; } const nx = -dy * w / 2, ny = dx * w / 2, q = [x + nx, z + .008, -(y + ny), x - nx, z + .008, -(y - ny), a]; if (!u) { this.ult[k] = q; return; } if ((u[0] - q[0]) ** 2 + (u[2] - q[2]) ** 2 < .05) return;
    const i = this.i, P = this.P.array, C = this.C.array; this.i = (i + 1) % this.n; P.set([u[0], u[1], u[2], u[3], u[4], u[5], q[3], q[4], q[5], q[0], q[1], q[2]], i * 12); for (let j = 0; j < 4; j++) { C[i * 16 + j * 4] = C[i * 16 + j * 4 + 1] = C[i * 16 + j * 4 + 2] = .012; C[i * 16 + j * 4 + 3] = (j < 2 ? u[6] : a) * .62; }
    this.P.addUpdateRange(i * 12, 12); this.C.addUpdateRange(i * 16, 16); this.toca = true; this.ult[k] = q;
  }
  actualiza() { if (this.toca) { this.P.needsUpdate = this.C.needsUpdate = true; this.toca = false; } }   // three borra los tramos al subirlos
  borra() { this.C.array.fill(0); this.C.clearUpdateRanges(); this.C.needsUpdate = true; this.ult = [null, null]; }
}

/** Penumbra bajo la moto: el cielo que ella misma le tapa al suelo. Es lo que la pega al asfalto donde no da el sol. */
export class Penumbra {
  constructor(escena) {
    const t = lienzoTextura(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 2, 32, 32, 31); [[0, 1], [.35, .82], [.65, .36], [1, 0]].forEach(([a, o]) => q.addColorStop(a, `rgba(0,0,0,${o})`)); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }, { aniso: 4 }), g = new THREE.BufferGeometry(); this.P = new THREE.BufferAttribute(new Float32Array(12), 3); g.setAttribute('position', this.P); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }); this.o = new THREE.Mesh(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = 1; escena.add(this.o);
  }
  /** Va de rueda a rueda y se corre hacia el lado al que se tumba la moto. */
  actualiza(m, fuerza) {
    this.o.visible = !m.caida; if (m.caida) return; const A = m.tras, B = m.del, x0 = m.p[0] + A.c[0], y0 = m.p[1] + A.c[1], x1 = m.p[0] + B.c[0], y1 = m.p[1] + B.c[1], L = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / L, uy = (y1 - y0) / L, l = Math.sin(m.lean), W = .36 + .16 * Math.abs(l), d = -.34 * l, a = this.P.array;
    [[-.42, -W], [-.42, W], [L + .40, W], [L + .40, -W]].forEach(([u, v], i) => { a[i * 3] = x0 + ux * u - uy * (v + d); a[i * 3 + 1] = (u < 0 ? A : B).suelo.z + .03; a[i * 3 + 2] = -(y0 + uy * u + ux * (v + d)); }); this.P.needsUpdate = true; this.m.opacity = fuerza;
  }
}

/** Línea de trazada: verde = gas, ámbar = suelta, roja = frena, según la velocidad a la que se llega. */
export class Linea {
  constructor(escena, c, guia) {
    this.c = c; const n = c.n, P = new Float32Array((n + 1) * 6), D = new Float32Array((n + 1) * 6), I = [], w = .29; let s = 0;
    for (let i = 0; i <= n; i++) { const q = i % n, x = guia.X[q], y = guia.Y[q], nx = -guia.TY[q], ny = guia.TX[q]; for (const k of [0, 1]) { const e = k ? -w : w, X = x + nx * e, Y = y + ny * e, j = i * 2 + k; P.set([X, c.altura(X, Y) + .018, -Y], j * 3); D.set([i === n ? c.L : c.s[q], guia.v[q], e / w], j * 3); } if (i < n) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aD', new THREE.BufferAttribute(D, 3)); g.setIndex(I); this.L = c.L;
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10, uniforms: { uS: { value: 0 }, uV: { value: 0 }, uL: { value: c.L } },
      vertexShader: 'attribute vec3 aD; varying vec3 vD; varying float vZ; void main(){ vD = aD; vec4 p = modelViewMatrix * vec4(position, 1.); vZ = -p.z; gl_Position = projectionMatrix * p; }',
      fragmentShader: `uniform float uS, uV, uL; varying vec3 vD; varying float vZ; void main() { float d = mod(vD.x - uS + uL, uL); if (d < 4. || d > 260.) discard; float f = fract((vD.x + abs(vD.z) * .75) / 3.4), b = fwidth((vD.x + abs(vD.z) * .75) / 3.4), a = smoothstep(0., b, f) * smoothstep(.56 + b, .56, f); a = mix(a, .56, clamp(b * 1.6, 0., 1.));
  float e = uV - vD.y; vec3 c = mix(vec3(.10, .62, .05), vec3(.95, .55, .02), smoothstep(-1.6, .6, e)); c = mix(c, vec3(.92, .035, .015), smoothstep(.8, 3.6, e));
  a *= smoothstep(4., 14., d) * smoothstep(260., 150., d) * (1. - .35 * abs(vD.z)); gl_FragColor = vec4(c * 1.15, a * .74);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); this.o = new THREE.Mesh(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = 3; escena.add(this.o);
  }
  /** Otra moto: la misma línea con sus velocidades. */
  velocidades(guia) { const a = this.o.geometry.attributes.aD, n = guia.v.length; for (let i = 0; i < a.count; i++) a.setY(i, guia.v[(i >> 1) % n]); a.needsUpdate = true; }
  retira() { this.o.removeFromParent(); this.o.geometry.dispose(); this.m.dispose(); }
  actualiza(s, v, ver) { this.o.visible = ver; this.m.uniforms.uS.value = s; this.m.uniforms.uV.value = v; }
}

/** Interior del casco: el borde de la ventana, la espuma y la pantalla, dibujados encima de todo. */
export class Visera {
  constructor(escena) {
    this.m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uA: { value: 1.7 }, uM: { value: new THREE.Vector2() }, uSol: { value: new THREE.Vector3() }, uR: { value: 0 } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `uniform float uA, uR; uniform vec2 uM; uniform vec3 uSol; varying vec2 vP;
float h(vec2 p){ p = fract(p * vec2(127.1, 311.7)); p += dot(p, p + 34.5); return fract(p.x * p.y); }
void main() {
  float an = max(uA, 1.05), c = cos(uR), s = sin(uR); vec2 p = vec2(vP.x * uA, vP.y); p = mat2(c, -s, s, c) * p - uM; vec2 q = vec2(abs(p.x) / (an * 1.045), p.y);
  float arr = .925 - .10 * q.x * q.x, aba = -.985 + .10 * q.x * q.x + .115 * exp(-pow(p.x / .30, 2.)); float lado = pow(clamp(q.x, 0., 2.), 5.);
  float y = q.y > 0. ? q.y / arr : q.y / aba; float d = pow(pow(abs(y), 5.) + lado, .2) - 1.;                     // < 0 = se ve
  float px = fwidth(d) * 1.2, borde = smoothstep(-px, px, d); float luz = clamp(dot(normalize(vec2(p.x, -p.y) + 1e-4), uSol.xy) * .5 + .5, 0., 1.) * step(0., uSol.z * .0 + 1.);
  vec3 esp = vec3(.0085, .009, .010) * (.7 + .6 * h(floor(gl_FragCoord.xy / 2.))) ; float canto = smoothstep(.045, .0, d) ; esp += vec3(.030, .031, .033) * canto * (.35 + luz) + vec3(.02) * smoothstep(.012, .0, abs(d - .052)) * luz; esp *= smoothstep(.9, .0, d) * .8 + .2;
  float tinte = .05 + .10 * smoothstep(-.22, .0, d); vec3 pant = vec3(.004, .005, .007); float br = smoothstep(.55, 1., p.y) * .035;
  gl_FragColor = vec4(mix(pant + br * vec3(.6, .7, .9), esp, borde), mix(tinte, 1., borde));
#include <colorspace_fragment>
}` }); this.o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m); this.o.frustumCulled = false; this.o.renderOrder = 1000; this.o.visible = false; escena.add(this.o); this.v = new THREE.Vector2();
  }
  actualiza(dt, ver, cam, m) {
    this.o.visible = ver; if (!ver) return; const u = this.m.uniforms; u.uA.value = cam.aspect; const s = SOL.clone().transformDirection(cam.matrixWorldInverse); u.uSol.value.copy(s);
    // el casco se mueve un poco sobre la cabeza: frenadas, tirones y baches
    const tx = clamp(-m.leanRate * .018, -.03, .03), ty = clamp(m.ax * .0032, -.035, .03) + clamp((m.zf - .04) * .12, -.012, .012); this.v.x += (tx - this.v.x) * (1 - Math.exp(-dt * 7)); this.v.y += (ty - this.v.y) * (1 - Math.exp(-dt * 7)); u.uM.value.copy(this.v); u.uR.value = clamp(-m.leanRate * .012, -.02, .02);
  }
}
