/**
 * Sonido sintetizado, sin grabaciones. El motor son bucles calculados al arrancar (explosión a explosión
 * de un cuatro en línea calado a 180°, con sus reflexiones de escape) a varios regímenes, con gas y en
 * retención; en marcha sólo se mezclan y se ajusta la velocidad de reproducción.
 */
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const REG = [1400, 2500, 4000, 5900, 8100, 10500, 13000, 15400];
/** Voz del escape: retraso de las dos reflexiones (s), resonancias [Hz, Q, dB con gas, dB en retención], saturación, techo de agudos (Hz) y volumen. */
export const VOZ = { ecos: [.00205, .0047], picos: [[310, 1.1, 4, 5], [1250, 1.0, 7, 3], [2900, 1.3, 6, 1]], dureza: [1.15, .7], techo: [7200, 3600], vol: 1 };

/** Filtro bicuadrático aplicado en círculo (dos pasadas) para que el bucle no tenga costura. */
function filtra(x, sr, tipo, f, q, gdB = 0) {
  const w = 2 * Math.PI * f / sr, c = Math.cos(w), a = Math.sin(w) / (2 * q), A = Math.pow(10, gdB / 40); let b0, b1, b2, a0, a1, a2;
  if (tipo === 'pb') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; } else if (tipo === 'pa') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; } else if (tipo === 'banda') { b0 = a; b1 = 0; b2 = -a; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; } else { b0 = 1 + a * A; b1 = -2 * c; b2 = 1 - a * A; a0 = 1 + a / A; a1 = -2 * c; a2 = 1 - a / A; }
  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0; const n = x.length, y = new Float32Array(n); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let p = 0; p < 2; p++) for (let i = 0; i < n; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y;
}
const azar = (s) => () => (s = (s * 48271) % 2147483647) / 2147483647;

/** Un bucle de motor: devuelve { datos, rpm }. */
export function bucleMotor(sr, rpm, gas, semilla, voz = VOZ) {
  const rnd = azar(semilla), cic = Math.max(8, Math.round(.95 * rpm / 120)), L = Math.round(cic * 120 / rpm * sr), per = L / cic, x = new Float32Array(L), amp = [.00, -.16, .11, -.07], tiros = voz.tiros ?? [0, .256, .496, .752];      // cuándo enciende cada cilindro, en partes del ciclo de dos vueltas
  const sube = Math.max(1.2, .013 * per), baja = (voz.pulso ?? .062) * per + .00022 * sr, N = Math.min(L, Math.ceil(baja * 7)), env = new Float32Array(L);
  for (let c = 0; c < cic; c++) for (let k = 0; k < tiros.length; k++) { const t0 = Math.floor((c + tiros[k] + (rnd() - .5) * (gas ? .004 : .010)) * per + L), a = (1 + amp[k]) * (1 + (rnd() - .5) * (gas ? .17 : .62)) * (gas ? 1 : .5); for (let i = 0; i < N; i++) { const v = a * (1 - Math.exp(-i / sube)) * Math.exp(-i / baja), j = (t0 + i) % L; x[j] += v; env[j] += v; } }
  let m = 0; for (let i = 0; i < L; i++) m += x[i]; m /= L; for (let i = 0; i < L; i++) x[i] -= m;
  // reflexiones en colectores y silencioso
  const [d1, d2] = voz.ecos.map(q => Math.round(q * sr)), g = gas ? 0 : 1; let y = new Float32Array(L); for (let p = 0; p < 3; p++) for (let i = 0; i < L; i++) y[i] = x[i] - .46 * y[(i - d1 + L) % L] + .24 * y[(i - d2 + L) % L];
  // admisión: aire que ruge a golpes
  let r = new Float32Array(L); for (let i = 0; i < L; i++) r[i] = rnd() * 2 - 1; r = filtra(filtra(r, sr, 'banda', 1500, .7), sr, 'pb', 5200, .7); let me = 0; for (let i = 0; i < L; i++) me = Math.max(me, env[i]); for (let i = 0; i < L; i++) y[i] += r[i] * (.25 + env[i] / me) * (gas ? .55 : .20);
  y = filtra(y, sr, 'pa', 70, .7); for (const [f, q, ...dB] of voz.picos) y = filtra(y, sr, 'pico', f, q, dB[g]);
  let e = 0; for (let i = 0; i < L; i++) e += y[i] * y[i]; e = Math.sqrt(e / L); const dr = voz.dureza[g] / e; for (let i = 0; i < L; i++) y[i] = Math.tanh(y[i] * dr); y = filtra(y, sr, 'pb', voz.techo[g], .6);
  e = 0; for (let i = 0; i < L; i++) e += y[i] * y[i]; e = .17 / Math.sqrt(e / L); for (let i = 0; i < L; i++) y[i] *= e; return { datos: y, rpm: 120 * sr * cic / L };
}

