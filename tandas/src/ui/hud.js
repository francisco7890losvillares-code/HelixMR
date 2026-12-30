/** Marcador: cuentavueltas, inclinación, telemetría de ruedas, mapa, tiempos y avisos. */
import { mmss, signo } from '../crono.js';
const $ = (s) => document.querySelector(s), clamp = (x, a, b) => (x < a ? a : x > b ? b : x), G = 180 / Math.PI;
const C = { verde: '#8fdc34', blanco: '#f4f3ec', gris: '#a3aaa0', oscuro: '#2a302a', ambar: '#ffc233', rojo: '#ff4430', azul: '#58aef2' };
const FT = '"Saira Condensed", "Arial Narrow", sans-serif', FC = '"Tandas Cifras", "Saira Condensed", "Arial Narrow", sans-serif';
/** Color de la goma según su temperatura: azul fría, verde en su punto, roja pasada. */
export function colorGoma(T, op) { const P = [[20, [70, 130, 230]], [op - 34, [80, 175, 235]], [op - 17, [110, 205, 120]], [op, [140, 220, 52]], [op + 12, [255, 194, 51]], [op + 28, [255, 68, 48]]]; let i = 0; while (i < P.length - 2 && T > P[i + 1][0]) i++; const f = clamp((T - P[i][0]) / (P[i + 1][0] - P[i][0]), 0, 1); return `rgb(${P[i][1].map((v, k) => Math.round(v + f * (P[i + 1][1][k] - v))).join(',')})`; }

