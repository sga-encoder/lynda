/* =====================================================================
   DEFENSA ALGEBRAICA · 7) Menú del juego
   - MenuScene (Partidas): botón ▶ Jugar → modalidad → (operaciones, si es
     infinito) → dificultad; abajo, las partidas guardadas.
   - HelpScene: tutorial del juego en diapositivas animadas.
   - ConfigScene: modo asistido, exportar/importar y modo desarrollador
     (con contraseña).
   La barra de navegación de la app abre estas secciones (GameApp.mostrar).
   ===================================================================== */
const CLAVE_DEV = 'prueba';
/** Conjuntos de operaciones «por defecto» para el modo infinito. */
const SETS_INFINITO = [
  {id:'fund', icon:'🧱', nombre:'Ecuaciones y simplificar', dominios:['fund']},
  {id:'alg', icon:'🔺', nombre:'Potencias, raíces, log y trig', dominios:['alg']},
  {id:'dif', icon:'📈', nombre:'Derivadas', dominios:['dif']},
  {id:'int', icon:'∫', nombre:'Integrales', dominios:['int']},
  {id:'todo', icon:'🌐', nombre:'Todo lo desbloqueado', dominios:['fund', 'alg', 'dif', 'int']},
];
const tarjetaBtn = (attr, icon, titulo, sub, on = false, off = false) => `<button ${attr} ${off ? 'disabled' : ''} class="flex min-h-16 items-center gap-3 rounded-2xl border-2 p-3 text-left touch-manipulation transition-transform active:scale-[0.98] disabled:opacity-40 ${on ? 'border-emerald-400 bg-emerald-400/15' : 'border-zinc-700 bg-zinc-900'}"><span class="text-3xl">${icon}</span><span class="min-w-0 flex-1"><b class="block">${titulo}</b><span class="text-xs text-zinc-400">${sub}</span></span></button>`;

