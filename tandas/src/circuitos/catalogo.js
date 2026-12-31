/**
 * Circuitos del juego: nombres y textos. Lo demás de cada uno está en
 *   datos/<id>.json (trazado, relieve, bordes, boxes) y sus dos fotos de satélite, y en
 *   src/vista/paisajes/<id>.js (edificios, muros, vegetación).
 */
export const CIRCUITOS = {
  almeria: { id: 'almeria', nombre: 'Circuito de Almería', corto: 'Almería', rotulo: 'CIRCUITO DE ALMERÍA', sitio: 'Desierto de Tabernas' },
  alcarras: { id: 'alcarras', nombre: 'Circuit d’Alcarràs', corto: 'Alcarràs', rotulo: 'CIRCUIT D’ALCARRÀS', sitio: 'Alcarràs, Lleida', mod: { nombre: 'Circuito Alcarras V2', de: 'JCS726', para: 'GP Bikes' } }
};
export const PRIMERO = 'almeria';
