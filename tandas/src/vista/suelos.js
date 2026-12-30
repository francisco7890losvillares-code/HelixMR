/** Materiales del suelo: asfalto con trazada engomada, pianos, grava y tierra sobre la foto de satélite. */
import * as THREE from 'three';

const VERT = (attrs) => (s) => { s.vertexShader = attrs.map(a => `attribute vec4 ${a}; varying vec4 v${a};`).join('') + ' varying vec3 vMundo;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vMundo = position; ${attrs.map(a => `v${a} = ${a};`).join('')}`); };
const NMAPA = `vec3 tangVista(vec3 N, vec2 n, float k){ return normalize(N + (viewMatrix * vec4(1.,0.,0.,0.)).xyz * n.x * k - (viewMatrix * vec4(0.,0.,1.,0.)).xyz * n.y * k); }`;
/** Lo que recorre la moto mientras «se abre el obturador», en metros: (a lo largo de la pista, a lo ancho, este, norte). Es el desenfoque del suelo con la velocidad. */
export const MOVIDO = { value: new THREE.Vector4() };
// La textura se lee con la huella del píxel alargada en el sentido de la marcha: el filtro anisótropo hace el resto
const MOVIDA = (tomas) => `uniform vec4 uMov;
vec2 huella(vec2 uv, vec2 mv, out vec2 D2){ vec2 gx = dFdx(uv), gy = dFdy(uv); bool q = abs(dot(gx, mv)) > abs(dot(gy, mv)); vec2 D1 = q ? gx : gy; D2 = q ? gy : gx; return D1 + mv * (dot(D1, mv) < 0. ? -1. : 1.); }
vec4 movida(sampler2D t, vec2 uv, vec2 mv){ vec2 D2, D1 = huella(uv, mv, D2); ${tomas > 1 ? 'vec2 d = D1 / 3.; return (textureGrad(t, uv - d, d, D2) + textureGrad(t, uv, d, D2) + textureGrad(t, uv + d, d, D2)) / 3.;' : 'return textureGrad(t, uv, D1, D2);'} }
vec4 movida1(sampler2D t, vec2 uv, vec2 mv){ vec2 D2, D1 = huella(uv, mv, D2); return textureGrad(t, uv, D1, D2); }`;
const cab = (s, decl, alb, nor, rug) => {
  s.uniforms.uMov = MOVIDO;
  s.fragmentShader = 'varying vec3 vMundo;\n' + decl + '\n' + s.fragmentShader.replace('#include <map_fragment>', alb).replace('#include <normal_fragment_maps>', nor).replace('#include <roughnessmap_fragment>', rug);
};

export function materialAsfalto(T, ancho) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tA: { value: T.asfalto }, tN: { value: T.asfaltoN }, tT: { value: T.tierra }, tR: { value: T.ruido } }); VERT(['aP'])(s);
    cab(s, `varying vec4 vaP; uniform sampler2D tA, tN, tT, tR; float gGoma, gLinea, gRug;\n${MOVIDA(T.tomas)}`, `
      vec2 uvA = vaP.xy / 1.25; vec3 a = movida(tA, uvA, uMov.xy / 1.25).rgb; vec3 a2 = texture2D(tA, uvA * .173 + .37, 4.).rgb;   // manchas suaves, sin que se vean piedras agrandadas
     
      float g1 = .215 + .21 * (texture2D(tR, vaP.xy / vec2(61., 23.)).r - .5), g2 = .215 + .24 * (texture2D(tR, vaP.xy / vec2(29., 13.) + .3).g - .5), estr = texture2D(tT, vec2(vaP.x / 46., vaP.y / 2.1)).g, fino = texture2D(tT, vec2(vaP.x / 9., vaP.y / .55)).g;
      a = mix(a, vec3(.048), .28); vec3 c = a * (1.15 + 6.5 * a2.g) * 1.42 * (0.72 + 1.15 * g1 * 1.0) * vec3(1.03, 1.0, .955);
      float l = vaP.z / 1.75, w = ${(ancho / 2).toFixed(2)}, ad = abs(vaP.y);
      gGoma = vaP.w * exp(-l * l) * (0.55 + 1.5 * estr) + .35 * vaP.w * exp(-pow(vaP.z / 3.4, 2.)) * smoothstep(.16, .34, fino);
      c *= 1. - .52 * clamp(gGoma, 0., 1.);
      // polvo del desierto fuera de la trazada y junto a los bordes
      float polvo = smoothstep(w - 2.3, w + .2, ad + (g2 - .235) * 11.) * .42 * (1. - .8 * clamp(gGoma, 0., 1.)) + .05; c = mix(c, vec3(.30, .235, .165) * (.55 + 1.7 * g2), polvo);
      c *= 1. - .35 * smoothstep(.035, .0, abs(vaP.y + .02 + .02 * sin(vaP.x * .7))) * (.5 + g2);  // junta de extendido
      float fw = fwidth(vaP.y) * .75 + .004; gLinea = smoothstep(w - .24 - fw, w - .24 + fw, ad) * (1. - smoothstep(w - .10 - fw, w - .10 + fw, ad));
      gLinea *= .90 - .55 * smoothstep(.20, .42, fino) * .8; c = mix(c, vec3(.66, .65, .62), gLinea);
      diffuseColor.rgb = c;`, `
      { vec3 n = movida1(tN, uvA, uMov.xy / 1.25).rgb; vec2 q = n.xy * 2. - 1.; vec3 tx = normalize(dFdx(vViewPosition) * dFdy(vaP.y) - dFdy(vViewPosition) * dFdx(vaP.y) + 1e-9); tx *= sign(dFdx(vaP.x) * dFdy(vaP.y) - dFdy(vaP.x) * dFdx(vaP.y) + 1e-12); vec3 ty = cross(normal, -tx);
        normal = normalize(normal + (-tx * q.x + ty * q.y) * (.55 - .3 * clamp(gGoma, 0., 1.)) * (1. - .7 * gLinea)); gRug = n.b; }`, `
      float roughnessFactor = clamp(.90 - .20 * clamp(vaP.w * exp(-pow(vaP.z / 1.9, 2.)), 0., 1.), .3, 1.);`);
  };
  m.envMapIntensity = 0.9; return m;
}