class MenuScene extends PartidasScene {
  constructor(app, aviso = ''){ super(app); this.aviso = aviso; this.paso = null; this.sel = {}; }
  enter(){ this.pintar(this.aviso); }
  tiposOk(){ return Object.values(DOMINIOS).flatMap(d => d.tipos).filter(t => this.app.tipoDesbloqueado(t)); }
  pintar(msg = ''){
    const d = this.app.progreso.data, paso = this.paso, ok = this.tiposOk();
    let cuerpo;
    if (!paso) cuerpo = `
      <div class="text-center"><div class="text-6xl">👽🛸</div><h2 class="mt-1 text-3xl font-black tracking-tight">Defensa Algebraica</h2>
        <p class="mt-1 text-sm text-zinc-400">Resuelve con cartas de propiedades para dar energía a tus soldados.</p></div>
      ${d.mundos?.despertar?.soberano && !d.tutorialAprender ? `<button data-j="aprender" class="flex items-center gap-3 rounded-3xl border-2 border-amber-300 bg-amber-300/10 p-3 text-left touch-manipulation active:scale-[0.98]"><span class="text-4xl">📚</span><span><b class="block text-amber-200">¡Ahora a aprender!</b><span class="text-xs text-zinc-300">Liberaste El Despertar. Te guiamos en tus 3 primeros ejercicios de Aprender; luego practicas lo aprendido aquí, en el juego.</span></span></button>` : ''}
      ${!d.mundos?.despertar?.soberano ? `<button data-j="despertar" class="flex items-center gap-3 rounded-3xl border-2 border-sky-400 bg-sky-400/10 p-3 text-left touch-manipulation active:scale-[0.98]"><span class="text-4xl">🌅</span><span><b class="block text-sky-200">Empieza aquí: El Despertar</b><span class="text-xs text-zinc-300">${(d.mundos?.despertar?.vencidos ?? 0) ? 'Misión 2: vence al Guardián del Despertar.' : 'Misión 1: aprende a jugar paso a paso, con figuras y colores.'}</span></span></button>` : ''}
      <button data-j="jugar" class="${UI.btnP} !min-h-16 text-xl">▶ Jugar</button>
      <button data-j="historia" class="${UI.btn} !min-h-11 text-sm">📜 La historia: los Cifrados y el Cuerpo Axioma</button>
      ${d.tutorialDespertar ? `<button data-j="tutorial" class="${UI.btn} !min-h-11 text-sm">🔁 Repetir el tutorial (El Despertar guiado)</button>` : ''}
      ${d.todo ? `<button data-j="lab" class="${UI.btn} !min-h-14 border-amber-400/70 text-amber-300">🧪 Laboratorio (modo desarrollador)</button>` : ''}`;
    else if (paso === 'historia') cuerpo = `
      <div class="flex items-center gap-2"><button data-j="atras" class="${UI.btn} !min-h-10 !px-3">◂</button><b class="text-lg">📜 La historia</b></div>
      <div class="grid gap-2">${LORE.map((L, i) => `<div class="${UI.card} flex gap-3"><span class="text-3xl">${vitrina3D() ? icono3D(L.icon, 'block h-9 w-9') : L.icon}</span><div><b class="text-[11px] uppercase tracking-wide text-amber-300">Capítulo ${i + 1}</b><b class="block">${L.titulo}</b><p class="mt-0.5 text-sm text-zinc-300">${L.txt}</p></div></div>`).join('')}</div>`;
    else if (paso === 'modo') cuerpo = `
      <div class="flex items-center gap-2"><button data-j="atras" class="${UI.btn} !min-h-10 !px-3">◂</button><b class="text-lg">1 · Elige un mundo</b></div>
      <div class="grid gap-2">${MUNDOS_JUEGO.map((M, mi) => { const previo = MUNDOS_JUEGO[mi - 1], pasado = !previo || d.todo || d.mundos?.[previo.id]?.soberano;   // el avance es por mundos: hay que liberar el anterior
        const libre = pasado && ok.some(t => t.dominio.id === M.dominio), pm = d.mundos?.[M.id] ?? {vencidos:0, soberano:false};
        return tarjetaBtn(`data-mundo="${M.id}"`, libre ? M.icon : '🔒', M.nombre, libre ? `${M.eje} · ${pm.soberano ? '👑 liberado' : `${pm.vencidos}/${M.comandantes.length} ${M.comandantes.length === 1 ? 'Comandante' : 'Comandantes'}`}` : !pasado ? `🔒 Libera antes ${previo.icon} ${previo.nombre}` : `🔒 ${M.eje}: se desbloquea en la Ruta`, false, !libre); }).join('')}
        ${tarjetaBtn('data-modo="infinito"', '♾️', 'Modo infinito', 'Misiones sin fin; tú eliges qué operaciones salen.')}</div>`;
    else if (paso === 'mision'){ const M = mundoDe(this.sel.mundo), pm = d.mundos?.[M.id] ?? {vencidos:0, soberano:false};
      cuerpo = `
      <div class="flex items-center gap-2"><button data-j="atras" class="${UI.btn} !min-h-10 !px-3">◂</button><b class="text-lg">2 · ${M.icon} ${M.nombre}</b></div>
      ${M.lore ? `<p class="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3 text-sm italic text-zinc-300">📜 ${M.lore}</p>` : ''}
      <p class="text-xs text-zinc-400">${M.tutorial ? 'Dos misiones de 3 oleadas: la primera te enseña a jugar paso a paso.' : 'Derrota a los 4 Comandantes (una misión de 5 oleadas cada uno) para enfrentar al Soberano.'}</p>
      <p class="text-xs text-zinc-400">📚 Cada uno también se desbloquea al terminar su tema en la Ruta de aprendizaje.</p>
      <div class="grid gap-2">${M.comandantes.map((C, i) => { const falta = this.app.ruta.hitoJefe(C.id), libre = i <= pm.vencidos && !falta;
          return tarjetaBtn(`data-mm="${i}"`, i < pm.vencidos ? '✅' : libre ? '🎖️' : '🔒', C.name, libre || i < pm.vencidos ? `${C.ataque.nombre}: ${C.ataque.desc}` : falta ? `📚 Termina «${falta.titulo.split(': ').pop()}» en la Ruta${i > pm.vencidos ? ' y vence al anterior' : ''}` : 'Vence al Comandante anterior', false, !libre && i >= pm.vencidos); }).join('')}
        ${(() => { const falta = this.app.ruta.hitoJefe(M.soberano.id), libre = pm.vencidos >= M.comandantes.length && !falta;
          return tarjetaBtn(`data-mm="${M.comandantes.length}"`, libre ? '👑' : '🔒', M.soberano.name, libre ? M.soberano.desc : falta ? `📚 Termina «${falta.titulo.split(': ').pop()}» en la Ruta${pm.vencidos < M.comandantes.length ? ` y derrota a los ${M.comandantes.length} Comandantes` : ''}` : `Derrota a ${M.comandantes.length === 1 ? 'su Comandante' : `los ${M.comandantes.length} Comandantes`} para enfrentarlo`, false, !libre); })()}</div>`; }
    else if (paso === 'ops') { const mazo = new Set(d.mazoInfinito ?? []);
      cuerpo = `
      <div class="flex items-center gap-2"><button data-j="atras" class="${UI.btn} !min-h-10 !px-3">◂</button><b class="text-lg">2 · ¿Qué operaciones salen?</b></div>
      <b class="text-sm text-zinc-300">Por defecto</b>
      <div class="grid gap-2">${SETS_INFINITO.map(s => { const n = ok.filter(t => s.dominios.includes(t.dominio.id)).length;
        return tarjetaBtn(`data-set="${s.id}"`, s.icon, s.nombre, n ? `${n} tipo(s) de problema` : '🔒 Aún no hay tipos desbloqueados', this.sel.set === s.id, !n); }).join('')}</div>
      <b class="mt-2 text-sm text-zinc-300">Mi mazo personalizado</b>
      <p class="text-xs text-zinc-400">Marca los tipos de problema que quieres (se guarda para la próxima vez).</p>
      <div class="grid gap-1.5">${Object.values(DOMINIOS).map(dom => { const ts = ok.filter(t => t.dominio === dom); if (!ts.length) return '';
        return `<div class="${UI.card} !p-2.5"><b class="text-xs text-zinc-400">${dom.icon} ${dom.nombre}</b><div class="mt-1 flex flex-wrap gap-1.5">${ts.map(t => `<button data-tipo="${t.id}" class="rounded-full border px-2.5 py-1.5 text-xs touch-manipulation ${mazo.has(t.id) ? 'border-amber-400 bg-amber-400/15 text-amber-200' : 'border-zinc-700 bg-zinc-950'}">${mazo.has(t.id) ? '✓ ' : ''}${t.name}</button>`).join('')}</div></div>`; }).join('')}</div>
      <button data-set="mazo" class="${UI.btnP}" ${mazo.size ? '' : 'disabled'}>Usar mi mazo (${mazo.size}) ▸</button>`; }
    else cuerpo = `
      <div class="flex items-center gap-2"><button data-j="atras" class="${UI.btn} !min-h-10 !px-3">◂</button><b class="text-lg">${this.sel.infinito ? 3 : 2} · Elige la dificultad</b></div>
      <div class="grid gap-2">${DIFICULTADES.map(df => { const libre = this.app.dificultadDesbloqueada(df.id);
        return tarjetaBtn(`data-dif="${df.id}"`, libre ? df.icon : '🔒', df.nombre, libre ? df.desc : 'Se desbloquea en la Ruta', false, !libre); }).join('')}</div>`;
    this.app.html(`
    <div class="mx-auto flex h-full max-w-xl flex-col gap-3 overflow-y-auto px-4 pb-6 pt-4">
      ${msg ? `<p class="rounded-xl bg-zinc-900 px-3 py-2 text-sm text-emerald-300">${msg}</p>` : ''}
      ${cuerpo}
      <div data-h="detalle" class="absolute inset-0 z-20 hidden"></div>
    </div>`).onclick = e => this.clickMenu(e);   // sin lista de partidas: el avance es por mundos (mapa de cada mundo)
  }
  fila(p){
    const m = MODOS.find(x => x[0] === p.modo);
    return `<div class="${UI.card} flex flex-col gap-2">
      <div><b>${p.nombre}</b>${p.importada ? ' <span class="rounded-full bg-sky-900 px-2 text-[10px] text-sky-200">importada</span>' : ''}
        <div class="text-xs text-zinc-400">${p.run.infinito ? '♾️ Infinito' : `${m?.[1] ?? ''} ${m?.[2] ?? p.modo}`} · ${dificultad(p.dificultad).icon} ${dificultad(p.dificultad).nombre} · Misión ${p.run.mision} · Nv ${p.run.nivel} · ${p.proceso.length} pasos</div>
        <div class="text-[11px] text-zinc-500">${new Date(p.fecha).toLocaleString()}</div></div>
      <div class="grid grid-cols-4 gap-1.5">
        <button data-p="cargar|${p.id}" class="${UI.btnP} !min-h-10 !px-2 text-sm">▶ Seguir</button>
        <button data-p="proceso|${p.id}" class="${UI.btn} !min-h-10 !px-2 text-xs">📜 Proceso</button>
        <button data-p="json|${p.id}" class="${UI.btn} !min-h-10 !px-2 text-xs">⬇ JSON</button>
        <button data-p="borrar|${p.id}" class="${UI.btn} !min-h-10 !px-2 text-sm">🗑</button></div></div>`;
  }
  clickMenu(e){
    const d = this.app.progreso.data, P = this.app.progreso;
    const j = e.target.closest('[data-j]')?.dataset.j;
    if (j === 'jugar'){ this.paso = 'modo'; this.sel = {}; return this.pintar(); }
    if (j === 'historia'){ this.paso = 'historia'; return this.pintar(); }
    if (j === 'tutorial') return window.repetirTutorial?.();
    if (j === 'despertar') return this.app.iniciarDespertar(Math.min(1, d.mundos?.despertar?.vencidos ?? 0));
    if (j === 'aprender'){ d.tutorialAprender = true; P.guardar(); return window.tutorialAprender?.(); }
    if (j === 'lab' && d.todo) return this.app.go(new LabScene(this.app));
    if (j === 'atras' && this.paso === 'historia'){ this.paso = null; return this.pintar(); }
    if (j === 'atras'){ this.paso = this.paso === 'dif' ? (this.sel.infinito ? 'ops' : this.sel.mundo ? 'mision' : 'modo') : (this.paso === 'ops' || this.paso === 'mision') ? 'modo' : null; return this.pintar(); }
    const mundo = e.target.closest('[data-mundo]')?.dataset.mundo;
    if (mundo){ this.sel = {mundo}; this.paso = 'mision'; return this.pintar(); }
    const mm = e.target.closest('[data-mm]')?.dataset.mm;
    if (mm != null){ this.sel.mm = +mm; this.sel.modo = mundoDe(this.sel.mundo).dominio; this.paso = 'dif'; return this.pintar(); }
    const modo = e.target.closest('[data-modo]')?.dataset.modo;
    if (modo){ if (modo === 'infinito'){ this.sel = {infinito:true}; this.paso = 'ops'; } else { this.sel = {modo}; this.paso = 'dif'; } return this.pintar(); }
    const tipo = e.target.closest('[data-tipo]')?.dataset.tipo;
    if (tipo){ const m = new Set(d.mazoInfinito ?? []); m.has(tipo) ? m.delete(tipo) : m.add(tipo); d.mazoInfinito = [...m]; P.guardar(); return this.pintar(); }
    const set = e.target.closest('[data-set]')?.dataset.set;
    if (set){
      const ok = this.tiposOk();
      const ids = set === 'mazo' ? (d.mazoInfinito ?? []).filter(id => ok.some(t => t.id === id)) : ok.filter(t => SETS_INFINITO.find(s => s.id === set).dominios.includes(t.dominio.id)).map(t => t.id);
      if (!ids.length) return;
      this.sel.set = set; this.sel.tipos = ids; this.paso = 'dif'; return this.pintar();
    }
    const df = e.target.closest('[data-dif]')?.dataset.dif;
    if (df){
      d.dificultad = df; if (this.sel.modo) d.modo = this.sel.modo; P.guardar();
      const run = new Run(this.app);
      if (this.sel.infinito){ run.infinito = true; run.tipos = new Set(this.sel.tipos); }
      if (this.sel.mundo){ run.mundo = this.sel.mundo; run.mm = this.sel.mm; run.mision = this.sel.mm + 1; }
      return this.app.go(new BattleScene(this.app, run));
    }
    if (e.target.closest('[data-p]') || e.target.closest('[data-a="cerrar"]')) return this.click(e);   // partidas guardadas (heredado)
  }
}

