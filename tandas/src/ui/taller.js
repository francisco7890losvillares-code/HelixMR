/**
 * Puesta a punto: el diálogo donde se toca la moto. Aquí sólo se elige y se guarda; quien la monta es el juego,
 * al cerrar si se está en el menú o en el garaje, y al volver al box si se está rodando.
 */
import { GOMAS, GRUPOS, PIEZAS, DE_FABRICA, igual, previstas } from '../fisica/reglaje.js';
import { presion } from '../fisica/neumatico.js';
import { MOTOS } from '../motos/catalogo.js';
import { guarda, reglajeDe, ponReglaje } from '../opciones.js';
import { corte } from './corte.js';
const $ = (s) => document.querySelector(s), nodo = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
const FICHAS = [['gomas', 'Neumáticos'], ['del', 'Suspensión delantera'], ['tras', 'Suspensión trasera'], ['resto', 'Dirección y frenos']], coma = (x, d) => x.toFixed(d).replace('.', ',');

const dibujo = (n) => { const e = nodo('div', 'r-corte'); e.innerHTML = `<svg viewBox="0 0 200 118" role="img" aria-label="Forma del neumático ${n}"><path class="suelo" d="M4 105H196"/><path class="llanta"/><path class="goma"/><path class="flanco"/><path class="ideal"/><path class="pisa"/></svg>`; return e; };

export class Taller {
  constructor(J) {
    this.J = J; this.op = J.op; this.r = reglajeDe(J.op); this.f = MOTOS[J.op.moto]; this.pintan = []; this.ficha_ = 'gomas';
    const nav = $('#r-fichas'); nav.replaceChildren(...FICHAS.map(([k, t]) => { const b = nodo('button', '', t); b.type = 'button'; b.setAttribute('role', 'tab'); b.id = 'g-' + k; b.setAttribute('aria-controls', 'r-' + k); b.addEventListener('click', () => this.pestana(k)); return b; }));
    this._gomas($('#r-gomas'), GRUPOS[0].piezas); for (const g of GRUPOS.slice(1)) for (const p of g.piezas) $('#r-' + g.id).append(this._pieza(p));
    $('#r-serie').addEventListener('click', () => { Object.assign(this.r, DE_FABRICA); this.cambia(); $('#r-hecho').focus({ preventScroll: true }); }); $('#r-luego').addEventListener('click', () => $('#reglaje').close()); $('#r-hecho').addEventListener('click', () => this.hecho());
    $('#reglaje').addEventListener('close', () => J.reglado()); this.pestana('gomas');
  }

  /** Compuestos y, por cada rueda, su corte en vivo con la presión. */
  _gomas(caja, piezas) {
    const g = $('#r-goma'); g.replaceChildren(...Object.entries(GOMAS).map(([k, q]) => {
      const b = nodo('button'); b.type = 'button'; b.dataset.v = k; b.setAttribute('role', 'radio'); b.append(nodo('i', q.dibujo), nodo('span', '', q.nombre), nodo('small', '', `Agarre ${Math.round(q.agarre * 100)} %`)); if (q.color) b.style.setProperty('--c', q.color);
      b.addEventListener('click', () => { this.r.goma = k; this.cambia(); }); return b;
    }));
    this.pintan.push(() => { for (const b of g.children) { const si = b.dataset.v === this.r.goma; b.setAttribute('aria-checked', si); b.tabIndex = si ? 0 : -1; } $('#r-goma-dice').textContent = GOMAS[this.r.goma].dice; });
    piezas.forEach((p, l) => {
      const d = dibujo(l ? 'trasero' : 'delantero'), c = this._pieza(p), s = d.firstChild, t = nodo('p', 'r-caliente'), W = l ? 66 : 47, n = (q) => s.querySelector('.' + q), z = nodo('div', 'r-rueda'); n('ideal').setAttribute('d', corte(W, 0).goma); c.querySelector('.p-c').after(t); z.append(d, c); caja.append(z);
      this.pintan.push(() => {
        const q = previstas(this.f, this.r)[l], x = q.caliente / q.ideal - 1, e = presion(x), k = corte(W, e.forma), a = Math.abs(x), nota = x > .16 ? 'Muy abombada: pisa por el centro y nada más.' : x > .05 ? 'Algo abombada: pisa menos goma.' : x < -.16 ? 'Muy aplastada: responde tarde y se cuece.' : x < -.05 ? 'Algo aplastada: se calentará más.' : 'En su punto.';
        for (const i of ['goma', 'llanta', 'pisa']) n(i).setAttribute('d', k[i]); n('flanco').setAttribute('d', k.flancos); s.style.setProperty('--c', GOMAS[this.r.goma].color ?? 'transparent'); d.dataset.x = a < .05 ? 'bien' : a < .16 ? 'regular' : 'mal';
        t.replaceChildren(`Caliente llegará a ${coma(q.caliente, 2)} bar; la que más agarra es ${coma(q.ideal, 2)}. `, nodo('b', '', `${nota} Agarre ${Math.round(e.agarre * 100)} %.`));
      });
    });
  }

