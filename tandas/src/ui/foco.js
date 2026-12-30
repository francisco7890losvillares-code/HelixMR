/** Recorrer los menús sin ratón: con la cruceta, el stick o las flechas se va al control más cercano en esa dirección. */
const raiz = () => [...document.querySelectorAll('dialog[open]')].pop() ?? document.querySelector('#menu:not([hidden]), #vitrina:not([hidden])');
// Dentro de otra página el navegador puede no dejar mover el foco hasta que se pulsa en ella: mientras tanto se lleva la cuenta aquí.
let marca = null; const marcar = (e) => { marca?.classList.remove('aqui'); marca = e; e?.classList.add('aqui'); };
const activo = (r) => { const a = document.activeElement; return !r ? null : marca && r.contains(marca) && marca.getClientRects().length ? marca : r.contains(a) && a !== r ? a : null; };
const enfoca = (e) => { document.body.classList.add('foco'); e.focus({ preventScroll: true }); marcar(document.activeElement === e ? null : e); e.scrollIntoView({ block: e.closest('.fijo') ? 'nearest' : 'center', inline: 'nearest' }); };
addEventListener('pointerdown', () => { document.body.classList.remove('foco'); marcar(null); }, true); addEventListener('focusin', () => marcar(null));

/** ¿El foco está en un control que cambia de valor con izquierda y derecha? */
export const valorFoco = () => activo(raiz())?.type === 'range';
/** Pulsa lo que tenga el foco (el botón de aceptar del mando). */
export function pulsa() { const r = raiz(), a = activo(r); if (a) a.click(); else if (r) navega(0, 1); }

/** dx, dy: -1, 0 o 1. Devuelve si ha hecho algo. */
export function navega(dx, dy) {
  const r = raiz(); if (!r) return false; const act = activo(r), L = [...r.querySelectorAll('button, input, a[href]')].filter(q => !q.disabled && q.tabIndex >= 0 && q.getClientRects().length);
  if (!act) { const p = L.find(q => q.classList.contains('principal') && !q.classList.contains('cierra')) ?? L[0]; if (p) enfoca(p); return !!p; }
  if (dx) {
    if (act.type === 'range') { act[dx > 0 ? 'stepUp' : 'stepDown'](); act.dispatchEvent(new Event('input', { bubbles: true })); return true; }
    if (/^(radio|tab)$/.test(act.getAttribute('role'))) { const H = [...act.parentElement.children].filter(b => !b.disabled), q = H[H.indexOf(act) + dx]; if (q) { enfoca(q); q.click(); } return true; }
  }
  r.classList.add('midiendo'); const cajas = new Map([act, ...L].map(q => [q, q.getBoundingClientRect()])); r.classList.remove('midiendo');   // sin lo que flota al hacer scroll, cada cosa en su sitio
  const a = cajas.get(act), mide = (q) => {
    const b = cajas.get(q), av = dx ? (dx > 0 ? b.left - a.right : a.left - b.right) : dy > 0 ? b.top - a.bottom : a.top - b.bottom; if (av < -6) return Infinity;
    const lat = dx ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right), cen = dx ? Math.abs(b.top + b.bottom - a.top - a.bottom) : Math.abs(b.left + b.right - a.left - a.right); return dx && lat > 0 ? Infinity : Math.max(0, av) + 2.2 * lat + .12 * cen;
  };
  // los botones que flotan al pie («Hecho») sólo cuentan cuando ya no queda nada más en esa dirección
  for (const grupo of [L.filter(q => !q.closest('.fijo')), L]) { let mejor = null, md = Infinity; for (const q of grupo) { if (q === act) continue; const d = mide(q); if (d < md) { md = d; mejor = q; } } if (mejor) { enfoca(mejor); return true; } } return true;
}