/* ---------- Cómo jugar: diapositivas animadas ---------- */
const DIAPOS = [
  {icon:'👽', escena:{kind:'enemigo', id:'nave'}, titulo:'¡Invasión!', txt:'Los alienígenas atacan la base. Tus soldados solo disparan con <b class="text-amber-300">⚡ energía</b>… y la energía sale de resolver matemáticas.', anim:'[animation:flotar_2s_ease-in-out_infinite]'},
  {icon:'🃏', titulo:'Las cartas son propiedades', txt:'Abajo está el problema y tu mano de cartas. Toca una carta; si sirve en varios lugares, toca en la expresión dónde usarla. Algunas se aplican solas (↔️ Pasar al otro lado cambia el signo por ti y ➗ Dividir ambos lados pasa el número a dividir); en otras eliges el resultado correcto.', carta:true},
  {icon:'⚡', titulo:'Cada paso da energía', txt:'Cada paso que te acerca a la solución carga energía y XP. Bonos por ser <b>rápido</b>, hacer <b>combos</b> y ser <b>creativo</b> con el ✍️ Paso libre.', anim:'animate-pulse'},
  {icon:'🪖', escena:{kind:'soldado', id:'fusilero', uid:'fus-ana'}, titulo:'Soldados y potenciadores', txt:'La base recluta soldados. Cada tipo de soldado tiene su propia barra de experiencia (todos los de ese tipo la llenan al derrotar alienígenas). Al terminar cada oleada eliges, uno a uno, un potenciador por cada nivel que subió cada tipo, y luego un táctico por cada nivel que subiste resolviendo; con 3 niveles de potenciadores y el táctico adecuado aparecen las fusiones de cada arma (3 por arma); cada arma dispara distinto y sus potenciadores cambian sus partículas. En 🪖 Pelotón mejoras soldados, armas y blindajes con 🔩 chatarra (se gana incluso perdiendo).', anim:'[animation:flotar_2s_ease-in-out_infinite]'},
  {icon:'🌧️', escena:{kind:'enemigo', id:'coloso'}, titulo:'Oleadas, clima y jefes', txt:'Cada misión tiene 5 oleadas (3 en El Despertar) y un jefe al final. Si no quedan aliens y tus soldados tienen ⚡ energía, pasas a la siguiente oleada aunque te falte el problema. El clima cambia la batalla. Los alienígenas también disparan. Ninguna oleada termina sin resolver su problema.', anim:'animate-bounce'},
  {icon:'🪐', titulo:'Mundos, Comandantes y Soberanos', txt:'Primero El Despertar (2 misiones de 3 oleadas, sin números). Luego 4 mundos, uno por eje (Fundamentos, Potencias y log, Diferencial, Integral); hay que liberar uno para pasar al siguiente. En cada uno vences a 4 <b>Comandantes</b> (5 oleadas cada misión) y luego al <b>Soberano</b>, que usa los 4 ataques.', anim:'animate-bounce'},
  {icon:'📚', titulo:'Los Comandantes se ganan estudiando', txt:'Cada Comandante y Soberano se desbloquea al terminar su tema en la 🗺️ Ruta (además de vencer al anterior). En el menú de misiones verás qué lección te falta.', anim:'animate-pulse'},
  {icon:'🏅', titulo:'Mundos y misiones', txt:'Cada mundo tiene 4 Comandantes y un Soberano: una misión por cada uno. Tu avance es el mapa de mundos: lo que derrotas queda liberado. Si sales de una misión, la empiezas de nuevo.', anim:'[animation:flotar_2s_ease-in-out_infinite]'},
  {icon:'♾️', titulo:'Modo infinito', txt:'Misiones sin fin con las operaciones que tú elijas: un conjunto por defecto o tu mazo personalizado.', anim:'animate-spin [animation-duration:6s]'},
  {icon:'🗺️', titulo:'Todo suma en la Ruta', txt:'El juego se abre al llegar al nivel mínimo de la Ruta. Lo que aprendes en la guía desbloquea problemas, cartas, tipos de soldado, dificultades y Comandantes.', anim:'animate-pulse'},
];
class HelpScene extends Scene {
  enter(){ this.i ??= 0; this.pintar(); }
  exit(){ this.soltar(); }
  soltar(){ cancelAnimationFrame(this.raf); this.vit?.dispose(); this.vit = null; }
  /** Escena 3D animada de la diapositiva (alienígenas, soldados, jefe). */
  animar(s){
    const cv = this.app.root.querySelector('canvas[data-vitrina]'); if (!cv) return;
    try { this.vit = new Vitrina3D(cv, s.escena, true); } catch (err){ console.warn('Escena 3D no disponible:', err); return; }
    const t0 = performance.now(), paso = now => { this.vit?.dibujar(Math.max(0, (now - t0) / 1000)); this.raf = requestAnimationFrame(paso); };
    this.raf = requestAnimationFrame(paso);
  }
  pintar(){
    this.soltar();
    const s = DIAPOS[this.i], dom = DOMINIOS.fund, carta = dom.cartas.get('dist');
    this.app.html(`
    <div class="mx-auto flex h-full max-w-md flex-col px-4 pb-4 pt-4">
      <h2 class="text-xl font-black">${vitrina3D() ? icono3D('💡') : '❓'} Cómo jugar</h2>
      <div data-h="diapo" class="mt-3 flex flex-1 touch-pan-y flex-col items-center justify-center gap-4 rounded-3xl border border-zinc-800 bg-gradient-to-b from-indigo-950/60 to-zinc-950 p-5 text-center">
        ${s.carta ? `<div class="[animation:flotar_2s_ease-in-out_infinite]">${cartaHTML(carta, dom, {attr:''})}</div>`
          : s.escena && vitrina3D() ? `<canvas data-vitrina class="block aspect-[120/70] w-full rounded-2xl bg-gradient-to-b from-[#0b1023] to-[#312e81]"></canvas>`   // escena 3D animada
          : vitrina3D() && nombreIcono3D(s.icon) ? icono3D(s.icon, 'block h-36 w-36') : `<div class="text-7xl ${s.anim}">${s.icon}</div>`}
        <b class="text-2xl">${s.titulo}</b><p class="text-sm text-zinc-300">${s.txt}</p></div>
      <div class="mt-3 flex items-center justify-between gap-2">
        <button data-d="-1" class="${UI.btn}" ${this.i ? '' : 'disabled'}>◂ Anterior</button>
        <div class="flex gap-1">${DIAPOS.map((_, k) => `<span class="h-2 rounded-full transition-all ${k === this.i ? 'w-5 bg-emerald-400 shadow-[0_0_8px_2px_rgba(52,211,153,.6)]' : 'w-2 bg-zinc-700'}"></span>`).join('')}</div>
        ${this.i < DIAPOS.length - 1 ? `<button data-d="1" class="${UI.btnP}">Siguiente ▸</button>` : `<button data-d="jugar" class="${UI.btnP}">▶ Jugar</button>`}</div>
    </div>`).onclick = e => {
      const d = e.target.closest('[data-d]')?.dataset.d; if (!d) return;
      if (d === 'jugar') return this.app.go(new MenuScene(this.app));
      this.i = Math.max(0, Math.min(DIAPOS.length - 1, this.i + +d)); this.pintar();
    };
    this.animar(s);
    // deslizar con el dedo para cambiar de diapositiva
    const el = this.app.root.querySelector('[data-h="diapo"]'); let x0 = null;
    el.onpointerdown = e => { x0 = e.clientX; };
    el.onpointerup = e => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40){ this.i = Math.max(0, Math.min(DIAPOS.length - 1, this.i + (dx < 0 ? 1 : -1))); this.pintar(); } };
  }
}

