/** Cronómetro: vuelta, sectores, diferencia con la mejor y grabación del fantasma. */
const PASO = 10, HZ = 15;

export class Crono {
  constructor(L, clave) { this.L = L; this.clave = clave; this.cortes = [L / 3, 2 * L / 3]; this.mejor = null; if (clave) try { const g = JSON.parse(localStorage.getItem(clave)); if (g && g.t > 0 && Array.isArray(g.ref) && g.ref.length === Math.ceil(L / PASO) + 1) this.mejor = g; } catch { /* sin memoria local */ } this.reset(); }

  /** Vuelve a la vuelta de salida: el crono arranca al cruzar la meta. */
  reset() { this.t = 0; this.corriendo = false; this.valida = true; this.sector = 0; this.sect = []; this.s = null; this.ref = []; this.fan = []; this.ultima = null; this.vuelta = 0; this.dif = null; this.tf = 0; }
  _empieza(t) { this.t = t; this.corriendo = true; this.valida = true; this.sector = 0; this.sect = []; this.ref = [0]; this.fan = []; this.tf = 0; this.dif = null; this.vuelta++; }

  /** Avanza dt segundos. s = distancia sobre el eje; pose = () => [x, y, z, rumbo, inclinación, cabeceo]. Devuelve un suceso o null. */
  paso(dt, s, v, pose) {
    const a = this.s; this.s = s; if (a === null) return null; let r = null; if (this.corriendo) this.t += dt; const L = this.L;
    if (a > L - 80 && s < 80) { // cruza la meta (se reparte el instante exacto dentro del paso)
      const sobra = Math.min(dt, s / Math.max(3, v));
      if (this.corriendo && this.ref.length > L / PASO * .97) {
        const t = this.t - sobra, sect = [...this.sect, t - this.sect.reduce((x, y) => x + y, 0)], dif = this.mejor ? t - this.mejor.t : null, mejor = this.valida && (!this.mejor || t < this.mejor.t); this.ultima = { t, valida: this.valida, dif, sect };
        if (mejor) { while (this.ref.length < Math.ceil(L / PASO) + 1) this.ref.push(t); this.mejor = { t, sect, ref: this.ref.map(q => Math.round(q * 1000) / 1000), fan: this.fan, hz: HZ }; if (this.clave) try { localStorage.setItem(this.clave, JSON.stringify(this.mejor)); } catch { /* sin memoria local */ } }
        r = { tipo: 'vuelta', ...this.ultima, mejor, primera: dif === null };
      }
      this._empieza(sobra); return r;
    }
    if (a < 80 && s > L - 80) { this.corriendo = false; return null; }     // ha cruzado marcha atrás
    if (!this.corriendo) return null;
    while (this.ref.length * PASO <= s && this.ref.length * PASO < s + 60) this.ref.push(this.t); if (this.mejor) { const k = s / PASO, i = Math.min(this.mejor.ref.length - 2, k | 0); this.dif = this.t - (this.mejor.ref[i] + (k - i) * (this.mejor.ref[i + 1] - this.mejor.ref[i])); }
    if (this.t >= this.tf) { this.tf += 1 / HZ; this.fan.push(pose().map((q, i) => Math.round(q * (i < 3 ? 100 : 1000)) / (i < 3 ? 100 : 1000))); }
    if (this.sector < 2 && s >= this.cortes[this.sector] && s < this.cortes[this.sector] + 60) { const t = this.t - this.sect.reduce((x, y) => x + y, 0), n = this.sector++; this.sect.push(t); r = { tipo: 'sector', n: n + 1, t, dif: this.mejor ? t - this.mejor.sect[n] : null }; }
    return r;
  }

  borra() { this.mejor = null; this.dif = null; try { localStorage.removeItem(this.clave); } catch { /* sin memoria local */ } }
  anula() { if (!this.corriendo || !this.valida) return false; this.valida = false; return true; }
  /** La moto ha vuelto atrás, a s, sin parar el reloj: lo que venga desde ahí se apunta de nuevo. Con vale, la vuelta que se había anulado al salirse cuenta otra vez. */
  atras(s, vale) { this.s = s; if (!this.corriendo) return; this.ref.length = Math.min(this.ref.length, 1 + Math.floor(Math.max(0, s) / PASO)); if (vale) this.valida = true; }

  /** Pose del fantasma (mejor vuelta) en el instante actual, o null. */
  fantasma() {
    const g = this.mejor; if (!g || !this.corriendo || !g.fan?.length) return null; const k = this.t * g.hz, i = k | 0; if (i + 1 >= g.fan.length) return null; const a = g.fan[i], b = g.fan[i + 1], f = k - i;
    return a.map((q, j) => { let d = b[j] - q; if (j === 3) { if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; } return q + d * f; });
  }
}
export const mmss = (t) => { if (t === null || t === undefined) return '-:--.---'; const c = Math.round(t * 1000), m = Math.floor(c / 60000), s = Math.floor(c / 1000) % 60; return `${m}:${String(s).padStart(2, '0')}.${String(c % 1000).padStart(3, '0')}`; };
export const signo = (d) => (d === null ? '' : `${Math.abs(d) < .005 ? '±' : d < 0 ? '−' : '+'}${Math.abs(d).toFixed(2)}`);
