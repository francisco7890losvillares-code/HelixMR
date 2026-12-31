/** Tandas: arranque, bucle principal y reglas del juego. */
import * as THREE from 'three';
import { aparte, bytes, imagen, json } from './recursos.js';
import { crearRender, crearSol } from './vista/nucleo.js';
import { crearCielo } from './vista/cielo.js';
import { crearEscenario } from './vista/escenario.js';
import { MOVIDO } from './vista/suelos.js';
import { leeModelo, INTERIOR } from './vista/modelos.js';
import { Moto3D } from './vista/moto3d.js';
import { Camaras, CAMARAS } from './vista/camaras.js';
import { Particulas, Marcas, Linea, Penumbra, Visera } from './vista/efectos.js';
import { Circuito } from './pista/circuito.js';
import { Autopiloto } from './pista/autopiloto.js';
import { Choques } from './pista/choques.js';
import { tras, otraVez, marchaPara } from './pista/vuelve.js';
import { LIMITE } from './pista/box.js';
import { Moto } from './fisica/moto.js';
import { cambioAutomatico } from './fisica/cambio.js';
import { MOTOS, DE_SERIE } from './motos/catalogo.js';
import { CIRCUITOS } from './circuitos/catalogo.js';
import { Asistente } from './asistente.js';
import { Entrada } from './entrada.js';
import { Crono, mmss, signo } from './crono.js';
import { Hud } from './ui/hud.js';
import { Menu } from './ui/menu.js';
import { Sonido } from './sonido/sonido.js';
import { carga, calidad, guarda, colorDe, reglajeDe } from './opciones.js';
import { igual } from './fisica/reglaje.js';
import { prepara } from './descarga.js';
import { AJUSTES, AJUSTE, BASE, SALVA } from './fisica/electronica.js';

const $ = (s) => document.querySelector(s), clamp = (x, a, b) => (x < a ? a : x > b ? b : x), suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, azar = (a = 1, b = 0) => b + Math.random() * a;
const giroCorto = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const MOTIVOS = { freno: 'Al suelo: demasiado freno en la curva', gas: 'Al suelo: demasiado gas en la curva', tierra: 'Al suelo: fuera del asfalto no hay agarre', vuelco: 'Vuelco hacia atrás: demasiado gas', volteo: 'Por encima del manillar: demasiado freno', latigazo: 'Al suelo: la moto te ha lanzado', carenado: 'Al suelo', protecciones: 'Contra las protecciones' }, D = 0.001;
/** Consejo al volver a la pista, según por qué se ha caído. */
const TRUCOS = { freno: 'Frena antes, con la moto recta, y suelta el freno al tumbar.', gas: 'Espera a que la moto se levante para abrir gas.', tierra: 'Si te sales, endereza la moto y no toques el freno.', vuelco: 'Abre gas más despacio, o sube el anticaballito.', volteo: 'Frena más suave, o sube el ABS.', latigazo: 'Si la moto derrapa, cierra gas poco a poco.', carenado: 'Entra un poco más despacio y tumba menos.', protecciones: 'Llegabas pasado: frena antes de la curva.' };
const turno = () => new Promise(r => { let h = 0; const f = () => { if (!h++) r(); }; requestAnimationFrame(() => setTimeout(f, 0)); setTimeout(f, 90); });

