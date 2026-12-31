/**
 * Corte del neumático de pie sobre el suelo, para la puesta a punto y el marcador. Lienzo de 200 × 118 con el suelo en y = 104.
 * W = medio ancho; forma: -1 aplastado, 1 abombado. Devuelve el contorno y lo que pisa, como trazos de SVG.
 */
export function corte(W, forma) {
  const m = Math.max(0, forma), a = Math.max(0, -forma), y = 104, H = .66 * W * (1 + .30 * m - .20 * a), c = W * (.34 - .19 * m + .24 * a), s = W * (1 - .06 * m + .07 * a), h = y - H, b = .70 * W, k = 34 - 3 * m + 5 * a, q = (i, x, y) => `${(100 + i * x).toFixed(1)} ${y.toFixed(1)}`;
  const lado = (i) => [`C${q(i, b + .16 * W, k + .16 * W)} ${q(i, s, h - .24 * W)} ${q(i, s, h)}`, `C${q(i, s, h + .56 * H)} ${q(i, c + (s - c) * .46, y)} ${q(i, c, y)}`];
  const der = [`L${q(1, c, y)}`, `C${q(1, c + (s - c) * .46, y)} ${q(1, s, h + .56 * H)} ${q(1, s, h)}`, `C${q(1, s, h - .24 * W)} ${q(1, b + .16 * W, k + .16 * W)} ${q(1, b, k)}`];
  return { goma: `M${q(-1, b, k)}${lado(-1).join('')}${der.join('')}Z`, llanta: `M${q(-1, b, k)}L${q(-1, b * .92, k - 12)}L${q(1, b * .92, k - 12)}L${q(1, b, k)}Z`, pisa: `M${q(-1, c, y)}H${(100 + c).toFixed(1)}`, flancos: `M${q(-1, s - 5, h - .10 * W)}L${q(-1, b + 1, k + .20 * W)}M${q(1, s - 5, h - .10 * W)}L${q(1, b + 1, k + .20 * W)}` };
}
