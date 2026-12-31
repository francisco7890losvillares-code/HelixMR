/** Menú principal, ajustes y pausa. Sólo toca el DOM y avisa al juego de lo que se elige. */
import { NIVELES, nivelDe, ponNivel, deSerie, guarda, colorDe, ponColor } from '../opciones.js';
import { MOTOS, PROXIMAS } from '../motos/catalogo.js';
import { CIRCUITOS } from '../circuitos/catalogo.js';
import { AJUSTES } from '../fisica/electronica.js';
import { CAMARAS } from '../vista/camaras.js';
import { mmss } from '../crono.js';
import { Mandos } from './mandos.js';
import { Taller } from './taller.js';
import { DECORACIONES, tono } from '../vista/decoraciones.js';
const $ = (s) => document.querySelector(s), nodo = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
const FICHAS = [['conduccion', 'Conducción'], ['electronica', 'Electrónica'], ['controles', 'Controles'], ['pantalla', 'Pantalla'], ['sonido', 'Sonido']];

/** Grupo de botones donde sólo uno está elegido. lista: [valor, texto, segunda línea, desactivado]. Las flechas las lleva foco.js. */
function radios(caja, lista, da, pon) {
  const pinta = () => { let hay = false; for (const b of caja.children) { const s = b.dataset.v === String(da()); hay ||= s; b.setAttribute('aria-checked', s); b.tabIndex = s ? 0 : -1; } if (!hay && caja.firstChild) caja.firstChild.tabIndex = 0; };
  caja.replaceChildren(...lista.map(([v, t, sub, no]) => { const b = nodo('button', '', t); b.type = 'button'; b.dataset.v = v; b.setAttribute('role', 'radio'); if (sub) b.append(nodo('small', '', sub)); b.disabled = !!no; b.addEventListener('click', () => { pon(v); pinta(); }); return b; })); pinta(); return pinta;
}