/* ---------- Configuración ---------- */
class ConfigScene extends Scene {
  enter(){ this.pintar(); }
  pintar(msg = ''){
    const P = this.app.progreso, d = P.data;
    this.app.html(`
    <div class="mx-auto flex h-full max-w-xl flex-col gap-3 overflow-y-auto px-4 pb-6 pt-4">
      <h2 class="text-2xl font-black">⚙️ Configuración</h2>
      ${msg ? `<p class="rounded-xl bg-zinc-900 px-3 py-2 text-sm">${msg}</p>` : ''}
      <div class="${UI.card}"><b>Modo asistido</b>
        <div class="mt-2 grid grid-cols-4 gap-1.5">${NIVELES_AYUDA.map((n, i) => `<button data-ayuda="${i}" class="flex min-h-14 flex-col items-center justify-center rounded-2xl border-2 px-1 text-xs font-semibold touch-manipulation ${(d.asistido ?? 0) === i ? 'border-sky-400 bg-sky-400/15 text-sky-200' : 'border-zinc-700 bg-zinc-900'}"><span class="text-lg">${n.icon}</span>${n.nombre}</button>`).join('')}</div>
        <p class="mt-1.5 text-xs text-zinc-400">${NIVELES_AYUDA[d.asistido ?? 0].desc}${(d.asistido ?? 0) ? ` XP ×${NIVELES_AYUDA[d.asistido].xp}.` : ''}</p></div>
      <div class="${UI.card}"><b>Archivos</b><p class="text-xs text-zinc-400">Exporta todo tu avance (juego, partidas y guía) a un archivo JSON, o impórtalo en otro dispositivo.</p>
        <div class="mt-2 grid grid-cols-2 gap-2"><button data-a="exportar" class="${UI.btn} text-sm">⬇ Exportar</button><label class="${UI.btn} text-sm">⬆ Importar<input type="file" accept="application/json,.json" data-a="importar" class="hidden"></label></div></div>
      <div class="${UI.card}"><b>🧪 Modo desarrollador</b>
        ${d.devDesbloqueado ? `<label class="mt-2 flex items-center gap-3 text-sm"><input type="checkbox" data-a="todo" class="h-6 w-6 accent-amber-400" ${d.todo ? 'checked' : ''}><span>${d.todo ? 'Activado: todo desbloqueado (también el catálogo).' : 'Desactivado: se sigue la Ruta.'}</span></label>`
          : `<p class="text-xs text-zinc-400">Escribe la contraseña para activarlo.</p><div class="mt-2 flex gap-2"><input data-a="clave" type="password" placeholder="Contraseña" class="min-h-11 flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-sm"><button data-a="entrar" class="${UI.btn} text-sm">Activar</button></div>`}</div>
    </div>`).onclick = e => this.click(e);
    const imp = this.app.root.querySelector('[data-a="importar"]'); imp.onchange = () => this.importar(imp.files[0]);
    const clave = this.app.root.querySelector('[data-a="clave"]'); if (clave) clave.onkeydown = e => { if (e.key === 'Enter') this.entrar(clave.value); };
  }
  entrar(v){
    const P = this.app.progreso;
    if (v.trim() !== CLAVE_DEV) return this.pintar('❌ Contraseña incorrecta.');
    P.data.devDesbloqueado = true; P.data.todo = true; P.guardar(); this.pintar('✅ Modo desarrollador activado y guardado.');
  }
  click(e){
    const P = this.app.progreso, d = P.data, a = e.target.closest('[data-a]')?.dataset.a;
    const ay = e.target.closest('[data-ayuda]')?.dataset.ayuda;
    if (ay != null){ d.asistido = +ay; P.guardar(); return this.pintar(); }
    if (a === 'entrar') return this.entrar(this.app.root.querySelector('[data-a="clave"]').value);
    if (a === 'todo'){ d.todo = e.target.checked; P.guardar(); return this.pintar(); }
    if (a === 'exportar'){
      const datos = {}; for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); if (k.startsWith('calcint:')) datos[k] = localStorage.getItem(k); }
      GestorPartidas.descargar({app:'defensa-algebraica', tipo:'avance', version:1, fecha:new Date().toISOString(), datos, modo:'avance', run:{mision:0, oleada:0}}, 'avance-calculo.json');
    }
  }
  async importar(file){
    if (!file) return;
    try {
      const j = JSON.parse(await file.text());
      if (j.tipo !== 'avance' || !j.datos) throw new Error('Ese archivo no es un avance exportado desde Configuración.');
      for (const [k, v] of Object.entries(j.datos)) if (k.startsWith('calcint:')) localStorage.setItem(k, v);
      this.app.progreso.data = new Progreso(new SaveRepository()).data;
      this.pintar('✅ Avance importado. Recarga la página para ver también tu progreso de la guía.');
    } catch (err){ this.pintar(`❌ ${err.message}`); }
  }
}

