/**
 * Honda CBR1000RR Fireblade (2005) de Superbikes — ficha física.
 *
 * Los números salen del mod para GP Bikes «Superbikes v0.4», de Javiliyors: de sus archivos de texto (.cfg, .geom, .engn y .tyre),
 * pasados a nuestras coordenadas y con la moto ya apoyada en su reposo, con piloto y el depósito lleno. El aspecto se ha hecho
 * midiendo fotografías de la moto real (herramientas/modelos/cbr1000rr.py), sin usar los archivos del mod, y el sonido es nuestro.
 * Lo que el mod no trae, o se define allí de otra forma, está marcado como «nuestro».
 *
 * Mismas coordenadas que las demás fichas: origen en el suelo bajo el eje trasero, x adelante, y izquierda, z arriba. Unidades SI.
 */
export const CBR1000RR05 = {
  id: 'cbr1000rr05',
  marca: 'Honda',
  modelo: 'CBR1000RR 2005',
  corto: 'CBR1000RR',
  clase: 'Superbikes',
  dorsal: '29',
  cilindrada: 998,
  potenciaCV: 197,
  parNm: 112.6,
  pesoKg: 172,
  descripcion: 'La Fireblade de Superbikes: casi 200 caballos con los mismos kilos que la 600 de copa. Empuja desde muy abajo, y con el gas hay que tener más cuidado que con la dirección.',
  datos: { de: 'Javiliyors', mod: 'Superbikes v0.4', para: 'GP Bikes' },
  colores: 'roja',

  // --- Geometría ---
  batalla: 1.427,
  lanzamiento: 24.3 * Math.PI / 180,
  avance: 0.115,
  pivote: [0.581, 0.394],
  direccion: 0.80,
  topeDireccion: 21 * Math.PI / 180,

  // --- Masas, centros e inercias. El chasis lleva el motor y el depósito lleno ---
  chasis: { m: 126.67, c: [0.758, 0.510], I: [8.07, 12.64, 9.76], Ixz: 0.20 },
  horquilla: { m: 12.0, c: [1.261, 0.649], I: [0.80, 0.68, 0.20] },
  ruedaDel: { m: 12.75, Ia: 0.45, It: 0.37 },
  basculante: { m: 9.0, c: [0.197, 0.364], I: [0.19, 0.43, 0.54] },
  ruedaTras: { m: 12.0, Ia: 0.55, It: 0.30 },
  piloto: { m: 78, c: [0.552, 0.896], I: [4.6, 5.0, 3.0] },       // peso e inercias, nuestros

  // --- Neumáticos: agarre, rigidez vertical y radios del mod. Temperaturas de trabajo, rigidez de deriva por kilo, relajación y
  //     pares de la huella: nuestros ---
  neumaticos: {
    nombre: 'Slick duro',
    del: { medida: '120/70 ZR17', R: 0.296, rc: 0.071, k: 165e3, c: 770, mu: 1.56, sens: 0.078, Fz0: 1000, kLat: 17.5, kCamber: 0.88, kLong: 30,
           relajLat: 0.13, relajLong: 0.09, avanceNeu: 0.024, parCaida: 0.018, tOpt: 88 },
    tras: { medida: '190/55 ZR17', R: 0.323, rc: 0.114, k: 155e3, c: 770, mu: 1.56, sens: 0.093, Fz0: 1000, kLat: 15.8, kCamber: 0.92, kLong: 30,
            relajLat: 0.16, relajLong: 0.10, avanceNeu: 0.030, parCaida: 0.022, tOpt: 92 },
  },

  // --- Suspensiones, en la rueda. comp y reb: [a baja, a alta velocidad], con el cambio en «umbral» (m/s). Rozamiento: nuestro ---
  susp: {
    del: { recorrido: 0.130, estatico: 0.0330, k: 24320, k3: 0.37e6, comp: [2000, 1000], reb: [2400, 1600], umbral: 0.050, fric: 12 },
    tras: { recorrido: 0.127, estatico: 0.0327, k: 24100, k3: 0.074e6, comp: [2300, 1150], reb: [2810, 1530], umbral: 0.099, fric: 30 },
  },
  amortDireccion: 6.5,             // nuestro

  // --- Motor y transmisión ---
  motor: {
    inercia: 0.020,
    sentido: 1,
    ralenti: 2300, corte: 14000, zonaRoja: 13500, subir: 13500,
    curva: [[0, 0], [1950, 26.4], [2990, 50.9], [3600, 62.6], [4010, 66.9], [4500, 69.9], [5040, 74.5], [5530, 84.3], [5990, 83.7],
            [6550, 94.8], [7000, 99.1], [7500, 101.5], [7970, 104.6], [8480, 106.4], [8980, 108.3], [9540, 108.9], [10000, 110.7],
            [10500, 112.6], [11000, 109.5], [11550, 108.9], [12000, 105.8], [12570, 103.4], [13010, 103.1], [13450, 103.1],
            [14000, 96.0], [14630, 81.7], [16000, 44.2]],
    freno: [-0.53, 2.56],
    embrague: 450, antirrebote: 38,                                // el antirrebote, nuestro
  },
  primaria: 1.5625,
  marchas: [2.5333, 2.0625, 1.7619, 1.5217, 1.3636, 1.2692],
  final: [40, 15],
  pinon: { c: [0.684, 0.391], r: 0.0481 },
  coronaR: 0.1275,
  rendimiento: 0.92,

  // --- Escape de carreras, con el silencioso bajo el colín: grave y lleno ---
  voz: { ecos: [.0030, .0071], picos: [[190, 1.0, 7, 6], [820, .9, 6, 4], [2100, 1.2, 6, 2]], dureza: [1.65, 1.0], techo: [8200, 4200], vol: 1.12 },

  // --- Frenos: lo que da la maneta apretada a tope (Nm en la rueda) ---
  frenos: { del: 796, tras: 215 },

  // --- Aerodinámica ---
  aero: { CdA: 0.305, CdAacoplado: 0.270, CdAerguido: 0.340, ClA: 0.040, altura: 0.618, x: 0.635 },

  // Puntos duros que pueden tocar el suelo [x, y, z]
  topes: [
    [1.105, 0.350, 0.800], [1.105, -0.350, 0.800],     // puños
    [0.572, 0.290, 0.384], [0.572, -0.290, 0.384],     // estriberas
    [0.82, 0.185, 0.290], [0.82, -0.185, 0.290],       // quilla
    [1.10, 0.232, 0.66], [1.10, -0.232, 0.66],         // carenado alto
    [-0.18, 0.06, 0.96], [-0.18, -0.06, 0.96],         // colín
    [1.32, 0.05, 1.01], [0.80, 0, 0.98], [0.80, 0, 0.145], // cúpula, depósito, quilla
  ],
};