export function materialPiano(T) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.62 });
  m.onBeforeCompile = (s) => {
    s.uniforms.tT = { value: T.tierra }; s.uniforms.tA = { value: T.asfalto }; VERT(['aK'])(s);
    cab(s, `varying vec4 vaK; uniform sampler2D tT, tA;`, `
      float f = vaK.x / 1.55, fw = fwidth(f) + 1e-4, q = abs(fract(f * .5) * 2. - 1.) - .5; float r = smoothstep(-fw, fw, q);
      vec3 c = mix(vec3(.70, .685, .65), vec3(.47, .028, .022), r); float n = texture2D(tT, vaK.xy * vec2(.31, .6)).g, e = texture2D(tT, vec2(vaK.x / 7., vaK.y * 1.6)).g;
      c *= .72 + 1.0 * n; c = mix(c, vec3(.035), .72 * smoothstep(.22, .40, e) * smoothstep(1.02, .30, vaK.y) + .12); c = mix(c, vec3(.32, .25, .17), .30 * smoothstep(.7, 1.05, vaK.y));
      c *= .86 + .14 * cos(vaK.x * 6.2832 / .62); diffuseColor.rgb = c;`, `
      normal = normalize(normal + normalize(-dFdx(vViewPosition) * sign(dFdx(vaK.x)) - dFdy(vViewPosition) * sign(dFdy(vaK.x))) * .0 );`, 'float roughnessFactor = .58;');
  };
  return m;
}

