/** Menú principal, ajustes y pausa. Sólo toca el DOM y avisa al juego de lo que se elige. */
import { NIVELES, nivelDe, guarda } from '../opciones.js';
import { CAMARAS } from '../vista/camaras.js';
import { mmss } from '../crono.js';
const $ = (s) => document.querySelector(s), nodo = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
const CATALOGO = [{ id: 'zx6r', marca: 'Kawasaki', modelo: 'Ninja ZX-6R' }, { marca: 'Honda', modelo: 'CBR600RR' }, { marca: 'Ducati', modelo: 'Panigale V4 S' }, { marca: 'BMW', modelo: 'S 1000 RR' }, { marca: 'BMW', modelo: 'M 1000 RR' }];

/** Grupo de botones donde sólo uno está elegido. lista: [valor, texto, segunda línea, desactivado]. */
function radios(caja, lista, da, pon) {
  const pinta = () => { let hay = false; for (const b of caja.children) { const s = b.dataset.v === String(da()); hay ||= s; b.setAttribute('aria-checked', s); b.tabIndex = s ? 0 : -1; } if (!hay && caja.firstChild) caja.firstChild.tabIndex = 0; };
  caja.replaceChildren(...lista.map(([v, t, sub, no]) => { const b = nodo('button', '', t); b.type = 'button'; b.dataset.v = v; b.setAttribute('role', 'radio'); if (sub) b.append(nodo('small', '', sub)); b.disabled = !!no; b.addEventListener('click', () => { pon(v); pinta(); }); return b; }));
  caja.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const L = [...caja.children].filter(b => !b.disabled), k = L.indexOf(document.activeElement), b = L[(k + d + L.length) % L.length]; b.focus(); b.click(); });
  pinta(); return pinta;
}

