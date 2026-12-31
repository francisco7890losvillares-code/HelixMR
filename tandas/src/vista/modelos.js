/** Modelos propios en binario compacto (ver herramientas/modelos): lectura y material único por vértice. */
import * as THREE from 'three';
import { expande } from './compacta.js';

/** Devuelve { meta, nodos: { nombre: { geo, grupo, padre, pivote } } }. */
export function leeModelo(bytes) {
  const u8 = expande(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)), dv = new DataView(u8.buffer, u8.byteOffset), nj = dv.getUint32(4, true), cab = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + nj))), b0 = 8 + nj, nodos = {};
  if (String.fromCharCode(...u8.subarray(0, 4)) !== 'TND2') throw new Error('modelo en un formato que no se conoce');
  for (const d of cab.nodos) {
    const n = d.nv, P = new Float32Array(n * 3), N = new Int16Array(n * 4), C = new Uint8Array(n * 4), M = new Uint8Array(n * 4), U = d.uv ? new Float32Array(n * 2) : null, X = d.extra ? new Uint8Array(n * d.extra) : null, e = d.escala / 32767, [cx, cy, cz] = d.centro;
    for (let i = 0, o = b0 + d.v; i < n; i++, o += d.paso) {
      // diseño (x delante, y izquierda, z arriba) → three (x, z, -y)
      P[i * 3] = cx + dv.getInt16(o, true) * e; P[i * 3 + 1] = cz + dv.getInt16(o + 4, true) * e; P[i * 3 + 2] = -(cy + dv.getInt16(o + 2, true) * e);
      let x = dv.getInt16(o + 8, true) / 32767, y = dv.getInt16(o + 10, true) / 32767; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = x; x = (1 - Math.abs(y)) * (a >= 0 ? 1 : -1); y = (1 - Math.abs(a)) * (y >= 0 ? 1 : -1); } const l = 32767 / Math.hypot(x, y, z); N[i * 4] = x * l; N[i * 4 + 1] = z * l; N[i * 4 + 2] = -y * l;
      C[i * 4] = u8[o + 12]; C[i * 4 + 1] = u8[o + 13]; C[i * 4 + 2] = u8[o + 14]; C[i * 4 + 3] = u8[o + 15];
      M[i * 4] = u8[o + 16]; M[i * 4 + 1] = dv.getInt16(o + 6, true) / 32767 * 255; M[i * 4 + 2] = u8[o + 17]; M[i * 4 + 3] = u8[o + 18] | u8[o + 19] << 4; let k = o + 20;
      if (U) { U[i * 2] = dv.getUint16(k, true) / 65535 * d.uv; U[i * 2 + 1] = dv.getUint16(k + 2, true) / 65535 * d.uv; k += 4; } if (X) for (let j = 0; j < d.extra; j++) X[i * d.extra + j] = u8[k + j];
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aM', new THREE.BufferAttribute(M, 4, true));
    if (U) g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); if (X) g.userData.extra = X;
    const bi = u8.slice(b0 + d.i, b0 + d.i + d.ni * d.largo).buffer; g.setIndex(new THREE.BufferAttribute(d.largo === 2 ? new Uint16Array(bi) : new Uint32Array(bi), 1)); g.computeBoundingSphere();
    nodos[d.nombre] = { geo: g, grupo: d.grupo, padre: d.padre, pivote: d.pivote };
  }
  return { meta: cab.meta, nodos };
}

/** Luz del ambiente que le llega a la moto: 1 al aire libre y menos, y más cálida, dentro del garaje. */
export const INTERIOR = { value: new THREE.Vector3(1, 1, 1) };

/** Colores que cambian con la decoración: ranuras 1 a 7 (xyz = color lineal, w = metalizado). La 0 usa el color del vértice. */
export const creaPaleta = () => ({ value: Array.from({ length: 8 }, () => new THREE.Vector4(1, 1, 1, 0)) });
export function ponPaleta(pal, L) { const c = new THREE.Color(); L.forEach((q, i) => { const [h, m = 0] = Array.isArray(q) ? q : [q]; c.set(h); pal.value[i + 1].set(c.r, c.g, c.b, m); }); }

// Relieve fino según el acabado, en coordenadas de la propia pieza: se ve de cerca y se funde al alejarse.
const ACABADOS = /* glsl */`
  float hz(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float ruido(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hz(i), hz(i + vec3(1,0,0)), f.x), mix(hz(i + vec3(0,1,0)), hz(i + vec3(1,1,0)), f.x), f.y), mix(mix(hz(i + vec3(0,0,1)), hz(i + vec3(1,0,1)), f.x), mix(hz(i + vec3(0,1,1)), hz(i + vec3(1,1,1)), f.x), f.y), f.z); }
  vec3 inclina(vec3 n, float h, float cara){ vec3 X = dFdx(-vViewPosition), Y = dFdy(-vViewPosition), a = cross(Y, n), b = cross(n, X); float d = dot(X, a) * cara; vec3 g = sign(d) * (dFdx(h) * a + dFdy(h) * b); return normalize(abs(d) * n - g); }`;
