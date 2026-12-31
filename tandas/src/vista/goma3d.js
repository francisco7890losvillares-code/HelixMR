/**
 * Los neumáticos que se ven: el dibujo de cada compuesto y su forma, que cambia con la presión.
 *
 * La deformación se hace al vuelo en la tarjeta gráfica, sobre la malla de la goma: con aire de más la corona sube y se
 * redondea; con aire de menos se aplana. Lo que se metería en el suelo se queda a ras y sale por los lados.
 */
import * as THREE from 'three';
import { lienzoTextura } from './nucleo.js';
import { INTERIOR } from './modelos.js';
import { GOMAS } from '../fisica/reglaje.js';

const azar = (s) => () => (s = (s * 48271) % 2147483647) / 2147483647;
/** Brillo de lado a lado: flancos satinados y banda mate. */
const BRILLO = [[0, '#fff'], [.09, '#e9e9e9'], [.13, '#cfcfcf'], [.24, '#b2b2b2'], [.5, '#d2d2d2'], [.76, '#b2b2b2'], [.87, '#cfcfcf'], [.91, '#e9e9e9'], [1, '#fff']];
const TONO = [[0, 'rgba(0,0,0,.35)'], [.10, 'rgba(0,0,0,.30)'], [.125, 'rgba(120,112,104,.20)'], [.30, 'rgba(110,104,98,.10)'], [.5, 'rgba(128,122,114,.24)'], [.70, 'rgba(110,104,98,.10)'], [.875, 'rgba(120,112,104,.20)'], [.90, 'rgba(0,0,0,.30)'], [1, 'rgba(0,0,0,.35)']];
const banda = (g, W, H, L) => { const q = g.createLinearGradient(0, 0, 0, H); for (const a of L) q.addColorStop(...a); g.fillStyle = q; g.fillRect(0, 0, W, H); };
const rozado = (g, W, H, n, s) => { const r = azar(s); for (let i = 0; i < n; i++) { g.fillStyle = i & 1 ? 'rgba(255,250,240,.045)' : 'rgba(0,0,0,.10)'; g.fillRect(r() * W, H * (.12 + .76 * r()), 3 + r() * 9, 1 + r() * 2); } };

/** Ranuras: [x0, y0, x1, y1, x2, y2, ancho], la mitad de un lado; la otra va al tresbolillo. El de pista lleva pocas y los hombros casi lisos; el de calle, más y hasta el centro. */
const PISTA = [[40, .47, 210, .40, 330, .235, 13], [300, .455, 400, .39, 560, .30, 12], [420, .245, 470, .215, 500, .175, 9], [170, .235, 215, .205, 240, .17, 8]];
const CALLE = [[20, .515, 200, .41, 330, .20, 17], [285, .49, 400, .38, 570, .27, 15], [150, .33, 235, .27, 290, .155, 12], [420, .30, 480, .235, 515, .145, 12], [95, .23, 130, .19, 150, .14, 9]];
function ranurado(aniso, R) {
  const W = 512, H = 1024, pinta = (g, base, surco, brillo) => {
    g.fillStyle = base; g.fillRect(0, 0, W, H); banda(g, W, H, brillo ? BRILLO : TONO); if (!brillo) rozado(g, W, H, 2600, 7); g.strokeStyle = surco; g.lineCap = 'round';
    for (const m of [0, 1]) for (const [x0, y0, x1, y1, x2, y2, w] of R) for (const d of [-W, 0, W]) { const f = (y) => (m ? 1 - y : y) * H, k = m ? W / 2 : 0, X = (x) => ((x + k) % (2 * W)) + d; g.lineWidth = w; g.beginPath(); g.moveTo(X(x0), f(y0)); g.quadraticCurveTo(X(x0) + x1 - x0, f(y1), X(x0) + x2 - x0, f(y2)); g.stroke(); }
  };
  return [9, lienzoTextura(W, H, g => pinta(g, '#3b3a39', '#070707', false), { repetir: true, aniso }), lienzoTextura(W, H, g => pinta(g, '#dddddd', '#ffffff', true), { repetir: true, aniso, srgb: false })];
}