export class Menu {
  constructor(J) {
    this.J = J; const op = J.op; this.refresca = [];
    this.refresca.push(radios($('#motos'), [...Object.values(MOTOS).map(q => [q.id, q.modelo, q.marca]), ...PROXIMAS.map(q => [q.modelo, q.modelo, `${q.marca}, próximamente`, true])], () => op.moto, (id) => J.eligeMoto(id)));
    this.refresca.push(() => { const f = MOTOS[op.moto], n = J.falta; $('#ficha').textContent = n ? `No se ha podido bajar la ${n.marca} ${n.modelo}. Comprueba la conexión y vuelve a elegirla.` : `${f.cilindrada} cc, ${f.potenciaCV} CV y ${f.pesoKg} kg en orden de marcha. ${f.descripcion}${f.datos ? ` Basada en el mod de ${f.datos.de} para ${f.datos.para}.` : ''}`; $('#v-titulo').textContent = `${f.marca} ${f.modelo}`; });
    this.refresca.push(radios($('#circuitos'), Object.values(CIRCUITOS).map(q => [q.id, q.corto, q.sitio]), () => op.circuito, (id) => J.eligeCircuito(id)), () => this.plano());
    const cambia = () => { guarda(op); J.aplica(); this.pinta(); }, nivel = (caja) => this.refresca.push(radios(caja, Object.entries(NIVELES).map(([k, q]) => [k, q.nombre]), () => nivelDe(op), (k) => { ponNivel(op, k); cambia(); }));
    nivel($('#niveles')); this.refresca.push(() => { const k = nivelDe(op); $('#t-nivel').textContent = !k ? 'Ayudas a tu medida. Puedes cambiarlas una a una en los ajustes.' : NIVELES[k].texto + (deSerie(op, k) ? '' : ' Con la electrónica a tu gusto.'); });
    this.refresca.push(radios($('#cams'), CAMARAS.slice(0, 3).map(q => [q.id, q.nombre]), () => op.camara, (k) => { op.camara = k; cambia(); }));

    // --- la moto de cerca, con sus colores
    this.refresca.push(radios($('#v-colores'), DECORACIONES.map(q => [q.id, q.nombre]), () => colorDe(op), (k) => { ponColor(op, k); cambia(); })); [...$('#v-colores').children].forEach((b, i) => { const m = nodo('i'), c = DECORACIONES[i].c; m.style.background = `linear-gradient(105deg,${tono(c[0])} 52%,${tono(c[2])} 52% 58%,${tono(c[1])} 58% 80%,${tono(c[5])} 80%)`; b.prepend(m); });
    $('#ver-moto').addEventListener('click', () => J.vitrina(true)); $('#v-fin').addEventListener('click', () => J.vitrina(false)); $('#v-piloto').addEventListener('click', () => { J.vit.piloto = !J.vit.piloto; $('#v-piloto').textContent = J.vit.piloto ? 'Sin piloto' : 'Con piloto'; });

    // --- ajustes, en pestañas
    const nav = $('#a-fichas'); nav.replaceChildren(...FICHAS.map(([k, t]) => { const b = nodo('button', '', t); b.type = 'button'; b.dataset.v = k; b.setAttribute('role', 'tab'); b.id = 'f-' + k; b.setAttribute('aria-controls', 'a-' + k); b.addEventListener('click', () => this.pestana(k)); return b; }));
    const en = (id, solo) => { const caja = solo ? $(`#a-${id} [data-solo="${solo}"]`) : $('#a-' + id), fila = (t, ayuda, ctl) => { const r = nodo('div', 'ajuste'), s = nodo('span', '', t), a = nodo('small', '', ayuda); a.hidden = !ayuda; s.append(a); r.append(s, ctl); caja.append(r); return a; }; return {
      fila, grupo: (t, ayuda) => { const g = nodo('div', 'seg'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', t); return [g, fila(t, ayuda, g)]; },
      eleg(t, ayuda, k, lista) { const [g, a] = this.grupo(t, ayuda); M.refresca.push(radios(g, lista.map(([v, q]) => [String(v), q]), () => op[k], (v) => { op[k] = lista.find(q => String(q[0]) === v)[0]; cambia(); })); return a; },
      barra(t, ayuda, k, min, max, paso, dice) { const i = nodo('input'); i.type = 'range'; i.min = min; i.max = max; i.step = paso; i.setAttribute('aria-label', t); const a = fila(t, ayuda || ' ', i); i.addEventListener('input', () => { op[k] = +i.value; if (dice) a.textContent = dice(op[k]); guarda(op); J.aplica(); }); M.refresca.push(() => { i.value = op[k]; if (dice) a.textContent = dice(op[k]); }); }
    }; }, M = this, SN = [[true, 'Sí'], [false, 'No']];
    { const z = en('conduccion'); nivel(z.grupo('Nivel', 'Pone de golpe todas las ayudas y la electrónica.')[0]); z.eleg('Dirección', 'Guiada sigue la trazada; asistida mantiene la línea; libre pide la inclinación.', 'direccion', [['guiada', 'Guiada'], ['asistida', 'Asistida'], ['libre', 'Libre']]); z.eleg('Frenada automática', 'Frena si llegas pasado a la curva.', 'frenada', SN); z.eleg('Margen antes de caerte', 'Lo que aguanta la moto, avisándote, si te pasas de freno o de gas en curva o te sales.', 'salva', [[0, 'Nada'], [1, 'Poco'], [2, 'Normal'], [3, 'Mucho']]); z.eleg('Cambio', '', 'cambio', [['auto', 'Automático'], ['manual', 'Manual']]); z.eleg('Línea de trazada', 'Verde, gas. Ámbar, suelta. Roja, frena.', 'linea', SN); }
    { const z = en('electronica'); for (const a of AJUSTES) { const L = []; for (let v = a.min; v <= a.max; v++) L.push([v, v ? String(v) : 'No']); const t = z.eleg(a.nombre, ' ', a.id, L); this.refresca.push(() => { t.textContent = a.dice[op[a.id]] + '.'; }); } this.refresca.push(() => { const e = J.entrada, d = e.modo === 'mando' ? 'b' : 'k', p = e.ficha(), n = (id) => e.con.nombre(id, d, p), t = ['elSig', 'elMenos', 'elMas'].map(n); $('#e-como').textContent = t.every(Boolean) ? `También se cambia en marcha: ${t[0]} elige el ajuste, y ${t[1]} y ${t[2]} lo bajan y lo suben. En pantalla táctil, con los botones que hay sobre los pedales.` : 'También se cambia en marcha, con las teclas o los botones que elijas en Controles.'; }); }
    { const z = en('pantalla'); z.eleg('Cámara', '', 'camara', CAMARAS.slice(0, 3).map(q => [q.id, q.corto ?? q.nombre])); z.eleg('Marcador', '', 'marcador', [['completo', 'Completo'], ['esencial', 'Esencial'], ['nada', 'Ninguno']]); z.eleg('Tamaño del marcador', '', 'escalaHud', [[.85, 'Pequeño'], [1, 'Normal'], [1.2, 'Grande']]); z.eleg('Neumáticos y suspensión', 'Temperatura por franjas, agarre usado y recorrido.', 'telemetria', SN); z.eleg('Fantasma', 'Tu mejor vuelta corre contigo.', 'fantasma', SN); z.eleg('Gráficos', 'En automático, la resolución se ajusta sola.', 'calidad', [['auto', 'Auto'], ['baja', 'Baja'], ['media', 'Media'], ['alta', 'Alta']]); }
    { const z = en('sonido'); z.barra('Volumen', '', 'volumen', 0, 1, .05, (v) => `${Math.round(v * 100)} %`); const b = nodo('button'); b.type = 'button'; let seguro = false; const t = () => { const q = J.crono.mejor; b.disabled = !q; b.textContent = !q ? 'Aún no hay tiempo' : seguro ? '¿Seguro? Pulsa otra vez' : `Borrar ${mmss(q.t)}`; }; b.addEventListener('click', () => { if (seguro) J.crono.borra(); seguro = !seguro && !!J.crono.mejor; t(); }); b.addEventListener('blur', () => { seguro = false; t(); }); this.refresca.push(t); z.fila('Mejor vuelta', 'Cada moto tiene la suya en cada circuito. Se guarda en este navegador, con su fantasma.', b); }
    { const z = en('controles', 'b'); z.eleg('Respuesta del stick', 'Suave da más precisión con poca inclinación.', 'curva', [[1, 'Directa'], [1.3, 'Normal'], [1.9, 'Suave']]); z.barra('Zona muerta', '', 'zona', 0, .3, .01, (v) => `${Math.round(v * 100)} % del recorrido. Súbela si la moto se va sola.`); z.eleg('Vibración', '', 'vibra', SN); en('controles', 't').eleg('Pedales', 'El otro lado de la pantalla inclina.', 'pedales', [['der', 'A la derecha'], ['izq', 'A la izquierda']]); }
    this.taller = new Taller(J); this.mandos = new Mandos(J, $('#a-controles')); this.disp = radios($('#c-disp'), [['k', 'Teclado'], ['b', 'Mando'], ['t', 'Pantalla táctil']], () => this.mandos.d, (d) => this.mandos.elige(d)); this.pestana('conduccion');

    // --- botones
    $('#salir-pista').addEventListener('click', () => J.sale()); $('#ver-demo').addEventListener('click', () => J.demo());
    for (const b of document.querySelectorAll('[data-abre]')) b.addEventListener('click', () => this.abre(b.dataset.abre, b.dataset.ficha)); for (const b of document.querySelectorAll('.cierra')) b.addEventListener('click', () => b.closest('dialog').close());
    $('#seguir').addEventListener('click', () => J.sigue()); $('#p-recolocar').addEventListener('click', () => { J.sigue(); J.recoloca(); }); $('#p-box').addEventListener('click', () => J.alBox()); $('#p-lanzada').addEventListener('click', () => { J.sigue(); J.lanzada(); }); $('#p-menu').addEventListener('click', () => { $('#pausa').close(); J.alMenu(); });
    const pc = $('#p-completa'); if (!document.fullscreenEnabled) pc.hidden = true; pc.addEventListener('click', async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else { await document.documentElement.requestFullscreen(); await screen.orientation?.lock?.('landscape').catch(() => { }); } } catch { pc.hidden = true; } });
    $('#pausa').addEventListener('cancel', (e) => { e.preventDefault(); J.sigue(); }); $('#ajustes').addEventListener('close', () => J.entrada.cancela()); this.pinta();
  }
  pinta() { this.refresca.forEach(f => f()); }
  /** Texto y dibujo del circuito que está puesto. */
  plano() {
    const c = this.J.c, q = this.J.lugar; if (this.c === c) return; this.c = c; const iz = c.curvas.filter(q => q.lado > 0).length; $('#f-circ').innerHTML = `${(c.L / 1000).toFixed(3).replace('.', ',')} km, ${c.curvas.length} curvas: ${c.curvas.length - iz} a la derecha y ${iz} a la izquierda.${q.mod ? ` <span>Bordes, muros y boxes medidos en el mod de ${q.mod.de} para ${q.mod.para}.</span>` : ''}`; $('#atribucion').textContent = c.datos.atribucion;
    const { x, y, n } = c, x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y), e = Math.min(188 / (x1 - x0), 138 / (y1 - y0)), ox = (200 - (x1 - x0) * e) / 2, oy = (150 - (y1 - y0) * e) / 2; let d = ''; for (let i = 0; i < n; i += 6) d += `${i ? 'L' : 'M'}${(ox + (x[i] - x0) * e).toFixed(1)} ${(150 - oy - (y[i] - y0) * e).toFixed(1)}`; const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d + 'Z'); $('#trazado').replaceChildren(p);
  }
  pestana(k) { if (!FICHAS.some(f => f[0] === k)) return; this.ficha_ = k; for (const [q] of FICHAS) { const b = $('#f-' + q), si = q === k; b.setAttribute('aria-selected', si); b.tabIndex = si ? 0 : -1; $('#a-' + q).hidden = !si; } $('#a-cuerpo').scrollTop = 0; if (k === 'controles') { const e = this.J.entrada; this.mandos.elige(e.modo === 'mando' ? 'b' : e.modo === 'tactil' || matchMedia('(pointer: coarse)').matches ? 't' : 'k'); this.disp(); } this.pinta(); }
  /** Pestaña siguiente o anterior (LB y RB en el mando). */
  ficha(d) { const e = Menu.encima()?.id; if (e === 'reglaje') this.taller.ficha(d); if (e !== 'ajustes') return; const i = FICHAS.findIndex(f => f[0] === this.ficha_), k = FICHAS[(i + d + FICHAS.length) % FICHAS.length][0]; this.pestana(k); $('#f-' + k).focus(); }
  abre(id, ficha) { if (id === 'reglaje') { this.taller.abre(ficha); return; } if (id === 'pausa') this.box(); this.pinta(); const d = $('#' + id); if (!d.open) d.showModal(); if (ficha) { this.pestana(ficha); $('#f-' + ficha).focus({ preventScroll: true }); } d.scrollTop = 0; }
  vivo() { if (this.ficha_ === 'controles' && $('#ajustes').open) this.mandos.vivo(); }
  /** Diálogo que está encima de todo, o null. */
  static encima() { return [...document.querySelectorAll('dialog[open]')].pop() ?? null; }
  /** En la pausa: si aún se está en el box no hay pista a la que volver, y si hay cambios en la puesta a punto, se dice. */
  box() { const J = this.J; $('#p-recolocar').hidden = !!J.salida; $('#p-box small').hidden = !J.pendiente; }
  /** Expositor de la moto en lugar del menú. */
  vitrina(si) { $('#menu').hidden = si; $('#vitrina').hidden = !si; if (si) { $('#v-piloto').textContent = 'Con piloto'; const e = this.J.entrada, dedo = (() => { try { return matchMedia('(pointer: coarse)').matches; } catch { return false; } })(); $('#v-ayuda').textContent = e.modo === 'mando' ? 'Gírala con el stick derecho y acércate con los gatillos.' : dedo ? 'Arrastra para girarla y pellizca para acercarte.' : 'Arrastra para girarla y usa la rueda para acercarte.'; $('#v-colores [aria-checked=true]')?.focus({ preventScroll: true }); } else $('#ver-moto').focus({ preventScroll: true }); }
  muestra(si) { $('#menu').hidden = !si; if (si) $('#salir-pista').focus({ preventScroll: true }); }
}
