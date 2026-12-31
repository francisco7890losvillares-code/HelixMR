/**
 * Kawasaki Ninja ZX-6R (636) — ficha física.
 *
 * Coordenadas de la moto en reposo con piloto: origen en el suelo bajo el eje trasero,
 * x hacia delante, y hacia la izquierda, z hacia arriba. Unidades SI.
 *
 * Datos de catálogo: distancia entre ejes 1.400 mm, lanzamiento 23,5°, avance 101 mm,
 * recorridos 120/151 mm, 196 kg llena, 95,3 kW a 13.500 rpm, 70,8 Nm a 11.000 rpm,
 * relaciones de cambio oficiales. Lo que Kawasaki no publica (inercias, muelles, rigidez de
 * neumático...) son estimaciones habituales para una supersport de 600.
 */
export const ZX6R = {
  id: 'zx6r',
  marca: 'Kawasaki',
  modelo: 'Ninja ZX-6R',
  corto: 'ZX-6R',
  dorsal: '63',
  cilindrada: 636,
  potenciaCV: 130,
  parNm: 70.8,
  pesoKg: 196,
  descripcion: 'Supersport de cuatro cilindros: ágil, dócil a medio régimen y con carácter arriba.',

  // --- Geometría ---
  batalla: 1.400,
  lanzamiento: 23.5 * Math.PI / 180,
  avance: 0.101,
  pivote: [0.568, 0.395],          // eje del basculante [x, z]
  direccion: 0.80,                 // altura del punto de referencia del eje de dirección
  topeDireccion: 27 * Math.PI / 180,

  // --- Masas (kg), centros [x, z] (m) e inercias (kg m²) ---
  chasis: { m: 148.5, c: [0.699, 0.596], I: [10.0, 19.8, 13.5], Ixz: 2.2 },
  horquilla: { m: 8.5, c: [1.150, 0.720], I: [0.32, 0.26, 0.12] },
  ruedaDel: { m: 17.5, Ia: 0.44, It: 0.29 },
  basculante: { m: 7.5, c: [0.250, 0.345], I: [0.05, 0.20, 0.20] },
  ruedaTras: { m: 14.0, Ia: 0.64, It: 0.38 },
  piloto: { m: 78, c: [0.540, 0.930], I: [4.6, 5.0, 3.0] },

  // --- Neumáticos: R = radio exterior, rc = radio de la corona ---
  neumaticos: {
    nombre: 'Compuesto pista SC',
    del: { medida: '120/70 ZR17', R: 0.300, rc: 0.062, k: 145e3, c: 420,
           mu: 1.54, sens: 0.075, Fz0: 1300, kLat: 17.5, kCamber: 0.88, kLong: 25,
           relajLat: 0.13, relajLong: 0.09, avanceNeu: 0.024, parCaida: 0.018, tOpt: 88 },
    tras: { medida: '180/55 ZR17', R: 0.315, rc: 0.092, k: 165e3, c: 480,
            mu: 1.58, sens: 0.070, Fz0: 1450, kLat: 16.0, kCamber: 0.92, kLong: 27,
            relajLat: 0.16, relajLong: 0.10, avanceNeu: 0.030, parCaida: 0.022, tOpt: 90 },
  },

  // --- Suspensiones. Compresión en m; estático = posición de la moto en reposo con piloto ---
  susp: {
    del: { recorrido: 0.120, estatico: 0.032, k: 19000, k3: 0.80e6, comp: 950, reb: 1650, fric: 28 },
    tras: { recorrido: 0.135, estatico: 0.034, k: 29000, k3: 0.9e6, comp: 1150, reb: 2100, fric: 30 },
  },
  amortDireccion: 6.5,             // amortiguador de dirección, Nm·s/rad

  // --- Motor y transmisión ---
  motor: {
    inercia: 0.0145,
    sentido: 1,                    // cigüeñal gira como las ruedas (-1 = contrarrotante)
    ralenti: 1300, corte: 15900, zonaRoja: 15000, subir: 15100,
    // [rpm, Nm] a gas abierto
    curva: [[0, 18], [1000, 25], [2000, 37], [3000, 45], [4000, 50], [5000, 53.5], [6000, 57.5],
            [7000, 60.5], [8000, 63.2], [9000, 65.8], [10000, 68.8], [11000, 70.8], [12000, 70.1],
            [13000, 68.3], [13500, 67.4], [14000, 64.8], [14500, 61.2], [15000, 56], [15500, 48],
            [16000, 36], [17000, 5]],
    freno: [3.5, 0.95],            // par de retención = a + b * (rpm / 1000)
    embrague: 175, antirrebote: 38, // Nm en el cigüeñal
  },
  primaria: 1.900,
  marchas: [2.846, 2.200, 1.850, 1.600, 1.421, 1.300],
  final: [43, 15],
  pinon: { c: [0.640, 0.402], r: 0.0382 },   // piñón de salida
  coronaR: 0.1087,
  rendimiento: 0.87,

  // --- Frenos: par máximo en la rueda (Nm) ---
  frenos: { del: 1080, tras: 300 },

  // --- Aerodinámica ---
  aero: { CdA: 0.335, CdAacoplado: 0.290, CdAerguido: 0.44, ClA: 0.035, altura: 0.70, x: 0.72 },

  // Puntos duros del carenado que pueden tocar el suelo [x, y, z]
  topes: [
    [1.045, 0.345, 0.865], [1.045, -0.345, 0.865],     // puños
    [0.545, 0.300, 0.350], [0.545, -0.300, 0.350],     // estriberas
    [0.80, 0.195, 0.305], [0.80, -0.200, 0.305],       // carenado bajo / tapas de motor
    [1.10, 0.235, 0.62], [1.10, -0.235, 0.62],         // carenado alto
    [-0.18, 0.11, 0.90], [-0.18, -0.11, 0.90],         // colín
    [0.25, -0.235, 0.40],                              // escape
    [1.43, 0.05, 0.98], [0.80, 0, 1.03], [0.75, 0, 0.14], // cúpula, depósito, quilla
  ],
};