class Juego {
  async carga(av) {
    this.op = carga(); this.cal = calidad(this.op); const lienzo = $('#lienzo'); this.r = crearRender(lienzo, this.cal); this.lienzo = lienzo;
    av(72, 'Trazando el circuito'); await turno(); const img = this.img = {}; for (const k of ['asfalto', 'asfaltoN', 'tierra', 'tierraN', 'grava', 'gravaN', 'plantas']) img[k] = await imagen(k);
    try { await Promise.race([Promise.all(['500', '700', '800', 'italic 800'].map(q => document.fonts.load(`${q} 40px "Saira Condensed"`))), new Promise(r => setTimeout(r, 1500))]); } catch { /* con la letra del sistema */ }   // antes de dibujar carteles y neumáticos
    const e = this.escena = new THREE.Scene(); crearCielo(e, this.r); this.sol = crearSol(e, this.cal); av(76, 'Levantando el terreno'); await turno(); await this.traza(this.op.circuito);
    av(88, 'Preparando la moto'); await turno(); this.modelos = {}; this.velo = new THREE.MeshStandardMaterial({ color: 0x9fd2ff, emissive: 0x1d3a55, roughness: .5, alphaHash: true, opacity: .52 }); this.sonido = new Sonido(); await this.estrena(av); try { this.cams.calma = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { /* sin preferencia */ }
    this.par = new Particulas(e); this.marcas = new Marcas(e); this.penumbra = new Penumbra(e); this.visera = new Visera(e);
    this.ctl = { gas: 0, frenoDel: 0, frenoTras: 0, lean: 0 }; this.pos = { s: 0, d: 0, i: 0 }; this.acu = 0; this.ms = 0; this.t = 0; this.estado = 'menu'; this.pausado = false; this.escala = 1; this.pose = () => this._pose();
    this.entrada = new Entrada((a) => this.pulsa(a), this.op); this.entrada.tactil($('#tactil')); for (const b of document.querySelectorAll('#tactil [data-a]')) b.addEventListener('click', () => this.pulsa(b.dataset.a));
    this.aplica(); this.menu = new Menu(this); this.tamano(); this.parrilla();
    await this.compila(av); this.dibuja(.016);
    addEventListener('resize', () => this.tamano()); document.addEventListener('visibilitychange', () => { if (document.hidden && this.estado === 'pista') this.pausa(); });
    addEventListener('pointerdown', (q) => { if (q.pointerType === 'touch' && this.estado === 'pista') this.tactil(true); }); addEventListener('keydown', () => { if (this.estado === 'pista' && this.entrada.modo === 'teclado') this.tactil(false); }); lienzo.addEventListener('click', () => { if (this.estado === 'demo' && this.tEst > 1) this.alMenu(); }); this.gira(lienzo);
    lienzo.addEventListener('webglcontextlost', (q) => { q.preventDefault(); if (this.estado === 'pista') this.pausa(); }); this.menu.muestra(true);
  }

  // ------------------------------------------------------------------ circuitos
  /** Levanta un circuito: el trazado, su paisaje y todo lo que mira hacia él. Lo que depende también de la moto lo hace empareja(). */
  async traza(id) {
    const P = this.pistas ??= {}, q = P[id] ??= { c: new Circuito(await json(id)), cerca: await imagen(id + '-cerca'), lejos: await imagen(id + '-lejos') }, c = this.c = q.c; this.lugar = CIRCUITOS[id]; this.esc?.retira(); this._pl = false;
    this.esc = await crearEscenario(this.escena, id, c, { ...this.img, cerca: q.cerca, lejos: q.lejos }, { ...this.cal, plantas: 1 }); const [x, y, medio] = this.esc.sol; this.sol.enfoca(new THREE.Vector3(x, 0, -y), medio);
    this.choques = new Choques(c, this.esc.obstaculos); if (this.hud) { this.hud.circuito(c); this.cams.circuito(c, this.esc.altura); this.marcas.borra(); } else { this.hud = new Hud(c); this.cams = new Camaras(c, this.esc.altura); }
  }
  /** Lo que depende de la moto y del circuito a la vez: ayudas, piloto automático, línea de trazada y cronómetro, que guarda un récord para cada pareja. */
  empareja() {
    const { c, m, ficha: f } = this; this.A = new Asistente(c, m); this.auto = new Autopiloto(c, m, 0.97); if (this.linea?.c === c) this.linea.velocidades(this.A.guia); else { this.linea?.retira(); this.linea = new Linea(this.escena, c, this.A.guia); }
    this.crono = new Crono(c.L, `tandas-${c.id}-${f.id}-2`); this.cronoDemo = new Crono(c.L, null); this.fallo = undefined;
  }

  // ------------------------------------------------------------------ motos
  /** Modelo 3D ya leído. Las piezas que una moto no trae se las presta otra, puestas en su sitio y a su escala. Los que van aparte se bajan a la vez. */
  async modelo(id, avisa) {
    const g = this.modelos; if (g[id]) return g[id]; const [, L = 1, de] = aparte(id) ?? [], otro = de && !g[de], Lo = otro ? aparte(de)?.[1] ?? 0 : 0; let a = 0, b = 0; const di = () => avisa?.((a * L + b * Lo) / (L + Lo)), Q = otro && this.modelo(de, (k) => { b = k; di(); }); if (Q) Q.catch(() => { });
    const A = leeModelo(await bytes(id, (k) => { a = k; di(); })), p = A.meta.presta; if (p) { const B = await (Q || this.modelo(p.de)); for (const k in p.piezas) { const [x, y, z, escala = 1] = p.piezas[k]; A.nodos[k] = { ...B.nodos[k], pivote: [x, y, z], escala }; } } return g[id] = A;
  }
  /** Pone la moto en el juego: su física, sus ayudas, su cronómetro, su sonido y su modelo, con el del fantasma. */
  async monta(id, avisa) {
    const f = MOTOS[id], { escena: e, M: M0, F: F0 } = this, A = await this.modelo(id, avisa), B = await this.modelo('piloto'), M = new Moto3D(f, A, B, { aniso: this.cal.aniso, sombra: true, fino: this.cal.fino, colores: colorDe(this.op, id) }), F = new Moto3D(f, A, B, { fantasma: this.velo }); F.raiz.visible = false; M0?.retira(); F0?.retira(); e.add(M.raiz, F.raiz);
    this.ficha = f; this.M = M; this.F = F; this.mF = { q: [1, 0, 0, 0], p: [0, 0, 0], u: new Float64Array(11), delta: 0, zf: f.susp.del.estatico, zc: 0, th: 0, del: { giro: 0 }, tras: { giro: 0 }, gasEf: 0, frenoDelEf: 0, frenoTrasEf: 0, embrague: 1, ax: 0, cuerpo: [0, 0, 0], acople: 0, lean: 0, vel: 30 };
    this.m = new Moto(f, reglajeDe(this.op, id)); this.empareja(); this.hud.moto(this.m.f); this.sonido.moto(f); M.calza(this.m.f);
  }
  /** La primera moto: la última que se usó o, si su modelo va aparte y no se puede bajar, la de serie. */
  async estrena(av) {
    const f = MOTOS[this.op.moto]; try { await this.monta(f.id, (k) => av(88, `Bajando la ${f.marca} ${f.modelo}: ${Math.round(k * 100)} %`)); } catch (e) { if (f.id === DE_SERIE) throw e; console.warn(e); this.falta = f; this.op.moto = DE_SERIE; await this.monta(DE_SERIE); }
  }
  /** ¿Hay cambios en la puesta a punto que la moto aún no lleva puestos? */
  /** La salida del box en marcha, o null si ya se está en la pista. */
  get salida() { return this.A.salida; }
  get pendiente() { return this.ficha.id === this.op.moto && !igual(this.m.f.reglaje, reglajeDe(this.op)); }
  /** Monta el reglaje elegido, con la moto parada: después hay que colocarla. Las velocidades de la trazada dependen de él. */
  calibra() { if (!this.pendiente) return; this.m.ajusta(this.ficha, reglajeDe(this.op)); this.A.guia._perfil(); this.auto._perfil(); this.linea.velocidades(this.A.guia); this.hud.moto(this.m.f); this.M.calza(this.m.f); }
  /** Se ha cerrado la puesta a punto. En el menú y en el garaje se monta ya; en pista, al volver al box. */
  reglado() { if (this.estado === 'menu') { if (this.pendiente) { this.calibra(); this.parrilla(); } } else if (this.enGaraje) { if (this.pendiente) this.enBox(); } else this.menu.box(); }
  /** Parada dentro del garaje, sin haber salido aún: ahí se le puede tocar todo. */
  get enGaraje() { const p = this.m.p; return this.estado === 'pista' && !!this.salida && this.m.vel < .5 && this.c.box.local(p[0], p[1])[1] > .5; }
  eligeMoto(id) { this.op.moto = id; this.falta = null; return this.releva(); }
  eligeCircuito(id) { this.op.circuito = id; return this.releva(); }
  /**
   * Pone la moto y el circuito elegidos en el menú. Hay que leer un modelo o levantar un paisaje entero: mientras, la pantalla se
   * funde. Si la moto hay que bajarla y no se puede, se queda la que había y el menú lo cuenta (falta).
   */
  releva() {
    guarda(this.op); this.menu.pinta(); return this.cambio ??= (async () => {
      const f = $('#fundido'), o = this.op, otro = () => o.circuito !== this.c.id; f.textContent = otro() ? `Levantando el ${CIRCUITOS[o.circuito].nombre}…` : ''; f.className = 'on'; await new Promise(r => setTimeout(r, 190));
      try { while (otro() || this.ficha.id !== o.moto) { await turno(); if (otro()) { await this.traza(o.circuito); if (this.ficha.id === o.moto) this.empareja(); } if (this.ficha.id !== o.moto) await this.trae(o.moto, f); await this.compila(); } this.aplica(); if (this.vit) { this.vit = null; this.vitrina(true); } else this.parrilla(); this.menu.pinta(); this.dibuja(.016); } finally { this.cambio = null; f.className = ''; }
    })();
  }

  async trae(id, f) {
    const q = MOTOS[id]; let va = true; try { await this.monta(id, (k) => { if (va) f.textContent = `Bajando la ${q.marca} ${q.modelo}: ${Math.round(k * 100)} %`; }); }
    catch (e) { console.warn(e); if (this.op.moto === id) { this.op.moto = this.ficha.id; this.falta = q; guarda(this.op); } } finally { va = false; f.textContent = ''; }
  }

  /** Prepara los programas gráficos antes de dibujar: a la vez y sin congelar la página, que en Windows tardan. */
  async compila(av = () => { }) {
    av(90, 'Encendiendo el motor'); await turno(); let fin = false; const t0 = performance.now(), P = this.r.info.programs, espera = this.r.compileAsync(this.escena, this.cams.cam).catch(() => { }).then(() => { fin = true; });
    while (!fin && performance.now() - t0 < 30000) { av(90 + 9 * P.filter(q => q.isReady()).length / Math.max(1, P.length), 'Encendiendo el motor'); await Promise.race([espera, new Promise(r => setTimeout(r, 80))]); }
    this.compilados = P.length;
  }

  // ------------------------------------------------------------------ opciones y tamaño
  aplica() {
    const o = this.op, m = this.m, cal = calidad(this.apurado && o.calidad === 'auto' ? { calidad: 'baja' } : o); m.ayudas = this.estado === 'demo' ? { ...BASE, auto: true } : { tc: o.tc, abs: o.abs, cab: o.cab, fm: o.fm, pot: o.pot, salva: o.salva, auto: o.cambio === 'auto' }; this.opA = { guiado: o.direccion === 'guiada', asistida: o.direccion === 'asistida', frenada: o.frenada }; this.sonido.vol = o.volumen; this.hud.electronica(m.ayudas, o.ajuste);
    this.M.pinta(colorDe(o, this.ficha.id)); this.M.detalle(cal.fino); $('#telemetria').hidden = !o.telemetria; $('#tactil').classList.toggle('manual', o.cambio === 'manual'); document.body.classList.toggle('zurdo', o.pedales === 'izq'); for (const k of ['esencial', 'nada']) $('#hud').classList.toggle(k, o.marcador === k); this.hud.mide(o, this.conTactil); if (!this.opA.guiado) this.A.guia.desvio = 0;
    if (cal.sombras !== this.cal.sombras) for (const [l, t] of [[this.sol.fija, cal.sombras > 1 ? 4096 : 2048], [this.sol.movil, cal.sombras > 1 ? 2048 : 1024]]) { l.shadow.mapSize.set(t, t); l.shadow.map?.dispose(); l.shadow.map = null; l.shadow.needsUpdate = true; }
    if (!this._pl || cal.plantas !== this.cal.plantas) { this._pl = true; this.esc.grupo.traverse(q => { if (q.userData.matas) q.count = Math.round(q.userData.matas * cal.plantas); }); this.sol.fija.shadow.needsUpdate = true; }
    if (cal.dpr !== this.cal.dpr || cal.escala !== this.cal.escala) this.escala = 1; this.cal = cal; if (this.menu) this.tamano();
  }
  tamano() { const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), px = Math.min(devicePixelRatio || 1, this.cal.dpr) * this.cal.escala * this.escala; this.r.setPixelRatio(px); this.r.setSize(w, h, false); this.cams.cam.aspect = w / h; this.cams.cam.updateProjectionMatrix(); this.hud?.mide(this.op, this.conTactil); }

