/**
 * Kawasaki ZX-6R Cup (2004) — ficha física.
 *
 * Los números salen del mod para GP Bikes «ZX6R CUP V0.1», de X1mk_Z3: de sus archivos de texto
 * (.cfg, .geom, .engn y .tyre), pasados a nuestras coordenadas y con la moto ya apoyada en su reposo,
 * con piloto y el depósito lleno. El aspecto copia el de su moto, pero sin usar sus archivos: el modelo
 * se hace en herramientas/modelos/zx6rcup.py y el sonido es nuestro. Lo que el mod no trae, o se define
 * allí de otra forma, está marcado como «nuestro».
 *
 * Mismas coordenadas que las demás fichas: origen en el suelo bajo el eje trasero, x adelante,
 * y izquierda, z arriba. Unidades SI.
 */
export const ZX6RCUP = {
  id: 'zx6rcup',
  marca: 'Kawasaki',
  modelo: 'ZX-6R Cup 2004',
  corto: 'ZX-6R Cup',
  dorsal: '29',                    // el de la decoración del mod; lo llevan también el casco y el mono
  cilindrada: 599,
  potenciaCV: 130,
  parNm: 71.2,
  pesoKg: 172,
  descripcion: 'La 600 de 2004 preparada para la copa: ligera, larga de desarrollo y mejor cuanto más arriba la llevas. Su freno pide apretar de verdad y la trasera se mueve antes que la delantera.',
  datos: { de: 'X1mk_Z3', mod: 'ZX6R CUP V0.1', para: 'GP Bikes' },
  colores: 'cup',                  // decoración de serie: la del mod

  // --- Geometría ---
  batalla: 1.369,
  lanzamiento: 23.4 * Math.PI / 180,
  avance: 0.108,
  pivote: [0.551, 0.432],
  direccion: 0.80,
  topeDireccion: 22 * Math.PI / 180,

  // --- Masas, centros e inercias. El chasis lleva el motor y 17 litros de gasolina ---
  chasis: { m: 123.7, c: [0.690, 0.522], I: [6.37, 12.75, 9.0], Ixz: 0.33 },
  horquilla: { m: 7.22, c: [1.175, 0.763], I: [0.24, 0.17, 0.09] },
  ruedaDel: { m: 16.73, Ia: 0.45, It: 0.39 },
  basculante: { m: 10.4, c: [0.392, 0.441], I: [0.13, 0.39, 0.41] },
  ruedaTras: { m: 14.43, Ia: 0.77, It: 0.43 },
  piloto: { m: 78, c: [0.615, 0.888], I: [4.6, 5.0, 3.0] },       // peso e inercias, nuestros

  // --- Neumáticos: agarre, rigidez vertical, radios y temperaturas del mod (compuesto SC1, 230 y 179 kPa).
  //     Rigidez de deriva por kilo, relajación y pares de la huella: nuestros ---
  neumaticos: {
    nombre: 'SC1 de copa',
    del: { medida: '120/70 ZR17', R: 0.299, rc: 0.061, k: 163.5e3, c: 215,
           mu: 1.68, sens: 0.062, Fz0: 1000, kLat: 17.5, kCamber: 0.88, kLong: 30,
           relajLat: 0.13, relajLong: 0.09, avanceNeu: 0.024, parCaida: 0.018, tOpt: 90 },
    tras: { medida: '180/55 ZR17', R: 0.324, rc: 0.104, k: 154.5e3, c: 299,
            mu: 1.50, sens: 0.019, Fz0: 1248, kLat: 15.8, kCamber: 0.92, kLong: 26,
            relajLat: 0.16, relajLong: 0.10, avanceNeu: 0.030, parCaida: 0.022, tOpt: 80 },
  },

  // --- Suspensiones, en la rueda. Delante, dos muelles de 9,5 N/mm y la cámara de aire; detrás, muelle de
  //     90 N/mm con la bieleta del mod (0,52 al principio y 0,57 al final del recorrido).
  //     comp y reb: [a baja, a alta velocidad], con el cambio en «umbral» (m/s). Rozamiento: nuestro ---
  susp: {
    del: { recorrido: 0.100, estatico: 0.030, k: 20750, k3: 0.98e6, comp: [2100, 1260], reb: [2300, 1680], umbral: 0.05, fric: 12 },
    tras: { recorrido: 0.121, estatico: 0.0246, k: 24770, k3: 0.19e6, comp: [4680, 2090], reb: [6220, 3360], umbral: 0.048, fric: 30 },
  },
  amortDireccion: 6.5,             // nuestro

  // --- Motor y transmisión ---
  motor: {
    inercia: 0.018,
    sentido: 1,
    ralenti: 1700, corte: 16000, zonaRoja: 15000, subir: 14600,
    curva: [[110, 2.5], [1130, 11.8], [2600, 26.8], [3680, 37.7], [4820, 41.0], [5985, 43.5], [6800, 48.5],
            [7310, 54.7], [7940, 58.8], [8810, 63.4], [9375, 64.2], [10310, 68.7], [11060, 68.7], [11875, 69.2],
            [12500, 71.2], [13190, 69.2], [13750, 66.3], [15480, 49.7], [16000, 44.7], [17000, 20]],
    freno: [1.8, 1.27],
    embrague: 285, antirrebote: 38,                                // el antirrebote, nuestro
  },
  primaria: 85 / 41,
  marchas: [31 / 12, 32 / 16, 30 / 18, 26 / 18, 27 / 21, 23 / 20],
  final: [45, 15],
  pinon: { c: [0.628, 0.443], r: 0.0382 },
  coronaR: 0.1140,
  rendimiento: 0.94,

  // --- Escape de carreras, con el silencioso alto a un lado: más largo, más grave y más duro que el de calle ---
  voz: { ecos: [.0027, .0063], picos: [[235, 1.0, 6, 6], [960, .9, 7, 4], [2400, 1.2, 7, 2]], dureza: [1.6, 1.0], techo: [8800, 4600], vol: 1.1 },

  // --- Frenos: lo que da la maneta apretada a tope (Nm en la rueda) ---
  frenos: { del: 745, tras: 264 },

  // --- Aerodinámica ---
  aero: { CdA: 0.290, CdAacoplado: 0.280, CdAerguido: 0.300, ClA: 0.042, altura: 0.675, x: 0.704 },

  // Puntos duros que pueden tocar el suelo [x, y, z]
  topes: [
    [1.045, 0.345, 0.865], [1.045, -0.345, 0.865],     // puños
    [0.500, 0.290, 0.385], [0.500, -0.290, 0.385],     // estriberas
    [0.80, 0.180, 0.300], [0.80, -0.180, 0.300],       // quilla
    [1.10, 0.225, 0.62], [1.10, -0.225, 0.62],         // carenado alto
    [-0.18, 0.10, 0.92], [-0.18, -0.10, 0.92],         // colín
    [0.39, -0.203, 0.33], [0.32, -0.243, 0.48],        // codo y silencioso
    [1.40, 0.05, 0.98], [0.80, 0, 1.03], [0.75, 0, 0.14], // cúpula, depósito, quilla
  ],
};