/** Calle de boxes: el mismo asfalto, con las líneas pintadas por color de vértice (rojo > 5) y el mismo desenfoque. */
export function materialBoxes(T) {
  const m = new THREE.MeshStandardMaterial({ map: T.asfalto, normalMap: T.asfaltoN, roughness: .9, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  m.onBeforeCompile = (s) => { s.uniforms.uMov = MOVIDO; s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${MOVIDA(1)}`).replace('#include <map_fragment>', 'vec3 as = movida1(map, vMapUv, vec2(length(uMov.zw) * .5, 0.)).rgb; diffuseColor.rgb *= mix(as, vec3(.072), smoothstep(4., 6., vColor.r) * .7);'); };
  return m;
}

/** detalle: cerca de la pista se mezclan tierra, grava y pavimento; lejos basta la foto. */
export function materialSuelo(T, c, detalle) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1 }), [cx, cy] = c.centro;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tCerca: { value: T.cerca }, tLejos: { value: T.lejos }, tT: { value: T.tierra }, tTN: { value: T.tierraN }, tG: { value: T.grava }, tGN: { value: T.gravaN }, tA: { value: T.asfalto }, tR: { value: T.ruido }, tMapa: { value: T.mapa.t } }); VERT(['aG'])(s);
    const M = T.mapa;
    cab(s, `varying vec4 vaG; uniform sampler2D tCerca, tLejos, tT, tTN, tG, tGN, tA, tR, tMapa; float gGrava = 0., gPav = 0.; vec2 gP;\n${NMAPA}\n${MOVIDA(1)}`, `
      gP = vec2(vMundo.x, -vMundo.z); vec2 q = gP - vec2(${cx.toFixed(1)}, ${cy.toFixed(1)}); vec2 uL = (q + 11000.) / 22000., uC = (q + 1600.) / 3200.;
      vec3 sat = texture2D(tLejos, uL).rgb; float dist = length(vViewPosition);
      vec2 bC = smoothstep(vec2(.5), vec2(.46), abs(uC - .5)); sat = mix(sat, texture2D(tCerca, uC).rgb, bC.x * bC.y);
      sat = pow(sat, vec3(1.10)) * vec3(1.10, 1.035, .87);
      float n1 = .915 + .80 * (texture2D(tR, gP / 131.).r - .5), n2 = .915 + 1.0 * (texture2D(tR, gP.yx / 37. + .4).g - .5); vec3 c = sat * mix(1., n1, .42) * mix(1., n2, .5);
      #if ${detalle ? 1 : 0}
      vec3 t = movida(tT, gP / 4., uMov.zw / 4.).rgb / vec3(.33, .235, .14); vec3 t2 = texture2D(tT, (mat2(.8, .6, -.6, .8) * gP) / 13., 2.5).rgb / vec3(.33, .235, .14);
      c *= mix(vec3(1.), t, .85) * mix(vec3(1.), t2, .45);
      vec2 uM = (gP - vec2(${M.x0.toFixed(1)}, ${M.y0.toFixed(1)})) / vec2(${M.ancho.toFixed(1)}, ${M.alto.toFixed(1)}); vec3 mp = (uM.x > 0. && uM.y > 0. && uM.x < 1. && uM.y < 1.) ? texture2D(tMapa, uM).rgb : vec3(0.);
      float borde = (n2 - 1.) * .5 + (t.g - 1.) * .35;
      // pista de tierra y arcén: más claro y compactado
      float comp = max(smoothstep(.30, .62, mp.g + borde * .35) * .55, smoothstep(2.4, .2, vaG.y + borde * 1.4) * .5); c = mix(c, vec3(.44, .345, .245) * (.75 + .25 * t) * mix(1., n2, .3), comp);
      gGrava = smoothstep(-.10, .16, vaG.x + borde * .55);
      if (gGrava > 0.) { vec3 g = movida(tG, gP / 2.2, uMov.zw / 2.2).rgb, g2 = texture2D(tG, (mat2(.6, .8, -.8, .6) * gP) / 5.3).rgb; vec3 cg = g * (.55 + 1.0 * g2.g) * vec3(1.18, 1.08, .95) * mix(1., n2, .28); float surco = sin(vaG.y * 9. + n2 * 2.) * smoothstep(60., 8., dist); cg *= 1. + .07 * surco; c = mix(c, cg, gGrava); }
      gPav = smoothstep(.42, .58, mp.r + borde * .12); if (gPav > 0.) { vec3 a = movida(tA, gP / 2., uMov.zw / 2.).rgb * (1.2 + 7. * texture2D(tA, gP / 11.3, 3.5).g) * 1.7; a = mix(a, vec3(.30, .24, .17), .10 + .22 * smoothstep(.9, 1.5, n2)); c = mix(c, a * mix(1., n1, .6), gPav); }
      #endif
      diffuseColor.rgb = c;`, `
      #if ${detalle ? 1 : 0}
      { vec2 a = movida(tTN, gP / 4., uMov.zw / 4.).xy * 2. - 1.; if (gGrava > 0.) a = mix(a, movida(tGN, gP / 2.2, uMov.zw / 2.2).xy * 2. - 1., gGrava); normal = tangVista(normal, a, .75 * (1. - .6 * gPav)); }
      #endif`, 'float roughnessFactor = mix(.96, .88, gPav);');
  };
  m.envMapIntensity = 0.85; return m;
}