  /** Resolución dinámica: baja si no se llega a unos 50 fps y vuelve a subir si sobra. Si ni así, quita sombras finas y plantas. */
  mide(dt) {
    if (this.op.calidad !== 'auto' || dt > 1 || this.pausado) return; this.nF = (this.nF ?? 0) + 1; this.sF = (this.sF ?? 0) + dt; if (this.nF < 45 && (this.sF < 1 || this.nF < 6)) return; const med = this.sF / this.nF; this.nF = this.sF = 0;
    if (med > 1 / 28 && this.escala <= .55 && !this.apurado) { this.apurado = true; this.aplica(); this.escala = .75; this.tamano(); return; }
    if (med > 1 / 49 && this.escala > .5) { this.techo = this.escala; this.escala = Math.max(.5, this.escala * clamp(Math.sqrt(1 / 56 / med), .60, .92)); this.bien = 0; this.tamano(); }
    else if (med < 1 / 57 && this.escala < 1 && ++this.bien > (this.escala * 1.08 >= (this.techo ?? 2) ? 24 : 5)) { this.escala = Math.min(1, this.escala * 1.08); this.bien = 0; this.tamano(); }
  }

  // ------------------------------------------------------------------ estados
  coloca(s, d, v, marcha) { const c = this.c, f = c.indice(s), i = f | 0, p = c.punto(f, d ?? c.traz[i]); this.situa(p[0], p[1], Math.atan2(c.ty[i], c.tx[i]), v, marcha, i); }
  /** Pone la moto en un sitio, parada o rodando, y todo lo que la sigue empieza de cero. */
  situa(x, y, rumbo, v, marcha, i = this.c.cercano(x, y)) {
    const c = this.c, m = this.m, z = c.altura(x, y); this.M.recoge(); m.reset(x, y, z, rumbo, v, marcha, (c.altura(x + 1.4 * Math.cos(rumbo), y + 1.4 * Math.sin(rumbo)) - z) / 1.4); this.A.reset(); this.auto.reset(); c.proyectar(x, y, this.pos, i); this.sBuena = this.pos.s; this.acu = 0; this.cams.corta(); this.marcas.ult = [null, null];
    this.enCaida = false; this.volviendo = false; this.salio = this.apuro = null; this.susto = this.tAtasco = this.tContra = this.tPuerta = this.tPip = 0; this.marchaAnt = m.marcha; Object.assign(this.ctl, { gas: 0, frenoDel: 0, frenoTras: 0, lean: 0, giro: undefined }); this.sol.movil.shadow.camera.left !== -3.4 && this.sombra(3.4);
  }
  sombra(r) { const q = this.sol.movil.shadow.camera; q.left = q.bottom = -r; q.right = q.top = r; q.updateProjectionMatrix(); }
  /** Gomas nuevas a tantos grados por debajo de su punto. */
  gomas(menos) { const g = this.m.f.neumaticos; this.m.del.neu.reset(g.del.tOpt - menos); this.m.tras.neu.reset(g.tras.tOpt - menos); }
  parrilla() { this.coloca(this.c.L - 13.6, 3.75, 0, 1); this.gomas(0); }
  /** En el garaje, con el reglaje elegido y gomas nuevas recién salidas de los calentadores: se sale a dar la vuelta de salida. */
  enBox() { const { x, y, rumbo } = this.c.box.sitio; this.calibra(); this.situa(x, y, rumbo, 0, 1); this.gomas(18); this.A.desdeBox(); this.crono.reset(); this.hud.reinicia(); this.difs = []; }
  /** Vuelve al box desde la pista o desde la pausa. */
  alBox(luego) { if (this.pausado) this.sigue(); this.funde(() => { this.enBox(); luego?.(); }); }
  /** Oscurece un momento la pantalla y, mientras, hace algo. */
  funde(que) { if (this.volviendo) return; this.volviendo = true; const f = $('#fundido'); f.className = 'on'; setTimeout(() => { f.className = ''; this.volviendo = false; if (this.estado !== 'menu') que(); }, 190); }
  /** Vuelta lanzada: sin vuelta de salida. Aparece al salir de la última curva, ya en marcha y con las gomas en su punto. */
  lanzada() { this.funde(() => { this.calibra(); this.lanza(this.c.curvas.at(-1).fin + 10); this.gomas(6); this.crono.reset(); this.hud.reinicia(); this.difs = []; this.consejo('Vuelta lanzada: el tiempo empieza en la meta.', 3500); }); }
  /** Expositor: la moto de cerca, para girarla y elegir colores. */
  vitrina(si) { if (this.cambio) { this.cambio.then(() => this.vitrina(si)); return; } if (!!this.vit === si) return; this.vit = si ? { az: .72, el: .15, d: 1, quieta: 0, piloto: false, alto: 0, tapa: .2 } : null; if (si) { this.coloca(this.c.L - 16.8, -1.25, 0, 1); this.gomas(0); } else this.parrilla(); this.M.piloto.visible = !si; this.menu.vitrina(si); }   // en el centro de la pista, lejos del muro
  /** Arrastrar, pellizcar y rueda sobre la moto del expositor. */
  gira(z) {
    const D = new Map(), acerca = (k) => { const v = this.vit; v.d = clamp(v.d * k, .38, 1.6); v.quieta = 0; }, sep = () => { const [a, b] = [...D.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    z.addEventListener('pointerdown', (e) => { if (!this.vit) return; D.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { z.setPointerCapture(e.pointerId); } catch { /* sin captura */ } });
    z.addEventListener('pointermove', (e) => { const p = D.get(e.pointerId), v = this.vit; if (!p || !v) return; const s0 = D.size > 1 ? sep() : 0, dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; if (D.size > 1) acerca(s0 / Math.max(20, sep())); else { v.az -= dx * .0078; v.el = clamp(v.el + dy * .0052, -.10, 1.30); v.quieta = 0; } });
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) z.addEventListener(k, (e) => D.delete(e.pointerId)); z.addEventListener('wheel', (e) => { if (!this.vit) return; e.preventDefault(); acerca(Math.exp(clamp(e.deltaY, -160, 160) * .0014)); }, { passive: false });
  }
  /** Giro del expositor con el mando y, si no se toca nada, solo. */
  exhibe(dt) {
    const v = this.vit, g = this.entrada.mando(), eje = (i) => { const q = g?.axes[i] ?? 0; return Math.abs(q) > .16 && Math.abs(q) <= 1.01 ? q : 0; }, gat = (i) => g?.buttons[i]?.value ?? 0, x = eje(2), y = eje(3), z = gat(6) - gat(7); if (x || y || Math.abs(z) > .08) { v.az -= x * dt * 2.4; v.el = clamp(v.el + y * dt * 1.5, -.10, 1.30); v.d = clamp(v.d * Math.exp(z * dt * 1.3), .38, 1.6); v.quieta = 0; }
    v.quieta += dt; if (v.quieta > 2.5 && !this.cams.calma) v.az += dt * .16 * suave(2.5, 4.5, v.quieta); this.M.piloto.visible = v.piloto; v.alto += ((v.piloto ? 1 : 0) - v.alto) * (1 - Math.exp(-dt * 6)); v.tapa = Math.min(.6, $('#vitrina').offsetHeight / innerHeight);
  }
  entra(estado) { if (this.vit) this.vitrina(false); this.estado = estado; this.tEst = 0; this.pausado = false; this.cams.corta(); clearTimeout(this._cola); document.activeElement?.blur?.(); this.menu.muestra(estado === 'menu'); $('#hud').hidden = estado === 'menu'; this.aplica(); this.entrada.suelta(); this.entrada.activo = estado !== 'menu'; if (estado !== 'pista') this.tactil(false); }

  sale() {
    this.sonido.arranca(); if (this.cambio) { this.cambio.then(() => this.sale()); return; } this.entra('pista'); this.enBox(); const t = this.entrada.modo === 'tactil' || (this.entrada.modo === 'teclado' && (() => { try { return matchMedia('(pointer: coarse)').matches; } catch { return false; } })()); this.tactil(t);
    const b = (id) => this.boton(id), el = [b('elSig'), b('elMenos'), b('elMas')].every(Boolean);
    if (t) this.consejos(`Arrastra con el pulgar ${this.op.pedales === 'izq' ? 'derecho' : 'izquierdo'} para inclinar. Gas y freno, al otro lado.`, 'Electrónica en marcha: toca el nombre para cambiar de ajuste, y − o + para bajarlo o subirlo.');
    else this.consejos(`${b('gas') ?? 'Sin asignar'}, gas. ${b('freno') ?? 'Sin asignar'}, freno. ${b('izq') ?? 'Sin asignar'} y ${b('der') ?? 'sin asignar'}, inclinar.${b('camara') ? ` ${b('camara')} cambia de cámara.` : ''}`, el && `Electrónica en marcha: ${b('elSig')} elige el ajuste, y ${b('elMenos')} y ${b('elMas')} lo bajan y lo suben.`);
  }
  /** Nombre de la tecla o del botón de una acción, según con qué se esté jugando. */
  boton(id) { const e = this.entrada, p = e.modo === 'mando' ? e.ficha() : null; return e.con.nombre(id, p ? 'b' : 'k', p); }
  consejos(...L) { clearTimeout(this._cola); const f = () => { const t = L.shift(); if (!t || this.estado === 'menu') return; this.consejo(t, 7000); this._cola = setTimeout(f, 7600); }; f(); }
  /** Coloca la moto rodando en s a la velocidad que lleva ahí el piloto automático. */
  lanza(s) { const v = this.auto.v[this.c.indice(s) | 0] * .96; this.coloca(s, null, v, marchaPara(this.m, v)); }
  demo() { this.sonido.arranca(); if (this.cambio) { this.cambio.then(() => this.demo()); return; } this.lanza(this.c.L - 210); this.gomas(8); this.cronoDemo.reset(); this.hud.reinicia(); this.difs = []; this.entra('demo'); this.camDemo = 'tv'; this.tCam = 0; this.camFija = false; const c = this.boton('camara'); this.consejo(this.entrada.modo === 'tactil' ? 'Vuelta de demostración. Toca la pantalla para volver al menú.' : `Vuelta de demostración.${c ? ` ${c} cambia de cámara.` : ''} ${this.entrada.modo === 'mando' ? this.boton('pausa') ?? 'Esc' : 'Esc'} vuelve al menú.`, 7000); }
  alMenu() { this.entra('menu'); this.parrilla(); this.menu.pinta(); }
  pausa() { if (this.pausado || this.estado !== 'pista') return; this.pausado = true; this.entrada.suelta(); this.entrada.activo = false; this.menu.abre('pausa'); $('#seguir').focus(); }
  sigue() { const d = $('#pausa'); if (d.open) d.close(); this.pausado = false; this.tAnt = undefined; this.entrada.suelta(); this.entrada.activo = this.estado !== 'menu'; document.activeElement?.blur?.(); }
  tactil(si) { const cambia = this.conTactil !== si; this.conTactil = si; $('#tactil').hidden = !si; document.body.classList.toggle('tac', si); if (cambia) this.hud.mide(this.op, si); }
  consejo(t, ms = 4000) { const e = $('#pista'); e.textContent = t; e.className = 'on'; clearTimeout(this._con); this._con = setTimeout(() => { e.className = ''; }, ms); }

  /**
   * Vuelve a la trazada, ya rodando, un poco antes de la curva en la que se iba. Tras una caída o una salida de pista la vuelta sigue
   * contando: se vuelve por detrás de donde se salió y el reloj no ha parado. Pedirlo sin haberse salido la anula.
   */
  recoloca() {
    this.funde(() => {
      if (this.A.salida) { this.enBox(); return; } const { m, reloj, salio } = this, cae = this.enCaida && (m.motivo ?? 'carenado'); if (!cae && !salio && reloj.anula()) this.hud.aviso('Vuelta anulada', 'mal', 1800);
      const s = salio?.s ?? this.sBuena, q = tras(this.c, this.A.guia, s, m, otraVez(s, this.fallo?.s, this.t - this.fallo?.t)); this.fallo = { s, t: this.t }; if (cae) this.caidas = (this.caidas ?? 0) + 1; this.coloca(q.s, q.d, q.v, q.marcha); reloj.atras(q.s, !!salio?.anula);
      if (cae) this.consejo(this.caidas % 3 || this.op.salva > 2 ? TRUCOS[cae] ?? TRUCOS.carenado : 'Si te caes mucho, en Ajustes puedes subir el «Margen antes de caerte».', 5000);
    });
  }
  get reloj() { return this.estado === 'demo' ? this.cronoDemo : this.crono; }
  get camara() { return this.estado === 'demo' ? this.camDemo : this.op.camara; }
  ponCamara(id) { if (this.estado === 'demo') { this.camDemo = id; this.camFija = true; } else { this.op.camara = id; guarda(this.op); } this.cams.corta(); this.consejo(CAMARAS.find(q => q.id === id).nombre, 1300); }

  pulsa(a) {
    const d = Menu.encima(), o = this.op, E = this.entrada;
    if (a === 'mando') { const f = E.ficha(); this.menu?.mandos.estado(); if (f) { if (this.estado === 'pista') this.consejo('Mando conectado', 1800); } else if (E.modo === 'mando') { E.modo = 'teclado'; this.pausa(); } return; }
    if (a === 'ficha+' || a === 'ficha-') { this.menu.ficha(a === 'ficha+' ? 1 : -1); return; } if (this.vit && !d && (a === 'pausa' || a === 'vuelve')) { this.vitrina(false); return; } if (a === 'empieza') { if (d?.id === 'pausa') this.sigue(); else if (!d && this.estado === 'menu') this.sale(); return; }
    if (a === 'pausa' || a === 'vuelve') { if (d) { if (d.id === 'pausa') this.sigue(); else d.close(); } else if (a === 'pausa') { if (this.estado === 'demo') this.alMenu(); else this.pausa(); } return; }
    if (a === 'silencio') { this.sonido.mudo = !this.sonido.mudo; if (this.estado !== 'menu') this.consejo(this.sonido.mudo ? 'Sin sonido' : 'Con sonido', 1300); return; } if (this.estado === 'menu' || this.pausado) return;
    if (a === 'camara') { const L = this.estado === 'demo' ? CAMARAS : CAMARAS.slice(0, 3), k = L.findIndex(q => q.id === this.camara); this.ponCamara(L[(k + 1) % L.length].id); }
    else if (a === 'hud') { const L = ['completo', 'esencial', 'nada']; o.marcador = L[(L.indexOf(o.marcador) + 1) % 3]; guarda(o); this.aplica(); } else if (a === 'telemetria' || a === 'linea') { o[a] = !o[a]; guarda(o); this.aplica(); }
    else if (this.estado === 'pista') { if (a === 'recolocar') this.recoloca(); else if (a === 'subir') this.m.cambiar(1); else if (a === 'bajar') this.m.cambiar(-1); else if (a === 'elMas' || a === 'elMenos') this.regla(a === 'elMas' ? 1 : -1); else if (a === 'elSig' || a === 'elAnt') this.elige(a === 'elSig' ? 1 : -1); else if (a.startsWith('el-')) this.elige(a.slice(3)); }
  }
  /** Elige qué ajuste de la electrónica se toca: por su nombre o pasando al siguiente (±1). */
  elige(q) { const o = this.op, k = AJUSTES.findIndex(a => a.id === o.ajuste), n = AJUSTES.length; o.ajuste = typeof q === 'string' ? q : AJUSTES[(k + q + n) % n].id; guarda(o); this.hud.electronica(this.m.ayudas, o.ajuste, 'elige'); this.sonido.nota(620, .05, .06); this.tEl = this.tV + 2.6; }
  /** Sube o baja en marcha el ajuste elegido. Hace efecto en el acto y queda guardado. */
  regla(d) { const o = this.op, a = AJUSTE[o.ajuste], v = clamp(o[a.id] + d, a.min, a.max), tope = v === o[a.id]; o[a.id] = this.m.ayudas[a.id] = v; guarda(o); this.hud.electronica(this.m.ayudas, a.id, tope ? 'tope' : 'cambia'); this.sonido.nota(tope ? 210 : 480 + 110 * v, tope ? .12 : .07, .09); this.tEl = this.tV + 2.6; }

  // ------------------------------------------------------------------ simulación
  _pose() { const m = this.m, R = m.R; return [m.p[0], m.p[1], m.p[2], Math.atan2(-R[1], R[4]), Math.asin(clamp(R[7], -1, 1)), Math.atan2(-R[6], R[8])]; }

  decide(dt) {
    const { m, ctl } = this; if (m.caida) { ctl.gas = ctl.frenoDel = ctl.frenoTras = 0; return; }
    if (this.estado === 'demo') { this.auto.mandos(dt, ctl); cambioAutomatico(m, dt); Object.assign(this.pos, { s: this.auto.o.s, d: this.auto.o.d, i: this.auto.o.i }); return; }
    this.A.paso(dt, this.entrada.ent, ctl, this.opA); if (this.op.cambio === 'auto') cambioAutomatico(m, dt); const o = this.A.guia.o; this.pos.s = o.s; this.pos.d = o.d; this.pos.i = o.i; if (this.enCalle && !this.A.salida) ctl.gas = Math.min(ctl.gas, clamp((LIMITE - m.vel) * .4 + .05, 0, 1));
  }

  simula(dt) {
    const m = this.m; this.acu = Math.min(this.acu + dt, .12);
    while (this.acu >= D) { if (this.ms % 8 === 0) this.decide(.008); m.paso(D, this.ctl, this.c.suelo); this.acu -= D; this.ms++; this.t += D; if (this.ms % 10 === 0) this.vigila(.01); }
    if (!Number.isFinite(m.p[0] + m.q[0] + m.u[0])) { const q = tras(this.c, this.A.guia, this.sBuena ?? 0, m); this.coloca(q.s, q.d, q.v, q.marcha); }   // red de seguridad numérica
  }

  /** Reglas del juego, cien veces por segundo. */
  vigila(dt) {
    const { m, c, hud, sonido } = this, o = this.pos, w = c.datos.ancho / 2, V = m.vel, reloj = this.reloj, l = o.d >= 0 ? 0 : 1, fuera = Math.abs(o.d) - w; this.tEst += dt;
    // boxes: saliendo no corre el reloj ni cuentan los límites de la pista; al volver a entrar, entre el muro y los garajes, vale el límite de velocidad
    const sal = this.A.salida, B = c.box, zona = o.s > this.choques.muro.a || o.s < this.choques.muro.b; this.enCalle = fuera > 1.5 && zona && c.enBoxes(m.p[0], m.p[1]); if (this.limitada && !sal?.limitada && !m.caida) hud.aviso('Pista libre', 'bien', 1500); this.limitada = !!sal?.limitada; hud.boxes = sal ? (sal.limitada ? 1 : 2) : this.enCalle ? 1 : 0;
    if (this.enCalle && !sal && Math.abs(V) < .8 && !m.caida && Math.abs(B.local(m.p[0], m.p[1])[0] - B.centro) < 7) { if ((this.tPuerta += dt) > .7) { this.tPuerta = -9; this.alBox(() => this.pausa()); } } else this.tPuerta = 0;
    const r = sal ? null : reloj.paso(dt, o.s, V, this.pose); if (r) this.suceso(r); if (fuera < 1.2 && !m.caida) this.sBuena = o.s;
    // fuera de los límites se anula la vuelta; se guarda por dónde se ha salido, para poder volver ahí. Quien regresa rodando se queda con la vuelta anulada
    if (!m.caida && !sal) { if (fuera > Math.max(c.piano[l][o.i], .2) + .6 && V > 3) { this.salio ??= { s: this.sBuena, anula: false }; if (reloj.anula()) { this.salio.anula = true; hud.aviso('Vuelta anulada: fuera de pista', 'mal'); } } else if (fuera < 0) this.salio = null; }
    this.peligro(dt);
    // choques
    const g = this.choques.moto(m, m.caida ? -1 : o.i); if (g > .8) { sonido.golpe(240, .7, .16, clamp(g * .16, .1, 1.2), 'lowpass'); this.entrada.vibra(g * .15, g * .1, 140); } if (g > 4.5) m.tirar('protecciones');
    // caída
    if (m.caida && !this.enCaida) { this.enCaida = true; this.tC = 0; this.M.suelta(m, this.escena); this.sombra(8); sonido.caida(); hud.aviso(MOTIVOS[m.motivo] ?? 'Al suelo', 'mal'); this.entrada.vibra(1, .8, 420); this.gasSuelto = false; }
    if (this.enCaida) { const g = this.entrada.ent.gas; this.tC += dt; if (g < .2) this.gasSuelto = true; if (this.tC > 1.8 || (this.tC > .6 && this.gasSuelto && g > .5)) this.recoloca(); }   // un golpe de gas acorta la espera
    else {
      const p = m.u[0] * c.tx[o.i] + m.u[1] * c.ty[o.i]; this.tContra = p < -2 && !sal && Math.abs(p) > .4 * V ? this.tContra + dt : 0; if (this.tContra > 1.6) { this.tContra = -6; const q = this.conTactil ? '«Volver a pista»' : this.boton('recolocar'); this.consejo(`Vas en sentido contrario.${q ? ` ${q} te da la vuelta.` : ''}`, 3500); }
      this.tAtasco = fuera > 1 && !sal && !this.enCalle && Math.abs(V) < 1.4 ? this.tAtasco + dt : 0; if (this.tAtasco > (m.tras.suelo.tipo === 3 ? 1.2 : 3) || fuera > 85) { this.tAtasco = 0; this.consejo('De vuelta a la pista', 1800); this.recoloca(); }
    }
    if (m.marcha !== this.marchaAnt) { sonido.cambio(m.marcha > this.marchaAnt, m.rpm); this.marchaAnt = m.marcha; }
    this.tPet = m.gasEf > .5 && m.rpm > 8000 ? .55 : Math.max(0, (this.tPet ?? 0) - dt); if (m.gasEf < .06 && this.tPet > 0 && m.rpm > 6500 && Math.random() < dt * 9) sonido.petardeo(); this.rastro(dt, Math.hypot(m.u[0], m.u[1]));
  }

  /** A punto de irse al suelo: el marcador dice qué soltar, el mando vibra y, si se insiste, suena un pitido cada vez más seguido y más agudo. Si se salva por poco, también lo dice. */
  peligro(dt) {
    const { m } = this, n = m.ayudas.salva, si = SALVA.avisa[n], q = this.estado === 'pista' && !m.caida ? m.apuro.nivel : 0; if (q > (this.apuro ? SALVA.calla : si)) { this.apuro = m.apuro.de; this.tApuro = .3; this.susto = Math.max(this.susto, q); } else if (this.apuro && (m.caida || (this.tApuro -= dt) <= 0)) { this.apuro = null; if (!m.caida && this.susto > .72) this.hud.aviso('¡Salvada!', 'bien', 1300); this.susto = 0; }
    this.tPip -= dt; if (q > si && this.tPip <= 0) { this.tPip = .36 - .24 * q; this.entrada.vibra(.3 + .7 * q, .3, 100); if (q > SALVA.pita[n]) this.sonido.nota(620 + 520 * q, .07, .10); }
  }

  /** Goma en el asfalto, humo, polvo y chispas. */
  rastro(dt, V) {
    const { m, marcas, par } = this, dx = m.u[0] / Math.max(V, .1), dy = m.u[1] / Math.max(V, .1);
    [m.del, m.tras].forEach((r, k) => {
      if (r.Fz < 60 || V < 1.5) { marcas.pisa(k, 0, 0, 0, 0, 0, 0, 0); return; } const x = m.p[0] + r.c[0] + m.u[0] * .012, y = m.p[1] + r.c[1] + m.u[1] * .012, z = r.suelo.z, t = r.suelo.tipo, tierra = t === 2 || t === 3, q = Math.min(1, r.Fz / 900), des = suave(1.0, 1.7, r.neu.rho) * q; marcas.pisa(k, x, y, z, dx, dy, k ? .13 : .09, tierra ? .32 * q : des);
      if (tierra) { for (let q = dt * clamp(V * 4.5, 6, 130) + Math.random(); q >= 1; q--) { const e = clamp(V / 25, .25, 1), gr = t === 3, ar = azar(.5, .15); par.nace(x - dx * azar(.4), y - dy * azar(.4), z + .10, m.u[0] * ar + azar(2.4, -1.2), m.u[1] * ar + azar(2.4, -1.2), azar(1.9, .5) * e, azar(1.1, .8), .30, 1.2 + 1.6 * e, gr ? .46 : .45, gr ? .42 : .35, gr ? .36 : .235, .40 * e); if (Math.random() < .4) par.nace(x, y, z + .06, m.u[0] * .5 + azar(4, -2), m.u[1] * .5 + azar(4, -2), azar(2.6, 1), .6, .03, -1, .22, .17, .12, 1); } }
      else if (des > .22 && Math.random() < dt * 90 * des) par.nace(x, y, z + .06, m.u[0] * .12 + azar(.8, -.4), m.u[1] * .12 + azar(.8, -.4), azar(.6, .3), azar(.7, .7), .2, 1.6, .72, .73, .76, .26 * des);
    });
    for (const q of m.roce) { if (q.v < 4 || Math.random() > (m.caida ? .5 : .3)) continue; if (q.tipo < 2) par.nace(q.x, q.y, q.z + .03, m.u[0] * .7 + azar(5, -2.5), m.u[1] * .7 + azar(5, -2.5), azar(2.6, .6), azar(.3, .2), .024, -1, 5, 2.3, .6, 1); else par.nace(q.x, q.y, q.z + .1, m.u[0] * .2 + azar(2, -1), m.u[1] * .2 + azar(2, -1), azar(1.6, .6), azar(1, 1), .4, 2.6, .43, .33, .22, .34); }
    const S = this.M.suelto; if (S) { const v = Math.hypot(S.v.x, S.v.z), z = this.esc.altura(S.C.x, -S.C.z); if (v > 3 && S.C.y - z < .3 && Math.random() < .4) par.nace(S.C.x, -S.C.z, z + .1, S.v.x * .25, -S.v.z * .25, azar(1.2, .4), azar(.8, .7), .4, 2, .43, .36, .28, .22); }
  }

  suceso(r) {
    const { hud } = this;
    if (r.tipo === 'sector') { this.difs.push(r.dif); hud.sectores(this.difs); hud.aviso(`Sector ${r.n}: ${r.t.toFixed(2)}${r.dif === null ? '' : `  ${signo(r.dif)}`}`, r.dif === null ? '' : r.dif <= 0 ? 'bien' : 'mal', 1900); }
    else { this.difs = []; hud.sectores([]); if (r.mejor) { hud.aviso(`${r.primera ? 'Primer tiempo' : 'Tu mejor vuelta'}: ${mmss(r.t)}${r.primera ? '' : `  ${signo(r.dif)}`}`, 'bien', 4500); this.sonido.record(); } else hud.aviso(`${mmss(r.t)}${r.valida ? (r.dif === null ? '' : `  ${signo(r.dif)}`) : ', vuelta anulada'}`, r.valida && r.dif <= 0 ? 'bien' : 'mal', 3600); hud.max = [0, 0]; }
  }

  // ------------------------------------------------------------------ imagen y sonido
  fantasma() {
    const f = this.estado === 'pista' && this.op.fantasma ? this.crono.fantasma() : null, F = this.F; this.fan = f; const ver = !!f && this.cal.fantasma && !this.pausado && Math.hypot(f[0] - this.m.p[0], f[1] - this.m.p[1]) > 2.2; F.raiz.visible = ver; if (!ver) return;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(f[4], f[5], f[3], 'ZXY')), m = this.mF, l = clamp(f[4] / .87, -1, 1); m.q = [q.w, q.x, q.y, q.z]; m.p = f; m.lean = f[4]; m.cuerpo[1] = -.175 * Math.sign(l) * Math.pow(Math.abs(l), .8); F.actualiza(m, 1, { mira: -.35 * l });
  }

