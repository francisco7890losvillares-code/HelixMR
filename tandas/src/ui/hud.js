/** Marcador: cuentavueltas, inclinación, electrónica, neumáticos, plano, tiempos y avisos. */
import { mmss, signo } from '../crono.js';
import { AJUSTES, AJUSTE } from '../fisica/electronica.js';
import { corte } from './corte.js';
const $ = (s) => document.querySelector(s), clamp = (x, a, b) => (x < a ? a : x > b ? b : x), G = 180 / Math.PI, TAU = 2 * Math.PI;
const C = { lima: '#8fdc34', papel: '#f4f3ec', gris: '#b9c0b5', ambar: '#ffc233', rojo: '#ff4a35', tinta: '#0c0f0c', via: 'rgba(244,243,236,.17)', vidrio: 'rgba(11,14,12,.64)' };
const FT = '"Saira Condensed", "Arial Narrow", sans-serif', FC = '"Tandas Cifras", "Saira Condensed", "Arial Narrow", sans-serif', TOPE = 17000, A0 = 140 / G, AB = 260 / G;
/** Lo que hay que hacer para no irse al suelo, según lo que se esté pidiendo de más. */
const SALVATE = { freno: '¡Suelta el freno!', gas: '¡Cierra gas!', tierra: '¡Endereza la moto!', carenado: '¡Endereza la moto!' };
const nodo = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
/** Color de la goma según su temperatura: azul fría, verde en su punto, roja pasada. */
export function colorGoma(T, op) { const P = [[20, [84, 140, 235]], [op - 34, [92, 180, 238]], [op - 17, [120, 208, 128]], [op, [143, 220, 52]], [op + 12, [255, 194, 51]], [op + 28, [255, 74, 53]]]; let i = 0; while (i < P.length - 2 && T > P[i + 1][0]) i++; const f = clamp((T - P[i][0]) / (P[i + 1][0] - P[i][0]), 0, 1); return `rgb(${P[i][1].map((v, k) => Math.round(v + f * (P[i + 1][1][k] - v))).join(',')})`; }

/** Lienzo con unidades propias: se redibuja nítido a cualquier tamaño y guarda aparte lo que no cambia. */
class Lamina {
  constructor(sel, w, h) { this.e = $(sel); this.g = this.e.getContext('2d'); this.w = w; this.h = h; this.k = 0; }
  mide(k) { if (Math.abs(k - this.k) < .01) return; this.k = k; this.e.width = Math.round(this.w * k); this.e.height = Math.round(this.h * k); this.fijo = null; }
  limpia(fondo) {
    const g = this.g, { width: W, height: H } = this.e; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    if (fondo) { if (!this.fijo) { const f = this.fijo = document.createElement('canvas'); f.width = W; f.height = H; const q = f.getContext('2d'); q.scale(this.k, this.k); fondo(q); } g.drawImage(this.fijo, 0, 0); } g.setTransform(this.k, 0, 0, this.k, 0, 0); return g;
  }
}
/** Hoja oscura con las esquinas cortadas en diagonal, como el resto del juego. */
const hoja = (g, x, y, w, h, c) => { g.beginPath(); g.moveTo(x + c, y); g.lineTo(x + w, y); g.lineTo(x + w - c, y + h); g.lineTo(x, y + h); g.closePath(); };

export class Hud {
  constructor(circuito) {
    this.n = 0; this.boxes = 0; this.perfil = [{}, {}]; this.max = [0, 0]; this.txt = {}; this.pico = [0, 0]; this.dial = new Lamina('#cuadrante', 264, 264); this.inc = new Lamina('#inclinometro', 172, 132); this.gom = new Lamina('#telemetria', 300, 138); this.pla = new Lamina('#mapa', 196, 146);
    this.circuito(circuito);
    this.t = { actual: $('#t-actual'), mejor: $('#t-mejor'), ultima: $('#t-ultima'), vuelta: $('#t-vuelta'), dif: $('#t-dif'), curva: $('#c-num'), dist: $('#c-dist') }; this.sect = [...document.querySelectorAll('#t-sectores i')]; this.aviso_ = $('#aviso'); this.apuro_ = { e: $('#apuro'), t: $('#apuro b'), v: $('#apuro i') };
    // electrónica: una línea por ajuste, con tantas marcas como niveles
    const caja = $('#elec'); this.el = {}; caja.replaceChildren(...AJUSTES.map(a => { const li = nodo('li'), p = nodo('span', 'niv'), num = nodo('em', 'num'), m = Array.from({ length: a.max }, () => nodo('i')); p.append(...m); li.append(nodo('b', '', a.sigla), p, num); this.el[a.id] = { li, m, num, v: -1, luz: false }; return li; }));
    this.dice = $('#e-dice'); this.tac = { sigla: $('#t-ajuste b'), num: $('#t-ajuste em') };
  }