export class Sonido {
  constructor() { this.voz = VOZ; this.tanda = 0; this.ctx = null; this.vol = .8; this.mudo = false; this.listo = false; this.t = 0; this.rg = 0; }

  /** Hay que llamarlo desde una pulsación del usuario. */
  arranca() {
    if (this.ctx) { this.ctx.resume?.().catch(() => { }); return; } try { const C = window.AudioContext ?? window.webkitAudioContext; if (!C) return; const x = this.ctx = new C({ latencyHint: 'interactive' }); x.resume?.().catch(() => { });
      this.sal = x.createGain(); this.sal.gain.value = 0; const comp = x.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .18; this.sal.connect(comp).connect(x.destination);
      const G = (v = 0, a = this.sal) => { const g = x.createGain(); g.gain.value = v; g.connect(a); return g; }, F = (t, f, q, a) => { const b = x.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; b.connect(a); return b; }; this.G = G;
      this.filMotor = F('lowpass', 16000, .5, this.sal); this.motor = G(0, this.filMotor); this.bucles = [];
      // ruido blanco común
      const n = x.sampleRate * 2, b = this.ruido = x.createBuffer(1, n, x.sampleRate), d = b.getChannelData(0), rnd = azar(99); for (let i = 0; i < n; i++) d[i] = rnd() * 2 - 1; const R = (dst, v = 1) => { const s = x.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = v; s.connect(dst); s.start(0, rnd() * 1.5); return s; };
      this.viento = G(); this.fViento = F('bandpass', 400, .5, this.viento); R(this.fViento); this.silbo = G(); this.fSilbo = F('bandpass', 1500, 1.4, this.silbo); R(this.fSilbo, .8);
      this.chirrido = G(); R(F('bandpass', 1050, 5, F('peaking', 1900, 3, this.chirrido)), .9); this.tierra = G(); R(F('lowpass', 520, .8, this.tierra), .7); this.rasca = G(); R(F('bandpass', 2600, .9, this.rasca), 1.1);
      // pianos: golpes a la frecuencia de los dientes
      { const nb = Math.round(x.sampleRate * .1), pb = x.createBuffer(1, nb, x.sampleRate), q = pb.getChannelData(0); for (let i = 0; i < nb; i++) q[i] = (Math.sin(i / x.sampleRate * 2 * Math.PI * 74) + .5 * (rnd() * 2 - 1)) * Math.exp(-i / nb * 7); this.piano = G(); this.sPiano = x.createBufferSource(); this.sPiano.buffer = pb; this.sPiano.loop = true; this.sPiano.connect(F('lowpass', 900, .7, this.piano)); this.sPiano.start(); }
      this.silba = G(); this.oSilba = x.createOscillator(); this.oSilba.type = 'triangle'; this.oSilba.connect(this.silba); this.oSilba.start(); this._prepara(0);
    } catch (e) { console.warn('sin sonido', e); this.ctx = null; }
  }

  /** Cada moto, su escape. Si ya sonaba otra, se rehacen los bucles. */
  moto(f) { const v = f.voz ?? VOZ; if (v === this.voz) return; this.voz = v; if (!this.ctx) return; for (const b of this.bucles) { b.s.stop(); b.g.disconnect(); } this.bucles = []; this.tanda++; this._prepara(0); }

  /** Calcula los bucles de uno en uno para no parar la imagen. */
  _prepara(i) {
    const x = this.ctx, tanda = this.tanda; if (i >= REG.length * 2) { this.listo = true; return; } const k = i >> 1, gas = !(i & 1), { datos, rpm } = bucleMotor(x.sampleRate, REG[k], gas, 17 + i * 31, this.voz), b = x.createBuffer(1, datos.length, x.sampleRate); b.copyToChannel(datos, 0);
    const s = x.createBufferSource(), g = this.G(0, this.motor); s.buffer = b; s.loop = true; s.connect(g); s.start(0, (i * .137) % (datos.length / x.sampleRate)); this.bucles[i] = { s, g, rpm }; setTimeout(() => { if (tanda === this.tanda) this._prepara(i + 1); }, 8);
  }

  _pon(p, v, t = .03) { p.setTargetAtTime(v, this.ctx.currentTime, t); }

