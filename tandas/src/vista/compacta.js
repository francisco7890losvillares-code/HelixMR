/**
 * Modelos TND2 ↔ TND3. En TND2 cada vértice va entero, uno tras otro; en TND3 va primero la x de todos, luego la y…, cada
 * valor como diferencia con el anterior y con los octetos altos y bajos aparte. Ocupa lo mismo, pero el gzip lo deja en
 * menos de la mitad. herramientas/construye.mjs lo reordena al meterlo en el HTML y leeModelo lo devuelve a su sitio.
 */
function recorre(e, aFiltrado) {
  const s = new Uint8Array(e.length), dv = new DataView(e.buffer, e.byteOffset, e.length), nj = dv.getUint32(4, true), b0 = 8 + nj, cab = JSON.parse(new TextDecoder().decode(e.subarray(8, b0))); s.set(e.subarray(0, b0)); s[3] = aFiltrado ? 51 : 50;
  for (const d of cab.nodos) {
    const n = d.nv, p = d.paso, o = b0 + d.v; let w = o;
    // posición, normal y textura: de 16 bits. Color, material y huesos: de 8
    for (let c = 0; c < p;) {
      if (c < 12 || (d.uv && c >= 20 && c < 24)) {
        if (aFiltrado) for (let i = 0, a = 0, q = o + c; i < n; i++, q += p) { const v = e[q] | e[q + 1] << 8, r = (v - a) << 16 >> 16, z = (r << 1) ^ (r >> 31); a = v; s[w + i] = z; s[w + n + i] = z >> 8; }
        else for (let i = 0, a = 0, q = o + c; i < n; i++, q += p) { const z = e[w + i] | e[w + n + i] << 8; a = a + ((z >>> 1) ^ -(z & 1)) & 65535; s[q] = a; s[q + 1] = a >> 8; }
        w += 2 * n; c += 2;
      } else {
        if (aFiltrado) for (let i = 0, a = 0, q = o + c; i < n; i++, q += p) { s[w + i] = e[q] - a; a = e[q]; } else for (let i = 0, a = 0, q = o + c; i < n; i++, q += p) s[q] = a = a + e[w + i] & 255;
        w += n; c++;
      }
    }
    const m = d.ni, l = d.largo, q = b0 + d.i; let a = 0;
    for (let k = 0; k < m; k++) {
      if (aFiltrado) { let v = 0; for (let j = l - 1; j >= 0; j--) v = v << 8 | e[q + k * l + j]; const r = v - a, z = (r << 1) ^ (r >> 31); a = v; for (let j = 0; j < l; j++) s[q + j * m + k] = z >>> 8 * j; }
      else { let z = 0; for (let j = l - 1; j >= 0; j--) z = z << 8 | e[q + j * m + k]; a += (z >>> 1) ^ -(z & 1); for (let j = 0; j < l; j++) s[q + k * l + j] = a >>> 8 * j; }
    }
  }
  return s;
}
export const compacta = (u) => recorre(u, true);
/** Devuelve los octetos en TND2, estén como estén. */
export const expande = (u) => (u[3] === 51 ? recorre(u, false) : u);
