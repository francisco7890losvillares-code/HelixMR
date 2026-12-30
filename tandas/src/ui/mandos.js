/** Controles, dentro de los ajustes: qué tecla o botón hace cada cosa, cambiarlo y ver en vivo lo que responde. */
import { ACCIONES, ACCION } from '../controles.js';
const nodo = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; }, HUECOS = 2;

export class Mandos {
  constructor(J, raiz) { this.J = J; this.e = J.entrada; this.raiz = raiz; this.d = 'k'; const q = (s) => raiz.querySelector(s); this.estado_ = q('.c-estado'); this.lista = q('.c-lista'); this.barra = q('.c-espera'); this.nota = q('.c-nota'); this.serie = q('.c-serie'); this.filas = [];
    this.serie.addEventListener('click', () => { this.e.con.serie(this.d); this.e.con.guarda(); this.pinta(); this.di('Controles de serie restaurados.'); });
    q('.c-quita').addEventListener('click', () => { const p = this.pend; this.e.cancela(); if (p) { this.e.con.pon(p.d, p.id, p.i, null); this.pinta(); this.foco(p); this.di(`«${ACCION[p.id].n}» se queda sin ${p.d === 'k' ? 'esa tecla' : 'ese botón'}.`); } }); q('.c-cancela').addEventListener('click', () => this.e.cancela());
  }
  di(t) { this.nota.textContent = t; }

  /** d: 'k' teclado, 'b' mando, 't' pantalla táctil. */
  elige(d) { this.d = d; this.di(''); for (const c of this.raiz.querySelectorAll('[data-solo]')) c.hidden = c.dataset.solo !== d; this.lista.hidden = this.serie.hidden = d === 't'; this.pinta(); }

  pinta() {
    const { d, e } = this, con = e.con, pad = e.ficha(); this.estado(); if (d === 't') return; this.serie.disabled = con.esDeSerie(d); this.filas = [];
    let caja; this.lista.replaceChildren(); for (const a of ACCIONES) {
      if (a.grupo) { caja = nodo('section'); caja.append(nodo('h3', '', a.grupo)); this.lista.append(caja); continue; } const f = nodo('div', 'ctl'); f.append(nodo('span', '', a.n)); const B = []; for (let i = 0; i < HUECOS; i++) { const t = con.nombre(a.id, d, pad, i), b = nodo('button', t === null ? 'vacio' : '', t ?? '+'); b.type = 'button'; b.setAttribute('aria-label', `${a.n}: ${t ?? 'sin asignar'}. Cambiar`); b.addEventListener('click', () => this.espera(a.id, i, b)); f.append(b); B.push(b); } this.filas.push({ id: a.id, f, B, v: 0 }); caja.append(f);
    }
  }
  foco(p) { this.filas.find(f => f.id === p.id)?.B[p.i]?.focus({ preventScroll: true }); }

  espera(id, i, b) {
    const d = this.d; if (this.pend) return; if (d === 'b' && !this.e.mando()) { this.estado(); this.di('Conecta el mando y pulsa cualquiera de sus botones para que el navegador lo vea.'); return; }
    b.textContent = d === 'k' ? 'Pulsa…' : 'Muévelo…'; b.classList.add('espera'); this.barra.hidden = false; this.barra.querySelector('p').textContent = `${d === 'k' ? 'Pulsa la tecla' : 'Pulsa el botón o mueve la palanca'} para «${ACCION[id].n}». Esc cancela.`; this.di(''); const p = this.pend = { d, id, i }, reloj = d === 'b' ? setTimeout(() => this.e.cancela(), 9000) : 0;
    this.e.captar(d, (v) => { clearTimeout(reloj); this.pend = null; this.barra.hidden = true; if (v !== null) { const otra = this.e.con.pon(d, id, i, v); this.pinta(); if (otra) { const n = this.e.con.nombre(otra, d, this.e.ficha()); this.di(n ? `Esa ya se usaba: «${ACCION[otra].n}» pasa a ${n}.` : `Esa ya se usaba: «${ACCION[otra].n}» se queda sin asignar.`); } } else this.pinta(); this.foco(p); });
  }

  /** Qué mando hay, o por qué no lo hay. */
  estado() {
    const { e, d } = this, p = e.ficha(); if (d === 'b') this.estado_.textContent = e.vetado ? `Dentro de esta página el navegador no deja usar el mando. ${this.J.descarga ? 'Descarga el juego' : 'Usa el archivo del juego'} y ábrelo en tu ordenador: ahí sí funciona.` : !p ? 'No se ve ningún mando. Conéctalo por USB o Bluetooth y pulsa uno de sus botones.' : `${p.nombre}, conectado.${p.estandar ? '' : ' El navegador no conoce este modelo: si algo no responde como debe, reasígnalo aquí.'}`;
    else this.estado_.textContent = d === 'k' ? 'Pulsa una casilla y después la tecla que quieras. Al usarla, se ilumina su fila.' : 'Arrastra con un pulgar para inclinar y pisa los pedales con el otro. Si deslizas el dedo hacia abajo sobre un pedal, lo aflojas.';
    this.raiz.classList.toggle('vetado', e.vetado); if (this.pad !== (p?.nombre ?? '')) { this.pad = p?.nombre ?? ''; if (d === 'b' && !this.pend) this.pinta(); }
  }

  /** En cada imagen, con la lista a la vista: ilumina lo que se está pulsando y cuánto. */
  vivo() {
    if (this.d === 't' || !this.lista.getClientRects().length) return; const { e, d } = this; if (d === 'b' && (this.nE = (this.nE ?? 0) + 1) % 40 === 0 && (e.ficha()?.nombre ?? '') !== this.pad) { this.estado(); return; }
    for (const f of this.filas) { const v = d === 'b' ? (e.mando() ? e.val[f.id] ?? 0 : 0) : e.con.k[f.id].some(k => e.t.has(k)) ? 1 : 0; if (Math.abs(v - f.v) > .01) { f.v = v; f.f.style.setProperty('--v', v.toFixed(2)); f.f.classList.toggle('viva', v > .02); } }
  }
}
