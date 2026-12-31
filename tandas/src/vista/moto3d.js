/** Moto y piloto en 3D: traduce el estado de la física a la posición de cada pieza y de cada hueso. */
import * as THREE from 'three';
import { parcheVertices, creaPaleta, ponPaleta } from './modelos.js';
import { decoracion } from './decoraciones.js';
import { lienzoTextura } from './nucleo.js';
import { AJUSTES } from '../fisica/electronica.js';

const aT = (p, o = new THREE.Vector3()) => o.set(p[0], p[2], -p[1]);              // diseño → three
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), mezcla = (a, b, t) => a + (b - a) * t, suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** Dibujo del neumático de pista: centro con pocas canaletas y hombros casi lisos. */
function texturaGoma(aniso) {
  const W = 512, H = 1024, pinta = (g, base, surco, brillo) => {
    g.fillStyle = base; g.fillRect(0, 0, W, H); if (brillo) { const q = g.createLinearGradient(0, 0, 0, H); [[0, '#fff'], [.09, '#e9e9e9'], [.13, '#cfcfcf'], [.24, '#b2b2b2'], [.5, '#d2d2d2'], [.76, '#b2b2b2'], [.87, '#cfcfcf'], [.91, '#e9e9e9'], [1, '#fff']].forEach(a => q.addColorStop(...a)); g.fillStyle = q; g.fillRect(0, 0, W, H); }
    else { const q = g.createLinearGradient(0, 0, 0, H); [[0, 'rgba(0,0,0,.35)'], [.10, 'rgba(0,0,0,.30)'], [.125, 'rgba(120,112,104,.20)'], [.30, 'rgba(110,104,98,.10)'], [.5, 'rgba(128,122,114,.24)'], [.70, 'rgba(110,104,98,.10)'], [.875, 'rgba(120,112,104,.20)'], [.90, 'rgba(0,0,0,.30)'], [1, 'rgba(0,0,0,.35)']].forEach(a => q.addColorStop(...a)); g.fillStyle = q; g.fillRect(0, 0, W, H); let s = 7; for (let i = 0; i < 2600; i++) { s = (s * 48271) % 2147483647; const x = s % W; s = (s * 48271) % 2147483647; const y = H * .12 + (s % (H * .76)); g.fillStyle = i & 1 ? 'rgba(255,250,240,.045)' : 'rgba(0,0,0,.10)'; g.fillRect(x, y, 3 + (s % 9), 1 + (s % 2)); } }
    g.strokeStyle = surco; g.lineCap = 'round';
    for (const m of [0, 1]) for (const [x0, y0, x1, y1, x2, y2, w] of [[40, .47, 210, .40, 330, .235, 13], [300, .455, 400, .39, 560, .30, 12], [420, .245, 470, .215, 500, .175, 9], [170, .235, 215, .205, 240, .17, 8]]) for (const d of [-W, 0, W]) { const f = (y) => (m ? 1 - y : y) * H, k = m ? W / 2 : 0, X = (x) => ((x + k) % (2 * W)) + d; g.lineWidth = w; g.beginPath(); g.moveTo(X(x0), f(y0)); g.quadraticCurveTo(X(x0) + x1 - x0, f(y1), X(x0) + x2 - x0, f(y2)); g.stroke(); }
  };
  const o = { repetir: true, aniso }, a = lienzoTextura(W, H, g => pinta(g, '#3b3a39', '#070707', false), o), r = lienzoTextura(W, H, g => pinta(g, '#dddddd', '#ffffff', true), { ...o, srgb: false }); for (const t of [a, r]) { t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(9, 1); } return [a, r];
}

