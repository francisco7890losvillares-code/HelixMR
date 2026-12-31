/** Base gráfica: renderizador, parches globales de sombras y bruma, y carga de texturas incrustadas. */
import * as THREE from 'three';

// Sol de tarde en primavera: azimut 236° (suroeste), 40° de altura. En ejes de three (x este, y arriba, z sur).
const az = 236 * Math.PI / 180, al = 40 * Math.PI / 180;
export const SOL = new THREE.Vector3(Math.sin(az) * Math.cos(al), Math.sin(al), -Math.cos(az) * Math.cos(al));
export const BRUMA = new THREE.Color(0.60, 0.69, 0.80);
const CH = THREE.ShaderChunk;

{ // Dos mapas de sombra para el mismo sol: uno fijo (edificios, árboles) y otro que sigue a la moto
  const s = CH.lights_fragment_begin, a = s.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), m = /#pragma unroll_loop_end\s*#endif/.exec(s.slice(a)), b = a + m.index + m[0].length;
  CH.lights_fragment_begin = s.slice(0, a) + `
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  getDirectionalLightInfo( directionalLights[ 0 ], directLight );
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  if ( receiveShadow ) {
    DirectionalLightShadow sA = directionalLightShadows[ 0 ];
    float sombra = getShadow( directionalShadowMap[ 0 ], sA.shadowMapSize, sA.shadowIntensity, sA.shadowBias, sA.shadowRadius, vDirectionalShadowCoord[ 0 ] );
    #if NUM_DIR_LIGHT_SHADOWS > 1
    DirectionalLightShadow sB = directionalLightShadows[ 1 ];
    sombra = min( sombra, getShadow( directionalShadowMap[ 1 ], sB.shadowMapSize, sB.shadowIntensity, sB.shadowBias, sB.shadowRadius, vDirectionalShadowCoord[ 1 ] ) );
    #endif
    directLight.color *= sombra;
  }
  #endif
  RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
` + s.slice(b);
  // Bruma en luz lineal, antes del mapa de tonos, para que case con el color del cielo
  const f = (c) => `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`;
  CH.opaque_fragment += `
#ifdef USE_FOG
  gl_FragColor.rgb = mix( gl_FragColor.rgb, ${f(BRUMA)}, 1.0 - exp( - vFogDepth * fogDensity ) );
#endif
`;
  CH.fog_fragment = '';
}

export function crearRender(lienzo, calidad) {
  const r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: calidad.msaa, powerPreference: 'high-performance', stencil: false });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.92;
  r.shadowMap.enabled = calidad.sombras > 0; r.shadowMap.type = THREE.PCFShadowMap;
  return r;
}

/** Sol con sus dos sombras. La fija, la del circuito, se dibuja una vez, al enfocarla en él (centro y mitad del cuadrado que abarca); la otra sigue a la moto en cada fotograma. */
export function crearSol(escena, calidad) {
  const luz = (capa, tam, mitad, sesgo, normal) => {
    const l = new THREE.DirectionalLight(new THREE.Color(1.0, 0.925, 0.80), capa === 1 ? 5.2 : 0); l.castShadow = calidad.sombras > 0;
    l.shadow.mapSize.set(tam, tam); const c = l.shadow.camera; c.left = c.bottom = -mitad; c.right = c.top = mitad; c.near = 1; c.far = capa === 1 ? 2600 : 60; c.layers.set(capa);
    l.shadow.bias = sesgo; l.shadow.normalBias = normal; escena.add(l, l.target); return l;
  };
  const fija = luz(1, calidad.sombras > 1 ? 4096 : 2048, 500, -0.0009, 0.35), movil = luz(2, calidad.sombras > 1 ? 2048 : 1024, 3.4, -0.0006, 0.012);
  fija.shadow.autoUpdate = false; movil.shadow.radius = 2.0; fija.shadow.radius = 1.2;
  const enfoca = (centro, medio) => { const c = fija.shadow.camera; c.left = c.bottom = -medio; c.right = c.top = medio; c.updateProjectionMatrix(); fija.target.position.copy(centro); fija.position.copy(centro).addScaledVector(SOL, 1300); fija.target.updateMatrixWorld(); fija.updateMatrixWorld(); fija.shadow.needsUpdate = true; };
  return { fija, movil, enfoca, sigue(p) { movil.target.position.copy(p); movil.position.copy(p).addScaledVector(SOL, 30); movil.target.updateMatrixWorld(); movil.updateMatrixWorld(); } };
}

const datosURL = (d) => { if (d instanceof Blob) return d; if (typeof d !== 'string') return new Blob([d]); const i = d.indexOf(','), b = atob(d.slice(i + 1)), a = new Uint8Array(b.length); for (let k = 0; k < b.length; k++) a[k] = b.charCodeAt(k); return new Blob([a], { type: d.slice(5, d.indexOf(';')) }); };
/** Textura a partir de los bytes incrustados en el propio HTML. */
export async function textura(datos, { srgb = false, repetir = true, aniso = 8, voltear = true, alfa = false } = {}) {
  const im = await createImageBitmap(datosURL(datos), { imageOrientation: voltear ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const t = new THREE.Texture(im); t.flipY = false; if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; if (alfa) t.format = THREE.RGBAFormat; t.needsUpdate = true; return t;
}
export function lienzoTextura(w, h, pinta, { srgb = true, repetir = false, aniso = 8 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; return t;
}
/** Geometría de three a partir de las mallas de src/pista/malla.js */
export function geometria(m) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.nor, 3));
  for (const k in m.attrs) g.setAttribute(k, new THREE.BufferAttribute(m.attrs[k].v, m.attrs[k].t)); g.setIndex(new THREE.BufferAttribute(m.idx, 1)); g.computeBoundingSphere(); return g;
}