/** Slick: liso, con los agujeros para medir el desgaste, el hombro granulado y la banda del color del compuesto en el flanco. */
function liso(aniso, goma) {
  const W = 1536, H = 768, marca = 'LEVANTE', tipo = goma.nombre.split(' ')[1].toUpperCase(), pinta = (g, base, hoyo, color, brillo) => {
    g.fillStyle = base; g.fillRect(0, 0, W, H); if (brillo) banda(g, W, H, BRILLO.map(([a, c]) => [a, c.length > 4 && a > .12 && a < .88 ? '#c4c4c4' : c])); else {
      banda(g, W, H, [[0, 'rgba(0,0,0,.42)'], [.14, 'rgba(0,0,0,.34)'], [.19, 'rgba(122,116,108,.16)'], [.27, 'rgba(132,122,110,.26)'], [.38, 'rgba(110,106,102,.12)'], [.5, 'rgba(120,116,112,.18)'], [.62, 'rgba(110,106,102,.12)'], [.73, 'rgba(132,122,110,.26)'], [.81, 'rgba(122,116,108,.16)'], [.86, 'rgba(0,0,0,.34)'], [1, 'rgba(0,0,0,.42)']]); rozado(g, W, H, 3600, 11);
      const r = azar(23); g.lineWidth = 1.4; for (let i = 0; i < 420; i++) { const m = i & 1, y = (m ? .70 + .10 * r() : .20 + .10 * r()) * H, x = r() * W; g.strokeStyle = r() < .5 ? 'rgba(20,18,16,.38)' : 'rgba(190,178,160,.10)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + r() * 26, y + r() * 5 - 2.5); g.stroke(); }     // grano del hombro
    }
    g.fillStyle = hoyo; for (const [v, d] of [[.31, 0], [.44, .5], [.56, 0], [.69, .5]]) for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse((k + d + .25) * W / 3, v * H, 5.5, 4, 0, 0, 6.3); g.fill(); }
    // flancos: letras del fabricante y dos trazos del color del compuesto. Se leen desde fuera, con el pie hacia la llanta
    for (const l of [0, 1]) { g.save(); if (l) { g.translate(W, 0); g.rotate(Math.PI); g.translate(0, -H); } g.fillStyle = color; g.strokeStyle = color; g.textBaseline = 'middle'; g.textAlign = 'center'; const y = H * (1 - .077); g.font = 'italic 800 47px "Saira Condensed", "Arial Narrow", Arial, sans-serif'; g.save(); g.translate(W * .25, y); g.scale(1.75, 1); g.fillText(marca, 0, 1); g.restore(); g.save(); g.translate(W * .75, y); g.scale(1.5, 1); g.fillText(`SLICK ${tipo}`, 0, 1); g.restore(); g.lineWidth = 9; for (const [a, b] of [[.03, .47], [.53, .97]]) { g.beginPath(); g.moveTo(W * a, H * (1 - .128)); g.lineTo(W * b, H * (1 - .128)); g.stroke(); } g.restore(); }
  };
  return [3, lienzoTextura(W, H, g => pinta(g, '#343332', '#0b0b0b', goma.color, false), { repetir: true, aniso }), lienzoTextura(W, H, g => pinta(g, '#c8c8c8', '#ffffff', '#b8b8b8', true), { repetir: true, aniso, srgb: false })];
}

export class Gomas {
  /** nodos: las mallas de los dos neumáticos (delante, detrás), ya leídas, para medirlas. */
  constructor(nodos, aniso) {
    this.aniso = aniso; this.k = null; this.piso = [null, null]; this.u = []; this.mats = nodos.map((n) => {
      const P = n.geo.attributes.position; let R = 0, A = 0, T = 9; for (let i = 0; i < P.count; i++) { const r = Math.hypot(P.getX(i), P.getY(i)); R = Math.max(R, r); T = Math.min(T, r); A = Math.max(A, Math.abs(P.getZ(i))); }
      const u = { uForma: { value: 0 }, uPancha: { value: 0 }, uPerfil: { value: new THREE.Vector3(R, A, T) }, uPiso: { value: new THREE.Vector4(0, -1, 0, 9) }, uInterior: INTERIOR }, m = new THREE.MeshStandardMaterial({ roughness: .92, metalness: 0 }); this.u.push(u);
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uForma, uPancha; uniform vec3 uPerfil; uniform vec4 uPiso;').replace('#include <begin_vertex>', `#include <begin_vertex>
{ float r = length( position.xy ), w = clamp( ( r - uPerfil.z ) / ( uPerfil.x - uPerfil.z ), 0., 1. ), q = max( 0., 1. - abs( position.z ) / uPerfil.y );
  r += uForma * ( mix( .009, .014, step( 0., uForma ) ) * q * q - .0035 * ( 1. - q ) * w ); vec3 p = vec3( normalize( position.xy ) * r, position.z * ( 1. - .045 * uForma * w ) );
  float h = dot( p, uPiso.xyz ) - uPiso.w; p -= uPiso.xyz * max( h, 0. ); p.z += sign( position.z ) * uPancha * exp( min( h, 0. ) * 26. ) * ( 1. - q ) * ( .35 + .65 * w ); transformed = p; }`);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uInterior;').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= uInterior; reflectedLight.indirectSpecular *= uInterior;');
      }; m.customProgramCacheKey = () => 'goma'; return m;
    });
  }
  /** Pone el dibujo de un compuesto en las dos ruedas. */
  calza(k) {
    if (k === this.k) return; this.k = k; this.suelta(); const g = GOMAS[k], [n, a, r] = g.dibujo === 'slick' ? liso(this.aniso, g) : ranurado(this.aniso, g.dibujo === 'calle' ? CALLE : PISTA);
    for (const t of [a, r]) { t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(n, 1); } this.tex = [a, r]; for (const m of this.mats) { m.map = a; m.roughnessMap = r; m.needsUpdate = true; }
  }
  suelta() { for (const t of this.tex ?? []) t.dispose(); this.tex = null; }
  /** Lee de la física la presión y el apoyo de cada rueda. */
  lee(m) { [m.del, m.tras].forEach((r, i) => { const u = this.u[i], f = r.neu.forma; u.uForma.value = f; u.uPancha.value = Math.min(.022, Math.max(0, r.defl) * .55 + .012 * Math.max(0, -f)); this.piso[i] = r.suelo.z; }); }
  /** Plano del suelo visto desde la rueda, que va girando. Se llama con la malla ya colocada. */
  apoya(i, malla) { if (this.piso[i] === null) return; const e = malla.matrixWorld.elements, s = Math.hypot(e[1], e[5], e[9]) || 1; this.u[i].uPiso.value.set(-e[1] / s, -e[5] / s, -e[9] / s, (e[13] - this.piso[i] + .001) / s); }
  retira() { this.suelta(); for (const m of this.mats) m.dispose(); }
}