/** Pantalla TFT de la moto, dibujada en un lienzo: cuentavueltas, marcha, velocidad, tiempo y los cinco ajustes de la electrónica. */
export class Cuadro {
  constructor(ficha) { this.f = ficha; this.c = document.createElement('canvas'); this.c.width = 640; this.c.height = 390; this.g = this.c.getContext('2d'); this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 8; this.pinta({ rpm: 0, marcha: 0, kmh: 0, tiempo: '', mejor: '', gas: 0, freno: 0 }); }
  pinta(e) {
    const g = this.g, W = 640, H = 390, M = this.f.motor, max = 17000, x0 = 22, L = W - 44, fr = clamp(e.rpm / max, 0, 1), zr = M.zonaRoja / max, F = (w, n) => `${w} ${n}px "Tandas Cifras", "Saira Condensed", "Arial Narrow", Arial, sans-serif`, T = (w, n) => `${w} ${n}px "Saira Condensed", "Arial Narrow", Arial, sans-serif`; g.textBaseline = 'alphabetic';
    const f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#0b1014'); f.addColorStop(1, '#030507'); g.fillStyle = f; g.fillRect(0, 0, W, H);
    // cuentavueltas: barra que crece hacia la zona roja
    const alto = (k) => { const a = Math.min(1, k / .62); return 30 + 50 * a * a * (3 - 2 * a); }; for (let i = 0; i < 85; i++) { const k = i / 85, on = k < fr, h = alto(k); g.fillStyle = k >= zr ? (on ? '#ff2a1c' : '#4c1511') : on ? (k > .74 ? '#ffc022' : '#f4f7f9') : '#1c252c'; g.fillRect(x0 + k * L, 94 - h, L / 85 - 1.6, h); }
    g.textAlign = 'center'; for (let k = 0; k <= 16; k += 2) { g.fillStyle = k * 1000 >= M.zonaRoja ? '#ff6a58' : '#8d9aa4'; g.font = F(600, 22); g.fillText(k, x0 + k * 1000 / max * L, 116); }
    // marcha y velocidad
    const cambio = e.rpm > M.subir - 500; g.fillStyle = cambio ? (e.rpm > M.subir ? '#ff2a1c' : '#ffc022') : '#131b21'; g.beginPath(); g.roundRect(22, 132, 132, 156, 12); g.fill(); g.fillStyle = cambio ? '#05070a' : e.marcha === 0 ? '#59e04a' : '#ffffff'; g.font = e.marcha === 0 ? T(800, 158) : F(800, 158); g.fillText(e.marcha === 0 ? 'N' : e.marcha, 88, 266);
    g.textAlign = 'right'; g.fillStyle = '#ffffff'; g.font = F(800, 150); g.fillText(Math.round(e.kmh), 408, 260); g.fillStyle = '#8d9aa4'; g.font = T(700, 25); g.fillText('km/h', 408, 287);
    // tiempo, mejor vuelta, freno y gas
    g.textAlign = 'left'; g.fillStyle = '#ffffff'; g.font = /\d/.test(e.tiempo) ? F(800, 42) : T(800, 40); g.fillText(e.tiempo, 436, 168); g.fillStyle = '#7bd12e'; g.font = F(600, 28); g.fillText(e.mejor, 436, 202);
    for (const [y, v, c] of [[222, e.freno, '#ff4a35'], [256, e.gas, '#8fdc34']]) { g.fillStyle = '#1c252c'; g.fillRect(436, y, 182, 22); g.fillStyle = c; g.fillRect(436, y, 182 * clamp(v, 0, 1), 22); }
    // electrónica
    const n = AJUSTES.length, w = (L - (n - 1) * 6) / n; AJUSTES.forEach((a, i) => { const x = x0 + i * (w + 6), sel = a.id === e.ajuste, toca = sel && e.toca, corta = e.corta?.[a.id]; g.fillStyle = toca ? '#8fdc34' : corta ? '#ffc022' : '#131b21'; g.fillRect(x, 306, w, 66); if (sel && !toca) { g.fillStyle = '#8fdc34'; g.fillRect(x, 366, w, 6); } const osc = toca || corta; g.textAlign = 'left'; g.fillStyle = osc ? '#05070a' : '#aeb9c1'; g.font = T(700, 30); g.fillText(a.sigla, x + 10, 350); g.textAlign = 'right'; g.fillStyle = osc ? '#05070a' : '#ffffff'; g.font = F(800, 46); g.fillText(e.ay?.[a.id] ?? '', x + w - 11, 356); });
    this.t.needsUpdate = true;
  }
}