/* ---------- Más ---------- */
/* ---------- 🧪 Laboratorio (solo con el modo desarrollador) ----------
   Entra a una oleada concreta de cualquier mundo con un nivel de XP promedio. Ese nivel fija el TOPE:
   cada tipo de soldado tiene (nivel − 1) elecciones de potenciador/fusión y el nivel general (nivel − 1)
   de tácticos/superpotenciadores, igual que si los hubieras ganado jugando. */
class LabScene extends Scene {
  enter(){
    this.c ??= {mundo:'abaco', mm:0, oleada:1, nivel:4, pot:{}, fus:[], sup:[], tac:{}, tipo:TIPOS_TROPA[0]};
    this.pintar();
  }
  armaDe(tipo){ return tropaDe(this.app.progreso).equipo[tipo]?.arma; }
  usadosTipo(tipo){ const a = this.armaDe(tipo); return PLANTILLAS_POT.reduce((t, p) => t + (this.c.pot[`${a}:${p.k}`] ?? 0), 0) + this.c.fus.filter(id => FUSIONES_ARMA[id].arma === a).length; }
  usadosTac(){ return Object.values(this.c.tac).reduce((t, n) => t + n, 0) + this.c.sup.length; }
  get tope(){ return Math.max(0, this.c.nivel - 1); }
  pintar(msg = ''){
    const c = this.c, M = MUNDOS_JUEGO.find(m => m.id === c.mundo), tope = this.tope, a = this.armaDe(c.tipo), libresT = tope - this.usadosTipo(c.tipo), libresG = tope - this.usadosTac();
    const chip = (attr, on, txt, off = false) => `<button ${attr} ${off ? 'disabled' : ''} class="rounded-full border px-3 py-1.5 text-xs touch-manipulation disabled:opacity-40 ${on ? 'border-amber-400 bg-amber-400/15 text-amber-200' : 'border-zinc-700 bg-zinc-900'}">${txt}</button>`;
    const mm = (k, n, max, min = 0) => `<span class="flex items-center gap-1"><button data-mas="${k}|-1" class="${UI.btn} !min-h-8 !px-2.5 !py-0" ${n <= min ? 'disabled' : ''}>−</button><b class="w-5 text-center">${n}</b><button data-mas="${k}|1" class="${UI.btn} !min-h-8 !px-2.5 !py-0" ${n >= max ? 'disabled' : ''}>+</button></span>`;
    const fila = (icon, nombre, desc, ctrl) => `<div class="${UI.card} flex items-center gap-2 !p-2"><span class="text-2xl">${icon}</span><span class="min-w-0 flex-1"><b class="text-sm">${nombre}</b><span class="block text-[11px] text-zinc-400">${desc}</span></span>${ctrl}</div>`;
    const tacs = Object.entries(BONUS_DEFS).filter(([, d]) => d.tipo === 'tactico' && !d.fusion), nTacs = Object.values(c.tac).filter(n => n > 0).length;
    this.app.html(`
    <div class="mx-auto flex h-full max-w-xl flex-col gap-3 overflow-y-auto px-4 pb-6 pt-4">
      <div class="flex items-center justify-between">${btnVolver}<span class="text-xs text-amber-300">🧪 Solo en modo desarrollador</span></div>
      <h2 class="text-2xl font-black">🧪 Laboratorio</h2>
      <p class="text-xs text-zinc-400">Entra a una oleada concreta para probar soldados, fusiones y enemigos. El <b>nivel de XP</b> fija el tope: cada tipo de soldado tiene ${tope} elección(es) de potenciador o fusión y tú ${tope} de tácticos o superpotenciadores. No guarda avance en la Ruta.</p>
      ${msg ? `<p class="rounded-xl bg-zinc-900 px-3 py-2 text-sm text-emerald-300">${msg}</p>` : ''}
      <b class="text-sm">1 · Dónde</b>
      <div class="flex flex-wrap gap-1.5">${MUNDOS_JUEGO.map(m => chip(`data-mundo="${m.id}"`, c.mundo === m.id, `${m.icon} ${m.nombre}`)).join('')}</div>
      <div class="flex flex-wrap gap-1.5">${[...M.comandantes, M.soberano].map((C, k) => chip(`data-mm="${k}"`, c.mm === k, `${k < M.comandantes.length ? '🎖️' : '👑'} ${C.name.replace('Comandante ', '')}`)).join('')}</div>
      <div class="flex items-center justify-between ${UI.card} !p-2"><span class="text-sm">🌊 Oleada (5 = jefe)</span>${mm('oleada', c.oleada, OLEADAS, 1)}</div>
      <b class="text-sm">2 · Nivel de XP promedio</b>
      <div class="flex items-center justify-between ${UI.card} !p-2"><span class="text-sm">⭐ Nivel de cada tipo y general</span>${mm('nivel', c.nivel, 12, 1)}</div>
      <b class="text-sm">3 · Potenciadores por tipo de soldado</b>
      <div class="flex flex-wrap gap-1.5">${TIPOS_TROPA.map(t => chip(`data-tipo="${t}"`, c.tipo === t, `${SOLDADOS[t].icon} ${SOLDADOS[t].name} ${this.usadosTipo(t)}/${tope}`)).join('')}</div>
      <p class="text-xs text-zinc-400">Arma equipada: <b>${POTENCIADORES[`${a}:dano`]?.armaIcon ?? ''} ${POTENCIADORES[`${a}:dano`]?.armaNombre ?? a}</b> (se cambia en 🪖 Pelotón) · te quedan <b class="${libresT ? 'text-emerald-300' : 'text-rose-300'}">${libresT}</b></p>
      <div class="grid gap-1.5">${PLANTILLAS_POT.map(p => { const id = `${a}:${p.k}`, n = c.pot[id] ?? 0; return fila(p.icon, p.nombre, p.desc, mm('pot:' + id, n, Math.min(MAX_POT, n + libresT))); }).join('')}
        ${Object.values(FUSIONES_ARMA).filter(f => f.arma === a).map(f => { const on = c.fus.includes(f.id); return fila(f.icon, `⚗️ ${f.nombre}`, `${f.desc} (con ${BONUS_DEFS[f.tactico].icon} ${BONUS_DEFS[f.tactico].name})`, chip(`data-fus="${f.id}"`, on, on ? '✓ Activa' : 'Activar', !on && libresT <= 0)); }).join('')}</div>
      <b class="text-sm">4 · Tácticos y superpotenciadores</b><p class="-mt-2 text-xs text-zinc-400">Máximo ${ESPACIOS.tactico} tácticos distintos · te quedan <b class="${libresG ? 'text-emerald-300' : 'text-rose-300'}">${libresG}</b></p>
      <div class="grid gap-1.5">${tacs.map(([id, d]) => { const n = c.tac[id] ?? 0; return fila(d.icon, d.name, d.desc, mm('tac:' + id, n, n ? Math.min(MAX_NIVEL, n + libresG) : (nTacs < ESPACIOS.tactico && libresG > 0 ? 1 : 0))); }).join('')}
        ${Object.entries(SUPERPOTENCIADORES).map(([id, x]) => { const on = c.sup.includes(id); return fila(x.icon, `🌟 ${x.nombre}`, x.desc, chip(`data-sup="${id}"`, on, on ? '✓ Activo' : 'Activar', !on && libresG <= 0)); }).join('')}</div>
      <button data-a="probar" class="${UI.btnP} !min-h-14 text-lg">▶ Probar en la oleada ${c.oleada}</button>
    </div>`).onclick = e => this.click(e);
  }
  click(e){
    const c = this.c;
    if (e.target.closest('[data-a="volver"]')) return this.app.go(new MenuScene(this.app));
    const m = e.target.closest('[data-mundo]')?.dataset.mundo; if (m){ c.mundo = m; return this.pintar(); }
    const k = e.target.closest('[data-mm]')?.dataset.mm; if (k != null){ c.mm = +k; return this.pintar(); }
    const t = e.target.closest('[data-tipo]')?.dataset.tipo; if (t){ c.tipo = t; return this.pintar(); }
    const f = e.target.closest('[data-fus]')?.dataset.fus; if (f){ c.fus = c.fus.includes(f) ? c.fus.filter(x => x !== f) : [...c.fus, f]; return this.pintar(); }
    const sp = e.target.closest('[data-sup]')?.dataset.sup; if (sp){ c.sup = c.sup.includes(sp) ? c.sup.filter(x => x !== sp) : [...c.sup, sp]; return this.pintar(); }
    const ms = e.target.closest('[data-mas]')?.dataset.mas;
    if (ms){ const i = ms.lastIndexOf('|'), clave = ms.slice(0, i), d = +ms.slice(i + 1);
      if (clave === 'oleada') c.oleada = Math.max(1, Math.min(OLEADAS, c.oleada + d));
      else if (clave === 'nivel'){ c.nivel = Math.max(1, Math.min(12, c.nivel + d)); this.recortar(); }
      else if (clave.startsWith('pot:')){ const id = clave.slice(4); c.pot[id] = Math.max(0, (c.pot[id] ?? 0) + d); }
      else if (clave.startsWith('tac:')){ const id = clave.slice(4); c.tac[id] = Math.max(0, (c.tac[id] ?? 0) + d); }
      return this.pintar(); }
    if (e.target.closest('[data-a="probar"]')) return this.probar();
  }
  /** Al bajar el nivel, se quitan elecciones hasta respetar el tope. */
  recortar(){
    const c = this.c, tope = this.tope;
    for (const tipo of TIPOS_TROPA){ const a = this.armaDe(tipo);
      while (this.usadosTipo(tipo) > tope){ const f = c.fus.findLast(id => FUSIONES_ARMA[id].arma === a); if (f){ c.fus = c.fus.filter(x => x !== f); continue; }
        const p = PLANTILLAS_POT.map(p => `${a}:${p.k}`).findLast(id => c.pot[id] > 0); if (!p) break; c.pot[p]--; } }
    while (this.usadosTac() > tope){ if (c.sup.length){ c.sup.pop(); continue; } const id = Object.keys(c.tac).findLast(id => c.tac[id] > 0); if (!id) break; c.tac[id]--; }
  }
  probar(){
    const c = this.c, run = new Run(this.app);
    run.mundo = c.mundo; run.mm = c.mm; run.mision = c.mm + 1; run.oleada = c.oleada; run.lab = true;
    run.nivel = c.nivel; run.nivelTipo = Object.fromEntries(TIPOS_TROPA.map(t => [t, c.nivel]));
    run.potenciadores = Object.fromEntries(Object.entries(c.pot).filter(([, n]) => n > 0)); run.fusionesArma = [...c.fus]; run.supers = [...c.sup];
    for (const [id, n] of Object.entries(c.tac)) if (n > 0){ run.loadout.aplicar({accion:'nuevo', id}); const b = run.loadout.tiene(id); for (let k = 1; k < n; k++) b.subir(); }
    const b = run.base, max = run.vidaBase + run.loadout.efecto('vida', 0); b.vidaMax = max; b.vida = max;
    this.app.progreso.data.modo = MUNDOS_JUEGO.find(m => m.id === c.mundo).dominio;
    this.app.go(new BattleScene(this.app, run));
  }
}

