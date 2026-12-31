/** Paisaje del Circuito de Almería: edificio de boxes con su anexo, protecciones de ruedas, olivares y matas del desierto. */
import { ALTO } from '../garaje.js';
import { anuncios, casas, comisarios, COLORES, dentro, distancias, farolas, muroBoxes, portico, puertas, ruedas, vehiculo } from './piezas.js';

const ALTOS = { 1: 5.2, 2: 4.6, 3: 3.0, 5: 5.0, 8: 5.0, 9: 5.6, 10: 4.2, 11: 3.6, 12: 4.4, 13: 3.2 };   // de cada edificio del mapa, en metros

export default {
  sol: [560, -128, 760],                                   // centro y mitad del cuadrado que abarca la sombra fija
  cerca: [400, 0, 900],                                    // edificios con los que se puede chocar
  anuncios: [['#0c0c0d', '#7bd12e', 'TANDAS'], ['#f2efe6', '#a3271c', 'NEUMÁTICOS LEVANTE'], ['#1d3f8c', '#f4f2ea', 'ACEITES TABERNAS'], ['#e8b321', '#1b1a17', 'CAFÉ DEL DESIERTO'], ['#f2efe6', '#14532d', 'TALLERES CABO DE GATA'], ['#8f1d1d', '#f7e9c8', 'HOSTAL LAS SALINAS']],

  obras(K) {
    const { c, w, O, Q, R, alt, rnd } = K;
    // Edificio de boxes: planta baja con garajes a la calle de boxes, planta alta retranqueada y torre
    { const a = [177.9, -223.8], b = [93.4, -135.7], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, r = Math.atan2(uy, ux), z = Math.max(alt(...a), alt(...b)) + 0.12, nx = -uy, ny = ux, F = 16, P = (t, f) => [a[0] + ux * t + nx * f, a[1] + uy * t + ny * f];
      const cen = P(L / 2, F / 2); O.caja(cen[0], cen[1], z - 1.2, L, F, 5.4, r, '#d2cfc6', '#a8a498'); const c2 = P(L / 2, F / 2 + 1.6); O.caja(c2[0], c2[1], z + 4.2, L - 4, F - 3.6, 3.3, r, '#dedbd3', '#8f8c84'); const c3 = P(L / 2, F / 2 + .6); O.caja(c3[0], c3[1], z + 7.5, L - 2, F - .8, .35, r, '#eceae4', '#b9b5ab');
      puertas(K, P(L, -.03), P(0, -.03), 4.15, 5.1, [R.garaje, R.garaje, R.garaje2, R.garaje, R.garaje2]); Q.serie(P(L - 2, 3.35), P(2, 3.35), z + 4.25, 3.2, 5, R.ventana); Q.serie(P(2, F + .03), P(L - 2, F + .03), z, 4.1, 5, R.garaje); Q.serie(P(2, F - .15), P(L - 2, F - .15), z + 4.25, 3.2, 5, R.ventana);
      for (let t = 0; t <= L; t += 2.5) { const p = P(t, .12); O.caja(p[0], p[1], z + 4.2, .05, .05, 1.05, r, '#e8e6e0'); } for (const h of [.55, 1.02]) { const p = P(L / 2, .12); O.caja(p[0], p[1], z + 4.2 + h, L, .05, .05, r, '#e8e6e0'); }
      Q.placa(P(L * .60 + 11, -.10), P(L * .60 - 11, -.10), z + 7.55, z + 7.55, 2.3, R.cartel, true);
      const tq = P(L - 7, 6.5); O.caja(tq[0], tq[1], z + 4, 9, 8.5, 6.6, r, '#d6d3ca'); O.caja(tq[0], tq[1], z + 13.4, 10.4, 9.8, .4, r, '#eceae4', '#b5b1a7'); { const h = z + 10.6, e = 4.4, f = 4.15, T = (u, v) => [tq[0] + ux * u + nx * v, tq[1] + uy * u + ny * v]; O.caja(tq[0], tq[1], h, 8.6, 8.1, 2.8, r, '#2c3a46'); Q.placa(T(e, -f), T(-e, -f), h, h, 2.8, R.cristal); Q.placa(T(-e, f), T(e, f), h, h, 2.8, R.cristal); Q.placa(T(-e, -f), T(-e, f), h, h, 2.8, R.cristal); Q.placa(T(e, f), T(e, -f), h, h, 2.8, R.cristal); }
      // anexo: la última puerta abierta es la nuestra
      const B = c.box, an = [[87.9, -140.3], [51.4, -99.2], [60.7, -90.8], [96.6, -131.4]], f0 = [60.75, -90.75], f1 = [96.65, -131.35], n = Math.round(Math.hypot(f1[0] - f0[0], f1[1] - f0[1]) / 5); O.prisma(B.hueco(an), z - 1.2, z + 3.9, '#cfccc3', '#a29e93'); puertas(K, f0, f1, 3.85, 5, [R.garaje, R.garaje2, R.garaje], Math.floor((1 - B.centro / B.L) * n));
      const an2 = B.t1 - B.t0, g = alt(...B.punto(B.centro, 0)), rr = Math.atan2(B.uy, B.ux), m = B.punto(B.centro, B.fondo / 2); O.caja(m[0], m[1], g + ALTO, an2 + .02, B.fondo, z + 3.9 - g - ALTO, rr, '#cfccc3', '#a29e93');
      for (const [t, l, h0, h1] of [[B.t0 - .10, .20, -.3, ALTO + .16], [B.t1 + .10, .20, -.3, ALTO + .16], [B.centro, an2 + .02, ALTO, ALTO + .16]]) { const p = B.punto(t, -.05); O.caja(p[0], p[1], g + h0, l, .16, h1 - h0, rr, '#23282a'); }
      Q.placa(B.punto(B.centro - 2.1, -.10), B.punto(B.centro + 2.1, -.10), g + ALTO + .24, g + ALTO + .24, .52, R.a0); }
    casas(K, { centro: [300, -200], radio: 1300, quita: [7], alto: (i) => ALTOS[i] ?? 4, pared: (i) => ['#d8d2c4', '#cfc8b8', '#e2ddd2'][i % 3], techo: (i) => (i === 9 ? '#8b9189' : '#a8553c'), ventana: (i) => (i === 9 ? R.garaje : R.ventana) });
    muroBoxes(K); portico(K); ruedas(K); anuncios(K, [[-60, 190, -w - 11, 13], [2960, 3560, w + 12.5, 42]]);
    distancias(K, { 1: [300, 200, 100], 3: [100, 50], 6: [100, 50], 9: [100, 50], 12: [100, 50], 15: [300, 200, 100], 16: [100, 50] }); comisarios(K);
    // Paddock: camiones, furgonetas, coches y carpas
    const r0 = Math.atan2(-91.7, 80.2), pol = c.datos.pavimento[0];
    for (let v = 0; v < 5; v++) for (let u = 0; u < 13; u++) { const x = 62 + u * 11 * Math.cos(r0) - (v * 17 + 27) * Math.sin(-r0) * 1 - (v * 17) * .42 - 8, y = -118 + u * 11 * Math.sin(r0) - (v * 17 + 27) * .62; if (!dentro(pol, x, y) || !dentro(pol, x + 5, y + 5) || !dentro(pol, x - 5, y - 5) || rnd() < .24) continue; const t = rnd(), r = r0 + Math.PI / 2 + (rnd() - .5) * .12; vehiculo(K, x, y, r, t, COLORES[rnd() * 8 | 0]); }
    farolas(K, [[60, -150], [100, -200], [20, -190], [70, -250], [120, -262]]);
  },

  plantas: {
    vias: [-400, 1600, -900, 700],                         // zona de la que se miran los caminos, para no plantar encima
    prohibido: (x, y) => { const q = -(x - 118) * .75 - (y + 146) * .66; return x > 40 && x < 215 && y > -250 && y < -70 && q > -9 && q < 48; },   // el paddock y el edificio de boxes
    matas: { n: 15000, x: [-350, 1850], y: [-760, 1300], junto: .62 },
    // olivares al este, en hileras
    hileras: [[[842, -80], [1390, -90], [1385, 372], [842, 372]], [[850, -290], [1080, -262], [1345, -210], [1345, -100], [842, -88]]].map(pol => ({ pol, x: [835, 1400, 7.4], y: [-300, 380, 6.6], falta: .10, tipo: 2, alto: [2.9, 1.1], ancho: 1.15 })),
    arbolado: { x: [-700, 1700] },                         // a los lados de las carreteras
    casas: [300, -200, 900, 700]
  }
};
