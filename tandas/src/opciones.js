/** Opciones del jugador, con tres niveles de ayudas ya preparados. */
const CLAVE = 'tandas-opciones-1';
export const NIVELES = {
  facil: { nombre: 'Fácil', texto: 'La moto sigue la trazada y frena sola si llegas pasado. Tú pones el gas y eliges por dónde ir.', op: { direccion: 'guiada', frenada: true, cambio: 'auto', abs: true, tc: 3, caballito: true, limite: true, linea: true } },
  normal: { nombre: 'Normal', texto: 'Tú frenas, aceleras y llevas la dirección, con algo de ayuda para mantener la línea. ABS, control de tracción y límite de inclinación.', op: { direccion: 'asistida', frenada: false, cambio: 'auto', abs: true, tc: 2, caballito: true, limite: true, linea: true } },
  pro: { nombre: 'Pro', texto: 'Pides la inclinación directamente, cambias a mano y sin red: si te pasas de tumbar, de freno o de gas, te caes.', op: { direccion: 'libre', frenada: false, cambio: 'manual', abs: true, tc: 1, caballito: true, limite: false, linea: false } }
};
const tactil = () => { try { return matchMedia('(pointer: coarse)').matches; } catch { return false; } };
export function porDefecto() { const t = tactil(); return { nivel: t ? 'facil' : 'normal', ...NIVELES[t ? 'facil' : 'normal'].op, camara: 'tercera', calidad: 'auto', volumen: .8, telemetria: innerWidth > 1000, fantasma: true }; }
export function carga() { const o = porDefecto(); try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g) for (const k in o) if (typeof g[k] === typeof o[k]) o[k] = g[k]; } catch { /* sin memoria local */ } return o; }
export function guarda(o) { try { localStorage.setItem(CLAVE, JSON.stringify(o)); } catch { /* sin memoria local */ } }
/** Nivel al que corresponden las ayudas puestas, o null si es una mezcla propia. */
export const nivelDe = (o) => Object.keys(NIVELES).find(k => Object.entries(NIVELES[k].op).every(([a, b]) => o[a] === b)) ?? null;

/** Calidad gráfica. «auto» elige según el aparato y luego la resolución se ajusta sola. */
export const CALIDAD = {
  baja: { sombras: 1, aniso: 2, plantas: .45, dpr: 1, escala: .8, fantasma: false }, media: { sombras: 1, aniso: 4, plantas: .8, dpr: 1.25, escala: 1, fantasma: false }, alta: { sombras: 2, aniso: 8, plantas: 1, dpr: 2, escala: 1, fantasma: true }
};
export function calidad(o) { if (CALIDAD[o.calidad]) return { msaa: true, ...CALIDAD[o.calidad] }; const n = navigator.hardwareConcurrency ?? 4; return { msaa: true, ...CALIDAD[tactil() ? 'media' : n >= 8 ? 'alta' : 'media'] }; }