const luzEm = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= diffuseColor.rgb; diffuseColor.rgb *= .2;'); };

export class Moto3D {
  /** A y B: modelos de la moto y del piloto ya leídos (leeModelo). fantasma = silueta sin sombras ni detalles. fino = barniz y relieve de los materiales. */
  constructor(ficha, A, B, { aniso = 8, sombra = true, fantasma = null, fino = true, colores = 'verde' } = {}) {
    this.f = ficha; this.meta = A.meta; this.pm = B.meta; if (fantasma) sombra = false; this.sombra = sombra;
    const G = () => new THREE.Group(), ref = [0.65, 0, 0.60]; this.raiz = G(); this.chasis = G(); this.raiz.add(this.chasis); aT(ref, this.chasis.position).negate();
    const nudo = (padre, piv, mundo) => { const g = G(); aT(piv, g.position); if (mundo) g.position.sub(mundo); padre.add(g); return g; };
    this.giro = nudo(this.chasis, A.meta.pivDir); this.brazo = nudo(this.chasis, A.meta.pivBasc); this.desliza = G(); this.giro.add(this.desliza); const O = { giro: aT(A.meta.pivDir), brazo: aT(A.meta.pivBasc), desliza: aT(A.meta.pivDir) };
    this.ejeDir = aT(A.meta.ejeDir).normalize();
    let mats; const com = { roughness: 1, metalness: 1, side: THREE.DoubleSide };
    this.uDentro = { value: 0 }; if (fantasma) { this.mat = this.matPiel = this.matFreno = fantasma; mats = { goma: fantasma, luz: fantasma }; } else {
      this.pal = creaPaleta(); this.pinta(colores); const pint = { paleta: this.pal, acabados: fino }, barniz = { ...com, clearcoat: fino ? 1 : 0, clearcoatRoughness: .03 };
      this.mat = parcheVertices(new THREE.MeshPhysicalMaterial(barniz), null, pint); const [mg, rg] = texturaGoma(aniso), luz = parcheVertices(new THREE.MeshStandardMaterial({ ...com, emissive: 0xffffff, emissiveIntensity: 2.2 }), luzEm, { acabados: false }); this.matFreno = parcheVertices(new THREE.MeshStandardMaterial({ ...com, emissive: 0xffffff, emissiveIntensity: .7 }), luzEm, { acabados: false }); this.cuadro = new Cuadro(ficha);
      // el mono tiene su propio material: visto desde dentro del casco o del manillar se quita el tronco (no su sombra)
      this.matPiel = parcheVertices(new THREE.MeshPhysicalMaterial(barniz), (s) => {
        s.uniforms.uDentro = this.uDentro; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vTronco, vBrazo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTronco = dot( skinWeight, vec4( lessThan( skinIndex, vec4( 3.5 ) ) ) ); vBrazo = dot( skinWeight, vec4( lessThan( abs( skinIndex - 4. ), vec4( .5 ) ) ) + vec4( lessThan( abs( skinIndex - 10. ), vec4( .5 ) ) ) );');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uDentro; varying float vTronco, vBrazo;').replace('#include <clipping_planes_fragment>', 'if ( uDentro > .5 && vTronco + ( uDentro > 1.5 ? vBrazo : 0. ) > .30 ) discard;\n#include <clipping_planes_fragment>');
      }, pint); this.matPiel.customProgramCacheKey = () => 'piel';
      mats = { goma: new THREE.MeshStandardMaterial({ map: mg, roughnessMap: rg, roughness: .92, metalness: 0 }), luz, cristal: new THREE.MeshPhysicalMaterial({ color: 0x14181b, roughness: .03, metalness: 0, transparent: true, opacity: .26, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.15 }), pantalla: new THREE.MeshStandardMaterial({ color: 0x050607, roughness: .22, emissive: 0xffffff, emissiveMap: this.cuadro.t, emissiveIntensity: 1.25 }) };
    }
    this.piezas = {}; const pon = (nombre, n, padre, mat, cero) => { const m = new THREE.Mesh(n.geo, mat); aT(n.pivote, m.position); if (cero) m.position.sub(cero); if (n.escala) m.scale.setScalar(n.escala); m.castShadow = sombra && !['cristal', 'pantalla', 'luz'].includes(n.grupo) && !/puno|maneta|cuadro|cadena/.test(nombre); m.receiveShadow = n.grupo !== 'cristal'; if (m.castShadow) m.layers.enable(2); m.frustumCulled = false; padre.add(m); this.piezas[nombre] = m; return m; };
    for (const k in A.nodos) { const n = A.nodos[k]; if (fantasma && /cristales|pantalla|cuadro|motor|chasis|maneta|cadena/.test(k)) continue; const padre = n.padre ? this[n.padre] : this.chasis; pon(k, n, padre, k === 'pilotoLed' ? this.matFreno : mats[n.grupo] ?? this.mat, n.padre ? O[n.padre] : null); } if (this.piezas.cristales) this.piezas.cristales.renderOrder = 5; this.detalle(fino);