  /** Una pieza: nombre, valor, barra con − y +, y para qué sirve. La marca de la barra es el valor de serie. */
  _pieza(p) {
    const c = nodo('div', 'pieza'), v = nodo('b', 'p-v num'), i = nodo('input'), r = nodo('div', 'p-r'), z = nodo('div', 'p-c'), pon = (n) => { this.r[p.id] = Math.max(p.min, Math.min(p.max, n)); this.cambia(); };
    const paso = (d, t) => { const b = nodo('button', '', t); b.type = 'button'; b.tabIndex = -1; b.setAttribute('aria-label', `${d < 0 ? 'Bajar' : 'Subir'} ${p.nombre.toLowerCase()}`); b.addEventListener('click', () => pon(this.r[p.id] + d)); return b; };
    i.type = 'range'; i.min = p.min; i.max = p.max; i.step = 1; i.setAttribute('aria-label', p.nombre); i.addEventListener('input', () => pon(+i.value)); r.style.setProperty('--cero', -p.min / (p.max - p.min)); r.append(i); const a = paso(-1, '−'), b = paso(1, '+'); z.append(a, r, b);
    c.append(nodo('span', 'p-n', p.nombre), v, z, nodo('small', '', p.dice)); this.pintan.push(() => { const n = this.r[p.id], t = p.pone(this.f, n, this.r); i.value = n; i.setAttribute('aria-valuetext', t); v.textContent = t; c.classList.toggle('tocada', n !== 0); a.disabled = n <= p.min; b.disabled = n >= p.max; }); return c;
  }

  cambia() { ponReglaje(this.op, this.r); guarda(this.op); this.pinta(); }
  pinta() {
    this.pintan.forEach(f => f()); const J = this.J, pend = J.estado === 'pista' && J.pendiente && !J.enGaraje, serie = igual(this.r, DE_FABRICA); $('#r-serie').disabled = serie; $('#r-luego').hidden = !pend; $('#r-hecho').textContent = pend ? 'Volver al box y montarlo' : 'Hecho';
    for (const [k] of FICHAS) { const n = PIEZAS.filter(p => this.r[p.id] && GRUPOS.find(g => g.id === k).piezas.includes(p)).length + (k === 'gomas' && this.r.goma !== DE_FABRICA.goma ? 1 : 0); $('#g-' + k).classList.toggle('tocada', n > 0); }
  }
  pestana(k) { this.ficha_ = k; for (const [q] of FICHAS) { const b = $('#g-' + q), si = q === k; b.setAttribute('aria-selected', si); b.tabIndex = si ? 0 : -1; $('#r-' + q).hidden = !si; } $('#r-cuerpo').scrollTop = 0; }
  /** Pestaña siguiente o anterior (LB y RB en el mando). */
  ficha(d) { const i = FICHAS.findIndex(f => f[0] === this.ficha_), k = FICHAS[(i + d + FICHAS.length) % FICHAS.length][0]; this.pestana(k); $('#g-' + k).focus(); }
  abre(k = 'gomas') { this.r = reglajeDe(this.op); this.f = MOTOS[this.op.moto]; $('#r-moto').textContent = `${this.f.marca} ${this.f.modelo}`; this.pinta(); const d = $('#reglaje'); if (!d.open) d.showModal(); this.pestana(k); $('#g-' + k).focus({ preventScroll: true }); }
  hecho() { const J = this.J, al = J.estado === 'pista' && J.pendiente && !J.enGaraje; $('#reglaje').close(); if (al) J.alBox(); }
}