export class Menu {
  constructor(J) {
    this.J = J; const op = J.op, c = J.c, f = J.ficha; this.refresca = [];
    radios($('#motos'), CATALOGO.map(q => [q.id ?? q.modelo, q.modelo, q.id ? q.marca : `${q.marca}, próximamente`, !q.id]), () => 'zx6r', () => { });
    $('#ficha').textContent = `${f.cilindrada} cc, ${f.potenciaCV} CV y ${f.pesoKg} kg en orden de marcha. ${f.descripcion}`;
    const iz = c.curvas.filter(q => q.lado > 0).length; $('#f-circ').textContent = `${(c.L / 1000).toFixed(3).replace('.', ',')} km, ${c.curvas.length} curvas: ${c.curvas.length - iz} a la derecha y ${iz} a la izquierda. Desierto de Tabernas.`; $('#atribucion').textContent = c.datos.atribucion;
    { const { x, y, n } = c, x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y), e = Math.min(188 / (x1 - x0), 138 / (y1 - y0)), ox = (200 - (x1 - x0) * e) / 2, oy = (150 - (y1 - y0) * e) / 2; let d = ''; for (let i = 0; i < n; i += 6) d += `${i ? 'L' : 'M'}${(ox + (x[i] - x0) * e).toFixed(1)} ${(150 - oy - (y[i] - y0) * e).toFixed(1)}`; const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d + 'Z'); $('#trazado').append(p); }
    const cambia = () => { guarda(op); J.aplica(); this.pinta(); };
    this.refresca.push(radios($('#niveles'), Object.entries(NIVELES).map(([k, q]) => [k, q.nombre]), () => nivelDe(op), (k) => { op.nivel = k; Object.assign(op, NIVELES[k].op); cambia(); }));
    this.refresca.push(() => { const k = nivelDe(op); $('#t-nivel').textContent = k ? NIVELES[k].texto : 'Ayudas a tu medida. Puedes cambiarlas una a una en los ajustes.'; });
    this.refresca.push(radios($('#cams'), CAMARAS.slice(0, 3).map(q => [q.id, q.nombre]), () => op.camara, (k) => { op.camara = k; cambia(); }));

    // --- ajustes
    const caja = $('#lista-ajustes'), fila = (t, ayuda, ctl) => { const r = nodo('div', 'ajuste'), s = nodo('span', '', t); if (ayuda) s.append(nodo('small', '', ayuda)); r.append(s, ctl); caja.append(r); }, eleg = (t, ayuda, k, lista) => { const g = nodo('div', 'seg'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', t); this.refresca.push(radios(g, lista.map(([v, q]) => [String(v), q]), () => op[k], (v) => { op[k] = lista.find(q => String(q[0]) === v)[0]; cambia(); })); fila(t, ayuda, g); }, SN = [[true, 'Sí'], [false, 'No']];
    eleg('Dirección', 'Guiada sigue la trazada; asistida mantiene la línea; libre pide la inclinación.', 'direccion', [['guiada', 'Guiada'], ['asistida', 'Asistida'], ['libre', 'Libre']]);
    eleg('Frenada automática', 'Frena si llegas pasado a la curva.', 'frenada', SN); eleg('Cambio', '', 'cambio', [['auto', 'Automático'], ['manual', 'Manual']]); eleg('ABS', '', 'abs', SN);
    eleg('Control de tracción', '', 'tc', [[0, 'No'], [1, '1'], [2, '2'], [3, '3']]); eleg('Anticaballito', '', 'caballito', SN); eleg('Límite de inclinación', 'No deja tumbar más de lo que agarra la goma.', 'limite', SN);
    eleg('Línea de trazada', 'Verde, gas. Ámbar, suelta. Roja, frena.', 'linea', SN); eleg('Telemetría', '', 'telemetria', SN); eleg('Fantasma', 'Tu mejor vuelta corre contigo.', 'fantasma', SN); eleg('Gráficos', 'En automático, la resolución se ajusta sola.', 'calidad', [['auto', 'Auto'], ['baja', 'Baja'], ['media', 'Media'], ['alta', 'Alta']]);
    { const i = nodo('input'); i.type = 'range'; i.min = 0; i.max = 1; i.step = .05; i.setAttribute('aria-label', 'Volumen'); i.addEventListener('input', () => { op.volumen = +i.value; guarda(op); J.aplica(); }); this.refresca.push(() => { i.value = op.volumen; }); fila('Volumen', '', i); }
    { const b = nodo('button'); b.type = 'button'; let seguro = false; const t = () => { const q = J.crono.mejor; b.disabled = !q; b.textContent = !q ? 'Aún no hay tiempo' : seguro ? '¿Seguro? Pulsa otra vez' : `Borrar ${mmss(q.t)}`; }; b.addEventListener('click', () => { if (seguro) J.crono.borra(); seguro = !seguro && !!J.crono.mejor; t(); }); b.addEventListener('blur', () => { seguro = false; t(); }); this.refresca.push(t); fila('Mejor vuelta', '', b); }

    // --- botones
    $('#salir-pista').addEventListener('click', () => J.sale()); $('#ver-demo').addEventListener('click', () => J.demo());
    for (const b of document.querySelectorAll('[data-abre]')) b.addEventListener('click', () => this.abre(b.dataset.abre)); for (const b of document.querySelectorAll('.cierra')) b.addEventListener('click', () => b.closest('dialog').close());
    $('#seguir').addEventListener('click', () => J.sigue()); $('#p-recolocar').addEventListener('click', () => { J.sigue(); J.recoloca(); }); $('#p-reiniciar').addEventListener('click', () => { J.sigue(); J.sale(); }); $('#p-menu').addEventListener('click', () => { $('#pausa').close(); J.alMenu(); });
    const pc = $('#p-completa'); if (!document.fullscreenEnabled) pc.hidden = true; pc.addEventListener('click', async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else { await document.documentElement.requestFullscreen(); await screen.orientation?.lock?.('landscape').catch(() => { }); } } catch { pc.hidden = true; } });
    $('#pausa').addEventListener('cancel', (e) => { e.preventDefault(); J.sigue(); }); this.pinta();
  }
  pinta() { this.refresca.forEach(f => f()); }
  abre(id) { this.pinta(); const d = $('#' + id); if (!d.open) d.showModal(); d.scrollTop = 0; }
  /** Diálogo que está encima de todo, o null. */
  static encima() { return [...document.querySelectorAll('dialog[open]')].pop() ?? null; }
  muestra(si) { $('#menu').hidden = !si; if (si) $('#salir-pista').focus({ preventScroll: true }); }
}