/* ---------- Juego bloqueado hasta el nivel mínimo de la Ruta ---------- */
class BloqueoScene extends Scene {
  enter(){
    const R = this.app.ruta, H = R.hitos(), min = R.nivelMinimo, faltan = H.slice(1, min + 1).filter(h => !R.cumplido(h));
    this.app.html(`
    <div class="mx-auto flex h-full max-w-md flex-col items-center justify-center gap-4 overflow-y-auto px-5 py-6 text-center">
      <div class="text-6xl">🔒</div>
      <h2 class="text-2xl font-black">El juego se abre en el nivel ${min + 1} de la Ruta</h2>
      <p class="text-sm text-zinc-400">Primero aprende lo básico: al completar estos pasos se desbloquean el primer tipo de problema, los fusileros y las primeras armas.</p>
      <ol class="w-full space-y-1.5 text-left text-sm">${H.slice(1, min + 1).map(h => `<li class="flex items-center gap-2 rounded-xl border px-3 py-2 ${R.cumplido(h) ? 'border-emerald-700 bg-emerald-950/40 text-emerald-200' : 'border-zinc-700 bg-zinc-900'}">${R.cumplido(h) ? '✅' : '⬜'} <span class="flex-1">${h.titulo}</span></li>`).join('')}</ol>
      <a href="${faltan[0]?.href ?? '#/aprender'}" class="${UI.btnP} w-full">📚 ${faltan.length ? 'Seguir aprendiendo' : 'Ir a Aprender'}</a>
      <p class="text-xs text-zinc-500">(Con el modo desarrollador de ⚙️ Configuración todo queda abierto.)</p>
    </div>`);
  }
}
