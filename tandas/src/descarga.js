/**
 * Copia del juego para abrir desde el ordenador. Dentro de claude.ai una página no puede bajar archivos por su cuenta:
 * se lo pide a la plataforma, que pregunta antes de guardar. Fuera de ahí estos botones no aparecen.
 * Junto a la página tiene que estar ARCHIVO: es el mismo HTML con otra extensión, porque a los .html la plataforma les
 * añade código suyo al servirlos y la copia guardada no arrancaría sola.
 */
const ARCHIVO = 'tandas-juego.txt', TEXTO = 'Descargar el juego';
const FALLOS = { declined: TEXTO, rate_limited: 'Espera un momento y prueba otra vez', host_unavailable: 'Esta aplicación no guarda archivos: ábrelo en un navegador' };

/** Enseña los botones si se puede guardar. Devuelve si se puede. */
export async function prepara(botones) {
  let d = null; try { d = await globalThis.claude?.use?.('downloads'); } catch { /* sin plataforma */ } if (!d) return false;
  for (const b of botones) { b.textContent = TEXTO; b.hidden = false; b.addEventListener('click', () => baja(d, b)); } return true;
}
async function baja(d, b) {
  if (b.dataset.va) return; b.dataset.va = '1'; b.textContent = 'Preparando la copia…'; let t;
  try { const r = await fetch(ARCHIVO); if (!r.ok) throw new Error(r.status); await d.save({ filename: 'Tandas.html', data: await r.blob() }); t = 'Guardado: ábrelo con doble clic'; } catch (e) { t = FALLOS[e?.code] ?? 'No se ha podido descargar'; }
  delete b.dataset.va; b.textContent = t; if (t !== TEXTO) setTimeout(() => { if (!b.dataset.va) b.textContent = TEXTO; }, 9000);
}
