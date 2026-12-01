/* =====================================================================
   DEFENSA ALGEBRAICA · 3) Mundo (simulación sobre un mapa plano)
   - La BASE está en el centro; los alienígenas llegan de TODAS las
     direcciones (por tierra y por aire).
   - 5 UNIDADES con roles: Terrestres, Pilotos (vuelan), Ingenieros,
     Médicos (drones: cúpula, curación por área, aturdimiento) y
     Bombarderos (cerca de la base, arma pesada + pistola).
   - Las unidades se despliegan hacia los aliens según sus prioridades.
   - Coordenadas: (x, y) sobre el plano del suelo; h = altura (voladores).
   - Object Pool, WaveDirector y Renderer separados (SRP).
   ===================================================================== */
const MUNDO = {W:600, H:600, suelo:172, base:{x:300, y:300, r:24, w:46}, radio:290};
const distP = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** Estructuras alrededor de la base: pista de despegue y aterrizaje (pilotos), taller de reparación (ingenieros) y estación médica. */
const ESTRUCTURAS = (() => { const B = {x:300, y:300}, P = (a, r) => ({x:B.x + Math.cos(a) * r, y:B.y + Math.sin(a) * r});
  return {pista:{...P(-0.35, 58), r:16, icon:'🛬', nombre:'Pista de despegue'}, taller:{...P(1.75, 56), r:12, icon:'🔧', nombre:'Taller de reparación'}, medica:{...P(3.85, 56), r:12, icon:'⛑️', nombre:'Estación médica'}}; })();
const VIDA_ALIEN = 4.2;            // aguantan bastantes disparos: sin potenciadores la pelea dura          // los alienígenas aguantan varios disparos (se ve la pelea)