  dibuja(dt) {
    const { m, M, cams, c } = this, menu = this.estado === 'menu', quieto = menu || this.pausado, cam = cams.cam, alto = (x, y) => this.esc.altura(x, y); let id = menu ? 'menu' : this.camara; this.tV = (this.tV ?? 0) + dt;
    if (this.estado === 'demo' && !this.camFija && !this.pausado && (this.tCam += dt) > ({ tv: 16, tercera: 9, casco: 11, manillar: 11 })[this.camDemo]) { const L = ['tv', 'tercera', 'casco', 'tv', 'manillar']; this.nCam = ((this.nCam ?? 0) + 1) % L.length; this.camDemo = id = L[this.nCam]; this.tCam = 0; cams.corta(); }
    if (!quieto && M.suelto) { M.actualizaSuelto(dt, alto); this.choques.cuerpo(M.suelto); }
    const vista = cams.vista ?? 0; M.actualiza(m, quieto && !menu ? 0 : dt, { mira: menu ? .16 * Math.sin(this.tV * .4) : clamp(vista * .75, -.75, .75) * suave(3, 12, m.vel), extra: quieto ? 0 : this.acu }); const dentroCasco = (id === 'casco' || id === 'manillar') && !m.caida; M.sinCasco(dentroCasco ? (id === 'casco' ? 1 : 2) : 0); M.raiz.updateMatrixWorld(true);
    if (this.vit) { this.exhibe(dt); cams.vitrina(this.vit, m); } else if (menu) cams.paseo(cams.calma ? 0 : this.tV, M, m); else cams.actualiza(quieto ? 1e-4 : dt, id, m, M, this.pos.s, { atras: this.entrada.atras && this.estado === 'pista', sube: this.conTactil ? (cam.aspect < .9 ? .15 : id === 'tercera' ? .10 : .05) : 0 });   // con mandos táctiles, la moto un poco más arriba
    { const i = this.pos.i, u = m.u, e = menu || cams.calma ? 0 : 1 / 170; MOVIDO.value.set((u[0] * c.tx[i] + u[1] * c.ty[i]) * e, (u[1] * c.tx[i] - u[0] * c.ty[i]) * e, u[0] * e, u[1] * e); }
    { const B = c.box, [t, e] = B.local(m.p[0], m.p[1]), k = t > B.t0 - .5 && t < B.t1 + .5 ? suave(-1.8, 1.2, e) : 0; INTERIOR.value.set(1 - .14 * k, 1 - .18 * k, 1 - .28 * k); this.penumbra.actualiza(m, .42 + .30 * k); }          // dentro del garaje llega menos cielo
    this.fantasma(); this.sol.sigue(new THREE.Vector3(m.p[0], m.p[2] - .1, -m.p[1])); const h = this.lienzo.height; this.par.actualiza(quieto ? 0 : dt, h, cam.fov); this.marcas.actualiza(); this.linea.actualiza(this.pos.s, m.vel / this.A.guia.ritmo, !menu && this.op.linea && !m.caida && this.estado === 'pista'); this.visera.actualiza(dt, id === 'casco' && !m.caida, cam, m);
    if ((this.tCu = (this.tCu ?? 1) + dt) > (dentroCasco ? .045 : .3)) { this.tCu = 0; const k = this.reloj; M.cuadro.pinta({ rpm: menu ? 0 : m.rpm, marcha: menu || (m.vel < .5 && m.gasEf < .05) ? 0 : m.marcha, kmh: Math.abs(m.vel) * 3.6, tiempo: k.corriendo ? mmss(k.t) : this.lugar.corto, mejor: k.mejor ? mmss(k.mejor.t) : '', gas: m.gasEf, freno: m.frenoDelEf, ay: m.ayudas, ajuste: this.op.ajuste, toca: this.tV < (this.tEl ?? 0), corta: { tc: this.hud.tcOn, abs: this.hud.absOn, cab: this.hud.cabOn } }); }
    if (!menu) { this.hud.actualiza(m, this.reloj, this.pos.s, this.op, this.fan); this.hud.apura(this.apuro, m.aguante); } this.r.render(this.escena, cam);
    const dd = Math.hypot(cam.position.x - m.p[0], cam.position.y - m.p[2], cam.position.z + m.p[1]), vr = this.dAnt !== undefined && dt > 0 && this.idAnt === cams.iTV ? clamp((dd - this.dAnt) / dt, -90, 90) : 0; this.dAnt = dd; this.idAnt = cams.iTV; this.sonido.actualiza(dt, m, { cam: id, d: dd, vr, activo: !quieto && !document.hidden });
  }

