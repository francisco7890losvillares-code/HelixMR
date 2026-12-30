/**
 * Datos incrustados en el propio HTML: herramientas/construye.mjs mete cada archivo en un
 * <script type="text/plain" id="d-nombre"> en base64 (y en gzip lo que gana con ello).
 */
function deBase64(t) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(t); const s = atob(t), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a;
}
export async function bytes(id) {
  const e = document.getElementById('d-' + id); if (!e) throw new Error(`Falta el recurso «${id}»`); let u = deBase64(e.textContent.trim()); e.textContent = '';
  if (e.dataset.z) u = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); return u;
}
export const imagen = async (id) => { const tipo = document.getElementById('d-' + id)?.dataset.tipo; return new Blob([await bytes(id)], { type: tipo }); };
export const json = async (id) => JSON.parse(new TextDecoder().decode(await bytes(id)));