export class Hud {
  constructor(circuito, ficha) {
    this.c = circuito; this.f = ficha; this.k = 0; this.mini = innerWidth < 900 || innerHeight < 460;   // en pantallas pequeñas, sin rótulos diminutos
    this.max = [0, 0]; const L = (s, w, h) => { const e = $(s), d = Math.min(2, Math.max(1, devicePixelRatio || 1)) * (innerWidth < 900 ? .8 : 1); e.width = Math.round(w * d); e.height = Math.round(h * d); const g = e.getContext('2d'); g.scale(d, d); return g; };
    this.cu = L('#cuadrante', 372, 158); this.te = L('#telemetria', 372, 178); this.inc = L('#inclinometro', 250, 92); this.ma = L('#mapa', 200, 150);
    // plano de la pista, girado y ajustado al recuadro
    const { x, y, n } = circuito, x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y), e = Math.min(176 / (x1 - x0), 126 / (y1 - y0)), ox = (200 - (x1 - x0) * e) / 2, oy = (150 - (y1 - y0) * e) / 2; this.X = (p) => ox + (p - x0) * e; this.Y = (p) => 150 - oy - (p - y0) * e; this.via = new Path2D(); for (let i = 0; i < n; i += 4) this.via[i ? 'lineTo' : 'moveTo'](this.X(x[i]), this.Y(y[i])); this.via.closePath();
    this.t = { actual: $('#t-actual'), mejor: $('#t-mejor'), ultima: $('#t-ultima'), dif: $('#t-dif'), vuelta: $('#t-vuelta'), sect: [...document.querySelectorAll('#t-sectores i')], curva: $('#prox-curva') }; this.aviso_ = $('#aviso'); this.txt = {};
  }
  pon(k, v) { if (this.txt[k] !== v) { this.txt[k] = v; this.t[k].textContent = v; } }
  reinicia() { this.max = [0, 0]; this.sectores([]); }
  sectores(L) { this.t.sect.forEach((e, i) => { e.className = L[i] === undefined ? '' : L[i] === null ? 'hecho' : L[i] <= 0 ? 'mejor' : 'peor'; }); }

  /** Mensaje grande arriba al centro. tipo: '', 'bien', 'mal'. */
  aviso(t, tipo = '', ms = 2600) { const e = this.aviso_; e.textContent = t; e.className = 'on ' + tipo; clearTimeout(this._av); this._av = setTimeout(() => { e.className = ''; }, ms); }

  actualiza(m, cr, s, op, fant) {
    this.k++; if (this.k & 1) { this.cuadrante(m); this.inclina(m); } else { if (op.telemetria) this.tele(m); this.mapa(m, fant); this.tiempos(cr, s, m); }
  }

  tiempos(cr, s, m) {
    this.pon('actual', cr.corriendo ? mmss(cr.t) : cr.vuelta ? mmss(0) : 'Salida'); this.pon('vuelta', cr.corriendo ? `Vuelta ${cr.vuelta}${cr.valida ? '' : ' (anulada)'}` : 'Vuelta de salida'); this.pon('mejor', cr.mejor ? mmss(cr.mejor.t) : 'sin tiempo'); this.pon('ultima', cr.ultima ? mmss(cr.ultima.t) : 'sin tiempo'); const d = cr.dif; this.pon('dif', d === null ? '' : signo(d)); this.t.dif.className = d === null ? '' : d <= 0 ? 'mejor' : 'peor';
    const c = this.c; let q = null, md = 1e9; for (const t of c.curvas) { const e = (t.vertice - s + c.L) % c.L; if (e < md) { md = e; q = t; } } if (q) { this.pon('curva', `Curva ${q.num} a la ${q.lado > 0 ? 'izquierda' : 'derecha'}, ${Math.round(md / 10) * 10} m`); }
  }

  cuadrante(m) {
    const g = this.cu, W = 372, H = 158, M = this.f.motor, max = 16500; g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(10,12,11,.66)'; g.beginPath(); g.moveTo(26, 0); g.lineTo(W, 0); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
    const n = 54, x0 = 30, L = W - 46, fr = clamp(m.rpm / max, 0, 1); for (let i = 0; i < n; i++) { const k = i / n, on = k < fr, r = k * max, h = 12 + 20 * Math.min(1, k / .6), x = x0 + k * L; g.fillStyle = r >= M.zonaRoja ? (on ? C.rojo : '#5a211b') : on ? (r > 12000 ? C.ambar : C.blanco) : C.oscuro; g.beginPath(); g.moveTo(x + h * .18, 44 - h); g.lineTo(x + h * .18 + L / n - 1.8, 44 - h); g.lineTo(x + L / n - 1.8, 44); g.lineTo(x, 44); g.fill(); }
    g.fillStyle = C.gris; g.font = `600 13px ${FC}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; if (!this.mini) for (let k = 0; k <= 16; k += 2) g.fillText(k, x0 + k * 1000 / max * L, 59);
    const cambia = m.rpm > M.subir - 300; g.fillStyle = cambia ? C.ambar : 'rgba(244,243,236,.10)'; g.fillRect(24, 72, 66, 74); g.fillStyle = cambia ? '#111' : C.blanco; g.font = `800 70px ${FC}`; const par = m.vel < .5 && m.gasEf < .05 && !m.acoplado; g.fillText(par ? 'N' : m.marcha, 57, 134);
    g.fillStyle = C.blanco; g.textAlign = 'right'; g.font = `800 86px ${FC}`; g.fillText(Math.round(Math.abs(m.vel) * 3.6), 244, 141); g.textAlign = 'left'; g.fillStyle = C.gris; g.font = `500 ${this.mini ? 23 : 17}px ${FT}`; g.fillText('km/h', 251, 141);
    const b = (x, v, col, t) => { g.fillStyle = C.oscuro; g.fillRect(x, 72, 15, 58); g.fillStyle = col; const h = 58 * clamp(v, 0, 1); g.fillRect(x, 130 - h, 15, h); if (this.mini) return; g.fillStyle = C.gris; g.font = `500 13px ${FT}`; g.textAlign = 'center'; g.fillText(t, x + 7.5, 146); }; b(304, m.frenoDelEf, C.rojo, 'freno'); b(338, m.gasEf, C.verde, 'gas');
    const pie = !m.caida, tc = pie && m.corteTC > .06, cab = pie && m.corteCab > .08, ab = pie && Math.min(m.del.abs, m.tras.abs) < .9 && m.frenoDelEf + m.frenoTrasEf > .05; g.textAlign = 'left'; const A = [['TC', tc], ['ABS', ab], ['AC', cab]]; if (this.mini) { const q = A.find(e => e[1]); if (q) { g.fillStyle = C.ambar; g.font = `700 25px ${FT}`; g.fillText(q[0], 252, 96); } return; }
    g.font = `700 14px ${FT}`; A.forEach(([t, on], i) => { g.fillStyle = on ? C.ambar : 'rgba(163,170,160,.35)'; g.fillText(t, 252, 82 + i * 16); });
  }

  inclina(m) {
    const g = this.inc, W = 250, H = 92, cx = W / 2, cy = 88, r = 74, l = m.lean * G; g.clearRect(0, 0, W, H); if (m.caida) return; if (l > this.max[1]) this.max[1] = l; if (l < -this.max[0]) this.max[0] = -l; const P = (a, q) => [cx + Math.sin(a / G) * q, cy - Math.cos(a / G) * q];
    g.lineWidth = 9; g.strokeStyle = 'rgba(10,12,11,.60)'; g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2 - 62 / G, -Math.PI / 2 + 62 / G); g.stroke(); g.strokeStyle = Math.abs(l) > 50 ? C.ambar : C.verde; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2 + Math.min(0, l) / G, -Math.PI / 2 + Math.max(0, l) / G); g.stroke();
    g.strokeStyle = 'rgba(244,243,236,.55)'; g.lineWidth = 1.5; for (let a = -60; a <= 60; a += 15) { const p = P(a, r - 9), q = P(a, r - (a % 30 ? 13 : 17)); g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); } g.fillStyle = C.blanco; for (const a of [-this.max[0], this.max[1]]) if (Math.abs(a) > 3) { const p = P(clamp(a, -62, 62), r + 8); g.beginPath(); g.arc(...p, 2.6, 0, 7); g.fill(); }
    const t = Math.round(Math.abs(l)) + '°'; g.font = `800 40px ${FC}`; g.textAlign = 'center'; g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = 'rgba(10,12,11,.55)'; g.strokeText(t, cx + 4, 84); g.fillStyle = C.blanco; g.fillText(t, cx + 4, 84);
  }

  /** Qué hace cada rueda: círculo de agarre, temperatura en tres franjas, carga y recorrido de suspensión. */
  tele(m) {
    const g = this.te, W = 372, H = 178; g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(10,12,11,.66)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W - 26, 0); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill(); const N = this.f.neumaticos, S = this.f.susp;
    [[m.del, N.del, m.zf, S.del.recorrido, 'Delantera', 14], [m.tras, N.tras, m.zr, S.tras.recorrido, 'Trasera', 188]].forEach(([r, p, z, rec, nom, x]) => {
      const n = r.neu, kg = Math.round(r.Fz / 9.81); g.textAlign = 'left'; g.fillStyle = C.blanco; g.font = `700 16px ${FT}`; g.fillText(nom, x, 22); g.fillStyle = C.gris; g.textAlign = 'right'; g.font = `600 16px ${FC}`; g.fillText(kg, x + 140, 22); g.font = `500 14px ${FT}`; g.textAlign = 'left'; g.fillText('kg', x + 143, 22);
      const cx = x + 40, cy = 72, R = 36, u = Math.min(1.25, n.rho), sF = n.mu * Math.max(80, r.Fz), fx = clamp(n.Fx / sF, -1.2, 1.2), fy = clamp(n.Fy / sF, -1.2, 1.2), col = u > 1.02 ? C.rojo : u > .82 ? C.ambar : C.verde; g.strokeStyle = 'rgba(163,170,160,.45)'; g.lineWidth = 1; for (const q of [.5, 1]) { g.beginPath(); g.arc(cx, cy, R * q, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.stroke(); if (r.Fz > 30) { g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx - fy * R, cy - fx * R); g.stroke(); g.fillStyle = col; g.beginPath(); g.arc(cx - fy * R, cy - fx * R, 5, 0, 7); g.fill(); }
      const bx = x + 90, h = 62, k = clamp(z / rec, 0, 1); g.fillStyle = C.oscuro; g.fillRect(bx, 40, 14, h); g.fillStyle = k > .94 ? C.rojo : C.blanco; g.fillRect(bx, 40, 14, h * k); g.fillStyle = C.gris; g.font = `600 14px ${FC}`; g.fillText(Math.max(0, Math.round(z * 1000)), bx + 20, 54); g.font = `500 13px ${FT}`; g.fillText('mm', bx + 20, 69); g.fillText('de ' + Math.round(rec * 1000), bx + 20, 100);
      for (let i = 0; i < 3; i++) { g.fillStyle = colorGoma(n.T[i], p.tOpt); g.beginPath(); g.roundRect(x + i * 51, 122, 48, 22, i === 0 ? [10, 0, 0, 3] : i === 2 ? [0, 10, 3, 0] : 0); g.fill(); g.fillStyle = '#0c0e0c'; g.font = `800 15px ${FC}`; g.textAlign = 'center'; g.fillText(Math.round(n.T[i]) + '°', x + i * 51 + 24, 138.5); } g.fillStyle = C.gris; g.textAlign = 'left'; g.font = `500 14px ${FT}`; g.fillText(r.Fz < 30 ? 'en el aire' : u > 1.05 ? 'deslizando' : `agarre usado ${Math.round(u * 100)} %`, x, 164);
    });
  }

  mapa(m, fan) {
    const g = this.ma; g.clearRect(0, 0, 200, 150); g.lineJoin = 'round'; g.strokeStyle = 'rgba(10,12,11,.62)'; g.lineWidth = 9; g.stroke(this.via); g.strokeStyle = C.blanco; g.lineWidth = 3.4; g.stroke(this.via); const c = this.c, x = this.X(c.x[0]), y = this.Y(c.y[0]), tx = c.tx[0], ty = -c.ty[0]; g.strokeStyle = C.rojo; g.lineWidth = 3; g.beginPath(); g.moveTo(x - ty * 7, y + tx * 7); g.lineTo(x + ty * 7, y - tx * 7); g.stroke();
    const P = (px, py, col, r) => { g.beginPath(); g.arc(this.X(px), this.Y(py), r, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 2; g.strokeStyle = '#0a0c0b'; g.stroke(); }; if (fan) P(fan[0], fan[1], '#c9d6e2', 5); P(m.p[0], m.p[1], C.verde, 6.5);
  }
}
