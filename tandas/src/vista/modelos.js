/** Modelos propios en binario compacto (ver herramientas/modelos): lectura y material único por vértice. */
import * as THREE from 'three';

/** Devuelve { meta, nodos: { nombre: { geo, grupo, padre, pivote } } }. */
export function leeModelo(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), dv = new DataView(u8.buffer, u8.byteOffset), nj = dv.getUint32(4, true), cab = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + nj))), b0 = 8 + nj, nodos = {};
  for (const d of cab.nodos) {
    const n = d.nv, P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), M = new Uint8Array(n * 4), U = d.uv ? new Float32Array(n * 2) : null, X = d.extra ? new Uint8Array(n * d.extra) : null, e = d.escala / 32767, [cx, cy, cz] = d.centro;
    for (let i = 0, o = b0 + d.v; i < n; i++, o += d.paso) {
      // diseño (x delante, y izquierda, z arriba) → three (x, z, -y)
      P[i * 3] = cx + dv.getInt16(o, true) * e; P[i * 3 + 1] = cz + dv.getInt16(o + 4, true) * e; P[i * 3 + 2] = -(cy + dv.getInt16(o + 2, true) * e);
      N[i * 4] = dv.getInt8(o + 8); N[i * 4 + 1] = dv.getInt8(o + 10); N[i * 4 + 2] = -dv.getInt8(o + 9); const q = dv.getInt8(o + 11);
      C[i * 4] = u8[o + 12]; C[i * 4 + 1] = u8[o + 13]; C[i * 4 + 2] = u8[o + 14]; C[i * 4 + 3] = u8[o + 15];
      M[i * 4] = q > 0 ? q * 2 : 0; M[i * 4 + 1] = dv.getInt16(o + 6, true) / 32767 * 255; M[i * 4 + 2] = q < 0 ? -q * 2 : 0; let k = o + 16;
      if (U) { U[i * 2] = dv.getUint16(k, true) / 65535 * d.uv; U[i * 2 + 1] = dv.getUint16(k + 2, true) / 65535 * d.uv; k += 4; } if (X) for (let j = 0; j < d.extra; j++) X[i * d.extra + j] = u8[k + j];
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aM', new THREE.BufferAttribute(M, 4, true));
    if (U) g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); if (X) g.userData.extra = X;
    const bi = u8.slice(b0 + d.i, b0 + d.i + d.ni * d.largo).buffer; g.setIndex(new THREE.BufferAttribute(d.largo === 2 ? new Uint16Array(bi) : new Uint32Array(bi), 1)); g.computeBoundingSphere();
    nodos[d.nombre] = { geo: g, grupo: d.grupo, padre: d.padre, pivote: d.pivote };
  }
  return { meta: cab.meta, nodos };
}

/** Color, rugosidad, metal, barniz y oclusión salen de los vértices: un solo material para casi todo. */
export function parcheVertices(m, extra) {
  // el reverso de los paneles es plástico negro sin pintar
  m.onBeforeCompile = (s, r) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aC, aM; varying vec4 vC, vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = aC; vM = aM;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vC, vM;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb *= mix( pow( vC.rgb * 0.9478672986 + 0.0521327014, vec3( 2.4 ) ), vC.rgb * 0.0773993808, vec3( lessThanEqual( vC.rgb, vec3( 0.04045 ) ) ) ); bool reves = ! gl_FrontFacing; if ( reves ) diffuseColor.rgb = vec3( 0.010 );')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = reves ? 0.75 : roughness * vC.a;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = reves ? 0. : vM.x;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= reves ? 0. : vM.z;\n#endif')
      .replace('#include <aomap_fragment>', `float ao = vM.y; reflectedLight.indirectDiffuse *= ao;
#if defined( USE_CLEARCOAT )
clearcoatSpecularIndirect *= clamp( pow( saturate( dot( geometryClearcoatNormal, geometryViewDir ) ) + ao, 1.2 ) - 1. + ao, 0., 1. );
#endif
reflectedLight.indirectSpecular *= computeSpecularOcclusion( saturate( dot( geometryNormal, geometryViewDir ) ), ao, material.roughness );`);
    extra?.(s, r);
  }; return m;
}
export const materialModelo = (o = {}) => parcheVertices(new THREE.MeshPhysicalMaterial({ roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.045, ...o }));
