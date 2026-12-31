/**
 * Datos del juego. Los de siempre van dentro del propio HTML: herramientas/construye.mjs mete cada archivo en un
 * <script type="text/plain" id="d-nombre"> en base64 (y en gzip lo que gana con ello). Los modelos de casi todas las motos van
 * aparte, en motos/nombre.txt con el mismo texto, para bajar sólo el de la que se elige; en la copia que se descarga va todo dentro.
 */
function deBase64(t) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(t); const s = atob(t), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a;
}
const deGzip = async (u) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());

/** Lista de los que van aparte: { nombre: [ruta, cuánto ocupa, qué otro le presta piezas] }. */
export const aparte = (id) => JSON.parse(document.getElementById('aparte')?.textContent || '{}')[id];
async function baja([ruta, largo], avisa, otra = false) {
  const r = await fetch(ruta, { cache: otra ? 'reload' : 'no-cache' }); if (!r.ok) throw new Error(`el servidor contesta ${r.status}`); const L = r.body.getReader(), T = []; let n = 0;
  for (; ;) { const { done, value } = await L.read(); if (done) break; T.push(value); n += value.length; avisa?.(Math.min(1, n / largo)); } if (n !== largo) { if (!otra) return baja([ruta, largo], avisa, true); throw new Error('ha llegado a medias'); } return new Blob(T).text();
}

/** Octetos de un recurso, esté dentro de la página o a su lado. avisa(0…1) cuenta cómo va la bajada, si la hay. */
export async function bytes(id, avisa) {
  const e = document.getElementById('d-' + id); if (e?.textContent) { const u = deBase64(e.textContent.trim()); e.textContent = ''; return e.dataset.z ? deGzip(u) : u; }
  const q = aparte(id); if (!q) throw new Error(`Falta el recurso «${id}»`); return deGzip(deBase64(await baja(q, avisa)));
}
export const imagen = async (id) => { const tipo = document.getElementById('d-' + id)?.dataset.tipo; return new Blob([await bytes(id)], { type: tipo }); };
export const json = async (id) => JSON.parse(new TextDecoder().decode(await bytes(id)));