  /** Plano del circuito y sus curvas. */
  circuito(circuito) {
    this.c = circuito; this.pla.fijo = null; this.cv = undefined; this.txt = {};
    const { x, y, n } = circuito, x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y), e = Math.min(168 / (x1 - x0), 118 / (y1 - y0)), ox = (196 - (x1 - x0) * e) / 2, oy = (146 - (y1 - y0) * e) / 2; this.X = (p) => ox + (p - x0) * e; this.Y = (p) => 146 - oy - (p - y0) * e; this.via = new Path2D(); for (let i = 0; i < n; i += 4) this.via[i ? 'lineTo' : 'moveTo'](this.X(x[i]), this.Y(y[i])); this.via.closePath();
  }
  /** Cuentavueltas, neumáticos y recorridos de la moto elegida. */
  moto(ficha) { this.f = ficha; this.dial.fijo = null; this._cono = undefined; this.pico = [0, 0]; }

  /** Tamaño: el marcador se escala con la ventana y con lo que elija el jugador. */
  mide(op, tac) {
    const e = this.e = clamp(Math.min(innerWidth / 1440, innerHeight / 810), tac ? .60 : .66, 1.5) * clamp(op.escalaHud, .8, 1.3), d = Math.min(2.5, Math.max(1, devicePixelRatio || 1)); $('#hud').style.setProperty('--e', e.toFixed(3)); this.k = e; for (const q of [this.dial, this.inc, this.gom, this.pla]) q.mide(e * d);
  }
  /** Cuerpo de letra que nunca baja de lo legible. */
  px(n, min = 12.5) { return Math.max(n, min / this.k).toFixed(1); }

  pon(k, v) { if (this.txt[k] !== v) { this.txt[k] = v; this.t[k].textContent = v; } }
  clase(e, c) { if (e._c !== c) { e._c = c; e.className = c; } }
  reinicia() { this.max = [0, 0]; this.sectores([]); }
  sectores(L) { this.sect.forEach((e, i) => this.clase(e, L[i] === undefined ? '' : L[i] === null ? 'hecho' : L[i] <= 0 ? 'mejor' : 'peor')); }

  /** Mensaje grande arriba al centro. tipo: '', 'bien', 'mal'. */
  aviso(t, tipo = '', ms = 2600) { const e = this.aviso_; e.textContent = t; e.className = 'on ' + tipo; clearTimeout(this._av); this._av = setTimeout(() => { e.className = tipo; }, ms); }

  /** A punto de caerse: lo que hay que hacer y, en la barra, el margen que queda (1 = todo). Con de = null se quita. */
  apura(de, queda) { const q = this.apuro_; this.clase(q.e, de ? (queda < .4 ? 'on mal' : 'on') : ''); if (!de) return; if (q.t.textContent !== SALVATE[de]) q.t.textContent = SALVATE[de]; q.v.style.transform = `scaleX(${clamp(queda, 0, 1).toFixed(3)})`; }

  /** Niveles de la electrónica. como: undefined (sólo refresca), 'elige', 'cambia' o 'tope' (ya no hay más). */
  electronica(ay, sel, como) {
    for (const a of AJUSTES) { const r = this.el[a.id], v = ay[a.id]; if (r.v !== v) { r.v = v; r.num.textContent = v; r.m.forEach((q, i) => { q.className = i < v ? 'on' : ''; }); } r.li.classList.toggle('sel', a.id === sel); }
    const a = AJUSTE[sel], v = ay[sel]; this.tac.sigla.textContent = a.sigla; this.tac.num.textContent = v; if (!como) return;
    this.dice.replaceChildren(nodo('b', '', `${a.nombre} ${v}`), nodo('span', '', a.dice[v])); this.usa = performance.now() + 2600; const h = $('#hud'); h.classList.add('usa'); clearTimeout(this._us); this._us = setTimeout(() => h.classList.remove('usa'), 2600);
    const li = this.el[sel].li; li.classList.remove('salta', 'tope'); void li.offsetWidth; if (como !== 'elige') li.classList.add(como === 'tope' ? 'tope' : 'salta');
  }
  luz(id, si) { const r = this.el[id]; if (r.luz !== si) { r.luz = si; r.li.classList.toggle('act', si); } }

  actualiza(m, cr, s, op, fant) {
    this.n++; const pie = !m.caida; this.tcOn = pie && m.corteTC > .06; this.cabOn = pie && m.corteCab > .08; this.absOn = pie && Math.min(m.del.abs, m.tras.abs) < .9 && m.frenoDelEf + m.frenoTrasEf > .05; this.luz('tc', this.tcOn); this.luz('abs', this.absOn); this.luz('cab', this.cabOn);
    if (this.n & 1) { this.cuadrante(m); this.inclina(m); } else { if (op.telemetria) this.gomas(m); this.mapa(m, fant); this.tiempos(cr, s, m); }
  }

  tiempos(cr, s) {
    this.pon('actual', cr.corriendo ? mmss(cr.t) : cr.vuelta ? mmss(0) : this.boxes === 1 ? 'Boxes' : 'Salida'); this.pon('vuelta', this.boxes === 1 ? 'Límite 60 km/h' : cr.corriendo ? `Vuelta ${cr.vuelta}${cr.valida ? '' : ', anulada'}` : 'Vuelta de salida'); this.pon('mejor', cr.mejor ? mmss(cr.mejor.t) : 'sin tiempo'); this.pon('ultima', cr.ultima ? mmss(cr.ultima.t) : 'sin tiempo');
    const d = cr.dif, D = $('#delta'); if (D.hidden !== (d === null)) D.hidden = d === null; if (d !== null) { this.pon('dif', signo(d)); this.clase(this.t.dif, 'num ' + (d <= 0 ? 'mejor' : 'peor')); const v = clamp(d / 1.5, -1, 1); if (Math.abs(v - (this.vD ?? 9)) > .004) { this.vD = v; const b = $('#d-barra i'); b.style.transform = `scaleX(${v.toFixed(3)})`; b.style.background = v <= 0 ? C.lima : C.rojo; } }
    const c = this.c; let q = null, md = 1e9; for (const t of c.curvas) { const e = (t.vertice - s + c.L) % c.L; if (e < md) { md = e; q = t; } }
    if (q) { if (this.cv !== q) { this.cv = q; this.pon('curva', `Curva ${q.num}`); $('#c-flecha path').setAttribute('d', flecha(q.lado, Math.min(165, q.giro))); } this.pon('dist', `${Math.round(md / 10) * 10} m`); }
  }

  // ------------------------------------------------------------------ cuentavueltas
  _fondoDial(g) {
    const c = 132, M = this.f.motor, A = (r) => A0 + AB * r / TOPE, q = g.createRadialGradient(c, c, 20, c, c, 131); q.addColorStop(0, 'rgba(11,14,12,.84)'); q.addColorStop(.82, 'rgba(11,14,12,.74)'); q.addColorStop(1, 'rgba(11,14,12,.58)'); g.fillStyle = q; g.beginPath(); g.arc(c, c, 131, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(244,243,236,.13)'; g.lineWidth = 1.2; g.beginPath(); g.arc(c, c, 130.2, 0, TAU); g.stroke(); g.lineWidth = 15; g.strokeStyle = C.via; g.beginPath(); g.arc(c, c, 116, A0, A(M.zonaRoja)); g.stroke(); g.strokeStyle = 'rgba(255,74,53,.42)'; g.beginPath(); g.arc(c, c, 116, A(M.zonaRoja) + .012, A0 + AB); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; for (let r = 0; r <= TOPE; r += 1000) { const a = A(r), s = Math.sin(a), k = Math.cos(a), g2 = r % 2000 === 0; g.strokeStyle = r >= M.zonaRoja ? C.rojo : 'rgba(244,243,236,.62)'; g.lineWidth = g2 ? 2 : 1.1; g.beginPath(); g.moveTo(c + k * 105.5, c + s * 105.5); g.lineTo(c + k * (g2 ? 98.5 : 101), c + s * (g2 ? 98.5 : 101)); g.stroke(); if (g2 && this.k > .74) { g.fillStyle = r >= M.zonaRoja ? '#ff8a78' : C.gris; g.font = `600 14px ${FC}`; g.fillText(r / 1000, c + k * 87, c + s * 87 + .5); } }
    g.lineWidth = 9; g.strokeStyle = C.via; for (const [a, b] of [[93, 135], [45, 87]]) { g.beginPath(); g.arc(c, c, 119, a / G, b / G); g.stroke(); }
  }

  cuadrante(m) {
    const g = this.dial.limpia((f) => this._fondoDial(f)), c = 132, M = this.f.motor, A = (r) => A0 + AB * clamp(r / TOPE, 0, 1), pasa = m.rpm > M.subir - 350 && m.marcha < 6 && !m.caida, par = m.vel < .5 && m.gasEf < .05 && !m.acoplado, late = (this.n >> 2) & 1;
    // el arco va cambiando de color hacia la zona roja
    let col = C.papel; if (g.createConicGradient) { col = this._cono ??= (() => { const q = g.createConicGradient(A0, c, c), f = AB / TAU; q.addColorStop(0, '#dfe3d8'); q.addColorStop(f * .56, C.papel); q.addColorStop(f * .74, C.ambar); q.addColorStop(f * M.zonaRoja / TOPE, '#ff7a2f'); q.addColorStop(f, C.rojo); return q; })(); }
    const a = A(m.rpm); if (pasa && late) col = C.rojo; g.strokeStyle = col; g.lineWidth = 15; g.setLineDash([13.68, 1.8]); g.beginPath(); g.arc(c, c, 116, A0, a); g.stroke(); g.setLineDash([]); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.moveTo(c + Math.cos(a) * 103, c + Math.sin(a) * 103); g.lineTo(c + Math.cos(a) * 126, c + Math.sin(a) * 126); g.stroke();
    // freno y gas cierran el círculo por abajo
    g.lineWidth = 9; for (const [v, col2, s] of [[m.frenoDelEf, C.rojo, 1], [m.gasEf, C.lima, -1]]) if (v > .015) { g.strokeStyle = col2; const p = (90 + s * 3) / G, q = p + s * 42 * clamp(v, 0, 1) / G; g.beginPath(); g.arc(c, c, 119, Math.min(p, q), Math.max(p, q)); g.stroke(); }
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#ffffff'; g.font = `800 84px ${FC}`; g.fillText(Math.round(Math.abs(m.vel) * 3.6), c, 141); g.fillStyle = this.boxes === 1 ? C.ambar : C.gris; g.font = `${this.boxes === 1 ? 700 : 500} ${this.px(16)}px ${FT}`; g.fillText(this.boxes === 1 ? 'límite 60' : 'km/h', c, 160);
    // marcha
    const y = 171; g.fillStyle = pasa ? (late ? C.rojo : C.ambar) : 'rgba(244,243,236,.12)'; g.beginPath(); g.moveTo(c - 33, y); g.lineTo(c + 33, y); g.lineTo(c + 25, y + 56); g.lineTo(c - 25, y + 56); g.closePath(); g.fill(); g.fillStyle = pasa ? C.tinta : par ? C.lima : C.papel; g.font = `800 58px ${par ? FT : FC}`; g.fillText(par ? 'N' : m.marcha, c, y + 48.5);
    // testigos de lo que está cortando
    g.font = `800 ${this.px(17, 14)}px ${FT}`; g.fillStyle = C.ambar; if (this.absOn && (late || m.frenoDelEf > .9)) g.fillText('ABS', c - 57, 199); if (this.tcOn) g.fillText('TC', c + 57, 199); else if (this.cabOn) g.fillText('AC', c + 57, 199);
  }

  // ------------------------------------------------------------------ inclinación
  _fondoInc(g) {
    const cx = 86, cy = 101; g.fillStyle = C.vidrio; hoja(g, 0, 0, 172, 132, 0); g.fill(); g.strokeStyle = C.via; g.lineWidth = 7; g.beginPath(); g.arc(cx, cy, 84, -Math.PI / 2 - 62 / G, -Math.PI / 2 + 62 / G); g.stroke();
    for (let a = -60; a <= 60; a += 15) { const s = Math.sin(a / G), k = -Math.cos(a / G), l = a % 30 ? 5 : 9; g.strokeStyle = 'rgba(244,243,236,.55)'; g.lineWidth = a ? 1.2 : 2; g.beginPath(); g.moveTo(cx + s * 78, cy + k * 78); g.lineTo(cx + s * (78 - l), cy + k * (78 - l)); g.stroke(); } g.strokeStyle = 'rgba(244,243,236,.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(22, cy + 1); g.lineTo(150, cy + 1); g.stroke();
  }
  inclina(m) {
    const g = this.inc.limpia((f) => this._fondoInc(f)), cx = 86, cy = 101, l = m.lean * G, M = this.max, ab = Math.abs(l), T = Math.min(61, m.topeLean * G); if (!m.caida) { if (l > M[1]) M[1] = l; if (l < -M[0]) M[0] = -l; } const col = m.caida || m.apuro.nivel > .12 ? C.rojo : ab > T - 6 || (m.red < .72 && ab > 20) ? C.ambar : C.lima, v = clamp(l, -62, 62);
    g.strokeStyle = 'rgba(255,74,53,.34)'; g.lineWidth = 7; for (const s of [-1, 1]) { g.beginPath(); g.arc(cx, cy, 84, -Math.PI / 2 + Math.min(s * T, s * 62) / G, -Math.PI / 2 + Math.max(s * T, s * 62) / G); g.stroke(); }   // hasta aquí deja tumbar la moto
    if (ab > .6) { g.strokeStyle = col; g.lineWidth = 7; g.beginPath(); g.arc(cx, cy, 84, -Math.PI / 2 + Math.min(0, v) / G, -Math.PI / 2 + Math.max(0, v) / G); g.stroke(); }
    g.fillStyle = C.papel; for (const a of [-M[0], M[1]]) if (Math.abs(a) > 4) { const q = clamp(a, -62, 62) / G; g.save(); g.translate(cx + Math.sin(q) * 84, cy - Math.cos(q) * 84); g.rotate(q); g.fillRect(-1.3, -5.5, 2.6, 11); g.restore(); }
    // la moto y quien la lleva, vistos desde atrás
    g.save(); g.translate(cx, cy); g.rotate(clamp(m.lean, -1.5, 1.5)); g.lineCap = g.lineJoin = 'round'; g.fillStyle = '#d9ddd2'; g.beginPath(); g.roundRect(-5.6, -35, 11.2, 35, 5.4); g.fill(); g.strokeStyle = 'rgba(12,15,12,.55)'; g.lineWidth = 1.1; g.beginPath(); for (const q of [-7, -15, -23]) { g.moveTo(-3.4, q); g.lineTo(0, q - 3); g.lineTo(3.4, q); } g.stroke();
    g.fillStyle = col; g.beginPath(); g.moveTo(-10, -45); g.lineTo(-4, -49); g.lineTo(4, -49); g.lineTo(10, -45); g.lineTo(4.5, -34); g.lineTo(-4.5, -34); g.fill(); g.fillStyle = '#ff4a35'; g.fillRect(-4.5, -43.5, 9, 2.6);
    g.translate(-m.cuerpo[1] * 58, -47); g.rotate(clamp(-m.cuerpo[1] * 2, -.22, .22)); g.translate(0, 47); g.strokeStyle = C.papel; g.lineWidth = 6.2; const sg = m.lean >= 0 ? 1 : -1, ab2 = clamp(ab / 45, 0, 1); for (const s of [-1, 1]) { const f = s === sg ? ab2 : 0; g.beginPath(); g.moveTo(s * 7, -51); g.lineTo(s * (13.5 + 8 * f), -44 + 4 * f); g.lineTo(s * (9 + f), -28); g.stroke(); g.lineWidth = 4.8; g.beginPath(); g.moveTo(s * 11, -66); g.lineTo(s * (18.5 + 3 * f), -57 + 3 * f); g.lineTo(s * 14, -51); g.stroke(); g.lineWidth = 6.2; }
    g.fillStyle = C.papel; g.beginPath(); g.moveTo(-11, -49); g.quadraticCurveTo(0, -44, 11, -49); g.lineTo(13.5, -65); g.quadraticCurveTo(0, -75, -13.5, -65); g.closePath(); g.fill(); g.fillStyle = C.tinta; g.beginPath(); g.arc(0, -75, 9, 0, TAU); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(0, -75, 7.4, 0, TAU); g.fill(); g.restore();
    g.textAlign = 'center'; g.fillStyle = C.papel; g.font = `800 30px ${FC}`; const t = Math.round(ab); g.fillText(t, cx, 128); g.font = `700 17px ${FT}`; g.textAlign = 'left'; g.fillText('°', cx + (t > 9 ? 13.5 : 7), 119); if (this.k > .74) { g.fillStyle = C.gris; g.font = `600 15px ${FC}`; g.textAlign = 'left'; g.fillText(Math.round(M[0]), 10, 124); g.textAlign = 'right'; g.fillText(Math.round(M[1]), 162, 124); }
  }

  // ------------------------------------------------------------------ neumáticos y suspensión
  _fondoGomas(g) {
    g.fillStyle = C.vidrio; g.beginPath(); g.moveTo(0, 0); g.lineTo(278, 0); g.lineTo(300, 138); g.lineTo(0, 138); g.closePath(); g.fill();
    for (const [x, t] of [[14, 'Delantero'], [154, 'Trasero']]) { g.fillStyle = C.papel; g.font = `700 ${this.px(16)}px ${FT}`; g.textBaseline = 'alphabetic'; g.fillText(t, x, 20); g.fillStyle = C.via; g.fillRect(x + 103, 29, 11, 62); g.fillRect(x, 101, 114, 7); }
  }
  /** Corte del neumático con la forma que le da la presión, en tres franjas con su temperatura; lo que pisa, la presión, el recorrido de suspensión y el agarre usado. */
  gomas(m) {
    const g = this.gom.limpia((f) => this._fondoGomas(f)), N = this.f.neumaticos, S = this.f.susp;
    [[m.del, N.del, m.zf, S.del.recorrido, 14, 43], [m.tras, N.tras, m.zr, S.tras.recorrido, 154, 48]].forEach(([r, p, z, rec, x, W], i) => {
      const n = r.neu, u = r.Fz < 30 ? 0 : n.rho, q = this.perfil[i], fo = Math.round(clamp(n.forma, -1, 1) * 25) / 25, cx = x + 48; if (q.fo !== fo || q.W !== W) { const k = corte(W, fo); Object.assign(q, { fo, W, goma: new Path2D(k.goma) }); }
      g.save(); g.translate(cx, 93); g.scale(.95, .93); g.translate(-100, -104); g.save(); g.clip(q.goma); const B = [100 - W * 1.1, 100 - .36 * W, 100 + .36 * W, 100 + W * 1.1]; for (let k = 0; k < 3; k++) { g.fillStyle = colorGoma(n.T[k], p.tOpt); g.fillRect(B[k] + (k ? 1 : 0), 28, B[k + 1] - B[k] - (k ? 1 : 0), 78); }
      const s = g.createLinearGradient(0, 28, 0, 104); s.addColorStop(0, 'rgba(6,8,6,.62)'); s.addColorStop(.30, 'rgba(6,8,6,.10)'); s.addColorStop(1, 'rgba(6,8,6,0)'); g.fillStyle = s; g.fillRect(100 - W * 1.1, 28, W * 2.2, 78); g.restore();
      // lo que pisa, donde toca por la inclinación y tan ancho como deja la presión
      if (r.Fz > 30) { const c = 100 + clamp(m.lean / .95, -1, 1) * W * .80, a = 11 * n.ef.huella; g.save(); g.beginPath(); g.rect(c - a, 40, 2 * a, 68); g.clip(); g.clip(q.goma); g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.stroke(q.goma); g.restore(); } g.restore();
      g.fillStyle = '#0b0e0b'; g.textAlign = 'center'; g.font = `800 ${this.px(17, 11.5)}px ${FC}`; for (let k = 0; k < 3; k++) g.fillText(Math.round(n.T[k]), cx + [-.63, 0, .63][k] * W, 64);
      g.font = `700 ${this.px(15, 11.5)}px ${FC}`; g.fillText(n.bar.toFixed(2).replace('.', ','), cx, 81);
      const k = clamp(z / rec, 0, 1); this.pico[i] = Math.max(k, this.pico[i] - .008); g.fillStyle = k > .94 ? C.rojo : C.papel; g.fillRect(x + 103, 29, 11, 62 * k); g.fillStyle = C.lima; g.fillRect(x + 101, 28 + 62 * this.pico[i], 15, 2.4);
      const f = clamp(u, 0, 1.25) / 1.25; g.fillStyle = u > 1.05 ? C.rojo : u > .82 ? C.ambar : C.lima; g.fillRect(x, 101, 114 * f, 7); g.fillStyle = C.papel; g.fillRect(x + 114 * .8, 99, 1.6, 11);
      g.textAlign = 'left'; g.fillStyle = C.gris; g.font = `500 ${this.px(15)}px ${FT}`; g.fillText(r.Fz < 30 ? 'En el aire' : u > 1.05 ? 'Deslizando' : `Agarre ${Math.round(u * 100)} %`, x, 127); if (this.k > .8) { g.textAlign = 'right'; g.fillText(`${Math.max(0, Math.round(r.Fz / 9.81))} kg`, x + 115, 20); }
    });
  }

  // ------------------------------------------------------------------ plano
  _fondoMapa(g) { g.lineJoin = 'round'; g.strokeStyle = 'rgba(11,14,12,.66)'; g.lineWidth = 11; g.stroke(this.via); g.strokeStyle = C.papel; g.lineWidth = 3.6; g.stroke(this.via); const c = this.c; for (const [s, col, l] of [[0, C.rojo, 8], [c.L / 3, '#0c0f0c', 4], [2 * c.L / 3, '#0c0f0c', 4]]) { const i = c.indice(s) | 0, x = this.X(c.x[i]), y = this.Y(c.y[i]), tx = c.tx[i], ty = -c.ty[i]; g.strokeStyle = col; g.lineWidth = s ? 2 : 3.4; g.beginPath(); g.moveTo(x - ty * l, y + tx * l); g.lineTo(x + ty * l, y - tx * l); g.stroke(); } }
  mapa(m, fan) {
    const g = this.pla.limpia((f) => this._fondoMapa(f)), q = this.cv; if (q) { const x = this.X(this.c.x[q.i]), y = this.Y(this.c.y[q.i]); g.fillStyle = C.ambar; g.beginPath(); g.arc(x, y, 3.6, 0, TAU); g.fill(); }
    if (fan) { g.beginPath(); g.arc(this.X(fan[0]), this.Y(fan[1]), 5, 0, TAU); g.fillStyle = '#b8d9f5'; g.fill(); g.lineWidth = 2; g.strokeStyle = C.tinta; g.stroke(); }
    const a = m.vel > 1 ? Math.atan2(m.u[1], m.u[0]) : Math.atan2(m.R[3], m.R[0]); g.save(); g.translate(this.X(m.p[0]), this.Y(m.p[1])); g.rotate(-a); g.beginPath(); g.moveTo(11, 0); g.lineTo(-7, 7); g.lineTo(-3.5, 0); g.lineTo(-7, -7); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = C.tinta; g.lineWidth = 4; g.stroke(); g.fillStyle = C.lima; g.fill(); g.restore();
  }
}

