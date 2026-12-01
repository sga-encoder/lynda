/* =====================================================================
   DEFENSA ALGEBRAICA · 4c) Tutorial de El Despertar (misión 1)
   1) Recorrido por la interfaz con el juego en pausa: qué es cada cosa.
   2) Oleada de prueba guiada: la mano señala qué tocar en cada momento
      (área → carta → figura, o arrastrar una figura sobre otra igual),
      leyendo el estado real de la batalla (se adapta si te equivocas).
   Después sigues solo. Al liberar El Despertar, el menú lleva a Aprender.
   ===================================================================== */
class TutorialJuego {
  /** ¿Toca el tutorial? Solo en la misión 1 de El Despertar, hasta que se complete una vez. */
  static toca(S){ return S.run.mundo === 'despertar' && (S.run.mm ?? 0) === 0 && !S.app.progreso.data.tutorialDespertar; }
  constructor(S){
    this.S = S; this.i = 0; this.fase = 'tour';
    this.alClic = e => { if (e.target.closest('[data-guia-sig]')){ e.stopPropagation(); this.siguiente(); } };
    document.addEventListener('click', this.alClic, true);
    S.pausado = true;
    this.timer = setInterval(() => this.paso(), 180);
  }
  get pasosTour(){
    const S = this.S, padre = n => S.$(n)?.parentElement;
    return [
      [() => S.$('cv'), `📜 <b>${LORE[1].titulo}</b>: ${LORE[1].txt}`],
      [() => S.$('cv'), `👽 <b>${LORE[2].titulo}</b>: ${LORE[2].txt} <b>Tú</b> estás al mando: tus cálculos son la energía de tu equipo.`],
      [() => S.$('cv'), '👋 <b>¡Bienvenido!</b> Tu base 🏠 está en el centro y los alienígenas llegan desde todas las direcciones. Tus unidades salen a detenerlos… pero solo disparan si tienen <b>⚡ energía</b>. Arrastra el mapa (o usa los botones de abajo) para mirar alrededor.'],
      [() => padre('vida'), '❤️ La <b>vida de tu base</b>. Si llega a cero, pierdes la misión.'],
      [() => padre('energia'), '⚡ La <b>energía</b>: la ganas resolviendo el problema de abajo. Sin energía, tus soldados no disparan.'],
      [() => padre('ola'), '🌊 Cuánto falta de la <b>oleada</b>. Esta misión tiene 3; en la última llega el Comandante.'],
      [() => S.$('tipos'), '🪖 Tus <b>unidades</b> (terrestres, pilotos, ingenieros, médicos y bombarderos) y su nivel, y 🧠 tus <b>tácticos</b>. Cuando suben de nivel, al final de la oleada eliges mejoras.'],
      [() => S.$('expr'), '🧩 El <b>problema</b>: una fila de figuras y abajo la <b>🎯 meta</b>. Cada carta es una <b>regla</b> que cambia la fila. Aplícalas hasta que la fila quede igual a la meta.'],
      [() => S.$('mano'), '🃏 Tus <b>cartas</b> (reglas). Primero tocas el área (🔷 Figuras) y luego la carta. 🧲 Juntar iguales sirve en todas las áreas.'],
      [() => S.$('tabsj'), 'Abajo: <b>🃏 Propiedades</b> (tus cartas; tócala otra vez para volver atrás), <b>📚 Mazo</b> (cartas compuestas que armas fuera de la partida) y <b>🪄 Paso libre</b> (escribir tú el paso; aquí no se usa).'],
      [() => S.app.root.querySelector('[data-a="pausa"]'), '⏸ <b>Pausa</b>: ves tu pelotón, potenciadores y tácticos. El botón ×1 cambia la velocidad del juego.'],
      [() => S.$('expr'), '🎮 ¡Vamos con una <b>oleada de prueba</b>! Te voy señalando qué tocar. Resuelve rápido para dar energía.', '¡Jugar! ▸'],
    ];
  }
  siguiente(){
    if (this.fase === 'tour'){ this.i++; if (this.i >= this.pasosTour.length){ this.fase = 'guia'; this.S.pausado = false; this.S.ultimo = performance.now(); } return this.paso(); }
    if (this.fase === 'fin') this.detener(true);
  }
  paso(){
    const S = this.S; if (S.terminado) return this.detener();
    if (this.fase === 'tour'){ const [el, txt, boton] = this.pasosTour[this.i]; return Guia.foco(el(), txt, {boton:boton ?? 'Siguiente ▸', mano:false}); }
    if (this.fase === 'fin') return Guia.foco(S.$('expr'), '🎉 <b>¡Ya sabes jugar!</b> Sigue tú solo hasta vencer al Comandante. Si te atascas, usa el modo asistido en ⚙️.', {boton:'¡Entendido!', mano:false});
    if (S.run.oleada > 1 && !S.capaAbierta){ this.fase = 'fin'; return; }
    const g = this.gesto(); if (!g) return Guia.foco(null);
    Guia.foco(g.el, g.txt, {arrastrar:!!g.arrastrar});
  }
  /** Qué hay que tocar ahora, leyendo la batalla real. */
  gesto(){
    const S = this.S, capa = S.capaAbierta ? S.$('capa') : null, q = s => S.app.root.querySelector(s);
    if (capa){
      if (capa.querySelector('[data-a="sig"]')) return {el:capa.querySelector('[data-a="sig"]'), txt:'🆕 Algo nuevo: míralo y toca <b>Siguiente</b>.'};
      const ok = capa.querySelector('[data-a="ok"]');
      if (ok && ok.disabled) return {el:capa.querySelector('[data-op]'), txt:'⬆️ Tus soldados subieron de nivel: <b>elige una mejora</b> (mira cómo cambian sus números arriba).'};
      if (ok) return {el:ok, txt:'Toca <b>Continuar</b> para seguir.'};
      return null;
    }
    if (S.resuelto) return {el:S.$('expr'), txt:'✅ ¡Resuelto! Ganaste ⚡ energía. Espera el siguiente problema…'};
    if (S.quiz){ const k = S.quiz.cortas ? S.quiz.opciones.findIndex(o => o.ok) : S.quiz.opciones.indexOf(S.quiz.correcto); return {el:q(`[data-opcion="${k}"]`), txt:'Elige el resultado correcto.'}; }
    const m = S.dom.mejorJugada(S.raiz); if (!m) return null;
    if (S.seme){                                                       // 🧲 arrastrar una figura sobre otra igual
      const ob = S.objetivos; let par = null;
      for (let a = 0; a < ob.length && !par; a++) for (let b = 0; b < ob.length && !par; b++) if (a !== b && S.seme.c.juntarPar(S.raiz, ob[a], ob[b])) par = [a, b];
      if (par){ const [a, b] = S.seme.sel != null && par.includes(S.seme.sel) ? [S.seme.sel, par.find(x => x !== S.seme.sel)] : par;
        return S.seme.sel === a ? {el:q(`[data-h="expr"] [data-t="${b}"]`), txt:'Ahora toca la <b>otra figura igual</b> (o arrastra la primera encima).'}
          : {el:q(`[data-h="expr"] [data-t="${a}"]`), arrastrar:true, txt:'🧲 <b>Arrastra</b> esta figura encima de la otra <b>igual</b> que está a su lado, o tócalas una y luego la otra.'}; }
    }
    if (S.carta === m.carta) return {el:q(`[data-h="expr"] [data-t="${m.i}"]`), txt:`Toca aquí para usar <b>${m.carta.icon} ${m.carta.name}</b>.`};
    const id = UNIVERSALES['u-seme'].ids[S.dom.id] === m.carta.id ? 'u-seme' : m.carta.id;
    const carta = q(`[data-h="mano"] [data-carta="${id}"]`);
    if (carta) return {el:carta, txt:`Toca <b>${m.carta.icon} ${m.carta.name}</b>: ${m.carta.pista ?? m.carta.desc}`};
    const area = q(`[data-h="mano"] [data-cat="${S.dom.id}"]`);
    if (area) return {el:area, txt:'Toca el área <b>🔷 Figuras</b> para ver sus cartas.'};
    return {el:q('[data-tabj="props"]'), txt:'Toca <b>🃏 Propiedades</b> para volver al inicio de tus cartas.'};
  }
  detener(completo = false){
    clearInterval(this.timer); document.removeEventListener('click', this.alClic, true); Guia.ocultar();
    if (completo){ const P = this.S.app.progreso; P.data.tutorialDespertar = true; P.guardar(); }
    if (this.S.tutorial === this) this.S.tutorial = null;
  }
}