  cuadro = (ahora) => {
    if (this.manual) return; requestAnimationFrame(this.cuadro); this.entrada.lee(); this.menu.vivo(); const real = this.tAnt === undefined ? .016 : (ahora - this.tAnt) / 1000; if (this.pausado && ++this.nP % 8) return; if (!this.pausado) this.nP = 0; this.tAnt = ahora; const dt = clamp(real, 0, .1);
    if (this.estado !== 'menu' && !this.pausado) { this.simula(dt); if (this.estado === 'pista') this.entrada.siente(this.m); } this.dibuja(dt); this.mide(real);
  };
}

async function arranca(previo) {
  const av = globalThis.avance ?? (() => { }), J = new Juego();
  try { await J.carga(av); } catch (e) { console.error(e); const t = $('#t-carga'); t.textContent = /webgl/i.test(String(e?.message)) ? 'Este navegador no puede mostrar gráficos 3D (hace falta WebGL 2). Prueba con Chrome, Edge, Firefox o Safari al día.' : `No se ha podido cargar el juego: ${e?.message ?? e}`; $('#barra').hidden = true; return; }
  av(100); $('#carga').classList.add('fin'); setTimeout(() => $('#carga')?.remove(), 700); globalThis.tandas = J; prepara([...document.querySelectorAll('.baja')]).then((si) => { J.descarga = si; J.menu.mandos.estado(); }); if (previo?.enPista) { J.sale(); J.pausa(); } requestAnimationFrame(J.cuadro); globalThis.claude?.hot?.snapshot?.(() => ({ enPista: J.estado === 'pista' }));
}
const hot = globalThis.claude?.hot; if (hot?.ready) hot.ready(arranca); else arranca(hot?.data);
