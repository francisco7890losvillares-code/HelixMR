/**
 * Decoraciones de la moto y del mono del piloto: colores para las siete ranuras del modelo
 * (ver herramientas/modelos/zx6r_carroceria.py). Cada color es '#hex' o ['#hex', metalizado de 0 a 1].
 *   1 principal · 2 zonas oscuras · 3 filetes · 4 rótulos sobre lo oscuro · 5 rótulos sobre el principal · 6 anodizados · 7 llantas
 */
export const DECORACIONES = [
  { id: 'verde', nombre: 'Verde lima', c: ['#5cc018', '#0d0e10', '#eef1f1', '#f4f6f6', '#0c0d0e', '#5cc018', '#141517'] },
  { id: 'negra', nombre: 'Negra y lima', c: [['#1d2125', .6], '#0a0b0c', '#74d11f', '#74d11f', '#d9dee0', '#74d11f', '#5cb81a'] },
  { id: 'blanca', nombre: 'Blanca y roja', c: ['#e6e9ea', '#b3121a', '#15171a', '#f6f7f7', '#b3121a', '#d11d24', '#c3161e'] },
  { id: 'azul', nombre: 'Azul noche', c: [['#1449b8', .6], '#0a0d14', '#f1f3f4', '#f4f6f6', '#f4f6f6', '#ffc61a', '#17191d'] },
  { id: 'roja', nombre: 'Roja', c: [['#c1100f', .18], '#101113', '#f1f2f2', '#f4f5f5', '#f7f7f7', '#d3a44b', ['#b98c42', .75]] },
  { id: 'corse', nombre: 'Roja y blanca', c: ['#c40d10', '#f2f2f0', '#f2f2f0', '#c40d10', '#f4f5f5', '#d3a44b', ['#b98c42', .75]] },
  { id: 'gsx', nombre: 'Azul y blanca', c: ['#1348b0', '#f2f3f3', '#0f1114', '#1348b0', '#f6f7f7', '#d3a44b', '#17191d'] },
  { id: 'gris', nombre: 'Gris y naranja', c: ['#878e93', '#131517', '#ff6a10', '#ff6a10', '#121416', '#ff6a10', '#f0600c'] },
  { id: 'morada', nombre: 'Morada y verde', c: ['#5a2a7e', '#0f0b15', '#4fc93f', '#4fc93f', '#4fc93f', '#e8741a', '#4bbf3c'] },
  { id: 'cup', nombre: 'Verde Cup', c: ['#14a814', '#7317d2', '#dfe0e0', '#e8e9e9', '#0c0d0c', '#f2da00', '#7317d2'] }
];
export const decoracion = (id) => DECORACIONES.find(q => q.id === id) ?? DECORACIONES[0];
export const tono = (q) => (Array.isArray(q) ? q[0] : q);