    // --- piloto: esqueleto plano (cada hueso se coloca directamente en coordenadas de la moto)
    this.piloto = G(); this.chasis.add(this.piloto); const P = this.pm;
    const v = (p) => V(...p), L = (k) => [v(P[k][0]), v(P[k][1])]; this.r = { pelvis: v(P.pelvis), lumbar: v(P.lumbar), torax: v(P.torax), cuello: v(P.cuello), cabeza: v(P.cabeza), cadera: L('cadera'), rodilla: L('rodilla'), tobillo: L('tobillo'), hombro: L('hombro'), codo: L('codo'), muneca: L('muneca'), planta: L('planta') };
    { const q = A.meta.postura ?? {}; this.pos = { asiento: v(q.asiento ?? [0, 0, 0]), manos: v(q.manos ?? [0, 0, 0]), pies: v(q.pies ?? [0, 0, 0]) }; }   // dónde quedan el asiento, los puños y las estriberas respecto a la moto para la que se modeló el piloto
    const r = this.r, reposo = [r.pelvis, r.lumbar, r.torax, r.cuello]; for (const l of [0, 1]) reposo.push(r.hombro[l], r.codo[l], r.muneca[l], r.cadera[l], r.rodilla[l], r.tobillo[l]);
    this.reposo = reposo; this.huesos = reposo.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; b.matrixWorldAutoUpdate = false; return b; }); this.esq = new THREE.Skeleton(this.huesos, reposo.map(p => new THREE.Matrix4().makeTranslation(-p.x, -p.z, p.y)));
    // el mono y el casco traen aparte el trozo del dorsal, uno por número: se pone el de esta moto
    for (const k of ['piloto', 'dorsal' + ficha.dorsal]) {
      const g = B.nodos[k].geo, X = g.userData.extra; if (X) { const nv = X.length / 8, si = new Uint8Array(nv * 4), sw = new Uint8Array(nv * 4); for (let i = 0; i < nv; i++) for (let j = 0; j < 4; j++) { si[i * 4 + j] = X[i * 8 + j]; sw[i * 4 + j] = X[i * 8 + 4 + j]; }
        g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); delete g.userData.extra; }
      const m = new THREE.SkinnedMesh(g, this.matPiel); m.bindMode = THREE.DetachedBindMode; m.bind(this.esq, new THREE.Matrix4()); m.castShadow = sombra; m.receiveShadow = true; m.layers.enable(2); m.frustumCulled = false; this.piloto.add(m);
    }
    this.cabeza = G(); this.piloto.add(this.cabeza); for (const k of ['casco', 'casco' + ficha.dorsal, 'visera']) pon(k, { ...B.nodos[k], pivote: [0, 0, 0] }, this.cabeza, this.mat);
    this.R = Array.from({ length: 16 }, () => new THREE.Matrix4()); this.pose = { mira: 0, alza: 0, dy: 0, dx: 0, dz: 0, ac: 0, fr: 0, lean: 0, base: .12, pie: 1 }; this.suelto = null; this._t = 0; this.posa(0);
  }

  /** Fuera de la escena y de la memoria gráfica. Las geometrías se pueden volver a usar: son del modelo, no de aquí. */
  retira() {
    this.recoge(); this.raiz.removeFromParent(); const T = new Set(); this.raiz.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); if (this.pal) T.add(o.material); }); for (const m of T) { for (const k of ['map', 'roughnessMap', 'emissiveMap']) m[k]?.dispose(); m.dispose(); } this.esq.dispose();
  }

  /** Colores de la carrocería, las llantas y el mono. */
  pinta(id) { if (this.pal) ponPaleta(this.pal, decoracion(id).c); }
  /** Con pocos medios se quita la capa de barniz, el relieve de los materiales y la sombra de lo que va dentro del carenado. */
  detalle(fino) { if (!this.pal || fino === this.fino) return; this.fino = fino; for (const m of [this.mat, this.matPiel]) { m.clearcoat = fino ? 1 : 0; if (fino) delete m.defines.SIN_ACABADO; else m.defines.SIN_ACABADO = ''; m.needsUpdate = true; } for (const k of ['motor', 'chasis', 'direccion', 'botella']) if (this.piezas[k]) this.piezas[k].castShadow = fino && this.sombra; }

  /** Coloca todo según el estado físico. mira = giro de la cabeza hacia la curva (rad, + izquierda). */
  actualiza(m, dt, { mira = 0, extra = 0 } = {}) {
    const q = m.q, f = this.f; this.raiz.position.set(m.p[0] + m.u[0] * extra, m.p[2] + m.u[2] * extra, -(m.p[1] + m.u[1] * extra)); this.raiz.quaternion.set(q[1], q[3], -q[2], q[0]);
    if (extra > 0) { const w = V(m.u[3], m.u[5], -m.u[4]), a = w.length(); if (a > 1e-6) this.raiz.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(w.divideScalar(a), a * extra)); }
    this.delta = m.delta; this.giro.quaternion.setFromAxisAngle(this.ejeDir, m.delta); this.desliza.position.copy(this.ejeDir).multiplyScalar(m.zf - f.susp.del.estatico); this.brazo.quaternion.setFromAxisAngle(V(0, 0, -1), m.th);
    const rot = (n, a) => this.piezas[n].quaternion.setFromAxisAngle(V(0, 0, -1), a), gd = m.del.giro + extra * m.u[9], gt = m.tras.giro + extra * m.u[10]; rot('ruedaDel', gd); rot('gomaDel', gd); rot('ruedaTras', gt); rot('gomaTras', gt);
    const eje = (n, l, a) => { const t = this.meta.punos[l][1], u = aT(t[1]).normalize(); this.piezas[n]?.quaternion.setFromAxisAngle(u, a); }, eje2 = (n, l, a) => this.piezas[n]?.quaternion.setFromAxisAngle(aT(this.meta.punos[l][1][2]).normalize(), a);
    eje('punoDer', 1, m.gasEf * .9); eje2('manetaDer', 1, -.10 * Math.min(1, m.frenoDelEf * 1.3)); eje2('manetaIzq', 0, .13 * (1 - (m.embrague ?? 1)));
    if (this.cuadro) this.matFreno.emissiveIntensity = m.frenoDelEf + m.frenoTrasEf > .04 ? 5 : .55;
    const p = this.pose, k = 1 - Math.exp(-dt * 9), s = 1 - Math.exp(-dt * 5); p.dx += (m.cuerpo[0] - p.dx) * k; p.dy += (m.cuerpo[1] - p.dy) * k; p.dz += (m.cuerpo[2] - p.dz) * k; p.ac += (m.acople - p.ac) * k; p.fr += (clamp(-m.ax / 9, 0, 1) * (m.frenoDelEf > .05 ? 1 : 0) - p.fr) * s; p.lean += (m.lean - p.lean) * k; const vm = Math.abs(m.vel ?? 0), quieta = vm < 1.5 && !m.caida ? 1 : 0; p.base += ((quieta ? .12 : .38) - p.base) * (1 - Math.exp(-dt * 2.5)); p.pie += (quieta - p.pie) * (1 - Math.exp(-dt * (quieta ? 5 : 3))); p.mira += (mira - p.mira) * s; this._t += dt;
    if (!this.suelto) this.posa(dt);
  }

  /** Postura del piloto sobre la moto: tronco por ángulos, brazos y piernas por cinemática inversa. */
  posa() {
    const p = this.pose, r = this.r, H = this.huesos, act = clamp(Math.abs(p.dy) / .105, 0, 1), sg = Math.sign(p.dy) || 1, fr0 = p.fr * (1 - p.ac), ac = this.ac = Math.max(p.ac, p.base * (1 - .8 * fr0)), fr = fr0, pie = p.pie * p.pie * (3 - 2 * p.pie), lp = V(), q1 = new THREE.Quaternion(), Y = V(0, 1, 0), X = V(1, 0, 0), Z = V(0, 0, 1);
    const Q = (cab, rol, gui) => new THREE.Quaternion().setFromAxisAngle(Z, gui).multiply(new THREE.Quaternion().setFromAxisAngle(X, rol)).multiply(new THREE.Quaternion().setFromAxisAngle(Y, cab)), g = Math.PI / 180, res = Math.sin(this._t * 1.7) * .4;
    const D = this.pos, pel = r.pelvis.clone().add(D.asiento).add(V(-.085 * ac + .035 * fr + p.dx * .25, p.dy * 1.22, -.010 * ac - .018 * act)), rol = -p.dy * 1.35, gui = p.dy * 1.5;
    const q0 = Q((19 * ac - 13 * fr) * g, rol * .75, gui * .9), qL = Q((33 * ac - 17 * fr + res) * g, rol * 1.2, gui * .8), qT = Q((31 * ac - 15 * fr + 4 * act + res) * g, rol * 1.7, gui * .5);
    const paso = (a, b, q) => b.clone().sub(a).applyQuaternion(q), lum = pel.clone().add(paso(r.pelvis, r.lumbar, q0)), tor = lum.clone().add(paso(r.lumbar, r.torax, qL)), cue = tor.clone().add(paso(r.torax, r.cuello, qT));
    const J = [pel, lum, tor, cue], RQ = [q0, qL, qT]; const lean = p.lean;
    // cabeza: mira a la salida de la curva y compensa parte de la inclinación
    const qC = new THREE.Quaternion().setFromAxisAngle(Z, p.mira).multiply(new THREE.Quaternion().setFromAxisAngle(X, clamp(-lean * .42, -.42, .42))).multiply(new THREE.Quaternion().setFromAxisAngle(Y, (3 * ac - 2 * fr - 7 * act * 0) * g)); RQ.push(qC); const cab = cue.clone().add(r.cabeza.clone().sub(r.cuello).add(V(.034 * ac, 0, .006 * ac)).applyQuaternion(qC)); this.pCab = cab; this.qCab = qC;
    // dirección: las manos siguen al manillar
    const ed = V(...this.meta.ejeDir), pd = V(...this.meta.pivDir), qD = new THREE.Quaternion().setFromAxisAngle(ed, this.delta ?? 0), sobre = (v) => v.clone().sub(pd).applyQuaternion(qD).add(pd), la = this.pm.largos;
    for (const l of [0, 1]) {
      const s = l ? -1 : 1, hom = tor.clone().add(paso(r.torax, r.hombro[l], qT)), mu = sobre(r.muneca[l].clone().add(D.manos)), d = mu.clone().sub(hom), lb = d.length(), mx = (la[0] + la[1]) * .985; if (lb > mx) hom.addScaledVector(d, (lb - mx) / lb);
      const fuera = act * (s === sg ? 1 : 0), polo = V(-.2 - .1 * ac, s * (1 + .2 * fuera), -.35 - .55 * ac - .45 * fuera), co = codo2(hom, mu, la[0], la[1], polo); J.push(hom, co, mu); RQ.push(marco(r.hombro[l], r.codo[l], r.muneca[l], hom, co, mu, 0), marco(r.hombro[l], r.codo[l], r.muneca[l], hom, co, mu, 1), qD);
      const cad = pel.clone().add(paso(r.pelvis, r.cadera[l], q0)), to = r.tobillo[l].clone().add(D.pies).add(V(-.004, s * .012 * fuera, .012 * fuera)), pr = V(1 - .35 * fuera, s * (.10 + 1.15 * fuera), .10 - .15 * fuera), ap = l ? 0 : pie; if (ap > 0) { to.lerp(V(.44 + D.pies.x, .335, .098 + .10 * Math.sin(ap * Math.PI)), ap); pr.lerp(V(1, .30, .1), ap); } const ro = codo2(cad, to, la[2], la[3], pr); J.push(cad, ro, to); RQ.push(marco(r.cadera[l], r.rodilla[l], r.tobillo[l], cad, ro, to, 0), marco(r.cadera[l], r.rodilla[l], r.tobillo[l], cad, ro, to, 1), new THREE.Quaternion().setFromAxisAngle(Z, s * .16 * fuera + .22 * ap).multiply(new THREE.Quaternion().setFromAxisAngle(Y, -.115 * ap)));
    }
    this.escribe(J, RQ, cab, qC);
  }

  escribe(J, RQ, cab, qC) {
    const u = V(1, 1, 1), p = V(), q = new THREE.Quaternion(); J.forEach((j, i) => { p.set(j.x, j.z, -j.y); q.set(RQ[i].x, RQ[i].z, -RQ[i].y, RQ[i].w); this.huesos[i].matrixWorld.compose(p, q, u); }); this.cabeza.position.set(cab.x, cab.z, -cab.y); this.cabeza.quaternion.set(qC.x, qC.z, -qC.y, qC.w); this.J = J;
  }

  /** Oculta a la cámara (no a la sombra) lo que estorba al mirar desde dentro: 1 = casco y tronco; 2 = también los brazos. */
  sinCasco(si) { this.uDentro.value = si; for (const q of this.cabeza.children) q.layers[si ? 'disable' : 'enable'](0); }

  /** El piloto sale despedido: cuerpo que rueda y resbala por el suelo. */
  suelta(m, escena) {
    const v = V(m.u[0], m.u[1], m.u[2]), w = V(m.u[3], m.u[4], m.u[5]); this.raiz.updateMatrixWorld(true); const mt = this.piloto.matrixWorld, pos = V(), q = new THREE.Quaternion(), e = V(); mt.decompose(pos, q, e); escena.add(this.piloto); this.piloto.matrixAutoUpdate = true;
    const c = V(...this.pm.lumbar), C = aT([c.x, c.y, c.z]).applyQuaternion(q).add(pos); this.suelto = { q, C, v: V(v.x * 1.02, v.z + .9, -v.y * 1.02), w: V(w.x, w.z, -w.y).multiplyScalar(.55).add(V((Math.random() - .5) * 2, (Math.random() - .5) * 3, (Math.random() - .5) * 2)), loc: aT([c.x, c.y, c.z]), t: 0, brazos: 0 };
  }
  recoge() { if (!this.suelto) return; this.suelto = null; this.piloto.position.set(0, 0, 0); this.piloto.quaternion.identity(); this.chasis.add(this.piloto); }

  actualizaSuelto(dt, alto) {
    const S = this.suelto; if (!S) return; S.t += dt; S.v.y -= 9.81 * dt; S.C.addScaledVector(S.v, dt); const R = .235, h = alto(S.C.x, -S.C.z) + R, vh = Math.hypot(S.v.x, S.v.z), eje = V(S.v.z, 0, -S.v.x).normalize();
    if (S.C.y < h) { S.C.y = h; if (S.v.y < 0) S.v.y *= -.22; const f = Math.min(vh, 6.4 * dt); if (vh > .01) { S.v.x -= S.v.x / vh * f; S.v.z -= S.v.z / vh * f; } const obj = eje.multiplyScalar(vh * 1.15), k = 1 - Math.exp(-dt * (vh > 2 ? 2.6 : 6)); S.w.lerp(obj, k); }
    const a = S.w.length(); if (a > 1e-4) S.q.premultiply(new THREE.Quaternion().setFromAxisAngle(S.w.clone().divideScalar(a), a * dt)); this.piloto.quaternion.copy(S.q); this.piloto.position.copy(S.loc).applyQuaternion(S.q).negate().add(S.C);
    // brazos y piernas se abren y se agitan
    const p = this.pose, r = this.r, la = this.pm.largos, k = Math.min(1, S.t * 3), J = this.J.slice(0, 4), ag = (n, f) => Math.sin(S.t * f + n) * Math.min(1, vh / 8), I = new THREE.Quaternion(), RQ = [I, I, I, I]; J[0] = r.pelvis; J[1] = r.lumbar; J[2] = r.torax; J[3] = r.cuello;
    for (const l of [0, 1]) { const s = l ? -1 : 1, hom = r.hombro[l], mu = r.muneca[l].clone().lerp(hom.clone().add(V(.18 + .12 * ag(l, 7), s * (.40 + .06 * ag(2 + l, 9)), -.05 + .20 * ag(l * 2, 8))), k), co = codo2(hom, mu, la[0], la[1], V(-.4, s, .2)); J.push(hom, co, mu); RQ.push(marco(hom, r.codo[l], r.muneca[l], hom, co, mu, 0), marco(hom, r.codo[l], r.muneca[l], hom, co, mu, 1), marco(hom, r.codo[l], r.muneca[l], hom, co, mu, 1)); const cad = r.cadera[l], to = r.tobillo[l].clone().lerp(cad.clone().add(V(.28 + .2 * ag(l * 3, 6), s * (.16 + .05 * ag(l, 5)), -.62)), k), ro = codo2(cad, to, la[2], la[3], V(1, s * .5, .3)); J.push(cad, ro, to); const a = marco(cad, r.rodilla[l], r.tobillo[l], cad, ro, to, 0), b = marco(cad, r.rodilla[l], r.tobillo[l], cad, ro, to, 1); RQ.push(a, b, b); }
    this.escribe(J, RQ, r.cabeza, I);
  }
}

/** Articulación intermedia de una cadena de dos huesos. */
function codo2(a, c, l1, l2, polo) { const d = c.clone().sub(a), L = Math.min(d.length(), (l1 + l2) * .9995); d.normalize(); const k = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), p = polo.clone().addScaledVector(d, -polo.dot(d)).normalize(); return a.clone().addScaledVector(d, l1 * k).addScaledVector(p, l1 * Math.sqrt(Math.max(0, 1 - k * k))); }
/** Giro que lleva el segmento k (0 o 1) de la cadena en reposo a su nueva posición, plano de flexión incluido. */
function marco(a, b, c, A, B, C, k) {
  const t = (p, q, r) => { const d1 = q.clone().sub(p).normalize(), d2 = r.clone().sub(q).normalize(), n = d1.clone().cross(d2).normalize(), d = k ? d2 : d1; return new THREE.Matrix4().makeBasis(d, n, d.clone().cross(n)); }, m0 = t(a, b, c), m1 = t(A, B, C); return new THREE.Quaternion().setFromRotationMatrix(m1.multiply(m0.transpose()));
}
