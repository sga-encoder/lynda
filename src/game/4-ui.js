/* =====================================================================
   DEFENSA ALGEBRAICA · 4) Interfaz y escenas (patrón State)
   GameApp cambia entre escenas: Menú, Cómo jugar, Mejoras, Batalla, Resultado.
   La batalla coordina (Mediator): problema matemático → energía → mundo 2D.
   Dependencias inyectadas por constructor (DIP): progreso de Aprender, salida, paleta de piezas.
   ===================================================================== */
const UI = {
  btn:  'inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 py-2 font-semibold text-zinc-100 touch-manipulation select-none transition-transform active:scale-95 disabled:opacity-40',
  btnP: 'inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-2 font-bold text-zinc-950 touch-manipulation select-none transition-transform active:scale-95 disabled:opacity-40',
  card: 'rounded-2xl border border-zinc-800 bg-zinc-900/80 p-3',
};
/** Chips de colores con las propiedades de un bonificador. */
const TONO_PROP = {objetivo:'bg-rose-900/70 text-rose-200', alcance:'bg-sky-900/70 text-sky-200', dano:'bg-amber-900/70 text-amber-200', movimiento:'bg-violet-900/70 text-violet-200', efecto:'bg-cyan-900/70 text-cyan-200', afecta:'bg-emerald-900/70 text-emerald-200'};
const chipsProps = props => Object.entries(props ?? {}).map(([k, v]) =>
  `<span class="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${TONO_PROP[k] ?? 'bg-zinc-800 text-zinc-300'}">${PROPIEDADES[k].icon} ${PROPIEDADES[k].vals[v]}</span>`).join(' ');
/** Colores de cada potenciador (en todas las armas) y de cada táctico: así se distinguen de un vistazo. */
const COLOR_POT = {dano:'#ef4444', cad:'#facc15', alc:'#38bdf8', perf:'#a3e635', area:'#fb923c', crit:'#e879f9'};
const COLOR_TAC = {amplificador:'#f472b6', escudo:'#60a5fa', lenta:'#22d3ee', reclutas:'#84cc16', municion:'#f59e0b', concentracion:'#a78bfa', botiquin:'#f87171',
  torreta:'#94a3b8', estudio:'#fde047', reactivo:'#fb923c', criogenico:'#7dd3fc', calculadora:'#34d399', reciclaje:'#4ade80', iman:'#e879f9'};
/** Icono único de cada potenciador/fusión: gema del color del potenciador, con la textura propia de cada arma,
    el icono del arma al centro, el símbolo del potenciador en la esquina y anillos según el nivel. */
