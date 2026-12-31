/**
 * Ducati 999RS (2006) de Superbikes — ficha física.
 *
 * Los números salen del mod para GP Bikes «Superbikes v0.4», de Javiliyors: de sus archivos de texto (.cfg, .geom, .engn y .tyre),
 * pasados a nuestras coordenadas y con la moto ya apoyada en su reposo, con piloto y el depósito lleno. El aspecto se ha hecho
 * midiendo fotografías de la moto real (herramientas/modelos/ducati999.py), sin usar los archivos del mod, y el sonido es nuestro.
 * Lo que el mod no trae, o se define allí de otra forma, está marcado como «nuestro».
 *
 * Mismas coordenadas que las demás fichas: origen en el suelo bajo el eje trasero, x adelante, y izquierda, z arriba. Unidades SI.
 */
export const DUCATI999RS = {
  id: 'ducati999rs',
  marca: 'Ducati',
  modelo: '999RS 2006',
  corto: '999RS',
  clase: 'Superbikes',
  dorsal: '52',
  cilindrada: 999,
  potenciaCV: 194,
  parNm: 114.7,
  pesoKg: 172,
  descripcion: 'La bicilíndrica de Superbikes: corta antes que las japonesas, a 13.000 vueltas, y a cambio empuja desde abajo. Pide marchas largas y salir pronto de las curvas.',
  datos: { de: 'Javiliyors', mod: 'Superbikes v0.4', para: 'GP Bikes' },
  colores: 'corse',

  // --- Geometría ---
  batalla: 1.407,
  lanzamiento: 24 * Math.PI / 180,
  avance: 0.106,
  pivote: [0.461, 0.399],
  direccion: 0.80,
  topeDireccion: 21 * Math.PI / 180,

  // --- Masas, centros e inercias. El chasis lleva el motor y el depósito lleno ---
  chasis: { m: 126.66, c: [0.748, 0.509], I: [8.06, 12.59, 9.72], Ixz: 0.16 },
  horquilla: { m: 12, c: [1.241, 0.652], I: [0.8, 0.68, 0.2] },
  ruedaDel: { m: 12.75, Ia: 0.45, It: 0.37 },
  basculante: { m: 9, c: [0.188, 0.317], I: [0.19, 0.43, 0.54] },
  ruedaTras: { m: 12, Ia: 0.55, It: 0.3 },
  piloto: { m: 78, c: [0.564, 0.873], I: [4.6, 5.0, 3.0] },       // peso e inercias, nuestros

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
    del: { recorrido: 0.13, estatico: 0.0334, k: 24320, k3: 0.37e6, comp: [2000, 1000], reb: [2400, 1600], umbral: 0.05, fric: 12 },
    tras: { recorrido: 0.125, estatico: 0.0314, k: 25410, k3: 0.038e6, comp: [2380, 1190], reb: [2910, 1590], umbral: 0.097, fric: 30 },
  },
  amortDireccion: 6.5,             // nuestro

  // --- Motor y transmisión ---
  motor: {
    inercia: 0.02,
    sentido: 1,
    ralenti: 2300, corte: 13000, zonaRoja: 12500, subir: 12500,
    curva: [[0, 0], [990, 29.4], [1560, 36.8], [2100, 51.5], [2580, 65.6], [3000, 77.3], [3530, 81.6], [3980, 91.4], [4560, 87.1],
            [4980, 90.8], [5500, 92], [5990, 95.7], [6500, 93.9], [6990, 98.8], [7500, 106.7], [8000, 110.4], [8550, 109.2],
            [9000, 112.3], [9520, 114.7], [10000, 112.3], [10470, 111.7], [11000, 111], [11550, 109.2], [12000, 109.8],
            [12470, 109.2], [12530, 106.7], [12620, 103.1], [12880, 101.8], [13090, 63.2], [14380, -35.6]],
    freno: [0.2, 2.78],
    embrague: 450, antirrebote: 38,                                // el antirrebote, nuestro
  },
  primaria: 1.5625,
  marchas: [2.5333, 2.0625, 1.7619, 1.5217, 1.3636, 1.2692],
  final: [40, 15],
  pinon: { c: [0.544, 0.405], r: 0.0481 },
  coronaR: 0.1275,
  rendimiento: 0.92,

  // --- Dos cilindros en L, que encienden a 270 y 450 grados: grave y a golpes ---
  voz: { tiros: [0, .375], pulso: .085, ecos: [.0034, .0083], picos: [[125, 1.0, 8, 7], [640, .9, 6, 4], [1700, 1.1, 5, 2]], dureza: [1.8, 1.1], techo: [7400, 3900], vol: 1.15 },

  // --- Frenos: lo que da la maneta apretada a tope (Nm en la rueda) ---
  frenos: { del: 796, tras: 215 },

  // --- Aerodinámica ---
  aero: { CdA: 0.305, CdAacoplado: 0.27, CdAerguido: 0.34, ClA: 0.04, altura: 0.608, x: 0.637 },

  // Puntos duros que pueden tocar el suelo [x, y, z]
  topes: [
    [1.064, 0.35, 0.785], [1.064, -0.35, 0.785], // puños
    [0.432, 0.29, 0.42], [0.432, -0.29, 0.42], // estriberas
    [0.85, 0.17, 0.262], [0.85, -0.17, 0.262], // quilla
    [1.07, 0.216, 0.66], [1.07, -0.216, 0.66], // carenado alto
    [-0.2, 0.08, 0.93], [-0.2, -0.08, 0.93], // colín
    [1.26, 0.05, 1.06], [0.74, 0, 0.966], [0.8, 0, 0.15], // cúpula, depósito, quilla
  ],
};