const CUERPO = /* glsl */`
  int qA = int(vF + .5), ranura = qA >> 4, acab = qA & 15; float pxl = length(fwidth(vO)); bool reves = ! gl_FrontFacing; float hA = 0., rA = 0., mA = 0.;
  vec3 colV = mix( pow( vC.rgb * 0.9478672986 + 0.0521327014, vec3( 2.4 ) ), vC.rgb * 0.0773993808, vec3( lessThanEqual( vC.rgb, vec3( 0.04045 ) ) ) );
  #ifdef CON_PALETA
  if ( ranura > 0 ) { vec4 q = uPal[ ranura ]; colV = q.rgb; mA = q.w * .62; if ( q.w > 0. && acab == 0 ) acab = 1; }
  #endif
  #ifndef SIN_ACABADO
  if ( ! reves ) {
    if ( acab == 1 ) { float f = 1. - smoothstep(.0002, .0011, pxl); if ( f > 0. ) { float a = hz(floor(vO * 2600.)); hA = f * a * .00006; colV *= 1. + f * (a - .5) * .5; } }
    else if ( acab == 2 ) {
      vec3 g = abs(normalize(cross(dFdx(vO), dFdy(vO)))); vec2 u = (g.z > g.x && g.z > g.y ? vO.xy : g.x > g.y ? vO.zy : vO.xz) / .0021; vec2 i = floor(u), f = fract(u) - .5; bool s = mod(i.x + i.y, 4.) < 2.; float a = s ? f.x : f.y, q = 1. - smoothstep(.0006, .0021, pxl);
      hA = - a * a * .00042 * q; colV = mix(vec3(.020), s ? vec3(.034) : vec3(.010), q) * (1. - 1.2 * q * a * a); rA = s ? -.08 : .06;
    }
    else if ( acab == 3 ) { float f = 1. - smoothstep(.0004, .0016, pxl), a = ruido(vO * 900.) * .65 + ruido(vO * 2100.) * .35; hA = f * a * .00016; colV *= 1. + f * (a - .5) * .22; }
    else if ( acab == 4 ) { float f = 1. - smoothstep(.0002, .0012, pxl), a = ruido(vec3(vO.x * 60., vO.y * 3600., vO.z * 3600.)); rA = f * (a - .5) * .20; colV *= 1. + f * (a - .5) * .14; }
    else if ( acab == 5 ) { float f = 1. - smoothstep(.0002, .0009, pxl), a = ruido(vO * 1500.); hA = f * a * .000075; colV *= 1. + f * (a - .5) * .25; }
    else if ( acab == 6 ) { float f = 1. - smoothstep(.0004, .0018, pxl), a = abs(ruido(vO * 620.) * 2. - 1.); hA = f * sqrt(a) * .00019; }
    else if ( acab == 7 ) { float f = 1. - smoothstep(.0003, .0014, pxl), a = ruido(vO * 1100.); hA = f * a * .00007; colV *= 1. + f * (a - .5) * .3; }
    else if ( acab == 8 ) { float r = length(vO.xy), f = 1. - smoothstep(.0003, .0016, pxl), a = hz(vec3(floor(r * 3000.), 3., 7.)); rA = f * (a - .5) * .22; colV *= 1. + f * (a - .5) * .16; }
    else if ( acab == 9 ) { float t = abs(fract(vO.y / .0095) - .5) * 2., al = abs(fract(vO.z / .0026 + (t < .74 ? .5 * step(.5, fract(vO.y / .019)) : 0.)) - .5) * 2., f = 1. - smoothstep(.0008, .0030, pxl); float v = t > .74 ? 1.5 : mix(.25, 1.1, smoothstep(.35, .75, al)); colV *= mix(.80, v, f); }
  }
  #endif
  diffuseColor.rgb *= reves ? vec3( 0.010 ) : colV;`;

/** Color, rugosidad, metal, barniz, acabado y oclusión salen de los vértices: un solo material para casi todo. */
export function parcheVertices(m, extra, { paleta = null, acabados = true } = {}) {
  if (paleta) (m.defines ??= {}).CON_PALETA = ''; if (!acabados) (m.defines ??= {}).SIN_ACABADO = '';
  // el reverso de los paneles es plástico negro sin pintar
  m.onBeforeCompile = (s, r) => {
    if (paleta) s.uniforms.uPal = paleta; s.uniforms.uInterior = INTERIOR;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aC, aM; varying vec4 vC, vM; varying vec3 vO; flat varying float vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = aC; vM = aM; vO = position; vF = aM.w * 255.;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vC, vM; varying vec3 vO; flat varying float vF; uniform vec3 uInterior;\n#ifdef CON_PALETA\nuniform vec4 uPal[ 8 ];\n#endif`).replace('void main() {', ACABADOS + '\nvoid main() {')
      .replace('#include <color_fragment>', CUERPO)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = reves ? 0.75 : clamp( roughness * vC.a + rA, .04, 1. );
#ifndef USE_CLEARCOAT
if ( ! reves ) roughnessFactor = mix( roughnessFactor, .17, vM.z * .9 );   // sin capa de barniz, el brillo lo pone la propia pintura
#endif`).replace('#include <metalnessmap_fragment>', 'float metalnessFactor = reves ? 0. : max( vM.x, mA );')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif ( hA != 0. ) normal = inclina( normal, hA, faceDirection );')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= reves ? 0. : vM.z;\n#endif')
      .replace('#include <aomap_fragment>', `float ao = vM.y; reflectedLight.indirectDiffuse *= ao * uInterior;
#if defined( USE_CLEARCOAT )
clearcoatSpecularIndirect *= clamp( pow( saturate( dot( geometryClearcoatNormal, geometryViewDir ) ) + ao, 1.2 ) - 1. + ao, 0., 1. ) * uInterior;
#endif
reflectedLight.indirectSpecular *= uInterior * computeSpecularOcclusion( saturate( dot( geometryNormal, geometryViewDir ) ), ao, material.roughness );`);
    extra?.(s, r);
  }; return m;
}
export const materialModelo = (o = {}, p) => parcheVertices(new THREE.MeshPhysicalMaterial({ roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.03, ...o }), null, p);