const TEXTURAS_ARMA = [
  c => `repeating-linear-gradient(45deg, ${c}55 0 4px, transparent 4px 9px)`, c => `radial-gradient(${c}66 1.5px, transparent 2px) 0 0/8px 8px`,
  c => `repeating-linear-gradient(0deg, ${c}44 0 2px, transparent 2px 7px), repeating-linear-gradient(90deg, ${c}44 0 2px, transparent 2px 7px)`,
  c => `repeating-radial-gradient(circle at 50% 50%, ${c}55 0 3px, transparent 3px 8px)`, c => `repeating-conic-gradient(${c}55 0 15deg, transparent 15deg 30deg)`,
  c => `repeating-linear-gradient(-45deg, ${c}55 0 2px, transparent 2px 6px)`, c => `linear-gradient(135deg, ${c}55 25%, transparent 25% 50%, ${c}55 50% 75%, transparent 75%) 0 0/12px 12px`,
  c => `repeating-linear-gradient(90deg, ${c}55 0 5px, transparent 5px 10px)`, c => `radial-gradient(circle at 30% 30%, ${c}88, transparent 45%), radial-gradient(circle at 70% 70%, ${c}66, transparent 40%)`,
  c => `repeating-linear-gradient(60deg, ${c}44 0 3px, transparent 3px 8px), repeating-linear-gradient(-60deg, ${c}44 0 3px, transparent 3px 8px)`,
  c => `radial-gradient(${c}55 2.5px, transparent 3px) 0 0/11px 11px, radial-gradient(${c}33 2px, transparent 2.5px) 5px 5px/11px 11px`,
  c => `repeating-conic-gradient(from 45deg, ${c}55 0 90deg, transparent 90deg 180deg) 0 0/10px 10px`, c => `repeating-linear-gradient(30deg, ${c}66 0 1px, transparent 1px 5px)`,
  c => `conic-gradient(from 0deg, ${c}88, transparent, ${c}88, transparent, ${c}88)`, c => `repeating-radial-gradient(circle at 0 0, ${c}55 0 2px, transparent 2px 6px)`,
];
const FORMAS_GEMA = ['50%', '28%', '50% 50% 18% 18%', '18% 50%', '35% 65% 35% 65%'];
function iconoPotHTML({armaId, armaIcon, simbolo, color = '#71717a', nivel = 0, fusion = false, grande = false}){
  const idx = Object.values(ARMAS_TROPA).flat().findIndex(a => a[0] === armaId), tex = TEXTURAS_ARMA[(idx < 0 ? 0 : idx) % TEXTURAS_ARMA.length](color);
  const forma = FORMAS_GEMA[(idx < 0 ? 0 : idx) % FORMAS_GEMA.length], t = grande ? 60 : 40;
  const anillos = Array.from({length:Math.min(4, nivel)}, (_, k) => `0 0 0 ${2 + k * 3}px ${k % 2 ? '#0b1023' : color}`).join(',');
  return `<span class="relative inline-flex shrink-0 items-center justify-center" style="width:${t}px;height:${t}px;border-radius:${forma};background:${tex}, radial-gradient(circle at 35% 30%, ${color}, ${color}33 60%, #0b1023);box-shadow:${anillos ? anillos + ',' : ''}0 0 ${8 + 5 * nivel}px ${color}${fusion ? `, 0 0 0 ${3 + 3 * Math.min(4, nivel)}px #f0abfc` : ''}">
    <span style="font-size:${t * 0.45}px;filter:drop-shadow(0 2px 2px #000a)">${armaIcon ?? simbolo}</span>
    ${armaIcon && simbolo ? `<span class="absolute -bottom-1 -right-1 flex items-center justify-center rounded-full ring-2 ring-zinc-950" style="width:${t * 0.46}px;height:${t * 0.46}px;font-size:${t * 0.27}px;background:${fusion ? 'linear-gradient(135deg,#d946ef,#f59e0b)' : color}">${simbolo}</span>` : ''}</span>`;
}
/** Estadísticas de un táctico: ahora → con la opción elegida (nuevo, mejora o fusión). */
function statsTacHTML(o){
  if (!o) return '';
  if (!o.despues) return `<p class="rounded-xl border border-zinc-800 bg-zinc-900/80 p-2 text-center text-sm text-zinc-300">${o.icon} ${o.nombre}: ${o.desc}</p>`;
  const lab = k => (typeof ETIQUETA_STAT !== 'undefined' && ETIQUETA_STAT[k]) || ({xp:'Experiencia ×', reduccionSold:'Daño recibido −', critico:'Daño doble', congelaProb:'Congelar', ahorro:'Costo ×', energiaBaja:'⚡ por baja', torreta:'Torreta (daño)'})[k] || k;
  const fmt = (k, v) => v == null ? '—' : typeof v === 'number' ? (['critico', 'congelaProb', 'reduccionSold', 'perforacion'].includes(k) && v <= 1 ? `${Math.round(v * 100)} %` : +v.toFixed(2)) : v;
  const claves = [...new Set([...Object.keys(o.antes ?? {}), ...Object.keys(o.despues)])];
  return `<div class="mb-1 flex items-center justify-between text-[11px] text-zinc-400"><span>${o.icon} <b class="text-zinc-200">${o.nombre}</b></span><span>Ahora → Con la mejora</span></div>
    <div class="grid grid-cols-3 gap-1.5">${claves.map(k => { const a = o.antes?.[k], d = o.despues[k], cambia = a !== d;
      return `<div class="rounded-xl border ${cambia ? 'border-emerald-400/70 bg-emerald-400/10' : 'border-zinc-800 bg-zinc-900/80'} px-2 py-1"><div class="text-[10px] text-zinc-400">${lab(k)}</div>
        <b class="text-sm">${fmt(k, a)}</b>${cambia ? ` <b class="text-xs text-emerald-300">→ ${fmt(k, d)}</b>` : ''}</div>`; }).join('')}</div>`;
}
/** Estadísticas del arma con lo que ya tiene (antes) y con la opción elegida (después). */
function statsArmaHTML(armaId, antes, despues){
  const A = Object.values(ARMAS_TROPA).flat().find(a => a[0] === armaId); if (!A) return '';
  const st = A[3], val = s => { const e = efectoPotencia(s, armaId);
    return [['💥', 'Daño', `×${(st.dmg * (1 + e.dmg)).toFixed(2)}`, st.dmg * (1 + e.dmg)], ['⏩', 'Disparos/s', (1 / Math.max(0.15, st.cd * (1 + e.cd))).toFixed(2), 1 / Math.max(0.15, st.cd * (1 + e.cd))],
      ['📏', 'Alcance', Math.round(st.rango * (1 + e.rango)), st.rango * (1 + e.rango)], ['🌀', 'Área', Math.round((st.area ?? 0) + e.area), (st.area ?? 0) + e.area],
      ['🔩', 'Perforación', `${Math.round(100 * e.perf)} %`, e.perf], ['🎯', 'Crítico', `${Math.round(100 * e.crit)} %`, e.crit]]; };
  const a = val(antes), d = val(despues);
  return `<div class="grid grid-cols-3 gap-1.5">${a.map(([ic, n, txt, v], k) => { const sube = d[k][3] > v + 1e-9;
    return `<div class="rounded-xl border ${sube ? 'border-emerald-400/70 bg-emerald-400/10' : 'border-zinc-800 bg-zinc-900/80'} px-2 py-1"><div class="text-[10px] text-zinc-400">${ic} ${n}</div>
      <b class="text-sm">${txt}</b>${sube ? ` <b class="text-xs text-emerald-300">→ ${d[k][2]}</b>` : ''}</div>`; }).join('')}</div>`;
}
const pips = (n, max = 3) => `<span class="tracking-tight ${n > 3 ? 'text-amber-300' : 'text-emerald-400'}">${'●'.repeat(Math.min(n, 4))}<span class="text-zinc-600">${'●'.repeat(Math.max(0, max - n))}</span></span>`;
const texJuego = (tex, display = true) => window.katex
  ? katex.renderToString(tex, {displayMode:display, throwOnError:false, strict:false, trust:c => c.command === '\\htmlData'})
  : tex;

class Scene { constructor(app){ this.app = app; } enter(){} exit(){} pause(){} resume(){} }

class GameApp {
  /** @param {HTMLElement} root  @param {{doneKeys:()=>string[], onExit:()=>void, piezas:TableroPiezas}} deps */
  constructor(root, deps){
    Object.assign(this, {root, ...deps});
    this.progreso = new Progreso(new SaveRepository());
    this.rng = new Rng();
    this.problemas = new ProblemFactory(DOMINIOS, this.rng);
    this.ruta = new Ruta(this.progreso, () => this.doneKeys());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.scene?.pause(); });
  }
  go(scene){
    this.scene?.exit(); this.scene = scene;
    // La batalla ocupa toda la pantalla; los menús dejan ver la barra superior y la inferior de la app
    this.root.classList.toggle('juego-menu', !(scene instanceof BattleScene));
    scene.enter();
  }
  open(){ this.root.classList.remove('hidden'); if (!this.scene) this.go(new MenuScene(this)); }
  /** Empieza una partida normal en la modalidad indicada (o la última usada). */
  nuevaPartida(modo = this.progreso.data.modo){ this.progreso.data.modo = modo; this.progreso.guardar(); this.go(new BattleScene(this, new Run(this))); }
  /** Empieza una misión de El Despertar (0 = tutorial, 1 = Guardián). */
  iniciarDespertar(mm = 0){
    const d = this.progreso.data; d.modo = 'desp'; d.dificultad = 'recluta'; this.progreso.guardar();
    const run = new Run(this); run.mundo = 'despertar'; run.mm = mm; run.mision = mm + 1;
    this.root.classList.remove('hidden'); this.go(new BattleScene(this, run));
  }
  /** Abre una sección del menú del juego (la elige la barra de navegación de la app). */
  mostrar(seccion){
    const S = {inicio:MenuScene, catalogo:CatalogoScene, mazo:MazoScene, peloton:PelotonScene, armeria:ArmeriaScene, mejoras:MejorasScene, ayuda:HelpScene, config:MenuScene, mas:MejorasScene, partidas:MenuScene}[seccion] ?? MenuScene;
    this.root.classList.remove('hidden');
    if (this.scene instanceof BattleScene && !this.scene.terminado) return;      // no se interrumpe una batalla
    if (!this.ruta.jugable && S !== HelpScene) return this.go(new BloqueoScene(this));   // el juego se abre en el nivel mínimo de la Ruta (el tutorial siempre se ve)
    if (!(this.scene instanceof S) || S === MenuScene) this.go(new S(this));
  }
  close(){ this.scene?.pause(); this.root.classList.add('hidden'); }
  html(s){ this.root.innerHTML = s; return this.root; }
  /* Desbloqueos: modo desarrollo, Ruta o avance en Aprender */
  tipoDesbloqueado(t){ return !!this.progreso.data.todo || this.ruta.tipos().has(t.id); }   // solo la Ruta (en orden) desbloquea
  cartaDesbloqueada(id){
    if (this.progreso.data.todo) return true;
    return Object.values(DOMINIOS).some(d => d.tipos.some(t => (CARTAS_DE_TIPO[t.id] ?? []).includes(id) && this.tipoDesbloqueado(t)));
  }
  soldadoDesbloqueado(id){ return !!this.progreso.data.todo || this.ruta.soldados().has(id); }
  bonusDesbloqueado(id){ return !!this.progreso.data.todo || this.ruta.bonus().has(id); }
  /** El pelotón personalizado se desbloquea en la Ruta (misiones avanzadas) o en modo desarrollo. */
  pelotonDisponible(){ return !!this.progreso.data.todo || this.ruta.hitos().some(h => h.peloton && h.ok); }
  pelotonActivo(){ return this.pelotonDisponible() && !!this.progreso.data.peloton?.orden?.length; }
  dificultadDesbloqueada(id){ return !!this.progreso.data.todo || this.ruta.difs().has(id); }
}

/* ---------- Menú: ver 7-hub.js ---------- */
const MODOS = [['fund', '🧱', 'Fundamentos'], ['alg', '🔺', 'Potencias, log y trig'], ['dif', '📈', 'Diferencial'], ['int', '∫', 'Integral'], ['todo', '🌐', 'Todo junto']];

class Run {
  constructor(app){
    const p = app.progreso;
    this.loadout = new Loadout();
    this.vidaBase = 100 + p.total('vida');
    this.base = new Base(this.vidaBase);
    this.energia = new Energia(30 + p.total('energia'));
    this.extraSoldados = p.total('soldados');
    this.xpMult = 1 + p.total('xp');
    // Cartas compuestas: solo las que armaste en 🃏 Mazo (viajan a todas las partidas y se usan sin límite)
    this.combos = Object.entries(p.data.mazo).flatMap(([dominio, l]) => l.map(c => new Combo({...c, dominio, mazo:true})));
    this.loadout.potencia = id => p.nivel('tac-' + id);
    this.loadout.permitido = id => app.bonusDesbloqueado(id);          // la Ruta decide qué bonificadores aparecen
    this.proceso = [];                                                 // cada paso dado (se guarda con la partida)
    this.energiaPaso = 1 + p.total('energiaPaso'); this.ventanaExtra = p.total('ventana');
    Object.assign(this, {mision:1, oleada:1, nivel:1, xp:0, xpTotal:0, problemas:0, eficientes:0, bajas:0, jefes:0, combosUsados:0, puntosMisiones:0});
  }
  get xpSiguiente(){ return xpParaNivel(this.nivel); }
  combosDe(dom){ return this.combos.filter(c => c.dominio === dom); }
}

/* ---------- Cartas (diseño) ---------- */
const GRAD = {desp:'from-sky-400 to-amber-400', univ:'from-amber-300 via-rose-400 to-violet-500', fact:'from-cyan-400 to-emerald-500', desa:'from-lime-400 to-cyan-500', fund:'from-sky-400 to-indigo-500', alg:'from-orange-400 to-rose-500', dif:'from-emerald-400 to-teal-600', int:'from-fuchsia-400 to-violet-600', libre:'from-amber-300 to-orange-500', combo:'from-rose-400 to-amber-400', nuevo:'from-zinc-500 to-zinc-700'};
const ktMini = tex => window.katex ? katex.renderToString(tex, {throwOnError:false, strict:false}) : tex;
/** Categorías de cartas por área: en batalla y en el Mazo se elige área → categoría → (grupo) → carta.
    Cada categoría: [id, icono, nombre, qué cartas (lista de ids, expresión regular o null = el resto), grupos si tiene más de 4 cartas]. */
const CATEGORIAS_CARTAS = {
  desp:[['todo', '🔷', 'Figuras', null]],
  fund:[['todo', '🧱', 'Ecuaciones y simplificar', null]],          // despejar y simplificar van juntos (están relacionados)
  fact:[['simp', '🧲', 'Simplificar', ['f-seme']], ['fact', '🧩', 'Factorizar', null, [['bin', '⚔️', 'Binomios', ['f-comun', 'f-difcuad']], ['tri', '🔍', 'Trinomios', null]]]],
  desa:[['desa', '📦', 'Desarrollar', null], ['simp', '🧲', 'Simplificar', ['n-seme']]],
  alg:[['p', '⚡', 'Potencias', /^(p-|a-)/, [['pc', '✖️', 'Producto y cociente', ['p-prod', 'p-coc']], ['pp', '🔁', 'Potencia de…', ['p-pot', 'p-prodpot', 'p-cocpot']], ['pn', '🔢', 'Exponentes 0 y 1', null]]],
    ['r', '√', 'Raíces', /^r-/], ['l', '📜', 'Logaritmos', /^l-/], ['t', '📐', 'Trigonometría', null, [['id', '📐', 'Identidades', ['t-pit', 't-tan', 't-par']], ['dob', '✌️', 'Ángulo doble', null]]]],
  dif:[['b', '📏', 'Reglas básicas', ['d-suma', 'd-kf', 'd-cte', 'd-pot']], ['t', '📖', 'Tabla', ['d-tabla']], ['c', '⛓️', 'Producto y cadena', null]],
  int:[['b', '📏', 'Reglas básicas', ['i-suma', 'i-kf', 'i-cte', 'i-pot', 'i-c'], [['lin', '➕', 'Linealidad', ['i-suma', 'i-kf', 'i-c']], ['pot', '📈', 'Constantes y potencias', null]]],
    ['t', '📖', 'Tabla', ['i-ln', 'i-tabla']], ['s', '🔁', 'Sustitución', null]],
};
const AREA_CORTA = {desp:'Figuras', fund:'Fundamentos', fact:'Factorización', desa:'Notables', alg:'Álgebra', dif:'Derivadas', int:'Integrales'};
/** Reparte cartas en grupos según definiciones [id, icono, nombre, filtro, subgrupos]; el filtro null recoge el resto. */
function repartir(defs, cartas){
  const usadas = new Set(), grupos = defs.map(([id, icon, nombre, q, subs]) => ({id, icon, nombre, q, subs, cartas:[]}));
  for (const k of grupos) if (k.q) for (const c of cartas) if (!usadas.has(c) && (Array.isArray(k.q) ? k.q.includes(c.id) : k.q.test(c.id))){ k.cartas.push(c); usadas.add(c); }
  const resto = grupos.find(k => !k.q) ?? grupos.at(-1); for (const c of cartas) if (!usadas.has(c)) resto.cartas.push(c);
  return grupos.filter(k => k.cartas.length);
}
const categoriasDe = (domId, cartas) => repartir(CATEGORIAS_CARTAS[domId] ?? [['todas', '🃏', 'Cartas', null]], cartas);
/** 🧲 Términos semejantes y 🧮 Operar: una sola carta para todas las áreas (cada área usa su versión por dentro).
    Van en el menú principal, fuera de las categorías. */
const UNIVERSALES = {
  'u-seme':{icon:'🧲', name:'Términos semejantes', desc:'Junta términos con la misma parte literal', formula:String.raw`3x+2x=5x`, ids:{fund:'seme', fact:'f-seme', desa:'n-seme', desp:'g-seme'}},
  'u-oper':{icon:'🧮', name:'Operar números', desc:'Calcula lo que ya son solo números', formula:String.raw`2\cdot3=6`, ids:{fund:'oper', alg:'a-oper'}},
};
const ID_UNIVERSAL = new Set(Object.values(UNIVERSALES).flatMap(u => Object.values(u.ids)));
const DOM_UNIVERSAL = {id:'univ', nombre:'Todas las áreas', icon:'✨'};
/** Árbol del menú de cartas: áreas → categorías → grupos (solo si hay más de 4 cartas) → cartas.
    `extras`: cartas sueltas en el nivel principal; `hojas(d)`: cartas sueltas dentro de cada área. */
function arbolCartas(doms, cartasDe, {extras = [], hojas = () => []} = {}){
  const areas = doms.map(d => { const cs = cartasDe(d).filter(c => !ID_UNIVERSAL.has(c.id)), hs = hojas(d); if (!cs.length && !hs.length) return null;
    return {id:d.id, icon:d.icon, nombre:AREA_CORTA[d.id] ?? d.nombre, dom:d, area:true, cartas:[...cs, ...hs.map(h => h.hoja)],
      hijos:[...categoriasDe(d.id, cs).map(k => ({...k, dom:d, hijos:k.cartas.length > 4 && k.subs ? repartir(k.subs, k.cartas).map(g => ({...g, dom:d})) : null})), ...hs]}; }).filter(Boolean);
  return {hijos:[...areas, ...extras]};
}
/** Baja por el árbol siguiendo la ruta de ids (los niveles con una sola opción se saltan solos). */
function navegarCartas(raiz, ruta){
  let n = raiz; const valida = [];
  const bajar = () => { while (n.hijos?.length === 1 && !n.hijos[0].hoja) n = n.hijos[0]; };
  bajar();
  for (const id of ruta){ const h = n.hijos?.find(h => h.id === id); if (!h) break; n = h; valida.push(id); bajar(); }
  return {nodo:n, ruta:valida};
}
/** Ficha de una categoría (con la misma forma que una carta). */
function categoriaHTML(k, dom, {attr = `data-cat="${k.id}"`, chica = false, marca = null, etiqueta = ''} = {}){
  const g = GRAD[dom.id] ?? GRAD.nuevo, ayuda = marca === 'mejor' ? 'ring-4 ring-amber-300 animate-pulse' : marca === 'aplica' ? 'ring-2 ring-emerald-300/80' : '';
  return `<button ${attr} class="relative ${chica ? 'h-[7.5rem] w-[5.4rem]' : 'h-[9.6rem] w-[6.05rem]'} shrink-0 rounded-2xl bg-gradient-to-br ${g} p-[2px] text-left shadow-lg shadow-black/50 touch-manipulation select-none transition-transform active:scale-95 ${ayuda}">
    ${etiqueta ? `<span class="absolute -top-2 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-amber-300 px-1.5 text-[8px] font-black text-zinc-950">${etiqueta}</span>` : ''}
    <span style="background:#0b0f1a;color:#fff" class="absolute -right-1 -top-1 z-10 flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-[11px] font-black ring-2 ring-white/40">${k.cartas.length}</span>
    <span class="flex h-full flex-col items-center justify-center gap-1 rounded-[14px] bg-zinc-950/80 p-1.5">
      ${vitrina3D() ? (Emblemas.vigilar(), `<canvas data-emblema="${k.icon}" data-color="${COLOR_AREA[dom.id] ?? '#6366f1'}" aria-label="${k.icon}" class="block ${chica ? 'h-10 w-10' : 'h-14 w-14'} drop-shadow-[0_4px_8px_rgba(0,0,0,.6)]"></canvas>`)
        : `<span class="flex ${chica ? 'h-9 w-9 text-xl' : 'h-12 w-12 text-2xl'} items-center justify-center rounded-full bg-gradient-to-br ${g} shadow-inner shadow-black/40">${k.icon}</span>`}
      <span class="text-center ${chica ? 'text-[9px]' : 'text-[11px]'} font-black uppercase leading-tight tracking-wide text-white">${k.nombre}</span>${k.area ? '<span class="text-[8px] font-bold uppercase tracking-wider text-zinc-400">Área</span>' : ''}
      <span class="text-[9px] text-zinc-400">${k.cartas.length === 1 ? '1 carta' : `${k.cartas.length} cartas`}</span>
    </span></button>`;
}
function cartaHTML(c, dom, {sel = false, attr = `data-carta="${c.id}"`, chica = false, marca = null, quieto = false} = {}){
  const tag = attr ? 'button' : 'div';     // sin acción es solo una imagen: un <button> dentro de otro rompe el diseño (catálogo)
  const g = c.free ? GRAD.libre : GRAD[dom.id];
  const ayuda = marca === 'mejor' ? 'ring-4 ring-amber-300 animate-pulse' : marca === 'aplica' ? 'ring-2 ring-emerald-300/80' : '';
  return `<${tag} ${attr} data-arte class="relative ${chica ? 'h-[7.5rem] w-[5.4rem]' : 'h-[9.6rem] w-[6.05rem]'} shrink-0 rounded-2xl bg-gradient-to-br ${g} p-[2px] text-left shadow-lg shadow-black/50 touch-manipulation select-none transition-transform active:scale-95 ${sel ? '-translate-y-2 ring-2 ring-amber-300' : ayuda}">
    ${marca === 'mejor' ? '<span class="absolute -top-2 left-1/2 z-10 -translate-x-1/2 rounded-full bg-amber-300 px-2 text-[9px] font-black text-zinc-950">SIGUIENTE</span>' : ''}
    <span class="flex h-full flex-col rounded-[14px] bg-zinc-950/95 p-1.5">
      <span class="${chica ? 'text-[8px]' : 'text-[9.5px]'} font-black uppercase leading-tight tracking-wide text-white">${c.name}</span>
      ${vitrina3D() ? (Emblemas.vigilar(), `<canvas data-icono data-emblema="${c.icon}" ${quieto ? 'data-quieto="1"' : ''} data-color="${COLOR_AREA[c.free ? 'libre' : dom.id] ?? '#6366f1'}" aria-label="${c.icon}" class="mx-auto mt-0.5 block ${chica ? 'h-10 w-10' : 'h-14 w-14'} drop-shadow-[0_4px_8px_rgba(0,0,0,.6)]"></canvas>`)   // emblema 3D
        : `<span data-icono class="mx-auto mt-1 flex ${chica ? 'h-8 w-8 text-lg' : 'h-11 w-11 text-2xl'} items-center justify-center rounded-full bg-gradient-to-br ${g} shadow-inner shadow-black/40">${c.icon}</span>`}
      <span class="mt-1 flex min-h-6 items-center justify-center overflow-hidden text-center ${chica ? 'text-[8px]' : 'text-[9.5px]'} text-zinc-100">${c.formulaHTML ?? ktMini(c.formula ?? '')}</span>
      ${chica ? '' : `<span class="mt-auto text-center text-[8px] leading-tight text-zinc-400">${c.desc}</span>`}
    </span></${tag}>`;
}
function comboHTML(cb, dom){
  const iconos = cb.cartas.map(id => dom.cartas.get(id)?.icon ?? '?').join('<span class="text-zinc-500">›</span>');
  return `<button data-combo="${cb.id}" data-arte class="relative h-[9.6rem] w-[6.05rem] shrink-0 rounded-2xl bg-gradient-to-br ${GRAD.combo} p-[2px] text-left shadow-lg shadow-black/50 touch-manipulation select-none transition-transform active:scale-95 ">
    <span class="flex h-full flex-col rounded-[14px] bg-zinc-950/95 p-1.5">
      <span class="text-[9.5px] font-black uppercase leading-tight tracking-wide text-amber-500">🔗 ${cb.nombre}</span>
      ${vitrina3D() ? (Emblemas.vigilar(), `<canvas data-emblema="🔗" data-color="${COLOR_AREA.combo}" aria-hidden="true" class="mx-auto block h-12 w-12"></canvas>`) : ''}
      <span class="mt-1 flex flex-wrap items-center justify-center gap-0.5 text-base leading-none">${iconos}</span>
      <span class="mt-auto text-center text-[8px] leading-tight text-zinc-400">🃏 Carta compuesta · sin límite</span>
    </span></button>`;
}

/** Cartas que se aplican solas al tocar dónde usarlas (no hay nada que calcular ni elegir). */
const CARTAS_AUTOMATICAS = new Set(['dist', 'mover', 'div', 'p-cero', 'p-uno', 'l-inv', 'd-suma', 'd-cte', 'i-c']);
/* ---------- Batalla ---------- */
class BattleScene extends Scene {
  constructor(app, run){ super(app); this.run = run; this.bus = new EventBus(); this.puntuador = new Puntuador([new ReglaVelocidad(), new ReglaCombo(), new ReglaCadena(), new ReglaCreatividad()]); }
  enter(){
    const r = this.run;
    this.app.progreso.nuevos = [];                                   // novedades de esta partida
    this.app.html(`
    <div class="relative flex h-full flex-col bg-zinc-950 text-zinc-100">
      <div class="flex items-center gap-2 px-3 pb-1.5 pt-[max(0.5rem,env(safe-area-inset-top))] text-xs">
        <button data-a="pausa" class="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-700 text-base" aria-label="Pausa"><span data-i3d="pausa" class="flex h-5 w-5 items-center justify-center">⏸</span></button>
        <button data-a="vel" data-h="vel" class="flex h-9 min-w-11 items-center justify-center rounded-xl border border-zinc-700 px-1.5 text-sm font-black" aria-label="Velocidad del juego">×1</button>
        <div class="flex-1"><div class="flex justify-between gap-2"><b data-h="oleada" class="min-w-0 truncate"></b><span class="flex items-center gap-1"><span data-i3d="abaco" class="inline-block h-4 w-4">🧮</span><span data-h="probs"></span></span></div>
          <div class="mt-1 flex items-center gap-1.5"><span>Nv <b data-h="nivel"></b></span><div data-barra3d="#38bdf8" class="h-1.5 flex-1 overflow-hidden rounded bg-zinc-800"><div data-h="xp" class="h-full bg-sky-400"></div></div><span class="flex items-center gap-0.5 rounded-full bg-zinc-800/80 py-0.5 pl-0.5 pr-2">${vitrina3D() ? '<span data-h="climaI" data-i3d="luna" class="mx-0.5 inline-block h-4 w-4"></span>' : ''}<span data-h="clima"></span></span></div>
          <div class="mt-1 flex items-center gap-1.5"><span data-i3d="ola" class="inline-block h-4 w-4">🌊</span><div data-barra3d="#d946ef" class="h-2 flex-1 overflow-hidden rounded bg-zinc-800"><div data-h="ola" class="h-full rounded bg-gradient-to-r from-violet-500 to-fuchsia-400 transition-[width] duration-300"></div></div><b data-h="olaN" class="w-9 text-right tabular-nums">0 %</b></div></div>
      </div>
      <div class="relative mx-auto w-full max-w-3xl"><canvas data-h="cv" class="block aspect-[360/230] max-h-[42vh] w-full"></canvas>
        <div data-h="jefe" class="pointer-events-none absolute inset-x-3 top-1.5 hidden"><div class="flex justify-between text-[10px] font-bold text-rose-200"><span data-h="jefeN"></span><span data-h="jefeE"></span></div><div data-barra3d="#f43f5e" class="h-1.5 overflow-hidden rounded bg-black/60"><div data-h="jefeV" class="h-full bg-rose-500"></div></div></div>
        <div data-h="aviso" class="pointer-events-none absolute inset-x-0 top-1/3 px-2 text-center text-lg font-black text-white drop-shadow"></div></div>
      <div data-h="tipos" class="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 pt-1.5 text-[10px]"></div>
      <div class="grid grid-cols-2 gap-2 px-3 pt-1.5 text-xs">
        <div class="flex items-center gap-1.5"><span data-i3d="corazon" class="inline-block h-4 w-4">❤️</span><div data-barra3d="#22c55e" class="h-2.5 flex-1 overflow-hidden rounded bg-zinc-800"><div data-h="vida" class="h-full bg-emerald-500"></div></div></div>
        <div class="flex items-center gap-1.5"><span data-i3d="rayo" class="inline-block h-4 w-4">⚡</span><div data-barra3d="#fbbf24" class="h-2.5 flex-1 overflow-hidden rounded bg-zinc-800"><div data-h="energia" class="h-full bg-amber-400"></div></div><b data-h="energiaN" class="w-6 text-right"></b></div>
      </div>
      <div data-h="zona" class="relative flex min-h-0 flex-1 flex-col">
        <div class="flex min-h-0 flex-1 flex-col px-3 pt-1.5">
          <div class="flex items-center justify-between gap-2 text-xs text-zinc-400"><span data-h="tipo"></span><span class="flex items-center gap-2"><span data-h="pasos"></span><button data-a="pista" data-h="btnPista" class="hidden rounded-full border border-sky-500/60 bg-sky-500/10 px-2 py-1 text-sky-200 touch-manipulation">💡 Pista</button></span></div>
          <div data-h="expr" class="mt-1 flex min-h-16 items-center justify-center overflow-x-auto rounded-2xl bg-zinc-900 px-2 text-xl text-white [&_[data-mejor]]:!bg-emerald-400/40 [&_[data-mejor]]:!outline-emerald-300 [&_[data-t]]:cursor-pointer [&_[data-t]]:rounded-md [&_[data-t]]:bg-amber-400/30 [&_[data-t]]:outline [&_[data-t]]:outline-2 [&_[data-t]]:outline-amber-300 [&_[data-t='1']]:bg-sky-400/30 [&_[data-t='1']]:outline-sky-300 [&_[data-t='2']]:bg-fuchsia-400/30 [&_[data-t='2']]:outline-fuchsia-300 [&_[data-t='3']]:bg-lime-400/30 [&_[data-t='3']]:outline-lime-300"></div>
          <div data-h="msg" class="min-h-9 py-1 text-center text-sm"></div>
          <div data-h="pad" class="relative -mx-3 flex min-h-12 flex-1 touch-none select-none items-end justify-center pb-1" title="Arrastra aquí para mover el mapa · pellizca para acercar">
            <div class="flex items-center gap-1 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-1 text-sm">
              ${[['izq', '◀'], ['arr', '▲'], ['aba', '▼'], ['der', '▶'], ['menos', '➖'], ['mas', '➕'], ['centro', '🎯']].map(([k, t]) => `<button data-cam="${k}" class="flex h-8 w-8 items-center justify-center rounded-xl text-zinc-200 active:bg-zinc-700" aria-label="Cámara ${k}">${t}</button>`).join('')}
            </div><span class="pointer-events-none absolute inset-x-0 top-1 text-center text-[10px] text-zinc-600">↔ arrastra para mover el mapa · 🤏 pellizca para acercar</span></div>
        </div>
        <div data-h="quiz" class="hidden px-3 pb-2"></div>
        <div data-h="mano" class="flex min-h-[10.5rem] gap-1.5 overflow-x-auto px-2 pb-2 pt-4 [scrollbar-width:none] [&>*:first-child]:ml-auto [&>*:last-child]:mr-auto"></div>
        <div data-h="libre" class="absolute inset-0 z-10 hidden"></div>
      </div>
      <nav data-h="tabsj" class="grid shrink-0 grid-cols-3 gap-1.5 border-t border-zinc-800 bg-zinc-950 px-3 pt-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom))]" aria-label="Herramientas para resolver">
        ${[['props', '🃏', 'Propiedades'], ['mazo', '📚', 'Mazo'], ['libre', '🪄', 'Paso libre']].map(([id, e, t]) => `<button data-tabj="${id}" class="flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl border-2 text-xs font-bold touch-manipulation transition-colors active:scale-95">
          ${vitrina3D() ? icono3D(e, 'block h-7 w-7') : `<span class="text-xl">${e}</span>`}<span data-tabtxt="${id}">${t}</span></button>`).join('')}</nav>
      <div data-h="capa" class="absolute inset-0 z-20 hidden"></div>
    </div>`);
    this.$ = n => this.app.root.querySelector(`[data-h="${n}"]`);
    this.app.piezas.host = () => this.$('libre');                  // el paso libre vive dentro de la batalla
    this.renderer = crearRenderer(this.$('cv'));                  // 3D (Three.js) o 2D según ⚙️ Configuración
    this.onResize = () => this.renderer.resize(); window.addEventListener('resize', this.onResize);
    this.controlesCamara();
    this.bus.on('enemigo-muerto', ({xp, jefe, por}) => { r.bajas++; if (jefe) r.jefes++; if (por) this.ganarXPTipo(por, xp); this.ganarXP(xp * 0.25); });   // la baja da XP al tipo de soldado que la hizo
    this.bus.on('xp-tipo', ({tipo, xp}) => this.ganarXPTipo(tipo, xp));
    this.bus.on('base-destruida', () => this.fin(false));
    this.app.root.onclick = e => this.click(e);
    this.arrastreSemejantes();
    this.iniciarOleada();
    this.pausado = false; this.ultimo = performance.now(); this.t = 0;
    this.loop = this.loop.bind(this); this.raf = requestAnimationFrame(this.loop);
    if (TutorialJuego.toca(this)) this.tutorial = new TutorialJuego(this);   // El Despertar, misión 1: recorrido y oleada de prueba guiada
  }
  /** Cámara del mapa: arrastrar (en la zona vacía o en el mapa), pellizcar y botones. */
  controlesCamara(){
    const C = this.renderer.camara, lim = () => { const dx = C.x - MUNDO.base.x, dy = C.y - MUNDO.base.y, d = Math.hypot(dx, dy), R = MUNDO.radio - 40; if (d > R){ C.x = MUNDO.base.x + dx / d * R; C.y = MUNDO.base.y + dy / d * R; } C.zoom = Math.max(0.6, Math.min(3.2, C.zoom)); };
    const dedos = new Map(); let pinza = null;
    const abajo = e => { if (e.target.closest('button')) return; dedos.set(e.pointerId, {x:e.clientX, y:e.clientY}); e.currentTarget.setPointerCapture?.(e.pointerId); if (dedos.size === 2){ const [a, b] = [...dedos.values()]; pinza = {d:Math.hypot(a.x - b.x, a.y - b.y), z:C.zoom}; } };
    const mueve = e => { const p = dedos.get(e.pointerId); if (!p) return;
      if (dedos.size === 2 && pinza){ p.x = e.clientX; p.y = e.clientY; const [a, b] = [...dedos.values()]; C.zoom = pinza.z * Math.hypot(a.x - b.x, a.y - b.y) / Math.max(10, pinza.d); return lim(); }
      const k = this.renderer.ancho / Math.max(1, this.renderer.cv.getBoundingClientRect().width);
      C.x -= (e.clientX - p.x) * k; C.y -= (e.clientY - p.y) * k * 1.5; p.x = e.clientX; p.y = e.clientY; lim(); };
    const arriba = e => { dedos.delete(e.pointerId); if (dedos.size < 2) pinza = null; };
    for (const el of [this.$('pad'), this.$('cv')]){ el.addEventListener('pointerdown', abajo); el.addEventListener('pointermove', mueve); el.addEventListener('pointerup', arriba); el.addEventListener('pointercancel', arriba);
      el.addEventListener('wheel', e => { e.preventDefault(); C.zoom *= e.deltaY < 0 ? 1.12 : 0.89; lim(); }, {passive:false}); }
    this.$('cv').style.touchAction = 'none';
    this.$('pad').addEventListener('click', e => { const k = e.target.closest('[data-cam]')?.dataset.cam; if (!k) return; e.stopPropagation(); const paso = 50 / C.zoom;
      if (k === 'izq') C.x -= paso; if (k === 'der') C.x += paso; if (k === 'arr') C.y -= paso; if (k === 'aba') C.y += paso;
      if (k === 'mas') C.zoom *= 1.25; if (k === 'menos') C.zoom /= 1.25; if (k === 'centro'){ C.x = MUNDO.base.x; C.y = MUNDO.base.y; C.zoom = 1.4; } lim(); });
  }
  exit(){ this.tutorial?.detener(); this.terminado = true; cancelAnimationFrame(this.raf); window.removeEventListener('resize', this.onResize); this.app.piezas.cerrar(); this.renderer.dispose?.(); }
  pause(){ if (!this.terminado && !this.capaAbierta) this.mostrarPausa(); }

  iniciarOleada(){
    const r = this.run;
    const df = dificultad(this.app.progreso.data.dificultad);
    this.cfg = configOleada(r.mision, r.oleada);
    if (r.mundo){                                                      // misión de un mundo: sus alienígenas y su Comandante/Soberano
      const M = mundoDe(r.mundo), idx = MUNDOS_JUEGO.indexOf(M);
      this.cfg.extra = aparicionMundo(M, r.mm);
      this.cfg.jefe = r.oleada === this.nOleadas ? jefeMision(M, r.mm).id : null;
      this.cfg.velocidad *= 1 + idx * 0.03;                           // cada mundo es un poco más ágil; la dificultad la ponen sus cálculos
    }
    Object.assign(this.cfg, {velocidad:this.cfg.velocidad * df.vel, vida:this.cfg.vida * df.vida, minimo:Math.round(this.cfg.minimo * df.cantidad), intervalo:this.cfg.intervalo / df.cantidad});
    this.director = new WaveDirector(this.cfg, this.app.rng); this.progMax = 0;
    const P = this.app.progreso;
    this.mundo ??= new World({bus:this.bus, loadout:r.loadout, energia:r.energia, base:r.base, extraSoldados:r.extraSoldados, mej:id => P.nivel(id), torreta:P.total('torreta'), soldadosOk:id => this.app.soldadoDesbloqueado(id) || r.mundo === 'despertar',   /* en El Despertar se juega con las 5 unidades */ perfil:uid => perfilSoldado(P, uid), titular:tipo => titularDe(this.app, tipo), potencia:armaId => efectoPotencia(r, armaId), fx:armaId => fxDisparo(r, armaId), fusionesDe:armaId => (r.fusionesArma ?? []).filter(id => FUSIONES_ARMA[id]?.arma === armaId).length, peloton:this.app.pelotonActivo() ? P.data.peloton : null});
    const clima = r.mision === 1 && r.oleada === 1 ? 'despejado' : this.app.rng.pick(CLIMAS_ROTACION);
    this.mundo.ponerClima(clima);
    const C = CLIMAS[clima];
    this.aviso(`Misión ${r.mision} · Oleada ${r.oleada}${this.cfg.jefe ? ' · 👹 JEFE' : ''}\n${C.icon} ${C.name}: ${C.desc}`);
    if (r.pendiente){ this.retomar(r.pendiente); r.pendiente = null; }  // partida cargada: sigue con su problema
    else if (!this.raiz || this.resuelto) this.nuevoProblema(); else this.dibujarMano();   // el problema en curso se conserva hasta resolverlo
  }
  nuevoProblema(){
    const d = this.app.progreso.data;
    const extra = {recluta:-1, soldado:0, veterano:1, leyenda:2}[d.dificultad ?? 'soldado'] ?? 0;   // la dificultad adelanta los tipos difíciles
    const inf = this.run.infinito, ok = inf ? t => this.run.tipos.has(t.id) : t => this.app.tipoDesbloqueado(t);   // modo infinito: solo las operaciones elegidas
    const r = this.run, F = !inf && r.mundo ? filtroConceptos(mundoDe(r.mundo).dominio, r.mm ?? 0) : null;   // mundos: los conceptos se acumulan misión a misión
    const base = {doneKeys:this.app.doneKeys(), mision:Math.max(1, Math.min(3, r.mision + extra)), modo:inf ? 'todo' : d.modo, todo:d.todo, pasos:dificultad(d.dificultad).pasos};
    let p = null;
    if (F && this.app.problemas.disponibles(base.modo, base.doneKeys, base.todo, t => ok(t) && F.ok(t)).length) p = this.app.problemas.create({...base, ok:t => ok(t) && F.ok(t), peso:F.peso});
    const {type, dom, root, par, solucion} = p ?? this.app.problemas.create({...base, ok});
    this.prepararProblema({type, dom, root, par, solucion, pasos:0});
  }
  /** Retoma el problema de una partida guardada. */
  retomar(pd){
    const par = pd.dom.solver.distance(pd.raiz);
    this.prepararProblema({type:pd.tipo, dom:pd.dom, root:pd.raiz, par:pd.par ?? par, solucion:pd.dom.solver.resolver(pd.raiz), pasos:pd.pasos ?? 0, inicio:pd.inicio, dist:par});
  }
  prepararProblema({type, dom, root, par, solucion, pasos, inicio = root, dist = par}){
    if (this.dom && this.dom !== dom) this.navJ = [];                   // problema de otra área: el menú vuelve a las áreas
    Object.assign(this, {tipo:type, dom, solucion, raiz:root, inicio, par, dist, pasos, combo:this.combo ?? 0, carta:null, quiz:null, historial:new Set([dom.key(root)]), tPaso:performance.now(), resuelto:false, pistaMostrada:false, avisoPendiente:false});
    this.$('btnPista').classList.toggle('hidden', !this.ayuda);
    this.dibujarProblema(); this.dibujarMano();
  }

  /* ---- Bucle de juego ---- */
  loop(now){
    const dt = Math.min(0.05, (now - this.ultimo) / 1000); this.ultimo = now;
    if (!this.pausado && !this.terminado){
      const lento = this.app.piezas.abierto ? 0.5 : 1;            // el mundo va más lento mientras escribes un paso libre
      for (let k = 0; k < this.vel && !this.terminado; k++){        // ×2, ×3, ×4: varias actualizaciones por cuadro (estable)
        this.t += dt; this.mundo.update(dt * lento, this.director);
        if (this.director.terminada(this.mundo)) break;
      }
      if (this.mundo.anuncio){ this.aviso(this.mundo.anuncio); this.mundo.anuncio = null; }
      if (this.director.terminada(this.mundo)){
        if (!this.resuelto && !this.avisoPendiente){ this.avisoPendiente = true; this.aviso('⚡ Oleada superada con tu energía: el problema sigue en la siguiente'); }
        this.oleadaTerminada();                                     // sin aliens y con energía se pasa de oleada (aunque falte el problema)
      }
      const espera = NIVELES_AYUDA[this.ayuda].espera;
      if (!this.pistaMostrada && !this.resuelto && !this.quiz && !this.capaAbierta && (now - this.tPaso) / 1000 > espera){ this.pistaMostrada = true; this.mostrarPista(); }
    }
    this.renderer.draw(this.mundo, this.t); this.hud();
    this.raf = requestAnimationFrame(this.loop);
  }
  /** Avance de la oleada (0–100): 70 % enemigos eliminados + 30 % problemas resueltos; no llega a 100 con el jefe vivo o el problema sin terminar. */
  progresoOleada(){
    const d = this.director, c = this.cfg, vivos = this.mundo.enemigos.filter(e => !e.jefe).length;
    const total = Math.max(c.minimo, d.generados), eliminados = Math.max(0, d.generados - vivos);
    let p = 0.7 * Math.min(1, eliminados / total) + 0.3 * Math.min(1, d.problemasResueltos / c.problemas);
    if (c.jefe && (d.jefeT !== null || this.mundo.jefe)) p = Math.min(p, 0.9);
    if (!this.resuelto || this.mundo.enemigos.length) p = Math.min(p, 0.98);
    this.progMax = Math.max(this.progMax ?? 0, Math.round(100 * p));   // la barra nunca retrocede dentro de una oleada
    return this.progMax;
  }
  get vel(){ return this.app.progreso.data.velocidad ?? 1; }
  hud(){
    const r = this.run, b = r.base, j = this.mundo.jefe;
    const pon = (n, v) => { const e = this.$(n); v = String(v); if (e.dataset.v !== v){ e.dataset.v = v; e.textContent = v; } };   // solo si cambia (rehace su rótulo 3D)
    pon('oleada', r.mundo ? `${mundoDe(r.mundo).icon} ${esSoberano(mundoDe(r.mundo), r.mm) ? '👑 ' + mundoDe(r.mundo).soberano.name : mundoDe(r.mundo).comandantes[r.mm].name.replace('Comandante ', '')} · Oleada ${r.oleada}/${this.nOleadas}`
      : `${r.infinito ? '♾️ ' : ''}Misión ${r.mision}${r.infinito ? '' : '/' + MISIONES} · Oleada ${r.oleada}/${OLEADAS}`);
    pon('probs', `${vitrina3D() ? '' : '🧮 '}${Math.min(this.director.problemasResueltos, this.cfg.problemas)}/${this.cfg.problemas}`);
    const tipos = [...new Set([...this.mundo.tiposSoldado, ...Object.keys(r.xpTipo ?? {})])].filter(t => SOLDADOS[t]);
    const firma = tipos.map(t => `${t}${r.nivelTipo?.[t] ?? 1}`).join() + ',tac' + (r.nivelTac ?? 1) + ',' + (r.tacPend ?? 0);
    if (this.$('tipos').dataset.f !== firma){ this.$('tipos').dataset.f = firma;
      this.$('tipos').innerHTML = tipos.map(t => `<span class="flex items-center gap-1"><span data-i3d="${ICONO_TROPA[t]}" class="inline-block h-5 w-5">${SOLDADOS[t].icon}</span><b>${r.nivelTipo?.[t] ?? 1}</b><span data-barra3d="#34d399" class="h-1.5 w-12 overflow-hidden rounded bg-zinc-800"><span data-xt="${t}" class="block h-full bg-emerald-400"></span></span>${r.potPend?.[t] ? `<b class="text-amber-300">+${r.potPend[t]}⚡</b>` : ''}</span>`).join('') + `<span class="flex items-center gap-1"><span data-i3d="bombilla" class="inline-block h-5 w-5">🧠</span><b>${r.nivelTac ?? 1}</b><span data-barra3d="#38bdf8" class="h-1.5 w-12 overflow-hidden rounded bg-zinc-800"><span data-xt="tac" class="block h-full bg-sky-400"></span></span>${r.tacPend ? `<b class="text-sky-300">+${r.tacPend}</b>` : ''}</span>`; }
    for (const t of tipos){ const el = this.$('tipos').querySelector(`[data-xt="${t}"]`); if (el) el.style.width = `${100 * (r.xpTipo?.[t] ?? 0) / xpTipoSiguiente(r.nivelTipo?.[t] ?? 1)}%`; }
    const xtac = this.$('tipos').querySelector('[data-xt="tac"]'); if (xtac) xtac.style.width = `${100 * (r.xpTac ?? 0) / xpTacSiguiente(r.nivelTac ?? 1)}%`;
    const pr = this.progresoOleada(); this.$('ola').style.width = `${pr}%`; pon('olaN', `${pr} %`);
    pon('vel', `×${this.vel}`);
    pon('nivel', r.nivel);
    pon('clima', vitrina3D() ? this.mundo.clima.name : `${this.mundo.clima.icon} ${this.mundo.clima.name}`);
    const climaI = this.$('climaI'), idClima = Object.keys(CLIMAS).find(k => CLIMAS[k] === this.mundo.clima);
    if (climaI && climaI.dataset.i3d !== ICONO_CLIMA[idClima]) climaI.dataset.i3d = ICONO_CLIMA[idClima] ?? 'luna';   // icono 3D del clima
    this.$('xp').style.width = `${100 * r.xp / r.xpSiguiente}%`;
    this.$('vida').style.width = `${100 * b.vida / b.vidaMax}%`;
    this.$('energia').style.width = `${r.energia.valor}%`;
    pon('energiaN', Math.floor(r.energia.valor));
    this.$('energia').classList.toggle('animate-pulse', this.mundo.sinEnergia);
    this.$('jefe').classList.toggle('hidden', !j);
    if (j){ this.$('jefeN').textContent = `👹 ${j.name}`; this.$('jefeV').style.width = `${100 * Math.max(0, j.vida) / j.vidaMax}%`;
      this.$('jefeE').textContent = j.escudoMental ? (j.escudoT > 0 ? `🧠 escudo abierto ${Math.ceil(j.escudoT)} s` : '🛡 resuelve un problema para abrir su escudo') : ''; }
  }
  aviso(txt){ const el = this.$('aviso'); if (!el) return; /* la batalla ya se cerró */ el.innerHTML = txt.replace('\n', '<br><span class="text-xs font-semibold">') + (txt.includes('\n') ? '</span>' : ''); clearTimeout(this.tAviso); this.tAviso = setTimeout(() => el.textContent = '', 2600); }


  /* ---- Problema y cartas ---- */
  get ayuda(){ return this.app.progreso.data.asistido ?? 0; }
  dibujarProblema(){
    const mejor = this.ayuda >= 3 && this.carta ? this.dom.mejorJugada(this.raiz) : null;
    const S = !this.quiz && this.seme; if (S) this.objetivos = S.c.terminosPar(this.raiz);
    this.$('expr').classList.toggle('seme-elige', !!S);
    const marcas = S ? new Map(this.objetivos.map((q, i) => [q.join('.'), S.sel === i ? `${i},sel=1` : `${i}`])) : this.carta ? new Map(this.objetivos.flatMap((p, i) => this.carta.marcas(this.raiz, p).map(q => [q.join('.'), mejor && mejor.carta === this.carta && mejor.path.join('.') === p.join('.') ? `${i},mejor=1` : i]))) : this.quiz?.marcas ? new Map(this.quiz.marcas.map(q => [q.join('.'), 0])) : (this.quiz?.cortas || this.quiz?.lado) ? new Map(this.quiz.carta.marcas(this.raiz, this.quiz.path).map(q => [q.join('.'), 0])) : null;   // en la pregunta se ve el grupo elegido
    this.$('expr').innerHTML = this.dom.htmlExpr ? this.dom.htmlExpr(this.raiz, marcas) : texJuego(this.dom.tex(this.raiz, marcas));
    this.$('tipo').textContent = (this.director.generando ? '' : '⭐ Extra · ') + `${this.dom.icon} ${this.dom.consigna(this.raiz)}`;   // consigna neutra: no revela el método
    this.$('pasos').textContent = `Pasos ${this.pasos} · mínimo ${this.par}`;
  }
  /** Menú inferior de la batalla: 🃏 Propiedades · 📚 Mazo (cartas compuestas) · 🪄 Paso libre. */
  ponerTab(t){
    if (t === 'props' && this.tabJ === 'props' && this.$('tabsj').dataset.listo && (this.navJ ?? []).length){   // tocar «Propiedades» estando ahí: vuelve un nivel
      this.navJ = this.navJ.slice(0, -1); if (this.carta && !this.seme){ this.carta = null; this.dibujarProblema(); this.mensaje(''); } return this.dibujarMano(); }
    this.tabJ = t;
    this.$('tabsj')?.querySelectorAll('[data-tabj]').forEach(b => { const on = b.dataset.tabj === t;
      b.classList.toggle('border-emerald-400', on); b.classList.toggle('bg-emerald-400/15', on); b.classList.toggle('text-emerald-200', on); b.classList.toggle('border-zinc-800', !on); b.classList.toggle('text-zinc-300', !on); });
    if (t === 'libre' && this.dom?.sinLibre){ this.mensaje('🪄 En El Despertar no hay paso libre: resuelve con las cartas.', 'amber'); return this.ponerTab('props'); }
    if (t === 'libre'){ if (this.resuelto) return this.ponerTab('props'); this.carta = null; return this.abrirLibre(); }
    this.app.piezas.cerrar(); this.dibujarMano();
  }
  dibujarMano(){
    const quiz = !!this.quiz, tab = this.tabJ ??= 'props';
    if (!this.$('tabsj').dataset.listo){ this.$('tabsj').dataset.listo = '1'; this.ponerTab(tab); return; }
    this.$('quiz').classList.toggle('hidden', !quiz); this.$('mano').classList.toggle('hidden', quiz);
    if (quiz) return this.dibujarQuiz();
    if (tab === 'mazo'){                                              // cartas compuestas (se arman en 🃏 Mazo, fuera de la partida)
      const combos = this.run.combosDe(this.dom.id);
      this.$('mano').innerHTML = combos.length ? combos.map(cb => comboHTML(cb, this.dom)).join('')
        : `<div class="m-auto max-w-xs py-4 text-center text-sm text-zinc-400">No tienes cartas compuestas de esta área. Créalas en <b>🃏 Mazo</b> desde el menú del juego (fuera de la partida).</div>`;
      return;
    }
    // Menú por niveles: áreas del mundo → categorías → grupos → cartas (nunca más de 4 opciones). Se vuelve tocando «Propiedades».
    const d = this.app.progreso.data, modo = this.run.infinito ? 'todo' : d.modo;
    const doms = Object.values(DOMINIOS).filter(D => D === this.dom || modo === 'todo' || D.id === modo || D.mundo === modo);
    const libre = c => !c.free && this.app.cartaDesbloqueada(c.id);
    const extras = Object.entries(UNIVERSALES).filter(([, u]) => doms.some(D => u.ids[D.id] && D.cartas.get(u.ids[D.id]) && libre(D.cartas.get(u.ids[D.id]))))
      .map(([id, u]) => { const R = this.dom.cartas.get(u.ids[this.dom.id]);   // se ve como la versión del área del problema (p. ej. con figuras)
        return {id:'hoja-' + id, hoja:{id, ...u, ...(R ? {name:R.name, formula:R.formula, formulaHTML:R.formulaHTML, desc:R.desc} : {})}, dom:DOM_UNIVERSAL}; });
    const raiz = arbolCartas(doms, D => (D === this.dom ? D.mano(this.raiz) : D.cartas.all()).filter(libre), {extras});
    this.cartasMenu = new Map([...raiz.hijos.filter(a => a.area).flatMap(a => a.cartas.map(c => [c.id, {c, dom:a.dom}])), ...extras.map(x => [x.hoja.id, {c:x.hoja, dom:DOM_UNIVERSAL}])]);
    const {nodo, ruta} = navegarCartas(raiz, this.navJ ?? []); this.navJ = ruta;
    const txt = this.$('tabsj').querySelector('[data-tabtxt="props"]'); if (txt) txt.textContent = ruta.length ? '◀ Propiedades' : 'Propiedades';   // pista: tocarla vuelve
    const aplica = this.ayuda >= 2 ? this.dom.aplicables(this.raiz) : null, mejor = this.ayuda >= 3 ? this.dom.mejorJugada(this.raiz) : null;
    const marcaDe = cs => cs.includes(mejor?.carta) ? 'mejor' : aplica && cs.some(c => this.dom.cartas.get(c.id) === c && aplica.has(c.id)) ? 'aplica' : null;
    const real = c => UNIVERSALES[c.id] ? this.dom.cartas.get(UNIVERSALES[c.id].ids[this.dom.id]) : c;   // la carta universal es la del área del problema
    if (nodo.hijos){ this.$('mano').innerHTML = nodo.hijos.map(k => k.hoja ? cartaHTML(k.hoja, k.dom, {sel:!!this.carta && this.carta === real(k.hoja), marca:marcaDe([real(k.hoja)].filter(Boolean))})
      : categoriaHTML(k, k.dom, {marca:marcaDe(k.cartas)})).join(''); return; }
    this.$('mano').innerHTML = nodo.cartas.map(c => cartaHTML(c, nodo.dom, {sel:this.carta === c, marca: mejor?.carta === c ? 'mejor' : nodo.dom === this.dom && aplica?.has(c.id) ? 'aplica' : null})).join('');
  }
  mostrarPista(){
    if (!this.ayuda || this.resuelto) return;
    const m = this.dom.mejorJugada(this.raiz);
    if (!m) return this.mensaje('💡 Prueba con el ✍️ Paso libre.', 'amber');
    const c = m.carta, varios = c.targets(this.raiz).length > 1;
    const txt = this.ayuda === 1 ? `💡 ${c.pista}`
      : this.ayuda === 2 ? `💡 ${c.pista} Prueba con <b>${c.icon} ${c.name}</b>.`
      : `💡 Usa <b>${c.icon} ${c.name}</b> ${ktMini(c.formula ?? '')}${varios ? ' en la parte que se marca en verde.' : '.'}`;
    this.mensaje(txt, 'amber');
  }
  mensaje(html, tono = 'zinc'){
    const color = {zinc:'text-zinc-300', rose:'text-rose-300', amber:'text-amber-300', emerald:'text-emerald-300'}[tono];
    const el = this.$('msg'); if (!el) return; el.innerHTML = html; el.className = `min-h-9 py-1 text-center text-sm ${color}`;
  }

  click(e){
    const a = e.target.closest('[data-a]')?.dataset.a;
    const tj = e.target.closest('[data-tabj]')?.dataset.tabj; if (tj) return this.ponerTab(tj);
    const cat = e.target.closest('[data-cat]')?.dataset.cat;
    if (cat){ this.navJ = [...(this.navJ ?? []), cat]; return this.dibujarMano(); }
    if (a === 'pausa') return this.mostrarPausa();
    if (a === 'vel'){ const P = this.app.progreso; P.data.velocidad = this.vel % 4 + 1; P.guardar(); return this.hud(); }   // ×1 → ×2 → ×3 → ×4 → ×1
    if (a === 'pista'){ this.pistaMostrada = true; return this.mostrarPista(); }
    if (a === 'quiz-no'){ this.quiz = null; this.carta = null; this.cadena = null; this.terminarSemejantes(); this.dibujarProblema(); this.dibujarMano(); return this.mensaje(''); }
    const op = e.target.closest('[data-opcion]')?.dataset.opcion;
    if (op != null && this.quiz) return this.elegirOpcion(+op);
    const cb = e.target.closest('[data-combo]')?.dataset.combo;
    if (cb) return this.usarCombo(this.run.combos.find(c => c.id === cb));
    const cid = e.target.closest('[data-carta]')?.dataset.carta;
    if (cid && UNIVERSALES[cid]){ const c = this.dom.cartas.get(UNIVERSALES[cid].ids[this.dom.id]);   // 🧲 / 🧮: la versión del área del problema
      return c ? this.jugarCarta(c) : this.mensaje(`${UNIVERSALES[cid].icon} <b>${UNIVERSALES[cid].name}</b> no se usa en este tipo de problema.`, 'rose'); }
    if (cid){ const m = this.cartasMenu?.get(cid) ?? {c:this.dom.cartas.get(cid), dom:this.dom};
      if (m.dom !== this.dom) return this.mensaje(`${m.c.icon} <b>${m.c.name}</b> es de <b>${m.dom.icon} ${AREA_CORTA[m.dom.id] ?? m.dom.nombre}</b>; este problema es de <b>${this.dom.icon} ${AREA_CORTA[this.dom.id] ?? this.dom.nombre}</b>.`, 'rose');
      return this.jugarCarta(m.c); }
    const t = e.target.closest('[data-t]');
    if (t && this.seme){ if (this.ignorarClick) return; return this.tocarSemejante(+t.dataset.t); }
    if (t && this.carta){ const path = this.objetivos[+t.dataset.t], c = this.carta; this.carta = null; return this.resultadoDe(c, path); }
  }
  jugarCarta(c){
    this.cadena = null; this.terminarSemejantes();                                             // tocar otra carta cancela la carta compuesta en curso
    if (this.carta === c){ this.carta = null; this.dibujarProblema(); this.dibujarMano(); return this.mensaje(''); }
    if (c.free) return this.abrirLibre();
    const objs = c.targets(this.raiz);
    if (!objs.length){ this.combo = 0; return this.mensaje(`${c.icon} <b>${c.name}</b> no se puede aplicar aquí.`, 'rose'); }
    if (c.juntarPar) return this.elegirSemejantes(c);                 // arrastrar un término sobre otro (o tocar uno y luego otro)
    this.carta = c; this.objetivos = objs;                            // toda carta pide tocar en la expresión dónde se usa
    this.dibujarProblema(); this.dibujarMano();
    this.mensaje(c.id === 'dist' ? 'Toca el <b>polinomio</b> (el paréntesis marcado) al que aplicas la distributiva.'
      : c.preguntaFactores ? `${c.icon} Toca el <b>polinomio</b> que vas a factorizar con <b>${c.name}</b>.`
      : c.tarjetas ? `${c.icon} Toca el <b>producto</b> que vas a desarrollar con <b>${c.name}</b>.`
      : c.id === 'mover' ? '↔️ Toca el <b>término</b> que pasa al otro lado (cambia de signo solo).'
      : objs.length === 1 ? `${c.icon} Toca la parte marcada para aplicar <b>${c.name}</b>.` : `${c.icon} Toca en la expresión dónde aplicar <b>${c.name}</b>.`, 'amber');
  }
  /* ---- 🧲 Términos semejantes: se arrastra un término encima de otro (o se toca uno y luego el otro).
     Si son semejantes se suman; si no, se rechazan. La carta sigue activa mientras quede algo por juntar. ---- */
  elegirSemejantes(c){
    this.carta = c; this.seme = {c, sel:null};
    this.dibujarSemejantes();
    this.mensaje('🧲 <b>Arrastra</b> un término encima de otro semejante (misma parte literal), o tócalos uno y luego el otro.', 'amber');
  }
  terminarSemejantes(){ if (!this.seme) return; this.seme = null; this.carta = null; this.$('expr')?.classList.remove('seme-elige'); }
  dibujarSemejantes(){
    this.dibujarProblema(); this.dibujarMano();
  }
  tocarSemejante(k){
    const S = this.seme;
    if (S.sel == null){ S.sel = k; this.dibujarSemejantes(); return this.mensaje('🧲 Ahora toca el término con el que lo juntas (o arrástralo encima).', 'amber'); }
    if (S.sel === k){ S.sel = null; return this.dibujarSemejantes(); }
    const a = S.sel; S.sel = null; this.juntarDos(a, k);
  }
  /** Junta el término `a` sobre el `b`. */
  juntarDos(a, b){
    const S = this.seme, pa = this.objetivos[a], pb = this.objetivos[b], res = pa && pb && S.c.juntarPar(this.raiz, pa, pb);
    if (!res){                                                         // no son semejantes: se rechazan (tiemblan) y no pasa nada más
      this.dibujarSemejantes();
      [a, b].forEach(k => this.$('expr').querySelector(`[data-t="${k}"]`)?.classList.add('seme-rechazo'));
      return this.mensaje(pa && pb && pa.slice(0, -1).join('.') !== pb.slice(0, -1).join('.') ? '❌ Están en lados (o paréntesis) distintos: no se pueden juntar.' : S.c.rechazo ? S.c.rechazo : '❌ No son semejantes: solo se juntan términos con la misma parte literal (las x con las x, los números con los números).', 'rose');
    }
    if (this.preguntas && res.suma){                                   // con preguntas: ¿cuánto da?
      const malos = [], vistos = new Set([res.suma.n + '/' + res.suma.d]);
      for (const q of this.app.rng.shuffle([res.suma.add(1), res.suma.sub(1), res.suma.neg(), res.suma.add(2), res.suma.mul(2)])){ const k = q.n + '/' + q.d; if (vistos.has(k)) continue; vistos.add(k); malos.push(res.hacer(q)); if (malos.length >= (this.ayuda >= 3 ? 1 : 2)) break; }
      this.quiz = {carta:S.c, correcto:res.raiz, cortas:true, seme:true, marcas:[pa, pb], opciones:this.app.rng.shuffle([{vista:res.hacer(res.suma), ok:true}, ...malos.map(v => ({vista:v}))])};
      this.carta = null; this.$('expr').classList.remove('seme-elige');
      this.dibujarProblema(); this.dibujarMano();
      return this.mensaje('🧲 ¿Cuánto da juntar esos dos términos?', 'amber');
    }
    this.juntado(S.c, res.raiz);
  }
  /** Tras juntar un par: si aún queda el mismo número de pasos (faltan más del grupo), no cuenta como paso; la carta sigue activa. */
  juntado(c, nueva){
    const d = this.dom.solver.distance(nueva), parcial = d >= this.dist && c.targets(nueva).length && !this.dom.resuelto(nueva);
    if (parcial){ this.raiz = nueva; this.historial.add(this.dom.key(nueva)); FX3D.en(this.$('expr'), 'acierto'); }
    else { this.aplicar(nueva, {carta:c}); if (this.resuelto || this.terminado || this.dom.resuelto(this.raiz)) return (this.seme = null); }
    if (c.targets(this.raiz).length){ const antes = parcial ? '' : this.$('msg').innerHTML + ' · '; this.seme = {c, sel:null}; this.carta = c; this.dibujarSemejantes();
      return this.mensaje(antes + '🧲 ¡Bien! Sigue juntando: aún quedan términos semejantes.', 'emerald'); }
    this.terminarSemejantes(); this.navJ = []; this.dibujarProblema(); this.dibujarMano(); this.seguirCombo();
  }
  /** Arrastrar dentro de la expresión: se suelta un término encima de otro. */
  arrastreSemejantes(){
    const ex = this.$('expr'); if (!ex || ex.dataset.arrastre) return; ex.dataset.arrastre = '1';
    let ini = null, fantasma = null;
    const fin = () => { fantasma?.remove(); fantasma = null; ex.querySelectorAll('.seme-encima').forEach(n => n.classList.remove('seme-encima')); };
    const debajo = e => { if (fantasma) fantasma.style.display = 'none'; const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-h="expr"] [data-t]'); if (fantasma) fantasma.style.display = ''; return el; };
    ex.addEventListener('pointerdown', e => { const t = e.target.closest('[data-t]'); if (!this.seme || !t) return; ini = {k:+t.dataset.t, x:e.clientX, y:e.clientY, el:t, mov:false}; });
    ex.addEventListener('pointermove', e => {
      if (!ini || !this.seme) return;
      if (!ini.mov && Math.hypot(e.clientX - ini.x, e.clientY - ini.y) < 8) return;
      if (!ini.mov){ ini.mov = true; try { ex.setPointerCapture(e.pointerId); } catch {}
        fantasma = ini.el.cloneNode(true); Object.assign(fantasma.style, {position:'fixed', zIndex:60, pointerEvents:'none', transform:'translate(-50%,-60%) scale(1.15)', fontSize:getComputedStyle(ini.el).fontSize, color:'#fff', background:'rgba(52,211,153,.35)', outline:'2px solid #34d399', borderRadius:'8px', padding:'2px 4px'});
        document.body.appendChild(fantasma); ini.el.classList.add('seme-origen'); }
      fantasma.style.left = e.clientX + 'px'; fantasma.style.top = e.clientY + 'px';
      ex.querySelectorAll('.seme-encima').forEach(n => n.classList.remove('seme-encima'));
      const el = debajo(e); if (el && +el.dataset.t !== ini.k) el.classList.add('seme-encima');
      e.preventDefault();
    });
    const soltar = e => {
      if (!ini) return; const k = ini, el = ini.mov ? debajo(e) : null; ini = null; fin();
      if (!k.mov || !this.seme) return;
      this.ignorarClick = true; setTimeout(() => this.ignorarClick = false, 50);
      k.el.classList.remove('seme-origen');
      if (el && +el.dataset.t !== k.k){ this.seme.sel = null; this.juntarDos(k.k, +el.dataset.t); }
      else this.dibujarSemejantes();
    };
    ex.addEventListener('pointerup', soltar); ex.addEventListener('pointercancel', e => { ini = null; fin(); if (this.seme) this.dibujarSemejantes(); });
  }
  /** ⚙️ Preguntas de las cartas (apagado por defecto): si está apagado, toda carta se aplica sola al tocar dónde usarla. */
  get preguntas(){ return !!this.app.progreso.data.preguntas; }
  /** Con preguntas: el jugador elige cuál es el resultado correcto de aplicar la carta. */
  resultadoDe(c, path){
    // Cartas mecánicas: basta con señalar dónde aplicarlas y se aplican solas (sin preguntar signo ni resultado).
    // «Pasar al otro lado»: el término pasa al lado contrario con el signo cambiado; «Dividir ambos lados»: el número pasa a dividir con su signo.
    const correcto = c.apply(this.raiz, path);
    if (CARTAS_AUTOMATICAS.has(c.id) || !this.preguntas) return this.aplicarYSeguir(correcto, c);   // sin preguntas: basta con tocar dónde
    if (c.tarjetas){                                                  // factorización y productos notables: 2 tarjetas (bien y mal)
      const T = c.tarjetas(this.raiz, path, this.app.rng);
      this.quiz = {carta:c, correcto, cortas:true, path, factores:true, opciones:this.app.rng.shuffle([{vista:T.bien, ok:true}, {vista:T.mal}])};
      this.dibujarProblema(); this.dibujarMano();
      return this.mensaje(c.preguntaFactores ? `${c.icon} <b>${c.name}</b>: ¿cuáles son los factores correctos?` : `${c.icon} <b>${c.name}</b>: ¿cuál es el desarrollo correcto?`, 'amber');
    }
    if (c.opcionesCortas){                // solo el resultado del grupo, no toda la expresión
      const o = c.opcionesCortas(this.raiz, path, this.app.rng, this.ayuda >= 3 ? 1 : 2);
      this.quiz = {carta:c, correcto, cortas:true, path, opciones:this.app.rng.shuffle([{vista:o.correcta, ok:true}, ...o.distractores.map(v => ({vista:v}))])};
      this.dibujarProblema(); this.dibujarMano();
      return this.mensaje(`¿Cuánto da juntar los términos marcados con <b>${c.icon} ${c.name}</b>?`, 'amber');
    }
    const distr = this.dom.distractores(correcto, this.app.rng, this.ayuda >= 3 ? 1 : 2);
    if (!distr.length) return this.aplicarYSeguir(correcto, c);
    this.quiz = {carta:c, correcto, opciones:this.app.rng.shuffle([correcto, ...distr])};
    this.dibujarProblema(); this.dibujarMano();
    this.mensaje(`¿Qué queda al aplicar <b>${c.icon} ${c.name}</b>?${this.ayuda >= 2 ? ` <span class="text-zinc-300">${ktMini(c.formula ?? '')}</span>` : ''}`, 'amber');
  }
  aplicarYSeguir(nueva, c){ this.aplicar(nueva, {carta:c}); this.seguirCombo(); }
  dibujarQuiz(){
    const q = this.quiz;
    const fila = q.opciones.length === 2;                               // 2 opciones: tarjetas en fila (como cartas)
    this.$('quiz').innerHTML = `<div class="grid gap-2 ${fila ? 'grid-cols-2' : ''}">${q.opciones.map((o, i) => `
      <button data-opcion="${i}" class="flex ${fila ? 'min-h-32 flex-col gap-1 rounded-3xl border-cyan-400/60 bg-gradient-to-b from-zinc-900 to-zinc-950 shadow-lg shadow-black/40' : 'min-h-14 rounded-2xl border-zinc-700 bg-zinc-900'} items-center justify-center overflow-x-auto border-2 px-3 text-lg touch-manipulation active:scale-[0.98] transition-transform">${fila ? `<span class="text-[10px] font-black uppercase tracking-wide text-cyan-300">Opción ${'AB'[i]}</span>` : ''}${o.texto ?? texJuego(this.dom.tex(o.vista ?? o), false)}</button>`).join('')}
      <button data-a="quiz-no" class="${UI.btn} !min-h-10 text-sm ${fila ? 'col-span-2' : ''}">Cancelar</button></div>`;
  }
  elegirOpcion(i){
    const q = this.quiz; this.quiz = null;
    if (q.lado){                                                       // elegir el lado: el correcto es el contrario al del término
      if (i === q.correcta){ this.aplicar(q.carta.apply(this.raiz, q.path), {carta:q.carta}); return this.seguirCombo(); }   // el signo decide el resultado: se aplica solo
      this.combo = 0; this.cadena = null; this.dibujarProblema(); this.dibujarMano();
      return this.mensaje(q.error ?? '❌ Al pasar al otro lado el término cambia de signo: lo que suma pasa restando y lo que resta pasa sumando.', 'rose');
    }
    if (q.cortas ? q.opciones[i]?.ok : q.opciones[i] === q.correcto){
      if (q.seme) return this.juntado(q.carta, q.correcto);           // 🧲 la carta sigue activa si quedan semejantes
      return this.aplicarYSeguir(q.correcto, q.carta);                // en una carta compuesta, sigue con el siguiente paso
    }
    this.combo = 0; this.pasos++; this.cadena = null;
    this.dibujarProblema(); this.dibujarMano();
    this.mensaje(`❌ Ese resultado tiene un error (revisa signos, exponentes y coeficientes). Sin energía.`, 'rose');
  }

  /* ---- Combos ---- */
  /* ---- Cartas compuestas (se arman en 🃏 Mazo, se usan sin límite) ---- */
  usarCombo(cb){
    if (!cb) return;
    cb.cartas.forEach(id => this.app.progreso.descubrir('cartas', id)); this.run.combosUsados++;
    this.cadena = {cb, i:0, hechos:0};
    this.seguirCombo();
  }
  /** Ejecuta la carta compuesta carta por carta; «Pasar al otro lado» se detiene a que toques el término (y se aplica solo). */
  seguirCombo(){
    const C = this.cadena; if (!C || this.resuelto) return (this.cadena = null);
    while (C.i < C.cb.cartas.length){
      const carta = this.dom.cartas.get(C.cb.cartas[C.i++]); if (!carta) continue;
      let objs = carta.targets(this.raiz); if (!objs.length) continue;
      if (carta.id === 'div' && this.raiz instanceof Eq){ C.hechos++; return this.resultadoDe(carta, objs[0]); }   // pasa a dividir solo
      if (carta.id === 'dist' || carta.tarjetas){ C.hechos++; this.carta = carta; this.objetivos = objs; this.dibujarProblema(); this.dibujarMano();   // tocar el polinomio
        return this.mensaje(`🔗 <b>${C.cb.nombre}</b> · paso ${C.i}/${C.cb.cartas.length}: toca el <b>${carta.tarjetas && !carta.preguntaFactores ? 'producto' : 'polinomio'}</b> al que aplicas ${carta.tarjetas ? `<b>${carta.name}</b>` : 'la distributiva'}.`, 'amber'); }
      if (carta.id === 'mover' && this.raiz instanceof Eq){
        const conX = n => [...walk(n)].some(([m]) => m instanceof X);
        const utiles = objs.filter(([sd, k]) => { const t = this.raiz.children[sd].terms[k]; return conX(t) ? sd === 1 : conX(this.raiz.children[sd]); });
        if (!utiles.length) continue;                                  // ya no hay nada útil que pasar: se salta este paso
        objs = utiles;
        C.hechos++;
        if (objs.length === 1) return this.resultadoDe(carta, objs[0]);
        this.carta = carta; this.objetivos = objs; this.dibujarProblema(); this.dibujarMano();
        return this.mensaje(`🔗 <b>${C.cb.nombre}</b> · paso ${C.i}/${C.cb.cartas.length}: toca el término que <b>pasa al otro lado</b>.`, 'amber');
      }
      C.hechos++;
      if (this.preguntas && !CARTAS_AUTOMATICAS.has(carta.id)) return this.resultadoDe(carta, objs[0]);   // con preguntas, también en la carta compuesta
      this.aplicar(carta.apply(this.raiz, objs[0]), {carta, cadena:true});
      if (this.resuelto || this.cadena !== C) return (this.cadena = null);
    }
    this.cadena = null;
    if (!C.hechos) this.mensaje(`🔗 <b>${C.cb.nombre}</b> no se pudo aplicar aquí.`, 'rose');
  }
  abrirLibre(){
    this.app.piezas.abrir({
      expr: this.dom.tex(this.raiz), piezas: this.dom.piezas(this.raiz), ayuda: this.dom.ayudaLibre(this.raiz),
      prellenar: this.dom.prellenar(this.raiz), vista: src => this.dom.vista(src),
      confirmar: src => { const err = this.pasoLibre(src); if (!err) setTimeout(() => this.ponerTab('props')); return err; }, cancelar: () => this.ponerTab('props'),
    });
  }
  /** Devuelve un mensaje de error o null si el paso libre fue aceptado. */
  pasoLibre(src){
    const r = this.dom.libre(src, this.raiz, this.solucion);
    if (r.error) return r.error;
    if (!Number.isFinite(this.dom.solver.distance(r.raiz))) return 'Es correcto, pero no puedo seguir desde esa forma. Prueba escribirlo de otra manera.';
    this.aplicar(r.raiz, {libre:true});
    return null;
  }
  aplicar(nueva, {carta = null, libre = false, cadena = false} = {}){
    const r = this.run, k = this.dom.key(nueva), d = this.dom.solver.distance(nueva);
    const repetido = this.historial.has(k), avance = repetido ? 0 : Math.max(0, this.dist - d);
    (r.proceso ??= []).push({m:r.mision, o:r.oleada, dominio:this.dom.id, via:carta ? `${carta.icon} ${carta.name}` : libre ? '✍️ Paso libre' : cadena ? '🔗 Combo' : 'Paso',
      antes:this.dom.tex(this.raiz), despues:this.dom.tex(nueva), avance, ok:this.dom.resuelto(nueva)});
    if (r.proceso.length > 400) r.proceso.shift();
    const segundos = (performance.now() - this.tPaso) / 1000;
    if (!this.seme) this.navJ = [];                                     // tras usar una carta, el menú vuelve al principio
    this.raiz = nueva; this.dist = d; this.pasos++; this.historial.add(k); this.tPaso = performance.now(); this.carta = null; this.quiz = null; this.pistaMostrada = false;
    r.tPasos = (r.tPasos ?? 0) + segundos; r.nPasos = (r.nPasos ?? 0) + 1;
    if (avance > 0){
      this.combo++;
      const pts = this.puntuador.puntuar({avance, segundos, combo:this.combo - 1, libre, cadena, ventana:r.loadout.efecto('ventana', 0) + r.ventanaExtra});
      const energia = BALANCE.energiaPaso * pts.energia * r.loadout.energiaMult * r.energiaPaso;
      r.energia.agregar(energia); this.ganarXP(pts.xp * r.xpMult * NIVELES_AYUDA[this.ayuda].xp);
      const extras = pts.detalle.map(d => `${d.nombre} ×${d.mult.toFixed(1)}`).join(' · ');
      this.mensaje(`+${Math.round(energia)} ⚡ ${extras ? `<span class="text-sky-300">(${extras})</span>` : ''}`, 'emerald');
      this.mundo.texto(this.mundo.base.cx, this.mundo.base.cy, `+${Math.round(energia)}⚡`, '#fde047');
      FX3D.en(this.$('expr'), 'acierto');
    } else {
      this.combo = 0;
      this.mensaje(repetido ? '↩️ Volviste a un paso anterior: sin energía.' : 'Paso válido, pero no te acerca al resultado: sin energía.', 'zinc');
    }
    if (carta){ this.app.progreso.descubrir('cartas', carta.id);
      if (!this.cadena && this.app.progreso.usoCarta(carta.id) === USOS_MAZO && !this.app.progreso.data.todo) this.aviso(`🔓 ${carta.icon} ${carta.name}: ya la puedes usar en el 🃏 Mazo`); }   // 10 usos desbloquean la carta para el Mazo
    if (this.dom.resuelto(this.raiz)) return this.problemaResuelto();
    this.dibujarProblema(); this.dibujarMano();
  }
  problemaResuelto(){
    const r = this.run, bono = this.puntuador.bonoProblema(this.pasos, this.par);
    r.problemas++; if (bono.eficiente) r.eficientes++;
    this.app.ruta.ganar(XP_RUTA.problema);
    r.energia.agregar(bono.energia * r.loadout.energiaMult); this.ganarXP(bono.xp * r.xpMult * NIVELES_AYUDA[this.ayuda].xp);
    this.director.problemasResueltos++;
    this.mundo.debilitarJefes();
    this.dibujarProblema(); this.$('mano').innerHTML = ''; this.$('quiz').classList.add('hidden');
    FX3D.en(this.$('expr'), 'resuelto');
    this.mensaje(`✅ ¡Resuelto en ${this.pasos} pasos!${bono.eficiente ? ' <b class="text-sky-300">Eficiencia máxima</b>' : ''} +${bono.xp} XP`, 'emerald');
    this.resuelto = true;
    // Si la oleada ya terminó, la siguiente trae el problema nuevo; si no, llega uno nuevo (nunca reemplaza a uno sin resolver)
    setTimeout(() => { if (!this.terminado && this.resuelto && !this.director.terminada(this.mundo)) this.nuevoProblema(); }, 1100);
  }
  ganarXP(n){
    const r = this.run; n *= r.loadout.efecto('xp', 1);   // táctico Estudio intensivo r.xp += n; r.xpTotal += n;
    while (r.xp >= r.xpSiguiente){ r.xp -= r.xpSiguiente; r.nivel++; this.aviso(`⬆️ Nivel ${r.nivel}`); }
  }
  /** XP de un tipo de soldado: todos los de ese tipo llenan la misma barra; cada nivel = 1 potenciador al final de la oleada. */
  ganarXPTipo(tipo, n){
    const r = this.run, xp = r.xpTipo ??= {}, nv = r.nivelTipo ??= {}, pend = r.potPend ??= {};
    xp[tipo] = (xp[tipo] ?? 0) + n;
    r.xpTac = (r.xpTac ?? 0) + n;                                      // 🧠 los tácticos suben con la XP de todos los soldados juntos
    while (r.xpTac >= xpTacSiguiente(r.nivelTac ?? 1)){ r.xpTac -= xpTacSiguiente(r.nivelTac ?? 1); r.nivelTac = (r.nivelTac ?? 1) + 1; r.tacPend = (r.tacPend ?? 0) + 1;
      this.aviso(`🧠 Tácticos: ¡nivel ${r.nivelTac}! Al terminar la oleada eliges un táctico`); }
    while (xp[tipo] >= xpTipoSiguiente(nv[tipo] ?? 1)){ xp[tipo] -= xpTipoSiguiente(nv[tipo] ?? 1); nv[tipo] = (nv[tipo] ?? 1) + 1; pend[tipo] = (pend[tipo] ?? 0) + 1;
      this.aviso(`${SOLDADOS[tipo].icon} ${SOLDADOS[tipo].name}: ¡nivel ${nv[tipo]}!`); }
  }

  /* ---- Capas: subir de nivel, taller, pausa ---- */
  abrirCapa(html, onclick){
    this.capaAbierta = true; this.pausado = true; this.app.piezas.cerrar(); if (this.tabJ === 'libre') this.tabJ = 'props';
    const capa = this.$('capa'); capa.classList.remove('hidden');
    capa.innerHTML = `<div class="flex h-full flex-col overflow-y-auto bg-zinc-950/90 px-4 backdrop-blur-md pb-[calc(1rem+env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">${html}</div>`;
    capa.onclick = e => { e.stopPropagation(); onclick(e); };
  }
  cerrarCapa(){ this.capaAbierta = false; this.pausado = false; this.$('capa').classList.add('hidden'); this.ultimo = performance.now(); if (this.$('tabsj')) this.ponerTab(this.tabJ ?? 'props'); }

  /** Final de la oleada: por cada nivel que subió un tipo de soldado se elige 1 potenciador (uno a uno, tipo por tipo)
      y por cada nivel general, 1 táctico. Después sigue la partida. */
  elegirFinOleada(seguir){
    const r = this.run, cola = [];
    for (let k = 0; k < (r.tacPend ?? 0); k++) cola.push({tactico:true});         // primero los tácticos: si uno llega a nivel 3, ya puede salir su fusión
    for (const [tipo, n] of Object.entries(r.potPend ?? {})) for (let k = 0; k < n; k++) cola.push({tipo});
    r.potPend = {}; r.tacPend = 0;
    const siguiente = i => {
      if (i >= cola.length){ this.mundo.sincronizarArmas(); if (this.capaAbierta) this.cerrarCapa(); this.dibujarMano(); return seguir(); }
      const paso = cola[i], ops = paso.tactico ? this.opcionesTactico() : this.opcionesTipo(paso.tipo);
      if (!ops.length) return siguiente(i + 1);
      const titulo = paso.tactico ? '🧠 Elige un táctico' : `${SOLDADOS[paso.tipo].icon} ${SOLDADOS[paso.tipo].name}: elige un potenciador`;
      const sub = paso.tactico ? `La XP de todos tus soldados subió los tácticos (nivel ${r.nivelTac ?? 1}). En nivel 3, un táctico abre fusiones con las armas.` : `Tus ${SOLDADOS[paso.tipo].name.toLowerCase()}s subieron de nivel (nivel ${r.nivelTipo?.[paso.tipo] ?? 1}).`;
      let sel = this.ayuda >= 3 ? ops.findIndex(o => o.sugerido) : -1;
      // Arriba: el soldado en 3D disparando con todo lo que ya tiene; abajo sus estadísticas y cómo las cambia la opción elegida
      const arma = paso.tipo ? tropaDe(this.app.progreso).equipo[paso.tipo]?.arma : null;
      const estado0 = {potenciadores:{...(r.potenciadores ?? {})}, fusionesArma:[...(r.fusionesArma ?? [])], supers:[...(r.supers ?? [])]};
      let visor = null, raf = 0;
      const parar = () => { cancelAnimationFrame(raf); visor?.dispose?.(); visor = null; };
      const mostrar = (est, op = null) => {
        const cv = this.$('capa').querySelector('[data-vsold]'); if (!cv) return; parar();
        if (paso.tactico){                                             // táctico: su modelo 3D y cómo cambian sus estadísticas
          const o = op ?? ops[0], it = o?.vistaTac; this.$('capa').querySelector('[data-stats]').innerHTML = statsTacHTML(o);
          if (!it){ cv.classList.add('hidden'); return; } cv.classList.remove('hidden');
          try { visor = vitrina3D() ? new Vitrina3D(cv, it, true) : null; } catch { visor = null; }
          if (!visor){ cv.classList.add('hidden'); return; }
          const t0 = performance.now(), anim = now => { visor?.dibujar((now - t0) / 1000); raf = requestAnimationFrame(anim); }; raf = requestAnimationFrame(anim); return;
        }
        const it = {kind:'potarma', tipo:paso.tipo, arma, pot:'run', run:est};
        try { visor = vitrina3D() ? new Vitrina3D(cv, it, true) : new VistaPrevia(cv, it); } catch { visor = new VistaPrevia(cv, it); }
        const t0 = performance.now(), anim = now => { visor?.dibujar((now - t0) / 1000); raf = requestAnimationFrame(anim); }; raf = requestAnimationFrame(anim);
        this.$('capa').querySelector('[data-stats]').innerHTML = statsArmaHTML(arma, estado0, est);
      };
      this.abrirCapa(`
        <h2 class="text-center text-2xl font-black">🌊 Fin de la oleada ${r.oleada}</h2>
        <p class="text-center text-xs text-zinc-400">Elección ${i + 1} de ${cola.length}</p>
        <h3 class="mt-3 text-center text-lg font-bold">${titulo}</h3><p class="text-center text-sm text-zinc-400">${sub}</p>
        ${arma || paso.tactico ? `<canvas data-vsold class="mt-3 block aspect-[120/62] w-full rounded-3xl bg-gradient-to-b from-[#0b1023] to-[#312e81]"></canvas><div data-stats class="mt-2"></div>` : ''}
        <div class="mt-4 grid grid-cols-3 items-stretch gap-2">${ops.map((o, k) => `<button data-op="${k}" style="--c:${o.color ?? '#71717a'}" class="relative flex min-w-0 flex-col rounded-3xl border-2 bg-zinc-900 p-1.5 text-center touch-manipulation transition-transform active:scale-95 ${sel === k ? 'border-emerald-400 bg-emerald-400/10 -translate-y-1' : o.borde ?? 'border-zinc-700'}" data-borde="${o.borde ?? 'border-zinc-700'}">
            ${o.cinta ? `<span class="absolute -top-2.5 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full ${o.cintaColor ?? 'bg-amber-400'} px-2 text-[9px] font-black text-zinc-950">${o.cinta}</span>` : ''}
            ${o.sugerido && this.ayuda ? '<span class="absolute -bottom-2.5 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-sky-400 px-2 text-[9px] font-black text-zinc-950">⭐ SUGERIDO</span>' : ''}
            <span class="flex aspect-[120/80] w-full items-center justify-center rounded-2xl" style="background:radial-gradient(circle at 50% 45%, color-mix(in srgb, var(--c) 30%, transparent), #0b1023 75%)">${o.iconoUnico ?? (vitrina3D() ? icono3D(o.icon, 'block h-12 w-12') : `<span class="text-4xl">${o.icon}</span>`)}</span>
            <b class="mt-1 block text-[12px] leading-tight">${o.nombre}</b>
            ${o.nivel ? `<span class="text-[11px]">${pips(o.nivel, o.max ?? 3)}</span>` : ''}
            <small class="mt-0.5 block text-[10.5px] leading-snug text-zinc-400">${o.desc}</small></button>`).join('')}</div>
        <button data-a="ok" class="${UI.btnP} mt-6" ${sel >= 0 ? '' : 'disabled'}>${i + 1 < cola.length ? 'Siguiente ▸' : 'Continuar'}</button>`,
      e => {
        const k = e.target.closest('[data-op]')?.dataset.op;
        if (k != null){ sel = +k; if (arma) mostrar(ops[sel].prueba ? ops[sel].prueba(estado0) : estado0); if (paso.tactico) mostrar(null, ops[sel]);
          this.$('capa').querySelectorAll('[data-op]').forEach(b => { const on = +b.dataset.op === sel; b.classList.toggle('border-emerald-400', on); b.classList.toggle('bg-emerald-400/10', on); b.classList.toggle('-translate-y-1', on);
            b.dataset.borde.split(' ').forEach(c => b.classList.toggle(c, !on)); });
          this.$('capa').querySelector('[data-a="ok"]').disabled = false; return; }
        if (e.target.closest('[data-a="ok"]') && sel >= 0){ parar(); ops[sel].aplicar(); siguiente(i + 1); }
      });
      if (arma) mostrar(sel >= 0 && ops[sel].prueba ? ops[sel].prueba(estado0) : estado0);
      if (paso.tactico) mostrar(null, ops[Math.max(0, sel)]);
    };
    siguiente(0);
  }
  /** Opciones de potenciador para el arma equipada de un tipo: sus 6 potenciadores, sus fusiones disponibles y, a veces, un superpotenciador. */
  opcionesTipo(tipo){
    const r = this.run, rng = this.app.rng, arma = tropaDe(this.app.progreso).equipo[tipo]?.arma; if (!arma) return [];
    const pot = r.potenciadores ??= {}, sup = r.supers ??= [], fus = r.fusionesArma ??= [];
    const normales = rng.shuffle(PLANTILLAS_POT.map(p => `${arma}:${p.k}`).filter(id => (pot[id] ?? 0) < MAX_POT)).map(id => { const P = POTENCIADORES[id], n = pot[id] ?? 0;
      return {icon:P.icon, nombre:P.nombre.split(' · ')[0], nivel:n + 1, max:MAX_POT, armaIcon:P.armaIcon, color:COLOR_POT[id.split(':').at(-1)], desc:`${P.armaNombre}: ${P.desc}`,
        iconoUnico:iconoPotHTML({armaId:arma, armaIcon:P.armaIcon, simbolo:P.icon, color:COLOR_POT[id.split(':').at(-1)], nivel:n + 1, grande:true}),
        prueba:s => ({...s, potenciadores:{...s.potenciadores, [id]:n + 1}}), aplicar:() => { pot[id] = n + 1; this.app.progreso.descubrir('potenciadores', id); }}; });
    const fusiones = fusionesDisponibles(r, arma).map(id => { const F = FUSIONES_ARMA[id];
      return {icon:F.icon, nombre:F.nombre, armaIcon:F.armaIcon, color:'#d946ef', iconoUnico:iconoPotHTML({armaId:F.arma, armaIcon:F.armaIcon, simbolo:BONUS_DEFS[F.tactico].icon, color:COLOR_TAC[F.tactico] ?? '#d946ef', nivel:4, fusion:true, grande:true}), prueba:s => ({...s, fusionesArma:[...s.fusionesArma, id]}), desc:`${F.armaIcon} + ${BONUS_DEFS[F.tactico].icon} ${BONUS_DEFS[F.tactico].name}: ${F.desc}`, cinta:'FUSIÓN', cintaColor:'bg-fuchsia-400', borde:'border-fuchsia-400/70 bg-zinc-900',
        aplicar:() => { fus.push(id); this.app.progreso.descubrir('fusiones', id); }}; });
    const supers = superDisponibles(this.app, r).slice(0, 1).map(id => { const S = SUPERPOTENCIADORES[id];
      return {icon:S.icon, nombre:S.nombre, desc:S.desc, color:'#f59e0b', iconoUnico:iconoPotHTML({simbolo:S.icon, color:'#f59e0b', nivel:4, grande:true}), prueba:s => ({...s, supers:[...s.supers, id]}), cinta:'SÚPER', borde:'border-amber-400/70 bg-zinc-900', aplicar:() => { sup.push(id); this.app.progreso.descubrir('potenciadores', id); }}; });
    const ops = [...fusiones.slice(0, 1), ...supers, ...normales].slice(0, 3);
    if (ops.length) ops[0].sugerido = true;
    return ops;
  }
  /** Opciones de táctico (nuevo, mejorar, fusionar tácticos o reparar la base), con la sugerencia del asistente. */
  opcionesTactico(){
    const l = this.run.loadout, rng = this.app.rng, T = tropaDe(this.app.progreso);
    // Tácticos que abren fusiones con las armas equipadas: siempre sale al menos uno entre las 3 opciones
    const armas = new Set([...this.mundo.tiposSoldado].map(t => T.equipo[t]?.arma).filter(Boolean)), hechas = new Set(this.run.fusionesArma ?? []);
    const fusionDe = id => Object.values(FUSIONES_ARMA).filter(f => f.tactico === id && armas.has(f.arma) && !hechas.has(f.id));
    // Valor de una opción: primero subir un táctico que ya abre fusiones; si es nuevo, el que cubre armas que aún no tienen ninguno
    const cubiertas = new Set(l.tacticos.flatMap(b => fusionDe(b.id).map(f => f.arma)));
    const valorTac = op => op.accion === 'fusionar' ? 300 : op.accion === 'mejorar' ? 100 + op.bonus.nivel : 10 * new Set(fusionDe(op.id).map(f => f.arma).filter(a => !cubiertas.has(a))).size + fusionDe(op.id).length;
    const todas = l.opciones('tactico', rng, 12), utiles = todas.filter(op => (op.accion === 'nuevo' && fusionDe(op.id).length) || (op.accion === 'mejorar' && fusionDe(op.bonus.id).length))
      .sort((a, b) => valorTac(b) - valorTac(a));
    const ops = [...new Set([...todas.filter(op => op.accion === 'fusionar').slice(0, 1), ...utiles.slice(0, 1), ...todas])].slice(0, 3);
    let mejor = -1;
    if (this.ayuda >= 1){
      const w = this.mundo, v = w.vistos, total = Math.max(1, Object.values(v).reduce((a, b) => a + b, 0)), cuenta = ids => ids.reduce((s, id) => s + (v[id] ?? 0), 0) / total;
      mejor = new Recomendador({voladores:cuenta(['nave', 'dron', 'bombardero', 'caza', 'portadrones', 'acorazado', 'mente']), blindados:cuenta(['blindado', 'coloso']), escuderos:cuenta(['escudero']),
        rapidos:cuenta(['saltador', 'dron', 'caza']), grupo:w.enemigos.length >= 6 || total > 20, base:w.base.vida / w.base.vidaMax, sinEnergia:w.tiempoSinEnergia / Math.max(1, w.tiempo),
        bajasPropias:w.bajasPropias, pasoLento:(this.run.tPasos ?? 0) / Math.max(1, this.run.nPasos ?? 1) > 12}).mejor(ops).i;
    }
    return ops.map((op, k) => {
      const [icon, nombre, desc] = op.accion === 'reparar' ? ['🔧', 'Reparar base', '+30 de vida'] :
        op.accion === 'fusionar' ? [BONUS_DEFS[op.receta.resultado].icon, `Fusionar: ${BONUS_DEFS[op.receta.resultado].name}`, `${BONUS_DEFS[op.receta.a].name} + ${BONUS_DEFS[op.receta.b].name} → nivel 4 y libera un espacio`] :
        op.accion === 'mejorar' ? [op.bonus.def.icon, `${op.bonus.def.name} → Nv ${op.bonus.nivel + 1}`, op.bonus.def.desc] :
        [BONUS_DEFS[op.id].icon, `${BONUS_DEFS[op.id].name} (nuevo)`, BONUS_DEFS[op.id].desc];
      const tid = op.accion === 'nuevo' ? op.id : op.accion === 'mejorar' ? op.bonus.id : null, fus = tid ? fusionDe(tid) : [], nv = op.accion === 'mejorar' ? op.bonus.nivel + 1 : 1;
      const extra = fus.length ? ` · ⚗️ En nivel 3 abre fusión con ${[...new Set(fus.map(f => f.armaIcon))].join(' ')}` : '';
      const N = id => BONUS_DEFS[id]?.niveles ?? [], antes = op.accion === 'mejorar' ? N(tid)[op.bonus.nivel - 1] : null,
        despues = op.accion === 'mejorar' ? N(tid)[op.bonus.nivel] : op.accion === 'nuevo' ? N(tid)[0] : op.accion === 'fusionar' ? N(op.receta.resultado)[3] : null;
      const idVista = op.accion === 'fusionar' ? op.receta.resultado : tid;
      return {icon, nombre:nombre.replace(/ → Nv \d+$/, ''), desc:desc + extra, tactico:tid, antes, despues, vistaTac:idVista ? {kind:'pot', id:idVista, x:{nombre:BONUS_DEFS[idVista].name, icon:BONUS_DEFS[idVista].icon, desc:BONUS_DEFS[idVista].desc}, d:{icon:BONUS_DEFS[idVista].icon}} : null, nivel:op.accion === 'fusionar' ? 4 : tid ? nv : 0, color:tid ? COLOR_TAC[tid] ?? '#38bdf8' : '#38bdf8', iconoUnico:iconoPotHTML({simbolo:icon, color:(tid && COLOR_TAC[tid]) || '#38bdf8', nivel:op.accion === 'fusionar' ? 4 : tid ? nv : 0, fusion:op.accion === 'fusionar', grande:true}), sugerido:k === mejor, cinta: op.accion === 'fusionar' ? 'FUSIÓN' : fus.length && nv >= 3 ? '⚗️ ABRE FUSIÓN' : null, cintaColor:op.accion === 'fusionar' ? 'bg-amber-400' : 'bg-fuchsia-400', aplicar:() => {
        if (op.accion === 'reparar') this.run.base.vida = Math.min(this.run.base.vidaMax, this.run.base.vida + 30); else l.aplicar(op);
        const nuevoId = op.accion === 'nuevo' ? op.id : op.accion === 'fusionar' ? op.receta.resultado : null;
        if (nuevoId) this.app.progreso.descubrir(BONUS_DEFS[nuevoId].fusion ? 'fusiones' : 'tacticos', nuevoId);
        const b = this.run.base, nuevaMax = this.run.vidaBase + l.efecto('vida', 0); b.vida += Math.max(0, nuevaMax - b.vidaMax); b.vidaMax = nuevaMax;
      }};
    });
  }
  mostrarPausa(confirmar = false){
    const r = this.run, b = r.base, M = r.mundo ? mundoDe(r.mundo) : null, C = this.mundo.clima, ic = (e, c = 'inline-block h-5 w-5 align-[-0.2em]') => vitrina3D() ? icono3D(e, c) : e;
    const titulo = M ? `${M.icon} ${M.nombre} · ${jefeMision(M, r.mm).name}` : `${r.infinito ? '♾️ Modo infinito · ' : ''}Misión ${r.mision}`;
    const dato = (icono, valor, etq, barra = null, col = '') => `<div class="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-2.5"><div class="flex items-center gap-1.5 text-[11px] text-zinc-400">${icono} ${etq}</div>
      <b class="mt-0.5 block text-lg leading-tight">${valor}</b>${barra != null ? `<div ${col ? `data-barra3d="${col}"` : ''} class="mt-1 h-1.5 overflow-hidden rounded-full bg-zinc-800"><div class="h-full rounded-full" style="width:${Math.round(barra * 100)}%;background:${col || '#34d399'}"></div></div>` : ''}</div>`;
    const tipos = [...new Set([...this.mundo.tiposSoldado, ...Object.keys(r.xpTipo ?? {})])].filter(t => SOLDADOS[t]);
    const tropa = tipos.length ? tipos.map(t => { const pf = perfilSoldado(this.app.progreso, titularDe(this.app, t)), vivos = this.mundo.soldados.filter(s => s.tipo === t).length;
      return `<div class="flex items-center gap-2 rounded-xl bg-zinc-900/80 px-2.5 py-1.5 text-xs">${vitrina3D() ? `<span data-i3d="${ICONO_TROPA[t]}" class="inline-block h-6 w-6">${SOLDADOS[t].icon}</span>` : SOLDADOS[t].icon}
        <span class="min-w-0 flex-1"><b>${pf.name}</b> <span class="text-zinc-400">· ${pf.arma}</span></span><span class="text-zinc-400">×${vivos}</span><b class="rounded-full bg-sky-500/15 px-2 text-sky-300">Nv ${r.nivelTipo?.[t] ?? 1}</b></div>`; }).join('')
      : '<p class="text-xs text-zinc-400">Aún no hay soldados en el campo.</p>';
    const pots = Object.entries(r.potenciadores ?? {}).map(([id, n]) => `<div class="flex items-center gap-2 text-xs">${iconoPotHTML({armaId:POTENCIADORES[id].arma, armaIcon:POTENCIADORES[id].armaIcon, simbolo:POTENCIADORES[id].icon, color:COLOR_POT[id.split(':').at(-1)], nivel:n})}<span class="flex-1">${POTENCIADORES[id].nombre}</span>${pips(n)}</div>`).join('')
      + (r.supers ?? []).map(id => `<div class="flex items-center gap-2 text-xs"><span>${SUPERPOTENCIADORES[id].icon}</span><b class="flex-1 text-amber-300">${SUPERPOTENCIADORES[id].nombre}</b></div>`).join('');
    const tacs = r.loadout.lista('tactico').map(bn => `<div class="rounded-xl bg-zinc-900/80 p-2"><div class="flex items-center gap-2"><span class="text-lg">${bn.def.icon}</span><b class="flex-1 text-xs">${bn.def.name}</b>${pips(bn.nivel, bn.nivel > 3 ? 4 : 3)}</div><div class="mt-1 flex flex-wrap gap-1">${chipsProps(bn.props)}</div></div>`).join('');
    const plegable = (icono, t, n, cuerpo, abierto = false) => `<details class="group rounded-2xl border border-zinc-800 bg-zinc-950/60" ${abierto ? 'open' : ''}><summary class="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-sm font-bold">${icono} <span class="flex-1">${t}</span><span class="text-xs font-normal text-zinc-400">${n}</span><span class="text-zinc-500 transition-transform group-open:rotate-90">▸</span></summary><div class="grid gap-1.5 px-3 pb-3">${cuerpo}</div></details>`;
    this.abrirCapa(`<div class="m-auto flex w-full max-w-md flex-col gap-3 py-2">
      <div class="flex items-center gap-3">${vitrina3D() ? icono3D('⏸', 'block h-12 w-12') : '<span class="text-4xl">⏸</span>'}
        <div class="min-w-0 flex-1"><h2 class="text-2xl font-black leading-tight">Pausa</h2><p class="truncate text-xs text-zinc-400">${titulo} · Oleada ${r.oleada}/${this.nOleadas} · ${C.icon} ${C.name}</p></div></div>
      <div class="grid grid-cols-3 gap-2">
        ${dato(ic('❤️'), `${Math.ceil(b.vida)}/${b.vidaMax}`, 'Base', b.vida / b.vidaMax, '#22c55e')}
        ${dato(ic('⚡'), Math.floor(r.energia.valor), 'Energía', r.energia.valor / r.energia.max, '#fbbf24')}
        ${dato('⭐', `Nv ${r.nivel}`, 'Nivel', r.xp / r.xpSiguiente, '#38bdf8')}
        ${dato(ic('🧮'), `${Math.min(this.director.problemasResueltos, this.cfg.problemas)}/${this.cfg.problemas}`, 'Problemas')}
        ${dato(ic('👽'), r.bajas, 'Bajas')}
        ${dato(ic('🌊'), `${this.progresoOleada()} %`, 'Oleada', this.progresoOleada() / 100, '#d946ef')}</div>
      <div class="flex items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-950/60 px-3 py-2 text-sm"><span class="flex-1 font-bold">⏩ Velocidad del juego</span>
        ${[1, 2, 3, 4].map(v => `<button data-pv="${v}" class="h-9 w-10 rounded-xl border text-sm font-black ${this.vel === v ? 'border-emerald-400 bg-emerald-400/15 text-emerald-200' : 'border-zinc-700'}">×${v}</button>`).join('')}</div>
      ${plegable(ic('🪖'), 'Tu pelotón', `${tipos.length} ${tipos.length === 1 ? 'tipo' : 'tipos'}`, tropa, true)}
      ${plegable('⚡', 'Potenciadores', `${Object.keys(r.potenciadores ?? {}).length + (r.supers ?? []).length}`, pots || '<p class="text-xs text-zinc-400">Aún ninguno: se eligen al final de cada oleada.</p>')}
      ${plegable('🧠', 'Tácticos', `${r.loadout.lista('tactico').length}/${ESPACIOS.tactico}`, tacs || '<p class="text-xs text-zinc-400">Aún ninguno.</p>')}
      <button data-a="seguir" class="${UI.btnP} !min-h-14 text-lg">▶ Continuar</button>
      ${confirmar ? `<div class="rounded-2xl border border-rose-500/60 bg-rose-950/40 p-3 text-center text-sm"><b>¿Abandonar la partida?</b><p class="text-xs text-rose-200">Se pierde el avance de esta misión: tendrás que empezarla de nuevo.</p>
          <div class="mt-2 grid grid-cols-2 gap-2"><button data-a="no-abandonar" class="${UI.btn} text-sm">Volver</button><button data-a="menu" class="rounded-2xl bg-rose-600 px-4 py-2 text-sm font-bold text-white">Sí, abandonar</button></div></div>`
        : `<button data-a="abandonar" class="${UI.btn} text-sm text-rose-300">🚪 Abandonar partida</button>`}</div>`,
    e => {
      const pv = e.target.closest('[data-pv]')?.dataset.pv;
      if (pv){ const P = this.app.progreso; P.data.velocidad = +pv; P.guardar(); this.hud(); return this.mostrarPausa(confirmar); }
      if (e.target.closest('[data-a="seguir"]')) this.cerrarCapa();
      if (e.target.closest('[data-a="abandonar"]')) return this.mostrarPausa(true);
      if (e.target.closest('[data-a="no-abandonar"]')) return this.mostrarPausa(false);
      if (e.target.closest('[data-a="menu"]')) this.fin(false, true);
    });
  }



  /* ---- Progresión ---- */
  /** Lo visto en la batalla pasa al catálogo. */
  sincronizarCatalogo(){
    const P = this.app.progreso, nuevos = [];
    for (const id of Object.keys(this.mundo.vistos)) if (P.descubrir('enemigos', id)) nuevos.push(id);
    for (const id of this.mundo.tiposSoldado) if (P.descubrir('soldados', id)) nuevos.push(id);
    return nuevos;
  }
  /** Avance en la campaña (0 = mundo 1, misión 1 … 19 = último Soberano): sube el ritmo de los soldados. */
  get avanceCampana(){ const r = this.run, M = r.mundo && mundoDe(r.mundo); return M ? (M.tutorial ? 0 : MUNDOS_JUEGO.filter(m => !m.tutorial).indexOf(M) * 5 + (r.mm ?? 0)) : Math.min(19, (r.mision ?? 1) - 1); }
  /** Oleadas de la misión (El Despertar: 3; el resto: 5). */
  get nOleadas(){ const M = this.run.mundo && mundoDe(this.run.mundo); return M?.oleadas ?? OLEADAS; }
  /** Bono de experiencia de cada tipo de soldado al terminar la oleada: crece con la campaña y con lo bien que se juega.
      Meta: en la misión 1, cada tipo llega a 1 fusión; al final del mundo 2, jugando bien, hasta 4. */
  bonoOleadaTipos(){
    const r = this.run, g = this.avanceCampana, juego = 0.7 + 0.3 * Math.max(0, r.base.vida / r.base.vidaMax), f = (0.85 + 0.25 * g) * juego;
    for (const t of this.mundo.tiposSoldado){ const nv = r.nivelTipo?.[t] ?? 1; this.ganarXPTipo(t, Math.round(xpTipoSiguiente(nv) * f)); }
  }
  oleadaTerminada(){
    const r = this.run, nuevos = this.sincronizarCatalogo();
    this.bonoOleadaTipos();
    const N = this.nOleadas;
    if (!r.lab){ this.app.ruta.ganar(XP_RUTA.oleada + (r.oleada === N ? XP_RUTA.mision : 0));
    if (r.oleada === N) this.app.ruta.contar('misiones'); }   // 🧪 el laboratorio no cuenta para la Ruta
    if (r.oleada === N){ const pts = puntosMision(r.mision); this.app.progreso.ganarPuntos(pts); r.puntosMisiones += pts; const m = r.mision; setTimeout(() => this.aviso(`🏅 ¡Misión ${m} cumplida! +${pts} 🔬`), 2700); }
    if (nuevos.length) setTimeout(() => this.aviso(`📚 Nuevo en el catálogo (${nuevos.length})`), 5300);
    // Lo descubierto se muestra (con su render 3D) al final de cada misión
    const conNovedades = f => { const recien = (this.app.progreso.nuevos ?? []).splice(0); return recien.length ? this.mostrarNovedades(recien, f, 'Continuar ▸') : f(); };
    if (r.oleada < N) return this.elegirFinOleada(() => { r.oleada++; this.iniciarOleada(); });   // se eligen potenciadores y tácticos
    if (r.mundo && r.lab){ this.victoriaTexto = '🧪 Prueba de laboratorio superada.'; return this.fin(true); }
    if (r.mundo) return this.misionMundoCumplida();
    if (r.mision < MISIONES || r.infinito){ r.mision++; r.oleada = 1; r.base.vida = Math.min(r.base.vidaMax, r.base.vida + 25); return this.elegirFinOleada(() => conNovedades(() => this.pausaMision(r.mision - 1))); }
    return this.fin(true);
  }
  /** Misión de un mundo ganada: se marca el Comandante (o el Soberano) como derrotado. */
  misionMundoCumplida(){
    const r = this.run, P = this.app.progreso, M = mundoDe(r.mundo), pm = (P.data.mundos ??= {})[M.id] ??= {vencidos:0, soberano:false};
    const sob = esSoberano(M, r.mm), nC = M.comandantes.length;
    if (!sob) pm.vencidos = Math.max(pm.vencidos, r.mm + 1); else pm.soberano = true;
    P.guardar();
    this.victoriaTexto = `${sob ? '👑' : '🎖️'} ¡${jefeMision(M, r.mm).name} derrotado!${r.mm < nC - 1 ? ` Siguiente: ${M.comandantes[r.mm + 1].name}.` : r.mm === nC - 1 ? ` ¡El ${M.soberano.name} te espera!` : ` ¡${M.nombre} liberado!`}`;
    if (sob && M.tutorial) this.victoriaTexto += ' Ahora toca aprender: en el menú del juego verás tus 3 primeros ejercicios guiados.';
    return this.fin(true);
  }
  /** Al terminar cada misión el juego se detiene: seguir o guardar el avance para después. */
  pausaMision(m){
    this.abrirCapa(`<div class="m-auto flex w-full max-w-sm flex-col gap-3 text-center"><div class="text-6xl">🏅</div>
      <h2 class="text-2xl font-black">¡Misión ${m} cumplida!</h2>
      <p class="text-sm text-zinc-400">Sigue con la misión ${m + 1}.</p>
      <button data-a="seguir" class="${UI.btnP} !min-h-14 text-lg">▶ Continuar</button></div>`,
    e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'seguir'){ this.cerrarCapa(); this.iniciarOleada(); }
    });
  }
  fin(victoria, abandono = false){
    if (this.terminado) return; this.terminado = true;
    this.sincronizarCatalogo();
    this.finArgs = [victoria, abandono];
    if (victoria) this.app.ruta.contar('victorias');
    // ⚙️ Chatarra: se gana en TODAS las partidas (también al perder) para mejorar soldados, armas y blindajes
    const rr = this.run, chat = 4 + Math.floor(rr.problemas * 1.5) + Math.floor(rr.bajas / 4) + (victoria ? 10 : 0);
    this.app.progreso.data.chatarra = (this.app.progreso.data.chatarra ?? 0) + chat; this.chatarraGanada = chat;
    const r = this.run, pts = this.app.progreso.registrarPartida(r.xpTotal);
    const novedades = (this.app.progreso.nuevos ?? []).splice(0);       // lo descubierto en esta partida
    const resumen = () => this.abrirCapa(`<div class="m-auto flex w-full max-w-sm flex-col gap-3 text-center">
      <div class="text-6xl">${victoria ? '🏆' : '💥'}</div><h2 class="text-2xl font-black">${victoria ? (this.victoriaTexto ?? '¡La Tierra está a salvo!') : abandono ? 'Partida abandonada' : 'La base cayó'}</h2>
      <div class="${UI.card} grid grid-cols-2 gap-2 text-left text-sm">
        <span>Misión alcanzada</span><b class="text-right">${r.mision} · oleada ${r.oleada}</b>
        <span>Problemas resueltos</span><b class="text-right">${r.problemas}</b>
        <span>Con pasos mínimos</span><b class="text-right">${r.eficientes}</b>
        <span>Combos usados</span><b class="text-right">${r.combosUsados}</b>
        <span>Enemigos derrotados</span><b class="text-right">${r.bajas}</b>
        <span>Jefes derrotados</span><b class="text-right">${r.jefes}${r.infinito ? '' : '/' + (r.mundo ? 1 : MISIONES)}</b>
        <span>XP total</span><b class="text-right">${Math.round(r.xpTotal)}</b>
        <span>🔬 por misiones</span><b class="text-right text-amber-300">+${r.puntosMisiones}</b>
        <span>🔬 por XP</span><b class="text-right text-amber-300">+${pts}</b>
        <span>⚙️ Chatarra</span><b class="text-right text-sky-300">+${this.chatarraGanada ?? 0}</b></div>
      <button data-a="otra" class="${UI.btnP}">↻ Jugar otra vez</button><button data-a="mejoras" class="${UI.btn}">🛠 Mejoras</button><button data-a="menu" class="${UI.btn}">Menú</button></div>`,
    e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'otra') this.app.go(new BattleScene(this.app, new Run(this.app)));
      if (a === 'mejoras') this.app.go(new MejorasScene(this.app));
      if (a === 'menu') this.app.go(new MenuScene(this.app));
    });
    if (novedades.length) this.mostrarNovedades(novedades, resumen); else resumen();
  }
  /** Una ventana por cada cosa nueva (descubierta, desbloqueada o usada por primera vez) antes del resumen. */
  mostrarNovedades(lista, despues, textoFin = 'Ver resumen ▸'){
    const CAT = {armas:'Arma', tacticos:'Táctico', enemigos:'Alienígena', soldados:'Soldado', cartas:'Carta', fusiones:'Fusión', potenciadores:'Potenciador'};
    const info = ({cat, id}) => {
      if (cat === 'enemigos'){ const e = INFO_ENEMIGO[id]; return {icon:'👽', name:e?.name ?? id, desc:e?.desc ?? ''}; }
      if (cat === 'soldados') return {icon:SOLDADOS[id].icon, name:SOLDADOS[id].name, desc:SOLDADOS[id].desc};
      if (cat === 'cartas'){ const c = Object.values(DOMINIOS).map(d => d.cartas.get(id)).find(Boolean); return {icon:c?.icon ?? '🃏', name:c?.name ?? id, desc:c?.desc ?? ''}; }
      if (cat === 'potenciadores'){ const x = POTENCIADORES[id] ?? SUPERPOTENCIADORES[id]; return {icon:x.icon, name:x.nombre, desc:x.desc}; }
      const d = BONUS_DEFS[id]; return {icon:d?.icon ?? '✨', name:d?.name ?? id, desc:d?.desc ?? ''};
    };
    // Render 3D de lo nuevo (el mismo de la vitrina del catálogo)
    const vista3D = ({cat, id}) => {
      if (cat === 'enemigos') return {kind:'enemigo', id};
      if (cat === 'soldados') return {kind:'soldado', id};
      if (cat === 'potenciadores' && POTENCIADORES[id]){ const P = POTENCIADORES[id]; return {kind:'potarma', tipo:P.tipo, arma:P.arma, pot:id, x:P}; }
      if (cat === 'potenciadores'){ const S = SUPERPOTENCIADORES[id]; return S && {kind:'pot', id, x:S, d:{icon:S.icon}}; }
      if (cat === 'fusiones' && FUSIONES_ARMA[id]){ const F = FUSIONES_ARMA[id]; return {kind:'pot', id, x:{...F, fusionArma:true}, d:{icon:F.icon}}; }
      if (cat === 'fusiones' || cat === 'tacticos'){ const d = BONUS_DEFS[id]; return d && {kind:'pot', id, x:{nombre:d.name, icon:d.icon, desc:d.desc}, d:{icon:d.icon}}; }
      return null;
    };
    let i = 0, visor = null, raf = 0;
    const parar = () => { cancelAnimationFrame(raf); visor?.dispose?.(); visor = null; };
    const paso = () => {
      parar();
      if (i >= lista.length) return despues();
      const n = lista[i], x = info(n), v = vista3D(n), carta = n.cat === 'cartas' ? Object.values(DOMINIOS).map(d => [d.cartas.get(n.id), d]).find(([c]) => c) : null;
      this.abrirCapa(`<div class="m-auto flex w-full max-w-sm flex-col items-center gap-3 text-center">
        <span class="rounded-full bg-amber-400 px-3 py-0.5 text-xs font-black text-zinc-950">🆕 NUEVO · ${CAT[n.cat] ?? ''} · ${i + 1}/${lista.length}</span>
        ${v ? '<canvas data-vnuevo class="block aspect-[120/70] w-full rounded-3xl bg-gradient-to-b from-[#0b1023] to-[#312e81]"></canvas>'
          : carta ? `<div class="pointer-events-none flex justify-center py-2">${cartaHTML(carta[0], carta[1], {attr:''})}</div>` : `<div class="text-7xl [animation:flotar_2s_ease-in-out_infinite]">${x.icon}</div>`}
        <h2 class="text-2xl font-black">${x.name}</h2>
        <p class="text-sm text-zinc-300">${x.desc}</p><p class="text-xs text-sky-300">+1 ⚙️ chatarra por descubrirlo · míralo en 📚 Catálogo</p>
        <button data-a="sig" class="${UI.btnP} w-full">${i < lista.length - 1 ? 'Siguiente ▸' : textoFin}</button></div>`,
        e => { if (e.target.closest('[data-a="sig"]')){ i++; paso(); } });
      const cv = this.$('capa').querySelector('[data-vnuevo]');
      if (cv){ try { visor = vitrina3D() ? new Vitrina3D(cv, v, true) : new VistaPrevia(cv, v); } catch { try { visor = new VistaPrevia(cv, v); } catch { visor = null; } }
        const t0 = performance.now(), anim = now => { visor?.dibujar((now - t0) / 1000); raf = requestAnimationFrame(anim); }; if (visor) raf = requestAnimationFrame(anim); }
    };
    paso();
  }
}

/* ---------- Adaptador de la paleta de piezas de "Aprender" (patrón Adapter) ----------
   El paso libre se abre dentro de la batalla (debajo del campo), con la expresión
   actual ya convertida en piezas para editarla, y una vista previa en vivo. */
class TableroPiezas {
  static KEY = 'g-libre';
  constructor(host){ this.host = host; this.abierto = false; LEGO_HOOKS[TableroPiezas.KEY] = () => this.render(); }
  abrir({expr, piezas, ayuda, prellenar = [], vista = null, confirmar, cancelar}){
    Object.assign(this, {expr, piezas, ayuda, prellenar, vista, confirmar, cancelar, error:''});
    this.cargar();
    this.abierto = true; this.host().classList.remove('hidden'); this.render();
  }
  cargar(){ LEGO[TableroPiezas.KEY] = undefined; legoState(TableroPiezas.KEY).root = JSON.parse(JSON.stringify(this.prellenar)); }
  cerrar(){ if (!this.abierto) return; this.abierto = false; const h = this.host(); h.classList.add('hidden'); h.innerHTML = ''; }
  render(){
    if (!this.abierto) return;
    const key = TableroPiezas.KEY, st = legoState(key); ZREG[key] = [];
    const src = ser(st.root);
    let prev = '<span class="text-zinc-500">…</span>';
    if (src && this.vista){ try { prev = texJuego(this.vista(src), false); } catch { prev = '<span class="text-xs text-amber-300">incompleto</span>'; } }
    const h = this.host();
    h.innerHTML = `<div data-lego="${key}" class="dark flex h-full flex-col overflow-y-auto border-t-2 border-amber-400/70 bg-zinc-950 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-2 text-zinc-100">
      <div class="flex items-center gap-2"><b class="flex-1 text-sm">✍️ Paso libre <span class="font-normal text-zinc-400">· ${this.ayuda}</span></b>
        <button data-pl="recargar" class="${C.btn} !min-h-9 !px-2 !text-xs" title="Volver a cargar la expresión">↺</button>
        <button data-pl="cancelar" class="${C.btn} !min-h-9 !px-2.5 !text-xs" aria-label="Cerrar">✕</button></div>
      <div class="mt-1.5">${zoneHTML(key, st.root, 0)}</div>${bloquesHTML(key, st)}
      <div class="mt-1 flex min-h-8 items-center gap-2 overflow-x-auto rounded-xl bg-zinc-900 px-2 text-sm"><span class="shrink-0 text-[10px] uppercase text-zinc-500">Se lee</span>${prev}</div>
      ${allZones(st.root).length > 1 ? `<div class="mt-1 text-right">${st.active && st.active !== st.root ? `<button class="${C.btn} !min-h-8 !py-0.5 !text-xs" data-lg="outzone">⤴ Salir</button> ` : ""}<button class="${C.btn} !min-h-8 !py-0.5 !text-xs" data-lg="nextzone">⇥ Siguiente espacio</button></div>` : ''}
      ${paletteHTML(key, {k:this.piezas, orden:true}, st)}
      ${this.error ? `<div class="mt-2 rounded-xl bg-rose-950/60 px-3 py-2 text-sm font-medium text-rose-200">${this.error}</div>` : ''}
      <div class="mt-2 grid grid-cols-[1fr_auto_auto] gap-2">
        <button data-pl="ok" class="${UI.btnP}">✔ Usar este paso</button>
        <button data-lg="undo" class="${C.btn}" aria-label="Deshacer">↶</button><button data-lg="clear" class="${C.btn}" aria-label="Limpiar">🗑</button></div></div>`;
    h.onclick = e => {
      const a = e.target.closest('[data-pl]')?.dataset.pl;
      if (a === 'cancelar'){ this.cerrar(); this.cancelar(); }
      if (a === 'recargar'){ this.cargar(); this.error = ''; this.render(); }
      if (a === 'ok'){ const err = this.confirmar(ser(st.root)); if (err){ this.error = err; this.render(); } else this.cerrar(); }
    };
  }
}
