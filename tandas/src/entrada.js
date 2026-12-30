/**
 * Teclado, mando y pantalla táctil. Todos acaban en lo mismo:
 *   ent = { giro: -1..1 (+ derecha), analogico, dedo, curva, gas, freno, tras }
 * y lo que va por pulsaciones (cámara, marchas, electrónica, pausa...) se avisa con avisa(accion).
 * Qué tecla o botón hace cada cosa está en controles.js; aquí sólo se lee.
 */
import { Controles, ACCION, VEDADAS, valor, familia } from './controles.js';
import { navega, pulsa, valorFoco } from './ui/foco.js';
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), AHORA = () => performance.now();
const FLECHAS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

export class Entrada {
  constructor(avisa, op) {
    this.avisa = avisa; this.op = op; this.con = new Controles(); this.t = new Set(); this.ent = { giro: 0, analogico: false, dedo: false, curva: 1.3, gas: 0, freno: 0, tras: 0 }; this.atras = false; this.activo = false; this.modo = 'teclado';
    this.val = {}; this.baja = {}; this.crudo = []; this.tac = { giro: 0, gas: 0, freno: 0, tras: 0 }; this.captura = null; this.iPad = -1; this.vetado = false; this.kNav = 0; this.tVib = 0;
    addEventListener('keydown', (e) => {
      if (this.captura) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) this._capTecla(e); return; } if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat) this.avisa('pausa'); return; }
      const L = this.con.tecla.get(e.code) ?? [], escribe = /^(SELECT|TEXTAREA)$/.test(e.target?.tagName); if (escribe) return; if (!e.repeat) this.t.add(e.code);
      if (this.activo) { if (!L.length) return; e.preventDefault(); this.modo = 'teclado'; if (!e.repeat) for (const a of L) if (!ACCION[a].an) this.avisa(a); return; }
      const f = FLECHAS[e.code]; if (f) { if (navega(...f)) e.preventDefault(); this.modo = 'teclado'; } else if (!e.repeat) for (const a of L) if (a === 'silencio' || a === 'pausa') { e.preventDefault(); this.avisa(a); }
    }, true);
    addEventListener('keyup', (e) => this.t.delete(e.code)); addEventListener('blur', () => this.t.clear()); for (const k of ['gamepadconnected', 'gamepaddisconnected']) addEventListener(k, () => this.avisa('mando'));
    navigator.keyboard?.getLayoutMap?.().then((M) => { const n = {}; for (const [c, v] of M) if (/^(Key|Digit|Semi|Quote|Brack|Backs|Minus|Equal|Comma|Period|Slash|Backq|Intl)/.test(c)) n[c] = v.toUpperCase(); this.con.nombres = { ...this.con.nombres, ...n }; }).catch(() => { /* el navegador no lo dice: valen los nombres de un teclado español */ });
  }

  /** Zonas táctiles: la mitad izquierda es un manillar que se arrastra; a la derecha, dos pedales. */
  tactil(caja) {
    const z = caja.querySelector('#t-manillar'), pomo = caja.querySelector('#t-pomo'), base = caja.querySelector('#t-base'), T = this.tac; let id = null, x0 = 0; const usa = () => { this.modo = 'tactil'; };
    const mueve = (x) => { const r = Math.min(92, innerWidth * .16), d = clamp((x - x0) / r, -1, 1); T.giro = Math.abs(d) < .06 ? 0 : (d - Math.sign(d) * .06) / .94; pomo.style.transform = `translate(${d * r * .62}px,0)`; };
    z.addEventListener('pointerdown', (e) => { if (id !== null) return; usa(); id = e.pointerId; x0 = e.clientX; const q = z.getBoundingClientRect(); base.style.left = clamp(x0 - q.left, 84, q.width - 84) + 'px'; base.style.top = clamp(e.clientY - q.top, 60, q.height - 50) + 'px'; base.classList.add('on'); try { z.setPointerCapture(id); } catch { /* sin captura */ } mueve(x0); e.preventDefault(); });
    z.addEventListener('pointermove', (e) => { if (e.pointerId === id) mueve(e.clientX); });
    const suelta = (e) => { if (e.pointerId !== id) return; id = null; T.giro = 0; pomo.style.transform = ''; base.classList.remove('on'); }; for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) z.addEventListener(k, suelta);
    // pedales: al pisar entran a tope; deslizando el dedo hacia abajo se afloja
    for (const [sel, k] of [['#t-gas', 'gas'], ['#t-freno', 'freno']]) {
      const b = caja.querySelector(sel); let p = null, y0 = 0; const pon = (v) => { T[k] = v; b.style.setProperty('--v', v.toFixed(2)); b.classList.toggle('on', v > 0); };
      b.addEventListener('pointerdown', (e) => { usa(); p = e.pointerId; y0 = e.clientY; pon(1); try { b.setPointerCapture(p); } catch { /* sin captura */ } e.preventDefault(); });
      b.addEventListener('pointermove', (e) => { if (e.pointerId === p) pon(clamp(1 - Math.max(0, e.clientY - y0 - 10) / 90, .12, 1)); });
      const s = (e) => { if (e.pointerId === p) { p = null; pon(0); } }; for (const q of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(q, s);
    }
    caja.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // ------------------------------------------------------------------ mando
  /** Mando en uso: el último en el que se ha pulsado algo. */
  mando() {
    let L; try { L = [...(navigator.getGamepads?.() ?? [])].filter(g => g?.connected && g.buttons.length + g.axes.length > 3); this.vetado = false; } catch { this.vetado = true; return null; }
    if (L.length > 1) for (const g of L) if (g.index !== this.iPad && g.buttons.some(b => b.pressed)) { this.iPad = g.index; this.crudo = []; break; }
    const g = L.find(q => q.index === this.iPad) ?? L[0] ?? null; this.iPad = g ? g.index : -1; return g;
  }
  /** Datos del mando para enseñarlos: nombre corto, familia (cómo se llaman sus botones) y si el navegador lo conoce. */
  ficha() { const g = this.mando(); return g ? { nombre: g.id.replace(/\s*\((?=.*(vendor|standard|product)).*$/i, '').replace(/^[\da-f]{4}-[\da-f]{4}-/i, '').trim() || 'Mando', familia: familia(g.id), estandar: g.mapping === 'standard', vibra: !!g.vibrationActuator } : null; }

  /** Lee todo y deja el resultado en this.ent. */
  lee() {
    const e = this.ent, t = this.t, g = this.mando(), T = this.tac, con = this.con, V = this.val, enPista = this.activo;
    if (this.captura) { if (g && this.captura.d === 'b') this._capMando(g); this.crudo = g ? g.buttons.map(b => b.pressed) : []; for (const q of con.boton) this.baja[q.id] = true; return e; }
    if (g) {
      let toca = false; for (const q of con.boton) {
        let v = 0; for (const p of q.de) v = Math.max(v, valor(g, p, this.op.zona)); V[q.id] = v; if (v > .22) toca = true;
        if (v > .55 && !this.baja[q.id]) { this.baja[q.id] = true; if (this.activo && !q.an) { this.modo = 'mando'; this.avisa(q.id); } } else if (v < .35) this.baja[q.id] = false;
      }
      if (toca) this.modo = 'mando'; if (!enPista && !this.activo) this._menu(g); this.crudo = g.buttons.map(b => b.pressed);
    } else for (const k in V) V[k] = 0;
    if (this.modo === 'mando' && g) { e.analogico = con.palanca; e.dedo = false; e.curva = this.op.curva; e.giro = V.der - V.izq; e.gas = V.gas; e.freno = V.freno; e.tras = V.tras; this.atras = V.atras > .5; }
    else if (this.modo === 'tactil') { e.analogico = e.dedo = true; e.curva = 1.3; e.giro = T.giro; e.gas = T.gas; e.freno = T.freno; e.tras = 0; this.atras = false; }
    else { const h = (id) => (con.k[id].some(q => t.has(q)) ? 1 : 0); e.analogico = e.dedo = false; e.giro = h('der') - h('izq'); e.gas = h('gas'); e.freno = h('freno'); e.tras = h('tras'); this.atras = !!h('atras'); }
    return e;
  }

  /** Menús con el mando: cruceta o stick para moverse, el botón de abajo acepta, el de la derecha vuelve. No depende de lo que se haya reasignado. */
  _menu(g) {
    const B = g.buttons, p = (i) => (B[i]?.pressed ? 1 : 0), n = (i) => p(i) && !this.crudo[i]; let x = p(15) - p(14), y = p(13) - p(12); const ax = g.axes[0] ?? 0, ay = g.axes[1] ?? 0; if (!x && !y) { if (Math.abs(ax) > .55 && Math.abs(ax) >= Math.abs(ay)) x = Math.sign(ax); else if (Math.abs(ay) > .55) y = Math.sign(ay); } if (x) y = 0;
    const k = x + 3 * y, t = AHORA(); if (!k) this.kNav = 0; else if (k !== this.kNav || t > this.tNav) { this.tNav = t + (k !== this.kNav ? 380 : valorFoco() ? 60 : 130); this.kNav = k; this.modo = 'mando'; navega(x, y); }
    if (!this.crudo.length) return; if (n(0)) { this.modo = 'mando'; pulsa(); } else if (n(1)) this.avisa('vuelve'); else if (n(9)) this.avisa('empieza'); else if (n(4) || n(5)) this.avisa(n(4) ? 'ficha-' : 'ficha+');
  }

  // ------------------------------------------------------------------ asignar una tecla o un botón
  /** Espera la próxima tecla (d = 'k') o entrada del mando (d = 'b'). fin(token | null) se llama una vez; null = cancelado. */
  captar(d, fin) { this.captura = { d, fin, base: null, suelto: false, t0: AHORA() }; this.t.clear(); }
  cancela() { const c = this.captura; this.captura = null; c?.fin(null); }
  _acaba(v) { const c = this.captura; this.captura = null; c.fin(v); }
  _capTecla(e) { if (e.code === 'Escape') return this.cancela(); if (this.captura.d !== 'k' || VEDADAS.has(e.code) || !e.code) return; if (e.key?.length === 1 && e.key !== ' ' && !/^Numpad/.test(e.code)) this.con.nombres[e.code] = e.key.toUpperCase(); this._acaba(e.code); }
  _capMando(g) {
    const c = this.captura, B = g.buttons.map(b => Math.max(b.value || 0, b.pressed ? 1 : 0)), A = [...g.axes]; if (!c.suelto) { if (B.some(v => v > .3) || AHORA() - c.t0 < 120) return; c.suelto = true; c.base = A; return; }   // primero, soltar el botón con el que se ha entrado
    let i = B.findIndex(v => v > .6); if (i >= 0) return this._acaba(`b${i}`);
    for (i = 0; i < A.length; i++) { const r = c.base[i], d = A[i] - r; if (Math.abs(r) > 1.05) { if (Math.abs(d) > .1 && Math.abs(A[i]) <= 1.01) return this._acaba(`h${i}=${A[i].toFixed(2)}`); continue; } if (Math.abs(d) < .6) continue; return this._acaba(Math.abs(r) > .7 ? `a${i}${d > 0 ? '+' : '-'}~${Math.sign(r)}` : `a${i}${A[i] > 0 ? '+' : '-'}`); }
  }

  // ------------------------------------------------------------------ vibración
  _efecto(tipo, o) { if (this.modo !== 'mando' || !this.op.vibra) return; try { this.mando()?.vibrationActuator?.playEffect?.(tipo, o)?.catch?.(() => { }); } catch { /* sin vibración */ } }
  /** Golpe suelto. */
  vibra(fuerte, flojo, ms) { this.tVib = AHORA() + ms; this._efecto('dual-rumble', { duration: ms, strongMagnitude: clamp(fuerte, 0, 1), weakMagnitude: clamp(flojo, 0, 1) }); }
  /** Lo que se nota en marcha: pianos y tierra (motor grande), goma que desliza y electrónica que corta (motor pequeño). */
  siente(m) {
    const t = AHORA(); if (t < this.tVib || this.modo !== 'mando' || !this.op.vibra) return; this.tVib = t + 90; const v = clamp(Math.abs(m.vel) / 22, 0, 1); let g = 0, f = 0; if (m.caida) return;
    for (const r of [m.del, m.tras]) { if (r.Fz < 60) continue; const s = r.suelo.tipo; if (s === 1) g = Math.max(g, .30 * v); else if (s === 2 || s === 3) g = Math.max(g, .42 * v); f = Math.max(f, clamp((r.neu.rho - .95) * .7, 0, .6) * v); }
    if (m.corteTC > .06) f = Math.max(f, .28); if (Math.min(m.del.abs, m.tras.abs) < .9 && m.frenoDelEf > .1) f = Math.max(f, .34); if (m.limitador) f = Math.max(f, .22); if (g + f > .04) this._efecto('dual-rumble', { duration: 110, strongMagnitude: g, weakMagnitude: f });
  }
  suelta() { this.t.clear(); this.tac.giro = this.tac.gas = this.tac.freno = 0; Object.assign(this.ent, { giro: 0, gas: 0, freno: 0, tras: 0 }); }
}
