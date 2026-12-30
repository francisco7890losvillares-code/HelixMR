/**
 * Qué tecla, botón o palanca hace cada cosa. Todo se puede cambiar en los ajustes y se guarda en el navegador.
 *
 * Teclas: el código físico ('KeyE', 'ArrowUp'). Mando: 'b7' un botón; 'a0-' media palanca (eje 0 hacia el negativo);
 * 'a5+~-1' un eje que descansa en -1 (gatillos de algunos mandos); 'h9=-1' una posición de cruceta que llega como eje.
 */
export const ACCIONES = [
  { grupo: 'Conducir' },
  { id: 'gas', n: 'Gas', k: ['ArrowUp', 'KeyW'], b: ['b7'], an: true }, { id: 'freno', n: 'Freno delantero', k: ['ArrowDown', 'KeyS'], b: ['b6'], an: true }, { id: 'tras', n: 'Freno trasero', k: ['Space'], b: ['b1'], an: true },
  { id: 'izq', n: 'Inclinar a la izquierda', k: ['ArrowLeft', 'KeyA'], b: ['a0-'], an: true }, { id: 'der', n: 'Inclinar a la derecha', k: ['ArrowRight', 'KeyD'], b: ['a0+'], an: true },
  { id: 'subir', n: 'Subir marcha', k: ['KeyE'], b: ['b0', 'b5'] }, { id: 'bajar', n: 'Bajar marcha', k: ['KeyQ'], b: ['b2', 'b4'] },
  { grupo: 'Electrónica en marcha' },
  { id: 'elMas', n: 'Subir el nivel', k: ['KeyX', 'Numpad6'], b: ['b15'] }, { id: 'elMenos', n: 'Bajar el nivel', k: ['KeyZ', 'Numpad4'], b: ['b14'] },
  { id: 'elSig', n: 'Ajuste siguiente', k: ['KeyF', 'Numpad2'], b: ['b13'] }, { id: 'elAnt', n: 'Ajuste anterior', k: ['KeyV', 'Numpad8'], b: ['b12'] },
  { id: 'el-tc', n: 'Elegir control de tracción', k: ['Digit1'], b: [] }, { id: 'el-abs', n: 'Elegir ABS', k: ['Digit2'], b: [] }, { id: 'el-cab', n: 'Elegir anticaballito', k: ['Digit3'], b: [] }, { id: 'el-fm', n: 'Elegir freno motor', k: ['Digit4'], b: [] }, { id: 'el-pot', n: 'Elegir potencia', k: ['Digit5'], b: [] },
  { grupo: 'Cámara y pantalla' },
  { id: 'camara', n: 'Cambiar de cámara', k: ['KeyC'], b: ['b3'] }, { id: 'atras', n: 'Mirar atrás', k: ['KeyB'], b: ['b11', 'a3+'], an: true },
  { id: 'telemetria', n: 'Neumáticos y suspensión', k: ['KeyT'], b: [] }, { id: 'linea', n: 'Línea de trazada', k: ['KeyL'], b: [] }, { id: 'hud', n: 'Cambiar el marcador', k: ['KeyH'], b: [] }, { id: 'silencio', n: 'Silencio', k: ['KeyM'], b: [] },
  { grupo: 'Partida' },
  { id: 'recolocar', n: 'Volver a la pista', k: ['KeyR'], b: ['b8'] }, { id: 'pausa', n: 'Pausa', k: ['KeyP'], b: ['b9'] }
];
const LISTA = ACCIONES.filter(a => a.id); export const ACCION = Object.fromEntries(LISTA.map(a => [a.id, a]));
const CLAVE = 'tandas-controles-1', HUECOS = 2;
/** Teclas que el navegador se queda o que no deben perderse. Esc siempre es pausa. */
export const VEDADAS = new Set(['Escape', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight', 'ContextMenu', 'F5', 'F11', 'F12', 'PrintScreen']);

export class Controles {
  constructor() { this.nombres = {}; this.serie(); try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g) { for (const d of ['k', 'b']) for (const a of LISTA) if (Array.isArray(g[d]?.[a.id])) this[d][a.id] = g[d][a.id].filter(q => typeof q === 'string').slice(0, HUECOS); if (g.nombres && typeof g.nombres === 'object') this.nombres = g.nombres; } } catch { /* sin memoria local */ } this.indexa(); }
  serie(d) { for (const q of d ? [d] : ['k', 'b']) this[q] = Object.fromEntries(LISTA.map(a => [a.id, [...a[q]]])); this.indexa(); }
  guarda() { try { localStorage.setItem(CLAVE, JSON.stringify({ k: this.k, b: this.b, nombres: this.nombres })); } catch { /* sin memoria local */ } }
  /** Índice inverso de teclas y lectura preparada de cada entrada del mando. */
  indexa() { this.tecla = new Map(); this.boton = []; for (const a of LISTA) { for (const c of this.k?.[a.id] ?? []) this.tecla.set(c, [...(this.tecla.get(c) ?? []), a.id]); this.boton.push({ id: a.id, an: a.an, de: (this.b?.[a.id] ?? []).map(parte).filter(Boolean) }); } }
  /** ¿Se inclina con una palanca? (Si es con botones, se trata como un teclado.) */
  get palanca() { return [...this.b.izq, ...this.b.der].some(q => q[0] === 'a'); }
  /** Cómo se llama, para quien juega, la tecla (d = 'k') o el botón (d = 'b') de una acción; null si no tiene. */
  nombre(id, d = 'k', pad = null, i = 0) { const v = this[d][id]?.[i]; return v === undefined ? null : d === 'k' ? nombreTecla(v, this.nombres) : nombreBoton(v, pad?.familia, pad?.estandar ?? true); }
  esDeSerie(d) { return LISTA.every(a => JSON.stringify(this[d][a.id]) === JSON.stringify(a[d])); }

  /** Pone la entrada v en el hueco i de una acción. Si ya la usaba otra, se las intercambian: devuelve el id de esa otra. */
  pon(d, id, i, v) {
    const L = this[d], antes = L[id][i] ?? null; let otra = null; for (const a of LISTA) { const k = L[a.id].findIndex(q => q === v); if (k < 0 || (a.id === id && k === i)) continue; if (a.id === id) { L[id].splice(k, 1); i = Math.min(i, L[id].length); continue; } otra = a.id; if (antes && !L[a.id].includes(antes)) L[a.id][k] = antes; else L[a.id].splice(k, 1); }
    if (v === null) L[id].splice(i, 1); else L[id][Math.min(i, L[id].length)] = v;
    // al elegir una palanca para un lado, el otro lado es la misma palanca al revés
    const p = d === 'b' && v && /^a(\d+)([+-])$/.exec(v), par = { izq: 'der', der: 'izq' }[id]; if (p && par) { const o = `a${p[1]}${p[2] === '+' ? '-' : '+'}`; if (!L[par].includes(o)) { for (const a of LISTA) L[a.id] = L[a.id].filter(q => q !== o); L[par][0] = o; } if (otra === par) otra = null; }
    this.indexa(); this.guarda(); return otra;
  }
}

