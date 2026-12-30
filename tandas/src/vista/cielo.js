/** Cielo despejado con nubes altas, y mapa de entorno para los reflejos. */
import * as THREE from 'three';
import { SOL, BRUMA } from './nucleo.js';

const GLSL = /* glsl */`
  uniform vec3 uSol; uniform float uDisco; uniform float uSuelo; varying vec3 vDir;
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * vn(p); p = mat2(1.6,1.2,-1.2,1.6) * p; a *= .5; } return s; }
  void main() {
    vec3 d = normalize(vDir); float h = max(d.y, 0.0), m = dot(d, uSol);
    vec3 cenit = vec3(0.085, 0.205, 0.50), medio = vec3(0.24, 0.42, 0.72), bruma = vec3(${BRUMA.r}, ${BRUMA.g}, ${BRUMA.b});
    vec3 c = mix(bruma, medio, 1. - exp(-h * 7.5)); c = mix(c, cenit, 1. - exp(-h * 1.9));
    float g = pow(max(m, 0.), 6.); c += vec3(1., .82, .58) * (0.16 * g + 0.45 * pow(max(m, 0.), 60.)) * (0.35 + 0.65 * exp(-h * 1.2));
    if (d.y > 0.012) {
      vec2 p = d.xz / (d.y + 0.10); float f = fbm(p * 1.05 + 3.1), k = fbm(p * vec2(0.55, 2.6) + 9.);
      float cirro = smoothstep(.50, .86, k) * .38, cumulo = smoothstep(.60, .80, f) * .75; float n = max(cirro, cumulo) * smoothstep(.012, .16, d.y);
      vec3 cn = mix(vec3(.72, .78, .86), vec3(1.25, 1.18, 1.08), clamp(.45 + .8 * (fbm(p * 1.05 + 3.1 + uSol.xz * .10) - f) * -4. + .3 * g, 0., 1.));
      c = mix(c, cn, n);
    }
    if (uSuelo > .5) {
      // Para los reflejos: asfalto debajo, tierra clara más lejos y la línea de montes en el horizonte
      float az = atan(d.z, d.x), monte = .030 + .060 * vn(vec2(az * 1.9 + 20., 3.)) + .022 * vn(vec2(az * 6.5 + 50., 8.)), sol = .55 + .45 * smoothstep(-.6, .9, dot(normalize(vec3(d.x, 0., d.z)), -normalize(vec3(uSol.x, 0., uSol.z))));
      vec3 asf = vec3(.098, .096, .097), tierra = vec3(.40, .315, .225), cerro = mix(vec3(.21, .185, .155), bruma, .30) * sol;
      float pista = smoothstep(-.085, -.16, d.y + .030 * vn(vec2(az * 3.1 + 7., 1.)));
      vec3 s = mix(tierra, asf, pista); s = mix(s, vec3(.62, .60, .56), .55 * smoothstep(-.150, -.140, d.y) * smoothstep(-.118, -.128, d.y));
      c = d.y < 0. ? mix(s, cerro, smoothstep(-.035, 0., d.y)) : mix(cerro, c, smoothstep(monte - .012, monte + .006, d.y));
    } else if (d.y < 0.) c = bruma;
    c += vec3(1., .93, .80) * uDisco * smoothstep(.99985, .99996, m) * 60.;
    gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
const material = (disco, suelo) => new THREE.ShaderMaterial({ uniforms: { uSol: { value: SOL }, uDisco: { value: disco }, uSuelo: { value: suelo } }, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
  vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }', fragmentShader: GLSL });

export function crearCielo(escena, render) {
  const e2 = new THREE.Scene(), g = new THREE.IcosahedronGeometry(50, 3), env = new THREE.Mesh(g, material(0, 1)); env.material.toneMapped = false; e2.add(env);
  const pm = new THREE.PMREMGenerator(render), rt = pm.fromScene(e2, 0.02, 0.1, 100); pm.dispose();
  escena.environment = rt.texture; escena.environmentIntensity = 0.95;
  const cupula = new THREE.Mesh(g, material(1, 0)); cupula.frustumCulled = false; cupula.renderOrder = -10; escena.add(cupula);
  escena.fog = new THREE.FogExp2(BRUMA, 1 / 14500);
  return cupula;
}
