/**
 * Teclado, mando y pantalla táctil. Todos acaban en lo mismo:
 *   ent = { giro: -1..1 (+ derecha), analogico, gas, freno, tras }
 * y los botones de una pulsación (cámara, marchas, pausa...) se avisan con alPulsar(accion).
 */
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const TECLAS = {
  KeyC: 'camara', KeyR: 'recolocar', KeyL: 'linea', KeyT: 'telemetria', KeyH: 'hud', KeyM: 'silencio', KeyE: 'subir', KeyQ: 'bajar', Escape: 'pausa', KeyP: 'pausa',
  Digit1: 'cam0', Digit2: 'cam1', Digit3: 'cam2', Digit4: 'cam3'
};
const BOTONES = { 0: 'subir', 2: 'bajar', 5: 'subir', 4: 'bajar', 3: 'camara', 9: 'pausa', 8: 'recolocar', 12: 'linea', 13: 'telemetria' };
const CONDUCE = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyB']);

export class Entrada {
  constructor(alPulsar) {
    this.avisa = alPulsar; this.t = new Set(); this.ent = { giro: 0, analogico: false, gas: 0, freno: 0, tras: 0 }; this.atras = false; this.activo = false; this.modo = 'teclado'; this.antes = []; this.tac = { giro: 0, gas: 0, freno: 0, tras: 0 };
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName) && e.code !== 'Escape') return;
      if (this.activo && CONDUCE.has(e.code)) { e.preventDefault(); this.t.add(e.code); this.modo = 'teclado'; }
      const a = TECLAS[e.code]; if (a && !e.repeat && (this.activo || a === 'pausa' || a === 'silencio')) { e.preventDefault(); this.avisa(a); }
    });
    addEventListener('keyup', (e) => this.t.delete(e.code)); addEventListener('blur', () => this.t.clear());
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

  mando() { try { for (const g of navigator.getGamepads?.() ?? []) if (g && g.connected && g.buttons.length > 7) return g; } catch { /* no permitido */ } return null; }

  /** Lee todo y deja el resultado en this.ent. */
  lee() {
    const e = this.ent, t = this.t, g = this.mando(), T = this.tac; let gx = 0;
    if (g) {
      const b = (i) => g.buttons[i]?.value ?? 0, x = g.axes[0] ?? 0; gx = Math.abs(x) < .09 ? 0 : (x - Math.sign(x) * .09) / .91; if (Math.abs(gx) > .02 || b(7) > .05 || b(6) > .05) this.modo = 'mando';
      g.buttons.forEach((q, i) => { if (q.pressed && !this.antes[i] && BOTONES[i]) { this.modo = 'mando'; this.avisa(BOTONES[i]); } if (q.pressed && !this.antes[i] && !this.activo) this.navega(i); this.antes[i] = q.pressed; });
    }
    if (this.modo === 'mando' && g) { e.analogico = true; e.giro = gx; e.gas = g.buttons[7].value; e.freno = g.buttons[6].value; e.tras = g.buttons[1]?.value ?? 0; this.atras = g.buttons[10]?.pressed || g.buttons[11]?.pressed || (g.axes[3] ?? 0) > .75; }
    else if (this.modo === 'tactil') { e.analogico = true; e.giro = T.giro; e.gas = T.gas; e.freno = T.freno; e.tras = 0; this.atras = false; }
    else { const h = (...k) => k.some(q => t.has(q)); e.analogico = false; e.giro = (h('ArrowRight', 'KeyD') ? 1 : 0) - (h('ArrowLeft', 'KeyA') ? 1 : 0); e.gas = h('ArrowUp', 'KeyW') ? 1 : 0; e.freno = h('ArrowDown', 'KeyS') ? 1 : 0; e.tras = h('Space') ? 1 : 0; this.atras = h('KeyB'); }
    return e;
  }

  /** Con el mando se puede recorrer el menú: cruceta para moverse, A para pulsar. */
  navega(i) {
    if (i === 0) { document.activeElement?.click?.(); return; } if (i === 1) { this.avisa('atras'); return; } const raiz = [...document.querySelectorAll('dialog[open]')].pop() ?? document, d = i === 12 || i === 14 ? -1 : i === 13 || i === 15 ? 1 : 0; if (!d) return;
    const L = [...raiz.querySelectorAll('button, input')].filter(q => q.getClientRects().length && !q.disabled); if (!L.length) return; const k = L.indexOf(document.activeElement); L[(k + d + L.length) % L.length].focus();
  }

  vibra(fuerte, flojo, ms) { if (this.modo !== 'mando') return; try { this.mando()?.vibrationActuator?.playEffect('dual-rumble', { duration: ms, strongMagnitude: clamp(fuerte, 0, 1), weakMagnitude: clamp(flojo, 0, 1) }); } catch { /* sin vibración */ } }
  suelta() { this.t.clear(); this.tac.giro = this.tac.gas = this.tac.freno = 0; Object.assign(this.ent, { giro: 0, gas: 0, freno: 0, tras: 0 }); }
}