/** 'b7' | 'a0-' | 'a5+~-1' | 'h9=-1' → descripción lista para leer. */
function parte(t) { let m; if ((m = /^b(\d+)$/.exec(t))) return { t: 0, i: +m[1] }; if ((m = /^a(\d+)([+-])(?:~(-?[\d.]+))?$/.exec(t))) return { t: 1, i: +m[1], s: m[2] === '+' ? 1 : -1, r: +(m[3] ?? 0), palanca: m[3] === undefined }; if ((m = /^h(\d+)=(-?[\d.]+)$/.exec(t))) return { t: 2, i: +m[1], v: +m[2] }; return null; }
/** Valor de 0 a 1 de una entrada del mando. */
export function valor(g, e, zona = .09) {
  if (e.t === 0) return g.buttons[e.i]?.value || (g.buttons[e.i]?.pressed ? 1 : 0); const v = g.axes[e.i] ?? 0; if (e.t === 2) return Math.abs(v - e.v) < .08 ? 1 : 0;
  const x = (v - e.r) * e.s / Math.max(.2, 1 - e.r * e.s); return e.palanca ? (x < zona ? 0 : Math.min(1, (x - zona) / (.97 - zona))) : x < .02 ? 0 : Math.min(1, x * 1.02);
}

// ------------------------------------------------------------------ nombres para enseñar
const TECLAS = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Espacio', ShiftLeft: 'Mayús izq.', ShiftRight: 'Mayús der.', Tab: 'Tab', CapsLock: 'Bloq Mayús', Enter: 'Intro', NumpadEnter: 'Intro num.', Backspace: 'Retroceso', Delete: 'Supr', Insert: 'Insert', Home: 'Inicio', End: 'Fin', PageUp: 'Re Pág', PageDown: 'Av Pág', NumpadAdd: 'Num +', NumpadSubtract: 'Num −', NumpadMultiply: 'Num *', NumpadDivide: 'Num /', NumpadDecimal: 'Num .', Escape: 'Esc', Semicolon: 'Ñ', Quote: '´', BracketLeft: '`', BracketRight: '+', Backslash: 'Ç', Minus: "'", Equal: '¡', Comma: ',', Period: '.', Slash: '-', Backquote: 'º', IntlBackslash: '<' };
export const nombreTecla = (c, propios = {}) => propios[c] ?? TECLAS[c] ?? c.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ');
const BOTONES = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Vista', 'Menú', 'Pulsar stick izq.', 'Pulsar stick der.', 'Cruceta ↑', 'Cruceta ↓', 'Cruceta ←', 'Cruceta →', 'Xbox', 'Compartir'],
  play: ['Equis ✕', 'Círculo ○', 'Cuadrado □', 'Triángulo △', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', 'Cruceta ↑', 'Cruceta ↓', 'Cruceta ←', 'Cruceta →', 'PS', 'Panel táctil'],
  nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'Pulsar stick izq.', 'Pulsar stick der.', 'Cruceta ↑', 'Cruceta ↓', 'Cruceta ←', 'Cruceta →', 'Home', 'Captura']
}, PALANCAS = [['Stick izq. ←', 'Stick izq. →'], ['Stick izq. ↑', 'Stick izq. ↓'], ['Stick der. ←', 'Stick der. →'], ['Stick der. ↑', 'Stick der. ↓']];
/** Familia del mando según su identificación. Los desconocidos se nombran como los de Xbox, que es lo más corriente en PC. */
export const familia = (id = '') => (/054c|playstation|dualshock|dualsense|^wireless controller/i.test(id) ? 'play' : /057e|nintendo|switch|pro controller|joy-?con/i.test(id) ? 'nintendo' : 'xbox');
export function nombreBoton(t, fam = 'xbox', estandar = true) { const e = parte(t); if (!e) return t; if (e.t === 0) return (estandar && BOTONES[fam][e.i]) || `Botón ${e.i + 1}`; if (e.t === 1) return (estandar && e.palanca && PALANCAS[e.i]?.[e.s > 0 ? 1 : 0]) || `Eje ${e.i + 1}${e.palanca ? (e.s > 0 ? ' +' : ' −') : ''}`; return `Cruceta (eje ${e.i + 1})`; }
