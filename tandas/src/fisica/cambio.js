/** Cambio automático: sube cerca del corte y reduce al frenar para tener motor a la salida. */
export function cambioAutomatico(m, dt) {
  const f = m.f, mo = f.motor;
  m._esperaCambio = Math.max(0, (m._esperaCambio ?? 0) - dt);
  if (m.tCambio > 0 || m._esperaCambio > 0 || m.caida || !m.acoplado) return;
  const r = m.rpm, g = f.marchas;
  if (r > mo.subir && m.marcha < g.length && m.tras.neu.kappa < 0.12) { m.cambiar(1); m._esperaCambio = 0.25; return; }
  if (m.marcha > 1) {
    const rb = r * g[m.marcha - 2] / g[m.marcha - 1];
    const tope = m.frenoDelEf > 0.12 || m.gasEf < 0.15 ? 12600 : m.gasEf > 0.85 && Math.abs(m.lean) < 0.6 ? 11200 : 9000;
    if (rb < tope && (Math.abs(m.lean) < 0.75 || rb < 8200)) { m.cambiar(-1); m._esperaCambio = 0.22; }
  }
}