/** Dibujo de la próxima curva: una flecha que gira lo mismo que ella. lado > 0 = izquierda. */
function flecha(lado, grados) {
  const s = lado > 0 ? -1 : 1, r = grados > 110 ? 7 : grados > 65 ? 9.5 : 15, a = grados / G, cx = 20 - s * (grados > 110 ? 7 : 5), y0 = 36, y1 = grados > 110 ? 17 : grados > 65 ? 19 : 24, P = (t) => [cx + s * (r - r * Math.cos(t)), y1 - r * Math.sin(t)]; let d = `M${cx} ${y0}L${cx} ${y1}`; for (let i = 1; i <= 10; i++) { const p = P(a * i / 10); d += `L${p[0].toFixed(1)} ${p[1].toFixed(1)}`; }
  const p = P(a), tx = s * Math.sin(a), ty = -Math.cos(a), l = 5, e = [p[0] + tx * l, p[1] + ty * l]; return `${d}L${e[0].toFixed(1)} ${e[1].toFixed(1)}M${(e[0] - tx * 8 - ty * 6.5).toFixed(1)} ${(e[1] - ty * 8 + tx * 6.5).toFixed(1)}L${(e[0] + tx * 2).toFixed(1)} ${(e[1] + ty * 2).toFixed(1)}L${(e[0] - tx * 8 + ty * 6.5).toFixed(1)} ${(e[1] - ty * 8 - tx * 6.5).toFixed(1)}`;
}
