/**
 * Suzuki GSX-R1000 (2007) de Superbikes — ficha física.
 *
 * Los números salen del mod para GP Bikes «Superbikes v0.4», de Javiliyors: de sus archivos de texto (.cfg, .geom, .engn y .tyre),
 * pasados a nuestras coordenadas y con la moto ya apoyada en su reposo, con piloto y el depósito lleno. El aspecto se ha hecho
 * midiendo fotografías de la moto real (herramientas/modelos/gsxr1000.py), sin usar los archivos del mod, y el sonido es nuestro.
 * Lo que el mod no trae, o se define allí de otra forma, está marcado como «nuestro».
 *
 * Mismas coordenadas que las demás fichas: origen en el suelo bajo el eje trasero, x adelante, y izquierda, z arriba. Unidades SI.
 */
export const GSXR1000K7 = {
  id: 'gsxr1000k7',
  marca: 'Suzuki',
  modelo: 'GSX-R1000 2007',
  corto: 'GSX-R1000',
  clase: 'Superbikes',
  dorsal: '33',
  cilindrada: 998,
  potenciaCV: 197,
  parNm: 113.5,
  pesoKg: 172,
  descripcion: 'La que más aguanta arriba: de 8.000 a 12.000 vueltas da el par casi entero, así que perdona cambiar tarde. Con su batalla corta entra rápido en las curvas.',
  datos: { de: 'Javiliyors', mod: 'Superbikes v0.4', para: 'GP Bikes' },
  colores: 'gsx',

  // --- Geometría ---
  batalla: 1.395,
  lanzamiento: 23.8 * Math.PI / 180,
  avance: 0.112,
  pivote: [0.535, 0.41],
  direccion: 0.80,
  topeDireccion: 21 * Math.PI / 180,

  // --- Masas, centros e inercias. El chasis lleva el motor y el depósito lleno ---
  chasis: { m: 126.66, c: [0.745, 0.495], I: [8.12, 12.7, 9.77], Ixz: 0.22 },
  horquilla: { m: 12, c: [1.234, 0.647], I: [0.8, 0.68, 0.2] },
  ruedaDel: { m: 12.75, Ia: 0.45, It: 0.37 },
  basculante: { m: 9, c: [0.167, 0.336], I: [0.19, 0.43, 0.54] },
  ruedaTras: { m: 12, Ia: 0.55, It: 0.3 },
  piloto: { m: 78, c: [0.562, 0.894], I: [4.6, 5.0, 3.0] },       // peso e inercias, nuestros

  // --- Neumáticos: agarre, rigidez vertical y radios del mod. Temperaturas de trabajo, rigidez de deriva por kilo, relajación y
  //     pares de la huella: nuestros ---
  neumaticos: {
    nombre: 'Slick duro',
    del: { medida: '120/70 ZR17', R: 0.296, rc: 0.071, k: 165e3, c: 770, mu: 1.56, sens: 0.078, Fz0: 1000, kLat: 17.5, kCamber: 0.88, kLong: 30,
           relajLat: 0.13, relajLong: 0.09, avanceNeu: 0.024, parCaida: 0.018, tOpt: 88 },
    tras: { medida: '190/55 ZR17', R: 0.323, rc: 0.114, k: 155e3, c: 770, mu: 1.56, sens: 0.093, Fz0: 1000, kLat: 15.8, kCamber: 0.92, kLong: 30,
            relajLat: 0.16, relajLong: 0.1, avanceNeu: 0.03, parCaida: 0.022, tOpt: 92 },
  },

  // --- Suspensiones, en la rueda. comp y reb: [a baja, a alta velocidad], con el cambio en «umbral» (m/s). Rozamiento: nuestro ---
  susp: {
    del: { recorrido: 0.13, estatico: 0.0336, k: 24320, k3: 0.37e6, comp: [2000, 1000], reb: [2400, 1600], umbral: 0.05, fric: 12 },
    tras: { recorrido: 0.127, estatico: 0.0316, k: 24300, k3: 0.045e6, comp: [2330, 1160], reb: [2840, 1550], umbral: 0.098, fric: 30 },
  },
  amortDireccion: 6.5,             // nuestro

  // --- Motor y transmisión ---
  motor: {
    inercia: 0.02,
    sentido: 1,
    ralenti: 2300, corte: 14000, zonaRoja: 13500, subir: 13500,
    curva: [[0, 0], [1950, 26.4], [2990, 50.9], [3520, 62], [3990, 66.9], [4540, 77.3], [4980, 87.7], [5480, 90.8], [5970, 94.5],
            [6550, 96.9], [6990, 103.7], [7600, 104.9], [7980, 109.2], [8590, 111.7], [8990, 112.9], [9510, 112.9], [9990, 112.9],
            [10590, 113.5], [11020, 112.3], [11510, 112.3], [11940, 111], [12510, 110.4], [13120, 104.3], [13560, 100.6],
            [14440, 76.1], [15680, 40.5]],
    freno: [-0.16, 2.33],
    embrague: 450, antirrebote: 38,                                // el antirrebote, nuestro
  },
  primaria: 1.5625,
  marchas: [2.5333, 2.0625, 1.7619, 1.5217, 1.3636, 1.2692],
  final: [40, 15],
  pinon: { c: [0.63, 0.408], r: 0.0481 },
  coronaR: 0.1275,
  rendimiento: 0.92,

  // --- Un silencioso por cada lado: grave abajo y muy lleno arriba ---
  voz: { ecos: [.0036, .0062], picos: [[165, 1.0, 7, 6], [740, .95, 6, 4], [1950, 1.1, 5, 2]], dureza: [1.7, 1.0], techo: [7900, 4100], vol: 1.13 },

  // --- Frenos: lo que da la maneta apretada a tope (Nm en la rueda) ---
  frenos: { del: 796, tras: 215 },

  // --- Aerodinámica ---
  aero: { CdA: 0.305, CdAacoplado: 0.27, CdAerguido: 0.34, ClA: 0.04, altura: 0.626, x: 0.617 },

  // Puntos duros que pueden tocar el suelo [x, y, z]
  topes: [
    [1.041, 0.35, 0.797], [1.041, -0.35, 0.797], // puños
    [0.54, 0.29, 0.393], [0.54, -0.29, 0.393], // estriberas
    [0.85, 0.172, 0.25], [0.85, -0.172, 0.25], // quilla
    [1.05, 0.22, 0.62], [1.05, -0.22, 0.62], // carenado alto
    [0.1, 0.258, 0.43], [0.1, -0.258, 0.43], // silenciosos
    [-0.21, 0.05, 0.95], [-0.21, -0.05, 0.95], // colín
    [1.2, 0.05, 1.1], [0.75, 0, 0.966], [0.8, 0, 0.135], // cúpula, depósito, quilla
  ],
};