class Pool {
  #libres = []; #crear;
  constructor(crear){ this.#crear = crear; }
  tomar(props){ return Object.assign(this.#libres.pop() ?? this.#crear(), props); }
  soltar(o){ this.#libres.push(o); }
}
class Energia {
  constructor(valor = 0, max = 100){ this.valor = valor; this.max = max; }
  agregar(n){ this.valor = Math.min(this.max, this.valor + n); }
  gastar(c){ if (this.valor < c) return false; this.valor -= c; return true; }
}
class Base {
  constructor(vidaMax){ this.vidaMax = vidaMax; this.vida = vidaMax; this.cd = 0; this.cds = {}; }
  get x(){ return MUNDO.base.x; } get y(){ return MUNDO.base.y; } get r(){ return MUNDO.base.r; } get h(){ return 0; }
  get cx(){ return MUNDO.base.x; } get cy(){ return MUNDO.base.y; } get derecha(){ return MUNDO.base.x + MUNDO.base.r; }
  dañar(n){ this.vida = Math.max(0, this.vida - n); }
}

/* ---------- Clima (cambia por oleada) ---------- */
const CLIMAS = {
  despejado:{icon:'🌙', name:'Noche despejada', desc:'Sin efectos.'},
  lluvia:   {icon:'🌧️', name:'Lluvia', desc:'Los proyectiles van más lentos.', balas:0.75},
  niebla:   {icon:'🌫️', name:'Niebla', desc:'Las armas ven menos lejos.', rango:0.6},
  nieve:    {icon:'❄️', name:'Nevada', desc:'Todos se mueven más lento.', vel:0.8},
  tormenta: {icon:'⛈️', name:'Tormenta', desc:'Caen rayos al azar (a enemigos y unidades).', rayos:true},
  viento:   {icon:'🌬️', name:'Viento', desc:'Los voladores van más rápido.', voladores:1.35},
};

/* ---------- Unidades ----------
   Las claves internas se conservan (equipo, potenciadores y fusiones guardados):
   fusilero = Terrestre · pesado = Piloto · granadero = Bombardero · medico · ingeniero. */
const SOLDADOS = {
  fusilero: {icon:'🪖', name:'Terrestre', rol:'terrestre', vida:8, vel:24, cuerpo:'#15803d', casco:'#166534',
    desc:'Va a por los aliens de tierra, los bombarderos y las naves de transporte. Débil ante las unidades aéreas.'},
  pesado:   {icon:'🛩️', name:'Piloto', rol:'piloto', vuela:true, vida:8, vel:46, cuerpo:'#475569', casco:'#1e293b', ataque:{dmg:1.6, cd:0.9, costo:1.3, rango:100, dano:'energia'},
    desc:'Pilota una nave: protege a médicos, ingenieros y bombarderos y caza naves enemigas. Débil ante los bombarderos enemigos. Si su nave está muy dañada, vuelve a la base a que la reparen.'},
  granadero:{icon:'💣', name:'Bombardero', rol:'bombardero', vida:8, vel:16, cuerpo:'#b45309', casco:'#78350f', ataque:{dmg:3.2, cd:2.4, costo:2.5, rango:230, dano:'explosivo', area:22, parabola:true},
    pistola:{dmg:0.35, cd:0.8, rango:30}, desc:'Se queda cerca de la base con su arma pesada (también derriba naves). Tiene una pistola débil para muy corta distancia. Débil cuerpo a cuerpo.'},
  medico:   {icon:'⛑️', name:'Médico', rol:'medico', vida:6, vel:26, cuerpo:'#e5e7eb', casco:'#dc2626', apoyo:{curar:3, cd:2, costo:1.5},
    desc:'No hace daño. Cura a todos (también a otros médicos) y suelta un dron a la vez: cúpula para un caído, curación por área o dardos aturdidores.'},
  ingeniero:{icon:'🔧', name:'Ingeniero', rol:'ingeniero', vida:12, vel:22, reduccion:0.4, cuerpo:'#ca8a04', casco:'#a16207', apoyo:{reparar:4, cd:3, costo:2}, golpe:{dmg:0.35, cd:1.1, rango:55},
    desc:'Muy resistente y casi sin daño. Defiende a los médicos y, en la zona de aterrizaje, repara la base y las naves de los pilotos que alcanzan a volver.'},
};
const EQUIPO = {
  fisico:   {icon:'🔫', name:'Balas', desc:'Daño físico. Bueno contra escuderos y saltadores; la armadura lo frena.'},
  energia:  {icon:'🔆', name:'Plasma', desc:'Daño de energía. Atraviesa armaduras; los escudos lo frenan.', mult:0.9},
  explosivo:{icon:'💥', name:'Explosivas', desc:'Daño explosivo en un área pequeña. Ideal contra grupos y voladores pesados.', mult:0.8, area:12},
};
const DEBILIDAD = {explorador:'explosivo', blindado:'energia', saltador:'fisico', acido:'explosivo', escudero:'fisico', excavador:'explosivo',
  nave:'explosivo', dron:'energia', bombardero:'explosivo', caza:'energia', portadrones:'explosivo', coloso:'energia', reina:'explosivo', acorazado:'energia', mente:'fisico'};
const MULT_DEBIL = 1.6;
/** Orden de despliegue: los médicos llegan con su escolta (ingeniero o terrestre). */
const ORDEN_RECLUTA = ['fusilero', 'fusilero', 'pesado', 'ingeniero', 'medico', 'granadero', 'fusilero', 'pesado', 'ingeniero'];
class Soldado {
  constructor(i, tipo, extraVida = 0, perfil = null){
    const d = SOLDADOS[tipo], vida = (perfil?.vida ?? d.vida) + extraVida, a = i * 2.4;
    Object.assign(this, {i, tipo, perfil, x:MUNDO.base.x + Math.cos(a) * (MUNDO.base.r + 6), y:MUNDO.base.y + Math.sin(a) * (MUNDO.base.r + 6), h:d.vuela ? 2 : 0,
      vida, vidaMax:vida, cds:{}, apoyoT:Math.random(), rumbo:a});
    this._def = perfil ? {...d, ataque:perfil.ataque ?? d.ataque, apoyo:perfil.apoyo ?? d.apoyo} : d;
  }
  get def(){ return this._def; }
  get rol(){ return SOLDADOS[this.tipo].rol; }
  get vuela(){ return !!SOLDADOS[this.tipo].vuela; }
  get cy(){ return this.y; }
}

/* ---------- Enemigos: propiedades + armas propias ---------- */
class Enemigo {
  constructor(props){ Object.assign(this, {congelado:0, fase:Math.random() * 6, vidaMax:props.vida, armas:[], escala:1, h:0}, props); this.armas = this.armas.map(a => ({t:a.cd * (0.5 + Math.random() * 0.5), ...a})); }
  get cy(){ return this.y; }
}
const E = (tipo, props) => new Enemigo({tipo, ...props, vida:props.vida * VIDA_ALIEN});
const jv = c => (1 + (c.vida - 1) * 0.5) * (c.jefeVida ?? 1);
const AIRE_FORMAS = ['nave', 'dron', 'bombardero', 'caza', 'portadrones', 'acorazado', 'mente'];
const TRANSPORTE = ['nave', 'portadrones'];
const ENEMIGOS = {
  // ---- Tierra ----
  explorador: (p, c) => E('explorador', {estado:'cae', vida:3 * c.vida, vel:12 * c.velocidad, dps:1.4, xp:4}),
  blindado:   (p, c) => E('blindado', {estado:'cae', vida:6 * c.vida, vel:8 * c.velocidad, dps:2.2, armadura:0.5, xp:8}),
  saltador:   (p, c) => E('saltador', {estado:'cae', vida:3 * c.vida, vel:20 * c.velocidad, dps:1.8, salta:true, xp:6}),
  acido:      (p, c) => E('acido', {estado:'cae', vida:4 * c.vida, vel:9 * c.velocidad, dps:1, xp:7, armas:[{tipo:'acido', rango:95, cd:2.2, dmg:1.5, objetivo:'soldados'}]}),
  escudero:   (p, c) => E('escudero', {estado:'cae', vida:5 * c.vida, vel:9 * c.velocidad, dps:1.6, escudo:0.6, xp:7}),
  excavador:  (p, c) => E('excavador', {estado:'camina', bajoTierra:true, vida:5 * c.vida, vel:15 * c.velocidad, dps:2.5, xp:8}),
  // ---- Aire ----
  nave:       (p, c) => E('nave', {vuela:true, h:46, vida:7 * c.vida, vel:16 * c.velocidad, soltar:2.5, xp:12}),
  dron:       (p, c) => E('dron', {vuela:true, h:26, kamikaze:true, vida:2 * c.vida, vel:34 * c.velocidad, dano:6, xp:6}),
  bombardero: (p, c) => E('bombardero', {vuela:true, h:50, vida:6 * c.vida, vel:14 * c.velocidad, xp:10, armas:[{tipo:'bomba', cd:2.2, dmg:3, area:16}]}),
  caza:       (p, c) => E('caza', {vuela:true, h:38, vida:4 * c.vida, vel:30 * c.velocidad, flota:150, xp:9, armas:[{tipo:'laser', rango:150, cd:1.8, dmg:2, objetivo:'soldados'}]}),
  portadrones:(p, c) => E('portadrones', {vuela:true, h:60, vida:14 * c.vida, vel:7 * c.velocidad, flota:210, xp:18, armas:[{tipo:'invocar', invoca:'dron', cd:6}]}),
  // ---- Jefes ----
  coloso:     (p, c) => E('coloso', {jefe:true, name:'Coloso', estado:'camina', vida:120 * jv(c), vel:5, dps:6, armadura:0.3, escala:2.6, xp:60, armas:[{tipo:'roca', rango:200, cd:4, dmg:6, objetivo:'base'}]}),
  reina:      (p, c) => E('reina', {jefe:true, name:'Reina del enjambre', estado:'camina', vida:100 * jv(c), vel:4, dps:3, escala:2.4, para:170, xp:60,
                armas:[{tipo:'invocar', invoca:'explorador', cd:5}, {tipo:'acido', rango:120, cd:2.5, dmg:2, objetivo:'soldados'}]}),
  acorazado:  (p, c) => E('acorazado', {jefe:true, name:'Acorazado orbital', vuela:true, h:70, vida:150 * jv(c), vel:6, flota:170, escala:2.4, xp:70,
                armas:[{tipo:'laser', rango:200, cd:2.5, dmg:4, objetivo:'base'}, {tipo:'invocar', invoca:'caza', cd:7}]}),
  mente:      (p, c) => E('mente', {jefe:true, name:'Mente maestra', vuela:true, h:60, vida:110 * jv(c), vel:5, flota:160, escala:2.2, escudoMental:true, escudoT:0, xp:80,
                armas:[{tipo:'rayo', rango:210, cd:3, dmg:3, objetivo:'soldados'}, {tipo:'invocar', invoca:'dron', cd:8}]}),
};
const JEFES = ['coloso', 'reina', 'acorazado', 'mente'];
const TABLA_APARICION = [
  ['explorador', 0, 5], ['saltador', 1, 2], ['nave', 1, 1.5], ['blindado', 3, 2], ['acido', 3, 2], ['dron', 3, 1.5],
  ['escudero', 4, 2], ['bombardero', 4, 1.5], ['excavador', 5, 2], ['caza', 6, 1.5], ['portadrones', 8, 1],
];
const formaDe = e => e.forma ?? e.tipo;
/** Coloca un alienígena en el borde del mapa, en el ángulo `a` (llega desde cualquier dirección). */
function ponerEnBorde(e, a){
  const R = MUNDO.radio + (e.vuela ? 20 : 0);
  e.x = MUNDO.base.x + Math.cos(a) * R; e.y = MUNDO.base.y + Math.sin(a) * R;
  if (!e.vuela && e.estado === 'cae') e.h = 70;
  return e;
}

/* ---------- Arma del jugador (torreta de la base) ---------- */
class Arma {
  constructor(bonus){ this.bonus = bonus; this.id = bonus.id + Math.random(); }
  get p(){ return this.bonus.props; }
  get s(){ return this.bonus.stats; }
  update(dt, m){
    const o = m.base;
    o.cds[this.id] = (o.cds[this.id] ?? Math.random() * 0.4) - dt;
    if (o.cds[this.id] > 0) return;
    const desde = {x:o.x, y:o.y, h:20};
    const primero = m.elegir({alcance:this.p.alcance, desde, rango:220});
    if (!primero){ o.cds[this.id] = 0.2; return; }
    if (!m.energia.gastar(this.s.costo * m.loadout.efecto('ahorro', 1))){ o.cds[this.id] = 0.35; m.sinEnergia = true; return; }
    o.cds[this.id] = this.s.cd;
    const golpe = {dmg:this.s.dmg, dano:this.p.dano, efecto:this.p.efecto, alcance:this.p.alcance, area:this.p.objetivo === 'area' ? this.s.area : 0};
    m.disparar({x:desde.x, y:desde.y, h:desde.h, obj:primero, golpe, vel:220, color:'#e5e7eb', r:1.4});
  }
}

/* ---------- Director de oleadas: los alienígenas llegan desde todo el borde ---------- */
class WaveDirector {
  constructor(cfg, rng){ this.cfg = cfg; this.rng = rng; this.t = 1.0; this.problemasResueltos = 0; this.generados = 0; this.jefeT = cfg.jefe ? 4 : null; }
  /** Si el problema no está resuelto pero hay ⚡ energía, la oleada puede terminar igual (el problema sigue en la siguiente). */
  faltaProblema(m = this.m){ return this.problemasResueltos < this.cfg.problemas && !((m?.energia?.valor ?? 0) >= 1); }
  get generando(){ return this.faltaProblema() || this.generados < this.cfg.minimo || this.jefeT !== null; }
  update(dt, m){
    this.m = m;
    if (this.jefeT !== null && (this.jefeT -= dt) <= 0){
      const j = ponerEnBorde(ENEMIGOS[this.cfg.jefe](0, this.cfg), this.rng.next() * Math.PI * 2); if (!j.vuela){ j.estado = 'camina'; j.h = 0; }
      m.enemigos.push(j); m.anuncio = `👹 ¡${j.name}!`; m.sacudir(0.6); this.jefeT = null;
    }
    if (!(this.faltaProblema(m) || this.generados < this.cfg.minimo) || (this.t -= dt) > 0) return;
    this.t = this.cfg.intervalo * (0.7 + this.rng.next() * 0.6) * (this.generados >= this.cfg.minimo ? BALANCE.esperaExtra : 1);
    if (m.enemigos.length >= 36) return;
    this.generados++;
    const t = this.cfg.t, voladores = m.enemigos.filter(e => e.vuela).length;
    const esAire = id => AIRE_FORMAS.includes(FORMA_DE[id] ?? id);
    const opciones = [...TABLA_APARICION, ...(this.cfg.extra ?? [])].filter(([id, desde]) => t >= desde && (voladores < 7 || !esAire(id)));
    let r = this.rng.next() * opciones.reduce((s, o) => s + o[2], 0), id = opciones[0][0];
    for (const [k, , w] of opciones){ if ((r -= w) <= 0){ id = k; break; } }
    const grupo = Math.min(36 - m.enemigos.length, 2 + this.rng.int(0, 1 + Math.floor((this.cfg.q ?? t) / 1.5))), ang = this.rng.next() * Math.PI * 2;
    for (let g = 0; g < grupo; g++){
      const e = ponerEnBorde(ENEMIGOS[id](0, this.cfg), ang + (g - grupo / 2) * 0.22 + (this.rng.next() - 0.5) * 0.15);   // cada uno por su lado
      e.x += (this.rng.next() - 0.5) * 18; e.y += (this.rng.next() - 0.5) * 18; e.retraso = g * 0.6;
      if (!e.armas.length && !e.jefe && this.rng.next() < Math.min(0.95, BALANCE.disparan + 0.05 * (this.cfg.q ?? t)))   // casi todos disparan (se ve la pelea)
        e.armas = [{t:1.5 + this.rng.next() * 2, tipo:'acido', rango:e.vuela ? 140 : 110, cd:2.6 + this.rng.next(), dmg:+(0.9 * Math.sqrt(this.cfg.vida)).toFixed(2), objetivo:this.rng.next() < 0.5 ? 'base' : 'soldados'}];
      m.enemigos.push(e); if (g) this.generados++;
    }
  }
  terminada(m){ this.m = m; return !this.generando && !m.enemigos.length; }
}

/* ---------- Mundo ---------- */
class World {
  enemigos = []; soldados = []; balas = []; balasEnemigas = []; particulas = []; rayos = []; textos = []; drones = [];
  eventos = [];   // disparos y explosiones para el dibujo 3D
  evento(e){ if (this.eventos.length < 60) this.eventos.push(e); }
  #balas = new Pool(() => ({})); #parts = new Pool(() => ({}));
  constructor({bus, loadout, energia, base, extraSoldados = 0, mej = () => 0, torreta = 0, peloton = null, soldadosOk = () => true, perfil = null, titular = null, potencia = () => null, fx = () => null, fusionesDe = () => 0}){
    Object.assign(this, {fusionesDe, fx, potencia, perfil, titular, soldadosOk, peloton, bus, loadout, energia, base, extraSoldados, mej, torreta}); this.tiposSoldado = new Set();
    this.reclutarT = 0.8; this.reclutados = 0; this.vistos = {}; this.tiempoSinEnergia = 0; this.tiempo = 0; this.bajasPropias = 0; this.armas = []; this.clima = CLIMAS.despejado; this.rayoT = 6; this.flash = 0; this.shake = 0; this.anuncio = null;
    this.sincronizarArmas();
  }
  get aliens(){ return this.enemigos.filter(e => !e.vuela); }
  get naves(){ return this.enemigos.filter(e => e.vuela); }
  get jefe(){ return this.enemigos.find(e => e.jefe); }
  sincronizarArmas(){ this.armas = this.loadout.armas.map(b => new Arma(b)); }
  get capacidad(){ return 8 + this.extraSoldados + this.loadout.efecto('soldados', 0); }
  ponerClima(id){ this.clima = CLIMAS[id]; }
  debilitarJefes(){ this.enemigos.filter(e => e.escudoMental).forEach(e => { e.escudoT = 7; this.texto(e.x, e.y, '🧠 ¡Escudo abierto!', '#f0abfc', 1.5); }); }
  sacudir(s){ this.shake = Math.max(this.shake, s); }
  get rangoClima(){ return this.clima.rango ?? 1; }

  update(dt, director){
    if (this.sinEnergia) this.tiempoSinEnergia += dt; this.tiempo += dt;
    this.sinEnergia = false;
    director.update(dt, this);
    for (const e of this.enemigos) if (!e.contado){ e.contado = true; this.vistos[e.tipo] = (this.vistos[e.tipo] ?? 0) + 1; }
    const L = this.loadout, C = this.clima, lento = L.efecto('lentitud', 1) * (C.vel ?? 1);
    this.flash = Math.max(0, this.flash - dt * 3); this.shake = Math.max(0, this.shake - dt);
    this.base.vida = Math.min(this.base.vidaMax, this.base.vida + L.efecto('regen', 0) * dt);
    this.reclutar(dt);
    for (const s of this.soldados){ const rg = (s.perfil?.regen ?? 0) + (s.regenExtra ?? 0); if (rg && !s.caido) s.vida = Math.min(s.vidaMax, s.vida + rg * dt); }
    const curar = L.efecto('curar', 0);
    if (curar) this.soldados.forEach(s => { if (!s.caido) s.vida = Math.min(s.vidaMax, s.vida + curar * dt); });
    this.moverUnidades(dt);
    this.accionesUnidades(dt);
    for (const s of this.soldados) if (!s.caido && distP(s, ESTRUCTURAS.medica) < 16) s.vida = Math.min(s.vidaMax, s.vida + 0.35 * dt);   // la estación médica cura poco a poco
    this.moverDrones(dt);
    // La base dispara sola (gratis, débil) solo si no hay unidades
    if (!this.soldados.length && (this.base.cd -= dt) <= 0){
      const o = this.elegir({alcance:'ambos', desde:{x:this.base.x, y:this.base.y}, rango:160});
      if (o){ this.base.cd = 1.3; this.disparar({x:this.base.x, y:this.base.y, h:22, obj:o, golpe:{dmg:1 + this.torreta, dano:'fisico'}, vel:200, color:'#e5e7eb', r:1.4}); }
    }
    const torre = L.efecto('torreta', 0);                               // táctico Torreta de apoyo
    if (torre && this.soldados.length && (this.base.cdT = (this.base.cdT ?? 1) - dt) <= 0){
      const o = this.elegir({alcance:'ambos', desde:{x:this.base.x, y:this.base.y}, rango:170});
      this.base.cdT = o ? 1.4 : 0.3;
      if (o) this.disparar({x:this.base.x, y:this.base.y, h:24, obj:o, golpe:{dmg:torre, dano:'energia'}, vel:230, color:'#7dd3fc', r:1.6, fx:{forma:'orbe', color:'#7dd3fc', estela:1}, hist:[]});
    }
    this.armas.forEach(a => a.update(dt, this));
    if (C.rayos && (this.rayoT -= dt) <= 0){                           // tormenta
      this.rayoT = 4 + Math.random() * 4; this.flash = 1;
      const cand = [...this.visibles('ambos'), ...this.soldados.filter(s => !s.caido && Math.random() < 0.25)];
      const v = cand[Math.floor(Math.random() * cand.length)];
      if (v){ this.rayos.push({puntos:[{x:v.x + 6, y:v.y, h:220}, {x:v.x - 4, y:v.y, h:(v.h ?? 0) + 60}, {x:v.x, y:v.y, h:v.h ?? 0}], t:0.25, color:'#fef9c3'});
        if (v instanceof Soldado) this.dañarSoldado(v, 3); else this.golpear(v, {dmg:4, dano:'energia'}); }
    }
    // Red de seguridad: si nadie recibe daño en 20 s, los que quedan van directo a la base
    if (!director.generando && this.enemigos.length){
      const hp = this.enemigos.reduce((t, e) => t + e.vida, 0);
      if (hp < (this.hpPrevio ?? Infinity) - 0.01){ this.hpPrevio = hp; this.quietoT = 0; }
      else if ((this.quietoT = (this.quietoT ?? 0) + dt) > 20){ this.quietoT = 0; this.hpPrevio = hp; for (const e of this.enemigos){ e.flota = e.flota ? 60 : e.flota; e.para = e.para ? 60 : e.para; e.bajoTierra = false; e.apurado = true; } }
    } else { this.hpPrevio = Infinity; this.quietoT = 0; }
    this.moverEnemigos(dt, lento);
    this.moverProyectiles(dt);
    for (const p of this.particulas){ p.x += p.vx * dt; p.y += p.vy * dt; p.h = Math.max(0, p.h + p.vh * dt); p.vh -= 90 * dt; p.t -= dt; }
    this.particulas = this.particulas.filter(p => p.t > 0 ? true : (this.#parts.soltar(p), false));
    this.rayos = this.rayos.filter(r => (r.t -= dt) > 0);
    this.textos = this.textos.filter(t => (t.sube += 16 * dt, (t.t -= dt) > 0));
    for (const e of this.enemigos.filter(e => e.vida <= 0)){
      this.enemigos.splice(this.enemigos.indexOf(e), 1);
      this.explosion(e.x, e.y, COLOR_ENEMIGO[e.tipo] ?? e.color ?? '#86efac', e.jefe ? 60 : e.vuela ? 20 : 12, e.h);
      if (e.jefe){ this.sacudir(0.8); this.anuncio = `🏆 ¡${e.name} derrotado!`; }
      if (!e.sinXP) this.bus.emit('enemigo-muerto', {tipo:e.tipo, xp:e.xp, jefe:!!e.jefe, por:e.ultimoGolpe});
      const iman = this.loadout.efecto('energiaBaja', 0); if (iman){ this.energia.agregar(iman * (e.jefe ? 10 : 1)); this.texto(e.x, e.y, `+${+(iman * (e.jefe ? 10 : 1)).toFixed(1)}⚡`, '#fde047', 0.6); }
    }
    // Unidades caídas: con un médico en el campo quedan en el suelo un rato (se pueden salvar); si no, mueren
    const hayMedico = this.soldados.some(s => s.rol === 'medico' && !s.caido);
    for (const s of this.soldados.filter(s => s.vida <= 0 && !s.caido)){
      if (hayMedico && s.rol !== 'medico' || this.soldados.some(x => x !== s && x.rol === 'medico' && !x.caido)){ s.caido = 12; s.vida = 0; s.golpesCaido = 0; this.texto(s.x, s.y, '🆘 ¡Caído!', '#fca5a5', 1); }
      else s.muerto = true;
    }
    for (const s of this.soldados){ if (s.caido && (s.caido -= dt) <= 0) s.muerto = true; }
    for (const s of this.soldados.filter(s => s.muerto)){ this.bajasPropias++; this.soldados.splice(this.soldados.indexOf(s), 1); this.explosion(s.x, s.y, '#fca5a5', 8, s.h); this.drones = this.drones.filter(d => d.objetivo !== s); }
    if (this.base.vida <= 0) this.bus.emit('base-destruida');
  }

  reclutar(dt){
    const L = this.loadout;
    if (this.soldados.length >= this.capacidad || (this.reclutarT -= dt) > 0) return;
    if (this.reclutados >= this.capacidad && !this.energia.gastar(BALANCE.costoRecluta)){ this.reclutarT = 0.5; this.sinEnergia = true; return; }   // el pelotón inicial es gratis
    this.reclutarT = 2.2 * L.efecto('reclutar', 1);
    const libre = [...Array(this.capacidad).keys()].find(i => !this.soldados.some(s => s.i === i));
    const orden = this.peloton?.orden?.length ? this.peloton.orden : ORDEN_RECLUTA;
    let quien = orden[this.reclutados++ % orden.length];
    if (!SOLDADOS[quien]) quien = tipoDeUid(quien);
    let perfil = this.perfil ? this.perfil(this.titular(quien)) : null, tipo = perfil?.tipo ?? quien;
    if (!this.soldadosOk(tipo)){ tipo = 'fusilero'; perfil = this.perfil ? this.perfil(this.titular('fusilero')) : null; }
    const nuevo = new Soldado(libre, tipo, L.efecto('vidaSoldado', 0), perfil); nuevo.mult = 1 + 0.15 * this.mej('sold-' + tipo);
    nuevo.vidaMax *= nuevo.mult * (tipo === 'ingeniero' ? 1.4 : 1);
    const ep = perfil && this.potencia(perfil.armaId); if (ep){ nuevo.vidaMax *= 1 + ep.vida; nuevo.regenExtra = ep.regen; }
    nuevo.vida = nuevo.vidaMax; this.soldados.push(nuevo); this.tiposSoldado.add(tipo);
    this.texto(nuevo.x, nuevo.y, `+${SOLDADOS[tipo].icon}`, '#bbf7d0');
  }

  /* ---- Unidades: a dónde van ---- */
  /** ¿Esta unidad puede (y quiere) atacar a este alien? */
  puedeAtacar(s, e){
    if (e.bajoTierra || (e.estado === 'cae' && e.h > 20)) return false;
    const f = formaDe(e);
    if (s.rol === 'terrestre') return !e.vuela || f === 'bombardero' || TRANSPORTE.includes(f) || e.jefe;   // no alcanza a cazas ni drones
    if (s.rol === 'bombardero') return true;
    return true;
  }
  /** Objetivo según el rol de la unidad. */
  objetivoDe(s){
    const vivos = this.enemigos.filter(e => this.puedeAtacar(s, e)); if (!vivos.length) return null;
    const cerca = (lista, ref = s) => lista.reduce((a, b) => !a || distP(b, ref) < distP(a, ref) ? b : a, null);
    if (s.rol === 'terrestre'){
      const pri = vivos.filter(e => !e.vuela || formaDe(e) === 'bombardero' || TRANSPORTE.includes(formaDe(e)));
      return cerca(pri.length ? pri : vivos);
    }
    if (s.rol === 'piloto'){                                             // protege a médicos, ingenieros y bombarderos
      const protegidos = this.soldados.filter(x => ['medico', 'ingeniero', 'bombardero'].includes(x.rol));
      const amenaza = vivos.filter(e => protegidos.some(p => distP(e, p) < 70));
      if (amenaza.length) return cerca(amenaza);
      const naves = vivos.filter(e => e.vuela); if (naves.length) return cerca(naves);
      return cerca(vivos);
    }
    if (s.rol === 'bombardero'){ const enRango = vivos.filter(e => distP(e, this.base) < 250); return cerca(enRango.length ? enRango : vivos, this.base); }
    if (s.rol === 'ingeniero'){ const r = vivos.filter(e => distP(e, s) < 70); return r.length ? cerca(r) : null; }
    return null;
  }
  /** Punto de guardia alrededor de la base (cada unidad el suyo). */
  guardia(s, radio){ const a = s.i * 2.39996; return {x:this.base.x + Math.cos(a) * radio, y:this.base.y + Math.sin(a) * radio}; }
  ir(s, p, vel, dt, parar = 2){
    const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy); if (d <= parar) return true;
    const paso = Math.min(d - parar, vel * dt); s.x += dx / d * paso; s.y += dy / d * paso; s.rumbo = Math.atan2(dy, dx); s.mueve = true; return false;
  }
  /** Cada unidad se acerca a su objetivo por su propio ángulo (no todas en fila). */
  puntoAtaque(s, o, dist){
    const a = Math.atan2(s.y - o.y, s.x - o.x) + ((s.i * 0.618) % 1 - 0.5) * 1.1;
    return {x:o.x + Math.cos(a) * dist, y:o.y + Math.sin(a) * dist};
  }
  moverUnidades(dt){
    const C = this.clima, frio = C.vel ?? 1;
    for (const s of this.soldados){
      s.mueve = false;
      if (s.vuela) s.h += ((s.aterrizado ? 2 : 32) - s.h) * Math.min(1, dt * 2);
      if (s.caido) continue;
      const vel = SOLDADOS[s.tipo].vel * frio, alc = (s.def.ataque?.rango ?? 60) * this.rangoClima;
      switch (s.rol){
        case 'bombardero': {                                             // siempre cerca de la base
          const o = s.objetivo = this.objetivoDe(s), cuerpo = o && distP(o, s) < 26;
          const p = cuerpo ? {x:s.x + (s.x - o.x), y:s.y + (s.y - o.y)} : this.guardia(s, 34);   // si se le acercan, retrocede
          if (distP(p, this.base) > 48){ const k = 48 / distP(p, this.base); p.x = this.base.x + (p.x - this.base.x) * k; p.y = this.base.y + (p.y - this.base.y) * k; }
          this.ir(s, p, vel, dt); break;
        }
        case 'piloto': {
          s.aterrizado = false;
          if (s.vida < s.vidaMax * 0.35 || (s.reparando && s.vida < s.vidaMax * 0.9)){     // vuelve a la zona de aterrizaje a que la reparen
            s.reparando = true; s.objetivo = null;
            const P = ESTRUCTURAS.pista, a = s.i * 1.9, slot = {x:P.x + Math.cos(a) * 7, y:P.y + Math.sin(a) * 7};
            if (this.ir(s, slot, vel * 1.2, dt)){ s.aterrizado = true; s.vida = Math.min(s.vidaMax, s.vida + 0.25 * dt); }   // aterriza en la pista
            break;
          }
          s.reparando = false;
          const o = s.objetivo = this.objetivoDe(s);
          if (o) this.ir(s, this.puntoAtaque(s, o, alc * 0.7), vel, dt); else this.ir(s, this.guardia(s, 70), vel, dt);
          break;
        }
        case 'medico': {                                                 // va detrás de su escolta (ingeniero o terrestre)
          const caido = this.soldados.filter(x => x.caido && x !== s).sort((a, b) => distP(a, s) - distP(b, s))[0];
          const escolta = this.soldados.filter(x => !x.caido && (x.rol === 'ingeniero' || x.rol === 'terrestre')).sort((a, b) => distP(a, s) - distP(b, s))[0];
          const herido = this.soldados.filter(x => !x.caido && x !== s && x.vida < x.vidaMax * 0.6 && !x.vuela).sort((a, b) => a.vida / a.vidaMax - b.vida / b.vidaMax)[0];
          const meta = caido && distP(caido, this.base) < 200 ? caido : herido ?? escolta;
          if (meta){ const k = meta === escolta ? 14 : 18, dx = this.base.x - meta.x, dy = this.base.y - meta.y, d = Math.hypot(dx, dy) || 1;
            this.ir(s, {x:meta.x + dx / d * k, y:meta.y + dy / d * k}, vel, dt); }
          else { const M = ESTRUCTURAS.medica, a = s.i * 2.1; this.ir(s, {x:M.x + Math.cos(a) * 9, y:M.y + Math.sin(a) * 9}, vel, dt); }   // espera en la estación médica
          break;
        }
        case 'ingeniero': {
          const piloto = this.soldados.find(x => x.rol === 'piloto' && x.reparando);
          const medico = this.soldados.filter(x => x.rol === 'medico' && !x.caido).sort((a, b) => distP(a, s) - distP(b, s))[0];
          const o = s.objetivo = this.objetivoDe(s);
          if (piloto){ const P = ESTRUCTURAS.pista; this.ir(s, {x:P.x - 6 + s.i % 3 * 4, y:P.y + 12}, vel, dt); }   // a la pista: repara las naves que aterrizan
          else if (this.base.vida < this.base.vidaMax * 0.6){ const T = ESTRUCTURAS.taller; this.ir(s, {x:T.x + (s.i % 3 - 1) * 6, y:T.y}, vel, dt); }   // al taller: repara la base
          else if (medico){ const dx = medico.x - this.base.x, dy = medico.y - this.base.y, d = Math.hypot(dx, dy) || 1; this.ir(s, {x:medico.x + dx / d * 10, y:medico.y + dy / d * 10}, vel, dt); }   // delante del médico
          else if (o) this.ir(s, o, vel, dt, 40);
          else { const T = ESTRUCTURAS.taller; this.ir(s, {x:T.x + (s.i % 3 - 1) * 7, y:T.y + 8}, vel, dt); }
          break;
        }
        default: {                                                       // terrestre
          const o = s.objetivo = this.objetivoDe(s);
          if (o) this.ir(s, this.puntoAtaque(s, o, alc * 0.8), vel, dt); else this.ir(s, this.guardia(s, 60), vel, dt);
        }
      }
      const R = MUNDO.radio - 6, dx = s.x - this.base.x, dy = s.y - this.base.y, d = Math.hypot(dx, dy);   // dentro del mapa
      if (d > R){ s.x = this.base.x + dx / d * R; s.y = this.base.y + dy / d * R; }
    }
    // Separación: que no se encimen
    for (let i = 0; i < this.soldados.length; i++) for (let j = i + 1; j < this.soldados.length; j++){
      const a = this.soldados[i], b = this.soldados[j]; if (a.vuela !== b.vuela) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d > 0.01 && d < 7){ const k = (7 - d) / 2 / d; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; }
    }
  }

  /* ---- Unidades: qué hacen (disparar, curar, reparar, drones) ---- */
  potenciadoresDe(s){
    const ep = {...((s.perfil && this.potencia(s.perfil.armaId)) || {dmg:0, cd:0, rango:0, area:0, perf:0, crit:0, extra:0, costo:0})}, pas = s.perfil?.pasiva ?? {};
    for (const k of ['dmg', 'cd', 'rango', 'area', 'perf', 'crit', 'costo']) ep[k] = (ep[k] ?? 0) + (pas[k] ?? 0);
    ep.crit += this.loadout.efecto('critico', 0);
    if (pas.congelaProb && Math.random() < pas.congelaProb) ep.congela = true;
    return ep;
  }
  accionesUnidades(dt){
    for (const s of this.soldados){
      if (s.caido) continue;
      const d = s.def, ep = this.potenciadoresDe(s);
      if (s.furiaT > 0){ s.furiaT -= dt; ep.cd -= 0.5; }
      if (s.escudoT > 0) s.escudoT -= dt;
      this.activas(s, dt);
      if (s.rol === 'medico'){ this.medico(s, dt, ep); continue; }
      if (s.rol === 'ingeniero'){ this.ingeniero(s, dt, ep); continue; }
      if (s.rol === 'piloto' && s.reparando) continue;
      if (s.rol === 'bombardero'){                                       // pistola: solo muy cerca, poquito daño
        const P = SOLDADOS.granadero.pistola, cerca = this.enemigos.find(e => !e.vuela && !e.bajoTierra && distP(e, s) < P.rango);
        if (cerca && (s.pistolaT = (s.pistolaT ?? 0) - dt) <= 0){ s.pistolaT = P.cd; this.disparar({x:s.x, y:s.y, h:6, obj:cerca, golpe:{dmg:P.dmg, dano:'fisico', por:s.tipo}, vel:260, color:'#e5e7eb', r:0.8}); }
      }
      if (!d.ataque || (s.apoyoT -= dt) > 0) continue;
      const o = s.objetivo ?? this.objetivoDe(s), alc = d.ataque.rango * (1 + ep.rango) * this.rangoClima;
      if (!o || distP(o, s) > alc){ s.apoyoT = 0.25; continue; }
      if (!this.energia.gastar(d.ataque.costo * Math.max(0.2, 1 + ep.costo) * this.loadout.efecto('ahorro', 1))){ s.apoyoT = 0.4; this.sinEnergia = true; continue; }
      s.apoyoT = d.ataque.cd * Math.max(0.35, 1 + ep.cd);
      this.atacar(s, o, d.ataque, ep);
    }
  }
  atacar(s, o, A, ep){
    const eq = s.perfil ? A.dano : this.equipoDe(s.tipo), Q = s.perfil ? {} : EQUIPO[eq] ?? {};
    const critico = Math.random() < ep.crit, dmg = A.dmg * (s.mult ?? 1) * (eq === A.dano ? 1 : Q.mult ?? 1) * (1 + ep.dmg) * (critico ? 2 : 1);
    const parabola = !!A.parabola && !o.vuela;                         // contra naves, el arma pesada lanza misiles rectos
    s.rumbo = Math.atan2(o.y - s.y, o.x - s.x);
    for (let k = 0; k <= ep.extra; k++){
      const fx = s.perfil ? {...this.fx(s.perfil.armaId), ...(s.perfil.bala ? {color:s.perfil.bala} : {})} : null;
      this.disparar({x:s.x, y:s.y, h:(s.h ?? 0) + 7 + k, obj:o, golpe:{dmg, dano:eq, area:Math.max(A.area ?? 0, Q.area ?? 0) + ep.area, alcance:'ambos', perf:ep.perf, efecto:ep.congela ? 'congelar' : undefined, por:s.tipo, critico},
        parabola, vel:(parabola ? 120 : 260) * (1 - k * 0.08), fx, hist:fx?.estela ? [] : null, color:critico ? '#fde047' : fx?.color ?? (A.area ? '#fb923c' : '#e5e7eb'), r:(critico ? 1.6 : 1) * (fx?.r ?? 1) * (A.area ? 1.8 : 1.1), por:s});
    }
  }
  /** Médico: cura (a todos, también a otros médicos), levanta caídos y suelta UN dron a la vez. */
  medico(s, dt, ep){
    const A = s.def.apoyo; if (!A) return;
    const enZona = this.drones.some(d => d.tipo === 'cura' && distP(d, s) < 34);
    if ((s.apoyoT -= dt) <= 0){
      const caido = this.soldados.find(x => x.caido && distP(x, s) < 30);
      if (caido){ s.apoyoT = A.cd; caido.caido = 0; caido.vida = caido.vidaMax * 0.35; this.drones = this.drones.filter(d => d.objetivo !== caido); this.texto(caido.x, caido.y, '💚 ¡De pie!', '#86efac'); this.bus.emit('xp-tipo', {tipo:s.tipo, xp:3}); }
      else {
        const herido = this.soldados.filter(x => !x.caido && x.vida < x.vidaMax && distP(x, s) < 45).sort((a, b) => a.vida / a.vidaMax - b.vida / b.vidaMax)[0];
        if (herido && this.energia.gastar(A.costo)){ s.apoyoT = A.cd * Math.max(0.35, 1 + ep.cd);
          herido.vida = Math.min(herido.vidaMax, herido.vida + A.curar * (s.mult ?? 1) * (1 + ep.dmg) * (enZona ? 1.5 : 1));   // el dron de curación acelera al médico
          this.rayos.push({puntos:[{x:s.x, y:s.y, h:8}, {x:herido.x, y:herido.y, h:(herido.h ?? 0) + 8}], t:0.25, color:'#86efac'});
          this.texto(herido.x, herido.y, '+❤', '#86efac'); this.bus.emit('xp-tipo', {tipo:s.tipo, xp:1.5}); }
        else s.apoyoT = 0.4;
      }
    }
    // Drones: uno a la vez
    if (this.drones.some(d => d.dueño === s) || (s.dronT = (s.dronT ?? 3) - dt) > 0) return;
    const caido = this.soldados.find(x => x.caido && !this.drones.some(d => d.objetivo === x) && distP(x, s) < 150);
    const heridos = this.soldados.filter(x => !x.caido && x.vida < x.vidaMax * 0.8 && distP(x, s) < 60);
    const amenaza = this.enemigos.filter(e => !e.bajoTierra && !e.vuela && distP(e, s) < 90);
    let d = null;
    if (caido) d = {tipo:'cupula', objetivo:caido, t:12};
    else if (heridos.length >= 2){ const c = heridos.reduce((p, x) => ({x:p.x + x.x / heridos.length, y:p.y + x.y / heridos.length}), {x:0, y:0}); d = {tipo:'cura', destino:c, t:6}; }
    else if (amenaza.length) d = {tipo:'aturdir', objetivos:amenaza.sort((a, b) => distP(a, s) - distP(b, s)).slice(0, 3), t:3, dardos:3};
    if (!d) return;
    s.dronT = 8; this.drones.push({...d, dueño:s, x:s.x, y:s.y, h:10});
    this.texto(s.x, s.y, {cupula:'🛡️ Dron cúpula', cura:'💚 Dron de curación', aturdir:'⚡ Dron aturdidor'}[d.tipo], '#a7f3d0', 0.9);
  }
  moverDrones(dt){
    for (const d of this.drones){
      d.t -= dt; d.h += (16 - d.h) * Math.min(1, dt * 3);
      const meta = d.tipo === 'cupula' ? d.objetivo : d.tipo === 'cura' ? d.destino : d.objetivos?.[0];
      if (meta) this.ir(d, meta, 60, dt, d.tipo === 'aturdir' ? 40 : 1);
      if (d.tipo === 'cura') for (const x of this.soldados) if (!x.caido && distP(x, d) < 32) x.vida = Math.min(x.vidaMax, x.vida + 0.6 * dt);
      if (d.tipo === 'aturdir' && d.dardos > 0 && meta && distP(d, meta) < 50 && (d.dardoT = (d.dardoT ?? 0) - dt) <= 0){
        const o = d.objetivos[(3 - d.dardos) % d.objetivos.length]; d.dardos--; d.dardoT = 0.3;
        if (o && o.vida > 0){ o.congelado = o.jefe ? 1.2 : 2.5; this.rayos.push({puntos:[{x:d.x, y:d.y, h:d.h}, {x:o.x, y:o.y, h:o.h + 6}], t:0.2, color:'#a5f3fc'}); this.texto(o.x, o.y, '💫', '#a5f3fc', 0.6); }
      }
      if (d.tipo === 'cupula' && !d.objetivo.caido) d.t = 0;
    }
    this.drones = this.drones.filter(d => d.t > 0 && d.dueño.vida > 0 && !d.dueño.muerto);
  }
  /** Ingeniero: repara la base y las naves que aterrizan; casi no hace daño, pero aguanta mucho. */
  ingeniero(s, dt, ep){
    const A = s.def.apoyo, G = SOLDADOS.ingeniero.golpe;
    if ((s.golpeT = (s.golpeT ?? 0) - dt) <= 0){
      const o = s.objetivo ?? this.objetivoDe(s);
      if (o && distP(o, s) < G.rango){ s.golpeT = G.cd; this.disparar({x:s.x, y:s.y, h:6, obj:o, golpe:{dmg:G.dmg * (1 + ep.dmg), dano:'fisico', por:s.tipo}, vel:240, color:'#fde68a', r:0.8}); }
    }
    if (!A || (s.apoyoT -= dt) > 0) return;
    const nave = this.soldados.find(x => x.rol === 'piloto' && x.aterrizado && x.vida < x.vidaMax && distP(x, s) < 40);
    const v = A.reparar * (s.mult ?? 1) * (1 + ep.dmg);
    if (nave && this.energia.gastar(A.costo * 0.6)){ s.apoyoT = A.cd * Math.max(0.35, 1 + ep.cd) * 0.6; nave.vida = Math.min(nave.vidaMax, nave.vida + v); this.texto(nave.x, nave.y, '+🔧', '#fde68a'); this.bus.emit('xp-tipo', {tipo:s.tipo, xp:1.5}); return; }
    if ((distP(s, this.base) < MUNDO.base.r + 26 || distP(s, ESTRUCTURAS.taller) < 18) && this.base.vida < this.base.vidaMax && this.energia.gastar(A.costo)){
      s.apoyoT = A.cd * Math.max(0.35, 1 + ep.cd); this.base.vida = Math.min(this.base.vidaMax, this.base.vida + v);
      this.texto(this.base.x, this.base.y, '+🔧', '#fde68a'); this.bus.emit('xp-tipo', {tipo:s.tipo, xp:1.5}); return; }
    s.apoyoT = 0.4;
  }

  /* ---- Alienígenas ---- */
  /** A quién va un alien de tierra: la unidad más cercana (si está cerca) o la base. */
  presaDe(e){
    const cand = this.soldados.filter(s => !s.vuela || s.aterrizado);
    const s = cand.reduce((a, b) => !a || distP(b, e) < distP(a, e) ? b : a, null);
    return s && distP(s, e) < 70 && !e.apurado ? s : this.base;
  }
  moverEnemigos(dt, lento){
    const C = this.clima, tierra = this.enemigos.filter(e => !e.vuela && !e.bajoTierra);
    for (let i = 0; i < tierra.length; i++) for (let j = i + 1; j < tierra.length; j++){   // que no se amontonen
      const a = tierra[i], b = tierra[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = 6 * ((a.escala + b.escala) / 2);
      if (d > 0.01 && d < m){ const k = (m - d) / 2 / d; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; } }
    for (const e of [...this.enemigos]){
      e.fase += dt * 8; if (e.escudoT > 0) e.escudoT -= dt; if (e.blindadoT > 0) e.blindadoT -= dt;
      const vel = e.vel * lento * (e.congelado > 0 ? 0.15 : 1) * (e.vuela ? (C.voladores ?? 1) : 1); e.congelado = Math.max(0, e.congelado - dt);
      this.armasEnemigas(e, dt);
      const f = formaDe(e), haciaBase = (k = 1) => { const dx = this.base.x - e.x, dy = this.base.y - e.y, d = Math.hypot(dx, dy) || 1; e.rumbo = Math.atan2(dy, dx); e.x += dx / d * vel * dt * k; e.y += dy / d * vel * dt * k; return d; };
      if (e.vuela){
        if (e.kamikaze){                                                 // dron: se lanza contra una unidad o la base
          const o = this.soldados.find(s => !s.caido && distP(s, e) < 60) ?? this.base, dx = o.x - e.x, dy = o.y - e.y, d = Math.hypot(dx, dy) || 1;
          e.h += ((o.h ?? 0) + 6 - e.h) * Math.min(1, dt * 2);
          if (d < 8){ if (o === this.base){ this.base.dañar(e.dano); this.bus.emit('base-dañada'); } else this.dañarSoldado(o, e.dano, e); this.explosion(e.x, e.y, '#f9a8d4', 14, e.h); this.sacudir(0.2); e.vida = 0; e.sinXP = true; }
          else { e.rumbo = Math.atan2(dy, dx); e.x += dx / d * vel * dt; e.y += dy / d * vel * dt; }
        } else if (f === 'bombardero'){                                    // pasa por encima soltando bombas (busca a los pilotos)
          const o = this.soldados.find(s => s.rol === 'piloto' && !s.aterrizado) ?? this.soldados[0] ?? this.base;
          if (!e.pasada || distP(e, e.pasada) < 10){ const a = Math.atan2(o.y - e.y, o.x - e.x); e.pasada = {x:o.x + Math.cos(a) * 80, y:o.y + Math.sin(a) * 80}; }
          this.ir(e, e.pasada, vel, dt);
        } else if (e.flota){                                              // se queda a distancia (y poco a poco se acerca)
          if (distP(e, this.base) > e.flota) haciaBase();
          else { e.orbita = (e.orbita ?? Math.atan2(e.y - this.base.y, e.x - this.base.x)) + dt * 0.15; e.x = this.base.x + Math.cos(e.orbita) * e.flota; e.y = this.base.y + Math.sin(e.orbita) * e.flota; e.rumbo = e.orbita + Math.PI / 2;
            if ((e.esperaT = (e.esperaT ?? 0) + dt) > 8){ e.esperaT = 0; e.flota = Math.max(70, e.flota * 0.8); } }
        } else {                                                           // nave de transporte: va a la base y suelta exploradores
          const d = distP(e, this.base);
          if (d > 90) haciaBase(); else { e.orbita = (e.orbita ?? Math.atan2(e.y - this.base.y, e.x - this.base.x)) + dt * 0.25; e.x = this.base.x + Math.cos(e.orbita) * 90; e.y = this.base.y + Math.sin(e.orbita) * 90; e.rumbo = e.orbita + Math.PI / 2; }
          if (f === 'nave' && (e.soltados ?? 0) < 3 && d < 220 && (e.soltar -= dt) <= 0){
            e.soltar = 5; e.soltados = (e.soltados ?? 0) + 1;
            const al = ENEMIGOS.explorador(0, {vida:e.vidaMax / VIDA_ALIEN / 7, velocidad:e.vel / 16}); Object.assign(al, {x:e.x, y:e.y, h:e.h - 4, estado:'cae'}); this.enemigos.push(al);
          }
        }
        continue;
      }
      if (e.estado === 'cae'){ e.h -= 45 * dt; if (e.h <= 0){ e.h = 0; e.estado = 'camina'; this.polvo(e.x, e.y); } continue; }
      if (e.saltando != null){                                           // saltador: brinca por encima de las unidades
        e.saltando += dt / 0.7; const u = Math.min(1, e.saltando);
        e.x = e.x0 + (e.x1 - e.x0) * u; e.y = e.y0 + (e.y1 - e.y0) * u; e.h = 30 * Math.sin(Math.PI * u);
        if (u >= 1){ e.saltando = null; e.h = 0; e.paso = true; }
        continue;
      }
      const presa = e.paso ? this.base : this.presaDe(e), alcance = presa === this.base ? MUNDO.base.r + 4 * e.escala : 6 + 4 * e.escala;
      if (e.bajoTierra && (distP(e, presa) < alcance + 40 || this.soldados.some(x => !x.vuela && distP(x, e) < 45))){ e.bajoTierra = false; this.polvo(e.x, e.y); this.explosion(e.x, e.y, '#a16207', 10); }
      if (e.para && distP(e, this.base) <= e.para){                      // la reina se queda lejos invocando…
        if ((e.esperaT = (e.esperaT ?? 0) + dt) > 8){ e.esperaT = 0; e.para = Math.max(40, e.para * 0.8); }
        continue;
      }
      const tiro = e.armas.find(a => a.rango && a.objetivo === 'soldados');
      if (tiro && presa !== this.base && distP(e, presa) <= tiro.rango * 0.85 * (C.rango ?? 1) && (e.esperaT = (e.esperaT ?? 0) + dt) < 6) continue;   // dispara a distancia un rato
      const d = distP(e, presa);
      if (d > alcance){
        if (e.salta && presa !== this.base && d < 30){ e.saltando = 0; e.x0 = e.x; e.y0 = e.y; const a = Math.atan2(this.base.y - e.y, this.base.x - e.x); e.x1 = e.x + Math.cos(a) * 45; e.y1 = e.y + Math.sin(a) * 45; continue; }
        if ((e.retraso = (e.retraso ?? 0) - dt) > 0) continue;
        e.desvio ??= (Math.random() - 0.5) * 1.3;                      // cada alien avanza por su propio camino (en curva, no en fila)
        const giro = e.desvio * Math.min(1, (d - alcance) / 120) + Math.sin(e.fase * 0.15) * 0.25;
        const a = Math.atan2(presa.y - e.y, presa.x - e.x) + giro; e.rumbo = a; e.x += Math.cos(a) * vel * dt; e.y += Math.sin(a) * vel * dt; e.camina = true; continue;
      }
      e.camina = false; e.ataca = (e.ataca ?? 0) + dt;                   // cuerpo a cuerpo
      if (presa === this.base){ this.base.dañar(e.dps * 1.2 * dt); this.bus.emit('base-dañada'); }
      else { this.dañarSoldado(presa, e.dps * dt, e, true);
        if (e.jefe && Math.random() < dt * 0.5){ this.explosion(e.x, e.y, '#a8a29e', 10); this.soldados.filter(x => distP(x, e) < 20).forEach(x => this.dañarSoldado(x, 2, e)); this.sacudir(0.25); } }
    }
  }
  armasEnemigas(e, dt){
    if (e.estado === 'cae' || e.bajoTierra || distP(e, this.base) > MUNDO.radio) return;
    for (const a of e.armas){
      if ((a.t -= dt) > 0) continue;
      const blancos = this.soldados.filter(s => !s.caido), cerca = blancos.reduce((p, s) => !p || distP(s, e) < distP(p, e) ? s : p, null);
      const obj = a.objetivo === 'soldados' && cerca ? cerca : this.base, oh = obj === this.base ? 14 : (obj.h ?? 0) + 6;
      if (a.tipo === 'invocar'){ a.t = a.cd; if (this.enemigos.length < 18){ const n = ENEMIGOS[a.invoca](0, {vida:1, velocidad:1}); Object.assign(n, {x:e.x + (Math.random() - 0.5) * 14, y:e.y + (Math.random() - 0.5) * 14}); if (!n.vuela){ n.h = e.h; n.estado = e.h > 2 ? 'cae' : 'camina'; } this.enemigos.push(n); } continue; }
      if (a.tipo === 'blindar'){ a.t = a.cd; e.blindadoT = a.dur; this.texto(e.x, e.y, '🛡 se blinda', '#93c5fd', 0.8); continue; }
      if (a.tipo === 'curar'){ a.t = a.cd; for (const o of this.enemigos) if (o !== e && distP(o, e) < a.rango){ o.vida = Math.min(o.vidaMax, o.vida + a.dmg); this.texto(o.x, o.y, '+' + a.dmg, '#86efac', 0.5); } continue; }
      if (a.tipo === 'drenar'){ if (distP(e, this.base) > a.rango){ a.t = 0.3; continue; } a.t = a.cd; this.energia.valor = Math.max(0, this.energia.valor - a.dmg);
        this.rayos.push({puntos:[{x:e.x, y:e.y, h:e.h + 6}, {x:this.base.x, y:this.base.y, h:20}], t:0.3, color:'#fde047'}); this.texto(this.base.x, this.base.y, `-${a.dmg}⚡`, '#fde047'); continue; }
      if (a.tipo === 'pulso'){ const v = blancos.filter(s => distP(s, e) < a.rango); if (!v.length){ a.t = 0.3; continue; }
        a.t = a.cd; v.forEach(s => this.dañarSoldado(s, a.dmg, e)); this.explosion(e.x, e.y, COLOR_ENEMIGO[e.tipo] ?? '#fda4af', a.rango / 3); continue; }
      if (a.tipo === 'lluvia'){ const objs = blancos.filter(s => distP(s, e) < a.rango); if (!objs.length && distP(e, this.base) > a.rango){ a.t = 0.3; continue; }
        a.t = a.cd; for (let k = 0; k < (a.n ?? 3); k++){ const o = objs.length ? objs[Math.floor(Math.random() * objs.length)] : this.base;
          this.balasEnemigas.push({x:e.x, y:e.y, h:e.h + 10, tx:o.x + (Math.random() - 0.5) * 14, ty:o.y + (Math.random() - 0.5) * 14, vel:100 + k * 8, dmg:a.dmg, area:12, color:'#a8a29e', r:3, parabola:true, x0:e.x, y0:e.y, h0:e.h + 10, u:0, dist:Math.max(40, distP(e, o)), de:e}); }
        continue; }
      if (a.tipo === 'bomba'){
        const bajo = this.soldados.find(s => !s.caido && distP(s, e) < 18) ?? (distP(e, this.base) < MUNDO.base.r + 10 ? this.base : null);
        if (!bajo){ a.t = 0.3; continue; }
        a.t = a.cd; this.balasEnemigas.push({x:e.x, y:e.y, h:e.h, tx:e.x, ty:e.y, vel:90, dmg:a.dmg, area:a.area, color:'#f97316', r:2, cae:true, de:e});
        continue;
      }
      if (distP(e, obj) > a.rango){ a.t = 0.3; continue; }
      a.t = a.cd;
      if (a.tipo === 'laser' || a.tipo === 'rayo'){
        this.rayos.push({puntos:[{x:e.x, y:e.y, h:e.h + 6 * e.escala}, {x:obj.x, y:obj.y, h:oh}], t:0.18, color:a.tipo === 'rayo' ? '#e879f9' : '#fb7185'});
        if (obj === this.base){ this.base.dañar(a.dmg); this.bus.emit('base-dañada'); if (e.jefe) this.sacudir(0.2); } else this.dañarSoldado(obj, a.dmg, e);
      } else {                                                           // ácido o roca
        this.balasEnemigas.push({x:e.x, y:e.y, h:e.h + 8, tx:obj.x, ty:obj.y, th:oh, vel:a.tipo === 'roca' ? 110 : 140, dmg:a.dmg, area:a.tipo === 'roca' ? 14 : 0,
          color:a.tipo === 'roca' ? '#a8a29e' : '#a3e635', r:a.tipo === 'roca' ? 3.5 : 1.8, parabola:a.tipo === 'roca', x0:e.x, y0:e.y, h0:e.h + 8, u:0, dist:Math.max(40, distP(e, obj)), de:e, obj});
      }
    }
  }
  moverProyectiles(dt){
    const velClima = this.clima.balas ?? 1;
    for (const b of this.balas){
      const o = b.obj, vivo = o.vida > 0 && !o.bajoTierra;
      if (vivo){ b.tx = o.x; b.ty = o.y; b.th = (o.h ?? 0) + 6 * (o.escala ?? 1); }
      if (b.parabola){
        b.u = Math.min(1, b.u + dt * b.vel * velClima / b.dist);
        b.x = b.x0 + (b.tx - b.x0) * b.u; b.y = b.y0 + (b.ty - b.y0) * b.u; b.h = b.h0 + (b.th - b.h0) * b.u + 50 * Math.sin(Math.PI * b.u);
        if (b.u >= 1) this.impacto(b, vivo);
        continue;
      }
      if (b.hist){ b.hist.push(b.x, b.y, b.h); if (b.hist.length > 12 + 6 * b.fx.estela) b.hist.splice(0, 3); }
      const dx = b.tx - b.x, dy = b.ty - b.y, dh = b.th - b.h, d = Math.hypot(dx, dy, dh), paso = b.vel * velClima * dt;
      if (d <= paso + 3) this.impacto(b, vivo);
      else { b.x += dx / d * paso; b.y += dy / d * paso; b.h += dh / d * paso; }
    }
    this.balas = this.balas.filter(b => b.muerta ? (this.#balas.soltar(b), false) : true);
    for (const b of this.balasEnemigas){
      if (b.parabola){ b.u = Math.min(1, b.u + dt * b.vel / b.dist); b.x = b.x0 + (b.tx - b.x0) * b.u; b.y = b.y0 + (b.ty - b.y0) * b.u; b.h = b.h0 * (1 - b.u) + 40 * Math.sin(Math.PI * b.u); if (b.u < 1) continue; }
      else if (b.cae){ b.h -= b.vel * dt; if (b.h > 0) continue; }
      else { if (b.obj && b.obj.vida > 0){ b.tx = b.obj.x; b.ty = b.obj.y; } const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy), paso = b.vel * dt; b.h += ((b.th ?? 6) - b.h) * Math.min(1, dt * 4);
        if (d > paso + 2){ b.x += dx / d * paso; b.y += dy / d * paso; continue; } }
      b.muerta = true;
      this.explosion(b.tx, b.ty, b.color, b.area ? 10 : 4);
      const r = Math.max(b.area, 8);
      this.soldados.filter(s => distP(s, {x:b.tx, y:b.ty}) <= r + (s.vuela && !s.aterrizado ? (b.cae ? 6 : -100) : 0)).forEach(s => this.dañarSoldado(s, b.dmg, b.de));
      if (distP(this.base, {x:b.tx, y:b.ty}) <= MUNDO.base.r + r){ this.base.dañar(b.dmg); this.bus.emit('base-dañada'); }
    }
    this.balasEnemigas = this.balasEnemigas.filter(b => !b.muerta);
  }

  /* ---- Consultas y acciones ---- */
  visibles(alcance){
    return this.enemigos.filter(e => !e.bajoTierra && !(e.estado === 'cae' && e.h > 20) && distP(e, this.base) <= MUNDO.radio + 10 && (e.vuela ? alcance !== 'tierra' : alcance !== 'aire'));
  }
  elegir({alcance, desde, rango = Infinity}){
    const c = this.visibles(alcance).filter(e => distP(e, desde) <= rango * this.rangoClima); if (!c.length) return null;
    return c.reduce((a, b) => distP(b, desde) < distP(a, desde) ? b : a);
  }
  cadena(primero, saltos, alcance){
    const out = [primero];
    while (out.length < saltos){
      const u = out[out.length - 1], resto = this.visibles(alcance).filter(e => !out.includes(e) && distP(e, u) < 70);
      if (!resto.length) break;
      out.push(resto.reduce((a, b) => distP(b, u) < distP(a, u) ? b : a));
    }
    return out;
  }
  equipoDe(tipo){ return this.peloton?.equipo?.[tipo] ?? SOLDADOS[tipo].ataque?.dano ?? 'fisico'; }
  golpear(e, {dmg, dano, efecto, perf: perfExtra = 0, por}){
    if (por) e.ultimoGolpe = por;
    if (e.escudoMental && !(e.escudoT > 0)){ this.texto(e.x, e.y, '🛡 resuelve un problema', '#f0abfc', 0.6); return; }
    let d = dmg;
    if (e.armadura && dano === 'fisico'){ const perf = Math.min(1, this.loadout.efecto('perforacion', 0) + (efecto === 'perforar' ? 0.5 : 0) + perfExtra); d *= 1 - e.armadura * (1 - perf); }
    if (e.escudo && dano === 'energia') d *= 1 - e.escudo * (1 - Math.min(1, perfExtra));
    if ((DEBILIDAD[e.tipo] ?? DEBILIDAD[e.forma]) === dano) d *= MULT_DEBIL;
    if (e.blindadoT > 0) d *= 0.4;
    if (efecto === 'congelar' && !e.jefe) e.congelado = 2.5;
    else if (!e.jefe && Math.random() < this.loadout.efecto('congelaProb', 0)) e.congelado = 1.5;
    e.vida -= d; e.golpeT = 0.12; this.texto(e.x, e.y, `-${Math.round(d * 10) / 10}${d > dmg ? '!' : ''}`, d < dmg ? '#cbd5e1' : d > dmg ? '#fde047' : '#fecaca', 0.5, (e.h ?? 0) + 14 * e.escala);
  }
  /** Daño a una unidad, con las fortalezas y debilidades de cada rol. */
  dañarSoldado(s, n, de = null, cuerpo = false){
    if (s.escudoT > 0) return;
    if (s.caido){ if (this.drones.some(d => d.tipo === 'cupula' && d.objetivo === s)) return; if ((s.golpesCaido = (s.golpesCaido ?? 0) + n) > 4) s.muerto = true; return; }   // la cúpula lo protege
    const f = de ? formaDe(de) : null;
    if (s.rol === 'terrestre' && de?.vuela) n *= 1.5;                    // débil ante unidades aéreas
    if (s.rol === 'piloto' && f === 'bombardero') n *= 1.8;              // débil ante los bombarderos enemigos
    if (s.rol === 'bombardero' && cuerpo) n *= 1.6;                      // débil cuerpo a cuerpo
    const red = Math.min(0.85, (s.perfil?.reduccion ?? 0) + (SOLDADOS[s.tipo].reduccion ?? 0) + this.loadout.efecto('reduccionSold', 0));
    s.vida -= n * (1 - red); s.golpeT = 0.12;
  }
  activas(s, dt){
    const A = s.perfil?.activas; if (!A?.length) return;
    const n = Math.min(A.length, this.fusionesDe(s.perfil.armaId));
    for (let k = 0; k < n; k++){
      const a = A[k]; s.actT ??= [];
      if ((s.actT[k] = (s.actT[k] ?? a.cd * 0.4) - dt) > 0) continue;
      s.actT[k] = this.usarActiva(s, a) ? a.cd : 0.5;
    }
  }
  usarActiva(s, a){
    const P = s.perfil, base = P.ataque?.dmg ?? 1, color = P.bala ?? '#fde047';
    const o = this.elegir({alcance:'ambos', desde:s}), cerca = o && distP(o, s) <= Math.max(150, P.ataque?.rango ?? 0) * this.rangoClima;
    const tiro = (dmg, k, r) => this.disparar({x:s.x, y:s.y, h:(s.h ?? 0) + 7 + k, obj:o, golpe:{dmg, dano:P.ataque?.dano ?? 'fisico', area:P.ataque?.area ?? 0, alcance:'ambos', por:s.tipo},
      parabola:!!P.ataque?.parabola && !o.vuela, vel:(P.ataque?.parabola ? 120 : 280) * (1 - k * 0.06), color, r, fx:{color, forma:'bala', estela:2}, hist:[], por:s});
    switch (a.tipo){
      case 'rafaga': if (!cerca) return false; for (let k = 0; k < a.n; k++) tiro(base, k, 1.3); break;
      case 'cargado': if (!cerca) return false; tiro(base * a.mult, 0, 2.6); break;
      case 'granada': if (!cerca) return false;
        for (const e of [...this.enemigos]) if (!e.bajoTierra && distP(e, o) <= a.area) this.golpear(e, {dmg:a.dmg, dano:'explosivo', por:s.tipo});
        this.explosion(o.x, o.y, color, 18, o.h); this.sacudir(0.15); break;
      case 'congelar': { const v = this.enemigos.filter(e => !e.bajoTierra && distP(e, s) <= a.radio); if (!v.length) return false; v.forEach(e => e.congelado = e.jefe ? a.t / 2 : a.t); break; }
      case 'furia': if (!cerca) return false; s.furiaT = a.t; break;
      case 'furiaGrupo': if (!this.enemigos.length) return false; this.soldados.forEach(x => x.furiaT = a.t); break;
      case 'escudo': if (!cerca) return false; s.escudoT = a.t; break;
      case 'escudoGrupo': if (!cerca) return false; this.soldados.forEach(x => x.escudoT = a.t); break;
      case 'curaGrupo': { const h = this.soldados.filter(x => !x.caido && x.vida < x.vidaMax); if (!h.length) return false; h.forEach(x => x.vida = Math.min(x.vidaMax, x.vida + a.v)); break; }
      case 'reparar': if (this.base.vida >= this.base.vidaMax) return false; this.base.vida = Math.min(this.base.vidaMax, this.base.vida + a.v); break;
      default: return false;
    }
    this.texto(s.x, s.y, `${a.icon} ${a.nombre}`, color, 1.1);
    return true;
  }
  impacto(b, vivo){
    b.muerta = true;
    if (b.fx) this.chispas(b.tx, b.ty, b.color, b.fx.anillo ? 6 : 3, b.th);
    if (b.golpe.area){
      this.explosion(b.tx, b.ty, b.golpe.efecto === 'congelar' ? '#bae6fd' : '#fdba74', 14, b.th);
      for (const e of [...this.enemigos]) if (!e.bajoTierra && distP(e, {x:b.tx, y:b.ty}) <= b.golpe.area + 6 * (e.escala - 1) && (!e.vuela || b.obj?.vuela)) this.golpear(e, b.golpe);
    } else if (vivo) this.golpear(b.obj, b.golpe);
  }
  disparar(o){
    const b = this.#balas.tomar({muerta:false, parabola:false, fx:null, hist:null, h:0, tx:o.obj.x, ty:o.obj.y, th:(o.obj.h ?? 0) + 6, ...o});
    if (b.parabola){ b.x0 = b.x; b.y0 = b.y; b.h0 = b.h; b.u = 0; b.dist = Math.max(40, Math.hypot(b.tx - b.x, b.ty - b.y)); }
    this.balas.push(b); this.evento({tipo:'disparo', x:b.x, y:b.y, h:b.h, color:b.color ?? '#fde047', por:o.por});
  }
  rayo(desde, objs, color){ this.rayos.push({puntos:[desde, ...objs.map(e => ({x:e.x, y:e.y, h:e.h ?? 0}))], t:0.2, color}); }
  explosion(x, y, color, n, h = 4){ if (n >= 8) this.evento({tipo:'boom', x, y, h, color, n}); for (let i = 0; i < n; i++){ const a = Math.random() * 6.28, v = 20 + Math.random() * 40; this.particulas.push(this.#parts.tomar({x, y, h, vx:Math.cos(a) * v, vy:Math.sin(a) * v, vh:20 + Math.random() * 50, t:0.5 + Math.random() * 0.4, color, r:1 + Math.random() * 1.6})); } }
  chispas(x, y, color, n, h = 6){ for (let i = 0; i < n; i++){ const a = Math.random() * 6.28, v = 15 + Math.random() * 30; this.particulas.push(this.#parts.tomar({x, y, h, vx:Math.cos(a) * v, vy:Math.sin(a) * v, vh:10 + Math.random() * 30, t:0.18 + Math.random() * 0.2, color, r:0.6 + Math.random() * 0.8})); } }
  polvo(x, y){ this.explosion(x, y, '#a8a29e', 5, 1); }
  texto(x, y, txt, color, t = 0.9, h = 18){ this.textos.push({x, y, h, sube:0, txt, color, t}); }
}
const COLOR_ENEMIGO = {explorador:'#86efac', blindado:'#cbd5e1', saltador:'#fdba74', acido:'#d9f99d', escudero:'#93c5fd', excavador:'#d6a35c', nave:'#c4b5fd', dron:'#f9a8d4',
  bombardero:'#a1a1aa', caza:'#fca5a5', portadrones:'#c4b5fd', coloso:'#a8a29e', reina:'#bef264', acorazado:'#a5b4fc', mente:'#f0abfc'};


/* ---------- Dibujo 2D (Canvas) del mapa visto desde arriba, con cámara móvil ---------- */
class Renderer {
  constructor(canvas){
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.camara = {x:MUNDO.base.x, y:MUNDO.base.y, zoom:1.4};
    const r = rngSemilla(5);
    this.rocas = Array.from({length:46}, () => { const a = r() * 6.283, d = 60 + r() * (MUNDO.radio - 40); return [MUNDO.base.x + Math.cos(a) * d, MUNDO.base.y + Math.sin(a) * d, 2 + r() * 5, r() < 0.3]; });
    this.gotas = Array.from({length:70}, () => [Math.random(), Math.random(), 0.5 + Math.random()]);
    this.resize();
  }
  resize(){
    const r = this.cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cv.width = Math.max(1, Math.round(r.width * dpr)); this.cv.height = Math.max(1, Math.round(r.height * dpr));
  }
  /** Ancho visible del mapa (en unidades del mundo) según el zoom. */
  get ancho(){ return 230 / this.camara.zoom; }
  /** Pasa de coordenadas de la pantalla (px CSS) al mundo (para tocar el mapa). */
  aMundo(px, py){ const r = this.cv.getBoundingClientRect(), s = r.width / this.ancho; return {x:this.camara.x + (px - r.width / 2) / s, y:this.camara.y + (py - r.height / 2) / s * 1.6}; }
  /** Un punto del mundo (x, y, altura) en el lienzo: el plano se ve un poco inclinado. */
  P(x, y, h = 0){ return [x, (y - this.camara.y) * 0.62 + this.camara.y - h * 0.8]; }
  bala(c, b, t){
    const f = b.fx, pa = f?.partes ?? {}, [x, y] = this.P(b.x, b.y, b.h ?? 0);
    if (b.hist && b.hist.length > 3){ c.strokeStyle = pa.estela ?? b.color; c.globalAlpha = 0.5; c.lineWidth = b.r; c.beginPath();
      for (let i = 0; i < b.hist.length; i += 3){ const [hx, hy] = this.P(b.hist[i], b.hist[i + 1], b.hist[i + 2]); i ? c.lineTo(hx, hy) : c.moveTo(hx, hy); } c.lineTo(x, y); c.stroke(); c.globalAlpha = 1; }
    if (pa.halo){ c.fillStyle = pa.halo; c.globalAlpha = 0.3; c.beginPath(); c.arc(x, y, b.r * 3, 0, 6.28); c.fill(); c.globalAlpha = 1; }
    c.fillStyle = pa.nucleo ?? b.color; c.beginPath(); c.arc(x, y, b.r * ((f?.forma ?? 'bala') === 'orbe' ? 1.4 : 1), 0, 6.28); c.fill();
    if (pa.punta){ const [tx, ty] = this.P(b.tx, b.ty, b.th ?? 0), a = Math.atan2(ty - y, tx - x); c.strokeStyle = pa.punta; c.lineWidth = 0.9; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 4, y + Math.sin(a) * 4); c.stroke(); }
    if (pa.anillo){ c.strokeStyle = pa.anillo; c.globalAlpha = 0.6; c.lineWidth = 0.7; c.beginPath(); c.arc(x, y, b.r + 2 + (f.anillo ?? 1), 0, 6.28); c.stroke(); c.globalAlpha = 1; }
    if (pa.chispas && Math.sin(t * 40 + b.x) > 0.2){ c.fillStyle = pa.chispas; c.fillRect(x + 1.5, y - 2, 1, 1); c.fillRect(x - 2, y + 1.5, 1, 1); }
  }
  draw(m, t){
    const c = this.ctx, W = this.cv.width, H = this.cv.height, s = W / this.ancho, sh = m.shake > 0 ? (Math.random() - 0.5) * 6 * m.shake : 0;
    const cl = m.clima ?? CLIMAS.despejado;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = cl === CLIMAS.nieve ? '#334155' : '#0b1023'; c.fillRect(0, 0, W, H);
    c.setTransform(s, 0, 0, s, W / 2 - this.camara.x * s + sh * s, H / 2 - this.camara.y * s);
    // Suelo: disco del campo de batalla
    const [bx, by] = this.P(MUNDO.base.x, MUNDO.base.y);
    c.save(); c.translate(bx, by); c.scale(1, 0.62);
    const g = c.createRadialGradient(0, 0, 10, 0, 0, MUNDO.radio + 10);
    g.addColorStop(0, cl === CLIMAS.nieve ? '#e2e8f0' : '#3f3a36'); g.addColorStop(0.8, cl === CLIMAS.nieve ? '#cbd5e1' : '#292524'); g.addColorStop(1, '#0b1023');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, MUNDO.radio + 10, 0, 6.28); c.fill();
    c.strokeStyle = '#ffffff12'; c.lineWidth = 1; for (const r of [70, 140, 210]){ c.beginPath(); c.arc(0, 0, r, 0, 6.28); c.stroke(); }
    c.restore();
    for (const [x, y, r, cristal] of this.rocas){ const [px, py] = this.P(x, y); c.fillStyle = cristal ? '#7c3aed88' : '#57534e'; c.beginPath(); c.ellipse(px, py, r, r * 0.6, 0, 0, 6.28); c.fill(); }
    for (const E of Object.values(ESTRUCTURAS)){                      // pista, taller y estación médica
      const [ex, ey] = this.P(E.x, E.y); c.fillStyle = E === ESTRUCTURAS.medica ? '#e2e8f0' : E === ESTRUCTURAS.pista ? '#1e293b' : '#78350f';
      c.beginPath(); c.ellipse(ex, ey, E.r, E.r * 0.62, 0, 0, 6.28); c.fill(); c.strokeStyle = E === ESTRUCTURAS.medica ? '#dc2626' : '#fbbf24'; c.lineWidth = 0.8; c.stroke();
      c.font = '8px system-ui'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(E.icon, ex, ey + 3); }
    this.base(c, m.base, t);
    // Todo lo que tiene altura se dibuja de atrás hacia adelante
    const cosas = [...m.soldados.map(o => ['s', o]), ...m.enemigos.map(o => ['e', o]), ...(m.drones ?? []).map(o => ['d', o])].sort((a, b) => a[1].y - b[1].y);
    for (const [k, o] of cosas){ const [sx, sy] = this.P(o.x, o.y); c.fillStyle = '#00000055'; c.beginPath(); c.ellipse(sx, sy, 5 * (o.escala ?? 1), 2 * (o.escala ?? 1), 0, 0, 6.28); c.fill();
      if (k === 's') this.soldado(c, o, t); else if (k === 'e') this.enemigo(c, o, t); else this.dron(c, o, t); }
    for (const b of m.balas) this.bala(c, b, t);
    for (const b of m.balasEnemigas){ const [x, y] = this.P(b.x, b.y, b.h ?? 0); c.fillStyle = b.color; c.beginPath(); c.arc(x, y, b.r, 0, 6.28); c.fill(); }
    for (const r of m.rayos){ c.strokeStyle = r.color; c.lineWidth = 1.6; c.globalAlpha = Math.min(1, r.t * 8); c.beginPath(); r.puntos.forEach((p, i) => { const [x, y] = this.P(p.x, p.y, p.h ?? 0); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); }
    c.globalAlpha = 1;
    for (const p of m.particulas){ const [x, y] = this.P(p.x, p.y, p.h ?? 0); c.globalAlpha = Math.max(0, p.t * 1.6); c.fillStyle = p.color; c.fillRect(x, y, p.r, p.r); }
    c.globalAlpha = 1;
    c.font = 'bold 8px system-ui'; c.textAlign = 'center';
    for (const x of m.textos){ const [px, py] = this.P(x.x, x.y, (x.h ?? 18) + x.sube); c.globalAlpha = Math.min(1, x.t * 2); c.fillStyle = x.color; c.fillText(x.txt, px, py); }
    c.globalAlpha = 1;
    c.setTransform(1, 0, 0, 1, 0, 0); this.climaFx(c, m, t, W, H);
  }
  climaFx(c, m, t, W, H){
    const cl = m.clima ?? CLIMAS.despejado;
    if (cl === CLIMAS.lluvia || cl === CLIMAS.tormenta){ c.strokeStyle = '#93c5fd66'; c.lineWidth = 1; c.beginPath(); for (const g of this.gotas){ const y = ((g[1] + t * 1.2 * g[2]) % 1) * H, x = g[0] * W; c.moveTo(x, y); c.lineTo(x - 3, y + 10); } c.stroke(); }
    if (cl === CLIMAS.nieve){ c.fillStyle = '#f8fafc'; for (const g of this.gotas){ c.fillRect(g[0] * W + Math.sin(t + g[1] * 9) * 8, ((g[1] + t * 0.12 * g[2]) % 1) * H, 2, 2); } }
    if (cl === CLIMAS.niebla){ const f = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.2, W / 2, H / 2, Math.max(W, H) * 0.7); f.addColorStop(0, '#cbd5e100'); f.addColorStop(1, '#cbd5e1bb'); c.fillStyle = f; c.fillRect(0, 0, W, H); }
    if (m.flash > 0){ c.globalAlpha = m.flash * 0.45; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  }
  barra(c, x, y, w, v, color){ c.fillStyle = '#00000099'; c.fillRect(x - w / 2, y, w, 2); c.fillStyle = color; c.fillRect(x - w / 2, y, w * Math.max(0, v), 2); }
  base(c, b, t){
    const [x, y] = this.P(b.x, b.y), R = MUNDO.base.r;
    c.fillStyle = '#334155'; c.beginPath(); c.ellipse(x, y, R, R * 0.62, 0, 0, 6.28); c.fill();
    c.fillStyle = '#64748b'; c.beginPath(); c.ellipse(x, y - 8, R * 0.7, R * 0.45, 0, 0, 6.28); c.fill();
    c.fillStyle = '#94a3b8'; c.fillRect(x - 2, y - 26, 4, 18);
    c.fillStyle = Math.sin(t * 5) > 0 ? '#38bdf8' : '#0c4a6e'; c.beginPath(); c.arc(x, y - 27, 2.5, 0, 6.28); c.fill();
    this.barra(c, x, y - 34, 40, b.vida / b.vidaMax, b.vida / b.vidaMax > 0.35 ? '#22c55e' : '#ef4444');
  }
  soldado(c, s, t){
    const [x, y] = this.P(s.x, s.y, s.h ?? 0), d = s.def, col = s.perfil?.cuerpo ?? d.cuerpo;
    if (s.caido){ c.fillStyle = '#7f1d1d'; c.fillRect(x - 4, y - 2, 8, 3); c.fillStyle = '#fca5a5'; c.font = 'bold 6px system-ui'; c.textAlign = 'center'; c.fillText('🆘', x, y - 5); return; }
    if (s.escudoT > 0){ c.strokeStyle = '#93c5fdcc'; c.lineWidth = 0.8; c.beginPath(); c.arc(x, y - 4, 8, 0, 6.28); c.stroke(); }
    if (s.vuela){                                                        // nave del piloto
      c.save(); c.translate(x, y); c.rotate(s.rumbo ?? 0);
      c.fillStyle = col; c.beginPath(); c.moveTo(8, 0); c.lineTo(-6, -6); c.lineTo(-3, 0); c.lineTo(-6, 6); c.fill();
      c.fillStyle = '#7dd3fc'; c.fillRect(1, -1.2, 3, 2.4); c.restore();
    } else {
      c.fillStyle = col; c.beginPath(); c.arc(x, y - 4, 3.6, 0, 6.28); c.fill();
      c.fillStyle = s.perfil?.casco ?? d.casco; c.beginPath(); c.arc(x, y - 6.5, 2.4, 0, 6.28); c.fill();
      const a = s.rumbo ?? 0; c.strokeStyle = '#1f2937'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y - 4); c.lineTo(x + Math.cos(a) * 6, y - 4 + Math.sin(a) * 3.5); c.stroke();
      if (s.rol === 'medico'){ c.fillStyle = '#dc2626'; c.fillRect(x - 0.6, y - 6, 1.2, 4); c.fillRect(x - 2, y - 4.6, 4, 1.2); }
    }
    if (s.vida < s.vidaMax) this.barra(c, x, y - 14, 10, s.vida / s.vidaMax, '#4ade80');
  }
  dron(c, d, t){
    const [x, y] = this.P(d.x, d.y, d.h);
    c.fillStyle = d.tipo === 'cupula' ? '#93c5fd' : d.tipo === 'cura' ? '#86efac' : '#a5f3fc'; c.fillRect(x - 2, y - 1, 4, 2);
    c.strokeStyle = '#e2e8f0'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x - 4 + Math.sin(t * 40), y - 2); c.lineTo(x + 4 - Math.sin(t * 40), y - 2); c.stroke();
    if (d.tipo === 'cupula' && d.objetivo){ const [ox, oy] = this.P(d.objetivo.x, d.objetivo.y); c.strokeStyle = '#93c5fdcc'; c.fillStyle = '#93c5fd33'; c.beginPath(); c.arc(ox, oy - 2, 9, Math.PI, 0); c.fill(); c.stroke(); }
    if (d.tipo === 'cura'){ c.strokeStyle = '#86efac55'; c.beginPath(); const [cx, cy] = this.P(d.x, d.y); c.ellipse(cx, cy, 32, 20, 0, 0, 6.28); c.stroke(); }
  }
  enemigo(c, e, t){
    const [x, y] = this.P(e.x, e.y, e.h ?? 0), k = e.escala ?? 1, col = e.congelado > 0 ? '#7dd3fc' : e.golpeT > 0 ? '#ffffff' : e.color ?? COLOR_ENEMIGO[e.tipo] ?? '#86efac', f = formaDe(e);
    if (e.golpeT > 0) e.golpeT -= 0.016;
    if (e.bajoTierra){ c.fillStyle = '#78350f'; c.beginPath(); c.ellipse(x, y, 6, 3, 0, 0, 6.28); c.fill(); return; }
    c.save(); c.translate(x, y); c.scale(k, k);
    if (e.vuela){
      c.rotate(e.rumbo ?? 0); c.fillStyle = col;
      if (f === 'dron'){ c.fillRect(-3, -2, 6, 4); }
      else if (f === 'caza'){ c.beginPath(); c.moveTo(7, 0); c.lineTo(-6, -4); c.lineTo(-4, 0); c.lineTo(-6, 4); c.fill(); }
      else if (f === 'bombardero'){ c.fillRect(-9, -3, 18, 6); c.fillStyle = '#52525b'; c.fillRect(-3, -6, 6, 12); }
      else { c.beginPath(); c.ellipse(0, 0, 11, 6, 0, 0, 6.28); c.fill(); c.fillStyle = '#ddd6fe'; c.beginPath(); c.arc(0, 0, 3.5, 0, 6.28); c.fill(); }
    } else {
      const paso = e.camina ? Math.sin(e.fase) * 1.2 : 0;
      c.fillStyle = col; c.beginPath(); c.ellipse(0, -5, 4.5, 5, 0, 0, 6.28); c.fill();
      c.fillStyle = '#052e16'; c.beginPath(); c.arc(-1.6, -6.5, 1, 0, 6.28); c.arc(1.6, -6.5, 1, 0, 6.28); c.fill();
      c.strokeStyle = col; c.lineWidth = 1; c.beginPath(); c.moveTo(-2, -1); c.lineTo(-2 + paso, 1); c.moveTo(2, -1); c.lineTo(2 - paso, 1); c.stroke();
      if (e.armadura){ c.fillStyle = '#94a3b8'; c.fillRect(-4.5, -6, 9, 3); }
      if (e.escudo){ c.strokeStyle = '#60a5fa'; c.beginPath(); c.arc(0, -5, 7, 0, 6.28); c.stroke(); }
      if (e.estado === 'cae'){ c.strokeStyle = '#e5e7eb88'; c.beginPath(); c.arc(0, -14, 6, Math.PI, 0); c.stroke(); }
    }
    c.restore();
    if (e.escudoMental && !(e.escudoT > 0)){ c.strokeStyle = '#f0abfcaa'; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y - 5 * k, 12 * k, 0, 6.28); c.stroke(); }
    if (e.vida < e.vidaMax) this.barra(c, x, y - 14 * k, e.jefe ? 24 : 12, e.vida / e.vidaMax, '#f87171');
  }
}
/* ---------- Dibujo lateral (Canvas 2D): vistas previas del catálogo y del Pelotón ---------- */
class RendererLateral {
  constructor(canvas){
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.estrellas = Array.from({length:40}, () => [Math.random() * MUNDO.W, Math.random() * 120, Math.random()]);
    this.gotas = Array.from({length:70}, () => [Math.random() * MUNDO.W, Math.random() * MUNDO.H, 0.5 + Math.random()]);
    this.resize();
  }
  resize(){
    const r = this.cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cv.width = Math.round(r.width * dpr); this.cv.height = Math.round(r.height * dpr);
    this.esc = this.cv.width / MUNDO.W;
  }
  /** Dibuja un disparo con la forma de su arma: bala, orbe, rayo, perdigones, onda o granada, más estela y chispas. */
  bala(c, b, t){
    const f = b.fx;
    if (b.hist && b.hist.length > 2){ c.strokeStyle = b.color; c.globalAlpha = 0.45; c.lineWidth = b.r; c.beginPath(); c.moveTo(b.hist[0], b.hist[1]); for (let i = 2; i < b.hist.length; i += 2) c.lineTo(b.hist[i], b.hist[i + 1]); c.lineTo(b.x, b.y); c.stroke(); c.globalAlpha = 1; }
    c.fillStyle = b.color;
    const forma = f?.forma ?? 'bala';
    if (forma === 'orbe'){ c.globalAlpha = 0.35; c.beginPath(); c.arc(b.x, b.y, b.r * 2.6, 0, 6.28); c.fill(); c.globalAlpha = 1; c.beginPath(); c.arc(b.x, b.y, b.r * 1.2, 0, 6.28); c.fill(); }
    else if (forma === 'rayo'){ const a = Math.atan2(b.ty - b.y, b.tx - b.x); c.strokeStyle = b.color; c.lineWidth = b.r * 1.2; c.beginPath(); c.moveTo(b.x - Math.cos(a) * 7, b.y - Math.sin(a) * 7); c.lineTo(b.x, b.y); c.stroke(); }
    else if (forma === 'perdigon'){ for (let k = -1; k <= 1; k++){ c.beginPath(); c.arc(b.x - 1, b.y + k * 2, b.r * 0.8, 0, 6.28); c.fill(); } }
    else if (forma === 'onda'){ c.strokeStyle = b.color; c.lineWidth = 1.4; c.beginPath(); c.arc(b.x, b.y, b.r * 2.4, -1.1, 1.1); c.stroke(); }
    else if (forma === 'granada'){ c.beginPath(); c.arc(b.x, b.y, b.r * 1.3, 0, 6.28); c.fill(); c.strokeStyle = '#1c1917'; c.lineWidth = 0.6; c.stroke(); }
    else { c.beginPath(); c.arc(b.x, b.y, b.r, 0, 6.28); c.fill(); }
    if (f?.perfora){ c.strokeStyle = '#67e8f9'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(b.x - 5, b.y); c.lineTo(b.x + 2, b.y); c.stroke(); }
    if (f?.chispas && Math.sin(t * 40 + b.x) > 0.3){ c.fillStyle = '#fef08a'; c.fillRect(b.x + 1.5, b.y - 2, 1, 1); c.fillRect(b.x - 2, b.y + 1.5, 1, 1); }
    if (f?.anillo){ c.strokeStyle = b.color; c.globalAlpha = 0.4; c.lineWidth = 0.6; c.beginPath(); c.arc(b.x, b.y, b.r + 2 + f.anillo, 0, 6.28); c.stroke(); c.globalAlpha = 1; }
  }
  draw(m, t){
    const c = this.ctx, {W, H, suelo} = MUNDO, sh = m.shake > 0 ? (Math.random() - 0.5) * 6 * m.shake : 0;
    c.setTransform(this.esc, 0, 0, this.esc, sh * this.esc, sh * 0.6 * this.esc);
    const clima = m.clima ?? CLIMAS.despejado;
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, clima === CLIMAS.tormenta ? '#05060f' : clima === CLIMAS.nieve ? '#1e293b' : '#0b1023'); g.addColorStop(1, clima === CLIMAS.niebla ? '#475569' : '#312e81');
    c.fillStyle = g; c.fillRect(-6, -6, W + 12, H + 12);
    if (clima !== CLIMAS.tormenta && clima !== CLIMAS.niebla) for (const [x, y, b] of this.estrellas){ c.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * b + x)); c.fillStyle = '#fff'; c.fillRect(x, y, 1, 1); }
    c.globalAlpha = 1;
    // Montañas de fondo (dos capas)
    for (const [col, h, f] of [['#1e1b4b', 55, 0.02], ['#272457', 35, 0.035]]){
      c.fillStyle = col; c.beginPath(); c.moveTo(0, suelo);
      for (let x = 0; x <= W; x += 12) c.lineTo(x, suelo - h * (0.55 + 0.45 * Math.sin(x * f + h)));
      c.lineTo(W, suelo); c.fill();
    }
    c.fillStyle = clima === CLIMAS.nieve ? '#e2e8f0' : '#1c1917'; c.fillRect(-6, suelo, W + 12, H - suelo + 6); c.fillStyle = '#44403c'; c.fillRect(-6, suelo, W + 12, 2);
    this.base(c, m.base);
    m.soldados.forEach(s => this.soldado(c, s, t));
    m.enemigos.forEach(e => this.enemigo(c, e, t));
    for (const b of m.balas) this.bala(c, b, t);
    for (const b of m.balasEnemigas){ c.fillStyle = b.color; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 6.28); c.fill(); }
    for (const r of m.rayos){
      c.strokeStyle = r.color; c.lineWidth = 2.2; c.globalAlpha = Math.min(1, r.t * 8); c.beginPath();
      r.puntos.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.stroke();
    }
    c.globalAlpha = 1;
    for (const p of m.particulas){ c.globalAlpha = Math.max(0, p.t * 1.6); c.fillStyle = p.color; c.fillRect(p.x, p.y, p.r, p.r); }
    c.globalAlpha = 1;
    this.climaFx(c, m, t);
    c.font = 'bold 9px system-ui'; c.textAlign = 'center';
    for (const x of m.textos){ c.globalAlpha = Math.min(1, x.t * 2); c.fillStyle = x.color; c.fillText(x.txt, x.x, x.y); }
    c.globalAlpha = 1;
  }
  climaFx(c, m, t){
    const cl = m.clima ?? CLIMAS.despejado, {W, H} = MUNDO;
    if (cl === CLIMAS.lluvia || cl === CLIMAS.tormenta){ c.strokeStyle = '#93c5fd88'; c.lineWidth = 0.7; c.beginPath();
      for (const g of this.gotas){ const y = (g[1] + t * 260 * g[2]) % H, x = (g[0] - t * 40) % W; c.moveTo((x + W) % W, y); c.lineTo((x + W) % W - 2, y + 6); } c.stroke(); }
    if (cl === CLIMAS.nieve){ c.fillStyle = '#f8fafc'; for (const g of this.gotas){ const y = (g[1] + t * 25 * g[2]) % H, x = (g[0] + Math.sin(t + g[1]) * 6) % W; c.fillRect(x, y, 1.4, 1.4); } }
    if (cl === CLIMAS.viento){ c.strokeStyle = '#e2e8f055'; c.lineWidth = 0.8; c.beginPath(); for (const g of this.gotas.slice(0, 18)){ const x = W - ((g[0] + t * 160 * g[2]) % (W + 40)), y = g[1] % 140; c.moveTo(x, y); c.lineTo(x + 18, y); } c.stroke(); }
    if (cl === CLIMAS.niebla){ const f = c.createLinearGradient(m.base.cx + 80, 0, W, 0); f.addColorStop(0, '#cbd5e100'); f.addColorStop(1, '#cbd5e1cc'); c.fillStyle = f; c.fillRect(0, 0, W, H); }
    if (m.flash > 0){ c.globalAlpha = m.flash * 0.45; c.fillStyle = '#fff'; c.fillRect(-6, -6, W + 12, H + 12); c.globalAlpha = 1; }
  }
  barra(c, x, y, w, v, color){ c.fillStyle = '#00000088'; c.fillRect(x, y, w, 2.5); c.fillStyle = color; c.fillRect(x, y, w * Math.max(0, v), 2.5); }
  base(c, b){
    const {suelo} = MUNDO, x = b.x, w = MUNDO.base.w;
    c.fillStyle = '#475569'; c.fillRect(x, suelo - 26, w, 26);
    c.fillStyle = '#64748b'; c.beginPath(); c.arc(x + w / 2, suelo - 26, 15, Math.PI, 0); c.fill();
    c.fillStyle = '#94a3b8'; c.fillRect(x + w / 2 - 2, suelo - 48, 4, 10);
    c.fillStyle = '#0ea5e9'; for (let i = 0; i < 3; i++) c.fillRect(x + 6 + i * 13, suelo - 18, 7, 5);
    this.barra(c, x, suelo - 54, w, b.vida / b.vidaMax, b.vida / b.vidaMax > 0.35 ? '#22c55e' : '#ef4444');
  }
  soldado(c, s){
    const y = MUNDO.suelo, d = s.def;
    if (s.escudoT > 0){ c.strokeStyle = '#93c5fdcc'; c.lineWidth = 1; c.beginPath(); c.arc(s.x + 1, y - 9, 10, 0, 6.28); c.stroke(); }   // escudo activo
    c.fillStyle = s.perfil?.cuerpo ?? d.cuerpo; c.fillRect(s.x - 2, y - 11, s.tipo === 'pesado' ? 6 : 5, 7);
    c.fillStyle = '#fcd34d'; c.fillRect(s.x - 1.5, y - 15, 4, 4);
    c.fillStyle = s.perfil?.casco ?? d.casco; c.fillRect(s.x - 2.5, y - 16.5, 6, 2);
    if (s.perfil?.bala){ c.fillStyle = s.perfil.bala; c.fillRect(s.x - 2.5, y - 17.5, 6, 1); }   // franja con su color de bala
    if (s.furiaT > 0){ c.fillStyle = '#f9731688'; c.fillRect(s.x - 3, y - 18, 8, 18); }
    if (s.tipo === 'medico'){ c.fillStyle = '#dc2626'; c.fillRect(s.x - 0.5, y - 10, 2, 5); c.fillRect(s.x - 1.5, y - 9, 4, 2); }
    else if (s.tipo === 'ingeniero'){ c.fillStyle = '#9ca3af'; c.fillRect(s.x + 2, y - 9, 4, 1.4); c.fillRect(s.x + 5, y - 10, 1.4, 3); }
    else if (s.tipo === 'pesado'){ c.fillStyle = '#94a3b8'; c.fillRect(s.x + 3, y - 12, 2.5, 9); }
    else if (s.tipo === 'granadero'){ c.fillStyle = '#3f3f46'; c.beginPath(); c.arc(s.x + 4, y - 8, 1.6, 0, 6.28); c.fill(); }
    else { c.fillStyle = '#1f2937'; c.fillRect(s.x + 2, y - 10, 6, 1.6); }
    c.fillStyle = '#14532d'; c.fillRect(s.x - 2, y - 4, 2, 4); c.fillRect(s.x + 1, y - 4, 2, 4);
    if (s.vida < s.vidaMax) this.barra(c, s.x - 4, y - 21, 9, s.vida / s.vidaMax, '#4ade80');
  }
  enemigo(c, e, t){
    c.save(); c.translate(e.x, e.y); c.scale(e.escala, e.escala); c.translate(-e.x, -e.y);
    if (e.vuela) this.volador(c, e, t); else this.terrestre(c, e, t);
    c.restore();
    if (e.escudoMental && !(e.escudoT > 0)){ c.strokeStyle = '#f0abfcaa'; c.lineWidth = 1.5; c.beginPath(); c.arc(e.x, e.cy, 16 * e.escala, 0, 6.28); c.stroke(); }
    if (e.vida < e.vidaMax && !e.jefe) this.barra(c, e.x - 7, e.cy - 16 * e.escala, 14, e.vida / e.vidaMax, '#f87171');
  }
  terrestre(c, a, t){
    const y = a.y, color = a.congelado > 0 ? '#7dd3fc' : a.color ?? COLOR_ENEMIGO[a.tipo];
    if (a.bajoTierra){ c.fillStyle = '#78350f'; c.beginPath(); c.ellipse(a.x, y - 1, 7, 3, 0, Math.PI, 0); c.fill(); c.fillStyle = '#a16207'; c.fillRect(a.x - 1 + Math.sin(t * 20) * 2, y - 5, 2, 2); return; }
    if (a.estado === 'cae'){ c.strokeStyle = '#e5e7eb88'; c.lineWidth = 1; c.beginPath(); c.moveTo(a.x - 6, a.y - 22); c.lineTo(a.x, a.y - 10); c.lineTo(a.x + 6, a.y - 22); c.stroke(); c.fillStyle = '#f8fafc55'; c.beginPath(); c.arc(a.x, a.y - 22, 8, Math.PI, 0); c.fill(); }
    const paso = Math.sin(a.fase) * 1.5;
    c.fillStyle = color; c.beginPath(); c.ellipse(a.x, y - 8, 6, 7, 0, 0, 6.28); c.fill();
    c.fillStyle = (a.forma ?? a.tipo) === 'reina' ? '#365314' : '#052e16'; c.beginPath(); c.arc(a.x - 2.3, y - 10, 1.6, 0, 6.28); c.arc(a.x + 2.3, y - 10, 1.6, 0, 6.28); c.fill();
    c.strokeStyle = color; c.lineWidth = 1.2; c.beginPath(); c.moveTo(a.x - 3, y - 2); c.lineTo(a.x - 3 + paso, y); c.moveTo(a.x + 3, y - 2); c.lineTo(a.x + 3 - paso, y);
    c.moveTo(a.x - 2, y - 15); c.lineTo(a.x - 4, y - 19); c.moveTo(a.x + 2, y - 15); c.lineTo(a.x + 4, y - 19); c.stroke();
    if (a.armadura){ c.fillStyle = '#94a3b8'; c.fillRect(a.x - 6, y - 9, 12, 4); c.fillRect(a.x - 5, y - 15, 10, 2.5); }
    if (a.escudo){ c.strokeStyle = '#60a5fa'; c.lineWidth = 1; c.beginPath(); c.arc(a.x, y - 8, 9, -1.2, 1.2); c.stroke(); }
    if ((a.forma ?? a.tipo) === 'acido'){ c.fillStyle = '#65a30d'; c.beginPath(); c.arc(a.x + 4, y - 5, 2.5, 0, 6.28); c.fill(); }
    if ((a.forma ?? a.tipo) === 'saltador'){ c.strokeStyle = color; c.beginPath(); c.moveTo(a.x - 5, y - 4); c.lineTo(a.x - 8, y); c.moveTo(a.x + 5, y - 4); c.lineTo(a.x + 8, y); c.stroke(); }
    if ((a.forma ?? a.tipo) === 'coloso'){ c.fillStyle = '#57534e'; c.fillRect(a.x - 7, y - 14, 14, 3); }
    if ((a.forma ?? a.tipo) === 'reina'){ c.fillStyle = '#facc15'; c.beginPath(); c.moveTo(a.x - 4, y - 15); c.lineTo(a.x - 2, y - 18); c.lineTo(a.x, y - 15.5); c.lineTo(a.x + 2, y - 18); c.lineTo(a.x + 4, y - 15); c.fill(); }
  }
  volador(c, n, t){
    const col = n.congelado > 0 ? '#7dd3fc' : n.color ?? COLOR_ENEMIGO[n.tipo];
    if ((n.forma ?? n.tipo) === 'dron'){
      c.fillStyle = col; c.fillRect(n.x - 4, n.y - 2, 8, 4);
      c.strokeStyle = '#fbcfe8'; c.lineWidth = 1; c.beginPath(); const giro = Math.sin(t * 40) * 1.5;
      for (const dx of [-7, 7]){ c.moveTo(n.x + dx - 3 + giro, n.y - 4); c.lineTo(n.x + dx + 3 - giro, n.y - 4); }
      c.stroke(); c.fillStyle = '#fde047'; c.fillRect(n.x - 1, n.y - 1, 2, 2); return;
    }
    if ((n.forma ?? n.tipo) === 'caza'){ c.fillStyle = col; c.beginPath(); c.moveTo(n.x - 9, n.y); c.lineTo(n.x + 7, n.y - 4); c.lineTo(n.x + 4, n.y); c.lineTo(n.x + 7, n.y + 4); c.fill(); c.fillStyle = '#fef08a'; c.fillRect(n.x + 7, n.y - 1, 2 + Math.random() * 2, 2); return; }
    if ((n.forma ?? n.tipo) === 'bombardero'){ c.fillStyle = col; c.fillRect(n.x - 12, n.y - 3, 24, 6); c.fillStyle = '#52525b'; c.fillRect(n.x - 6, n.y + 3, 12, 2); c.fillStyle = '#fde047'; c.fillRect(n.x - 10, n.y - 1, 2, 2); return; }
    if ((n.forma ?? n.tipo) === 'portadrones' || (n.forma ?? n.tipo) === 'acorazado'){
      c.fillStyle = col; c.fillRect(n.x - 16, n.y - 5, 32, 10); c.fillStyle = '#4c1d95'; c.fillRect(n.x - 12, n.y - 9, 10, 4);
      for (let i = -2; i <= 2; i++){ c.fillStyle = Math.sin(t * 8 + i) > 0 ? '#fde047' : '#713f12'; c.fillRect(n.x + i * 6 - 1, n.y + 1, 2, 2); } return;
    }
    if ((n.forma ?? n.tipo) === 'mente'){
      c.fillStyle = col; c.beginPath(); c.ellipse(n.x, n.y, 12, 9, 0, 0, 6.28); c.fill();
      c.strokeStyle = '#a21caf'; c.lineWidth = 1; c.beginPath(); for (let i = -2; i <= 2; i++){ c.moveTo(n.x + i * 4, n.y - 8); c.quadraticCurveTo(n.x + i * 5, n.y, n.x + i * 4, n.y + 7); } c.stroke();
      c.fillStyle = '#fdf4ff'; c.beginPath(); c.arc(n.x - 4, n.y, 2, 0, 6.28); c.arc(n.x + 4, n.y, 2, 0, 6.28); c.fill(); return;
    }
    c.fillStyle = col; c.beginPath(); c.ellipse(n.x, n.y, 15, 4.5, 0, 0, 6.28); c.fill();
    c.fillStyle = '#ddd6fe'; c.beginPath(); c.ellipse(n.x, n.y - 3.5, 6, 4.5, 0, Math.PI, 0); c.fill();
    for (let i = -1; i <= 1; i++){ c.fillStyle = Math.sin(t * 10 + i) > 0 ? '#fde047' : '#78350f'; c.fillRect(n.x + i * 7 - 1, n.y, 2, 2); }
  }
  // Compatibilidad con el mockup
  alien(c, a){ this.terrestre(c, a, 0); } nave(c, n, t){ this.volador(c, n, t); } dron(c, d, t){ this.volador(c, d, t); }
}