  /** m = moto; cam = cámara activa; d = distancia de la cámara; vr = velocidad de alejamiento. */
  actualiza(dt, m, { cam = 'tercera', d = 3, vr = 0, activo = true } = {}) {
    const x = this.ctx; if (!x) return; if (x.state === 'suspended' && activo) x.resume?.().catch(() => { }); this._pon(this.sal.gain, this.mudo || !activo ? 0 : this.vol * .9, .05); if (!activo) return;
    const rpm = clamp(m.rpm, 1100, 16300), casco = cam === 'casco', tv = cam === 'tv', dop = tv ? clamp(343 / (343 + vr), .75, 1.35) : 1, lej = tv ? 1 / (1 + d / 26) * 1.5 : 1; const obj = m.caida ? .1 : clamp(m.gasEf * 1.25 - (m.limitador ? .6 : 0), 0, 1); this.rg += (obj - this.rg) * (1 - Math.exp(-dt * 16));
    let k = 0; while (k < REG.length - 2 && rpm > REG[k + 1]) k++; const f = clamp((rpm - REG[k]) / (REG[k + 1] - REG[k]), 0, 1), gG = Math.sin(this.rg * Math.PI / 2), gR = Math.cos(this.rg * Math.PI / 2) * .85;
    for (let i = 0; i < REG.length * 2; i++) { const b = this.bucles[i]; if (!b) continue; const q = i >> 1, w = q === k ? Math.cos(f * Math.PI / 2) : q === k + 1 ? Math.sin(f * Math.PI / 2) : 0; this._pon(b.g.gain, w * (i & 1 ? gR : gG), .018); if (w > 0) this._pon(b.s.playbackRate, rpm / b.rpm * dop, .012); }
    this._pon(this.motor.gain, (.30 + .62 * Math.pow(rpm / 15000, 1.3)) * (.62 + .38 * this.rg) * lej * (casco ? .72 : 1) * this.voz.vol, .03); this._pon(this.filMotor.frequency, casco ? 2100 : tv ? 1500 + 9000 / (1 + d / 60) : cam === 'manillar' ? 9000 : 13000, .08);
    const v = Math.abs(m.vel), vv = v / 70; this._pon(this.viento.gain, clamp(vv * vv * (casco ? 1.15 : cam === 'manillar' ? .8 : tv ? .02 : .38) * (1 - .35 * m.acople), 0, 1.3), .06); this._pon(this.fViento.frequency, 190 + v * 8.5, .08); this._pon(this.silbo.gain, clamp((vv - .35) * vv * (casco ? .20 : .07) * (tv ? 0 : 1), 0, .3), .06); this._pon(this.fSilbo.frequency, 1000 + v * 13, .08);
    let des = 0, tie = 0, pia = 0; for (const r of [m.del, m.tras]) { if (r.Fz < 60) continue; const s = r.suelo.tipo; if (s >= 2 && s !== 4) tie += clamp(v / 26, 0, 1) * .5; else { des = Math.max(des, suave(.98, 2.2, r.neu.rho) * clamp(v / 9, 0, 1) * clamp(r.Fz / 1400, .2, 1.2)); if (s === 1) pia = 1; } }
    this._pon(this.chirrido.gain, des * .42 * lej, .03); this._pon(this.tierra.gain, tie * .75 * lej, .05); this._pon(this.piano.gain, pia * clamp(v / 22, 0, 1) * .85 * lej, .015); this._pon(this.sPiano.playbackRate, clamp(v / .62 * .1, .2, 9), .02);
    let ro = 0; for (const r of m.roce) if (r.v > 1) ro = Math.max(ro, clamp(r.F / 1500, 0, 1) * clamp(r.v / 14, 0, 1)); this._pon(this.rasca.gain, ro * .55 * lej, .03); this._pon(this.oSilba.frequency, clamp(m.rpm / 60 * 13.7 * dop, 40, 6000), .02); this._pon(this.silba.gain, .010 * suave(3000, 9000, rpm) * (casco || tv ? .3 : 1), .05);
  }

  /** Golpe corto de ruido: cambio, petardeo, caída... */
  golpe(f, q, dur, vol, tipo = 'bandpass') { const x = this.ctx; if (!x || this.mudo) return; const s = x.createBufferSource(), b = x.createBiquadFilter(), g = x.createGain(), t = x.currentTime; s.buffer = this.ruido; b.type = tipo; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(b).connect(g).connect(this.sal); s.start(t, Math.random() * 1.5, dur + .05); }
  cambio(sube, rpm) { this.golpe(sube ? 1500 : 850, 1.2, .05, .22); if (sube && rpm > 9000) { this.golpe(420, .9, .09, .75); setTimeout(() => this.golpe(520, .9, .06, .4), 45); } }
  petardeo() { this.golpe(260 + Math.random() * 420, .8, .05 + Math.random() * .05, .25 + Math.random() * .35); }
  caida() { this.golpe(180, .7, .5, 1.5, 'lowpass'); this.golpe(2200, .8, .35, .7); setTimeout(() => this.golpe(320, .7, .3, .9), 160); }
  nota(f, dur = .12, vol = .12, cuando = 0) { const x = this.ctx; if (!x || this.mudo) return; const o = x.createOscillator(), g = x.createGain(), t = x.currentTime + cuando; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0006, t + dur); o.connect(g).connect(this.sal); o.start(t); o.stop(t + dur + .03); }
  record() { [660, 880, 1320].forEach((f, i) => this.nota(f, .28, .13, i * .11)); }
  aviso(ok = true) { this.nota(ok ? 880 : 300, .14, .11); }
}
