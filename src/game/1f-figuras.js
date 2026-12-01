/* =====================================================================
   DEFENSA ALGEBRAICA · 1f) Dominio de Figuras (mundo «El Despertar»)
   Juego de REGLAS DE CAMBIO (como los juegos de reescritura / patrón
   objetivo): hay una fila de figuras y una META. Cada carta es una regla
   que cambia una parte de la fila; se aplican hasta llegar a la meta.
   Es lo mismo que hacer álgebra con propiedades, pero sin números:
     🧲 Juntar iguales   🔺🔺 → 🔷 · 🔷🔷 → ⭐      (como x + x = 2x)
     ✂️ Separar          🔷 → 🔺🔺 · ⭐ → 🔷🔷      (lo contrario)
     🔄 Intercambiar     🔺🔵 → 🔵🔺               (el orden no importa: conmutativa)
     🎨 Pintar           🔴 → 🟡 → 🔵 → 🔴         (cambiar por algo equivalente)
     ☯️ Anular opuestos  ⚪⚫ → (nada)              (x − x = 0)
   ===================================================================== */
const FIGURAS = {tri:'🔺', rom:'🔷', est:'⭐', roj:'🔴', ama:'🟡', azu:'🔵', ver:'🟩', bla:'⚪', neg:'⚫'};
const CRECE = {tri:'rom', rom:'est'}, PARTE = {rom:'tri', est:'rom'};          // 🔺🔺 → 🔷 → … y al revés
const PINTA = {roj:'ama', ama:'azu', azu:'roj'};                             // ciclo de colores
const opuestos = (a, b) => (a === 'bla' && b === 'neg') || (a === 'neg' && b === 'bla');
/** Estado: {fila:[ids], meta:[ids]}. */
const filaFig = (fila, meta) => ({k:'fig', fila, meta});
const keyFig = r => r.fila.join(',') + '→' + r.meta.join(',');
const conFila = (r, fila) => filaFig(fila, r.meta);
const resueltoFig = r => r.fila.join(',') === r.meta.join(',');
const texFig = r => `${r.fila.map(f => FIGURAS[f]).join(' ')} → ${r.meta.map(f => FIGURAS[f]).join(' ')}`;   // (para el registro del proceso)
/** Dibujo en HTML: la fila (cada figura tocable/arrastrable con data-t) y debajo la meta. */
function htmlFig(r, marcas){
  const fila = r.fila.map((f, i) => { const id = marcas?.get(`${i}`), [k, sel] = String(id ?? '').split(',');
    return `<span ${id != null ? `data-t="${k}" ${sel ? 'data-sel' : ''}` : ''} class="inline-flex h-12 w-12 items-center justify-center rounded-xl text-[2rem] leading-none">${FIGURAS[f]}</span>`; }).join('');
  const meta = r.meta.map(f => `<span class="inline-flex h-7 w-7 items-center justify-center text-xl leading-none">${FIGURAS[f]}</span>`).join('');
  return `<span class="flex w-full flex-col items-center gap-1 py-1"><span class="flex flex-wrap items-center justify-center gap-1">${fila || '<span class="text-sm text-zinc-500">(vacío)</span>'}</span>
    <span class="flex items-center gap-1 rounded-full bg-zinc-800/80 px-2 py-0.5"><b class="mr-1 text-[10px] uppercase tracking-wide text-amber-300">🎯 Meta</b>${meta}</span></span>`;
}

class CartaFig extends Card { constructor(info){ super({modes:['expr'], ...info}); } marcas(root, path){ return [path]; } }
/** 🧲 Juntar iguales: dos figuras iguales, una al lado de la otra, se vuelven la figura más grande (se arrastra una sobre la otra). */
class JuntarFig extends CartaFig {
  constructor(){ super({id:'g-seme', name:'Juntar iguales', icon:'🧲', desc:'Dos figuras iguales juntas se vuelven una más grande', formulaHTML:'🔺🔺 → 🔷<br>🔷🔷 → ⭐', pista:'Hay dos figuras iguales una al lado de la otra: júntalas.',
    rechazo:'❌ Solo se juntan <b>dos figuras iguales que estén una al lado de la otra</b> (🔺🔺 → 🔷, 🔷🔷 → ⭐).'}); }
  targets(root){ const f = root.fila; return f.flatMap((x, i) => CRECE[x] && f[i + 1] === x ? [[i]] : []); }
  marcas(root, [i]){ return [[i], [i + 1]]; }
  apply(root, [i]){ const f = root.fila; return conFila(root, [...f.slice(0, i), CRECE[f[i]], ...f.slice(i + 2)]); }
  terminosPar(root){ return root.fila.map((_, i) => [i]); }
  juntarPar(root, [a], [b]){ const f = root.fila; if (Math.abs(a - b) !== 1 || f[a] !== f[b] || !CRECE[f[a]]) return null; return {raiz:this.apply(root, [Math.min(a, b)])}; }
}
/** ✂️ Separar: lo contrario de juntar. */
class SepararFig extends CartaFig {
  constructor(){ super({id:'g-separar', name:'Separar', icon:'✂️', desc:'Una figura grande se parte en dos más pequeñas iguales', formulaHTML:'🔷 → 🔺🔺<br>⭐ → 🔷🔷', pista:'La meta tiene figuras más pequeñas: separa la grande.'}); }
  targets(root){ return root.fila.flatMap((x, i) => PARTE[x] ? [[i]] : []); }
  apply(root, [i]){ const f = root.fila; return conFila(root, [...f.slice(0, i), PARTE[f[i]], PARTE[f[i]], ...f.slice(i + 1)]); }
}
/** 🔄 Intercambiar: dos figuras vecinas cambian de lugar (el orden no cambia lo que hay). */
class CambiarFig extends CartaFig {
  constructor(){ super({id:'g-cambiar', name:'Intercambiar', icon:'🔄', desc:'Dos figuras vecinas cambian de lugar', formulaHTML:'🔺🔵 → 🔵🔺', pista:'Está todo lo de la meta, pero en otro orden: intercambia vecinas.'}); }
  targets(root){ const f = root.fila; return f.slice(0, -1).flatMap((x, i) => x !== f[i + 1] ? [[i]] : []); }
  marcas(root, [i]){ return [[i], [i + 1]]; }
  apply(root, [i]){ const f = [...root.fila]; [f[i], f[i + 1]] = [f[i + 1], f[i]]; return conFila(root, f); }
}
/** 🎨 Pintar: un círculo cambia al siguiente color 🔴 → 🟡 → 🔵 → 🔴. */
class PintarFig extends CartaFig {
  constructor(){ super({id:'g-pintar', name:'Pintar', icon:'🎨', desc:'Un círculo pasa al siguiente color', formulaHTML:'🔴 → 🟡 → 🔵 → 🔴', pista:'Un círculo no es del color de la meta: píntalo.'}); }
  targets(root){ return root.fila.flatMap((x, i) => PINTA[x] ? [[i]] : []); }
  apply(root, [i]){ const f = [...root.fila]; f[i] = PINTA[f[i]]; return conFila(root, f); }
}
/** ☯️ Anular opuestos: ⚪ y ⚫ juntos desaparecen. */
class AnularFig extends CartaFig {
  constructor(){ super({id:'g-anular', name:'Anular opuestos', icon:'☯️', desc:'Un ⚪ y un ⚫ juntos se anulan y desaparecen', formulaHTML:'⚪⚫ → (nada)', pista:'Hay un ⚪ junto a un ⚫: se anulan.'}); }
  targets(root){ const f = root.fila; return f.slice(0, -1).flatMap((x, i) => opuestos(x, f[i + 1]) ? [[i]] : []); }
  marcas(root, [i]){ return [[i], [i + 1]]; }
  apply(root, [i]){ const f = root.fila; return conFila(root, [...f.slice(0, i), ...f.slice(i + 2)]); }
}
const cartasFiguras = () => new CardRegistry().register(new JuntarFig()).register(new SepararFig()).register(new CambiarFig()).register(new PintarFig()).register(new AnularFig());

/* ---------- Problemas: se parte de la meta y se «deshace» con reglas al revés ---------- */
const BASICAS = ['tri', 'rom', 'roj', 'ama', 'azu', 'ver'];
/** Pasos al revés (desde la meta hacia el inicio). */
const DESHACER = {
  juntar:(f, r) => { const i = f.findIndex(x => PARTE[x]); if (i < 0) return null; const k = r.pick(f.flatMap((x, j) => PARTE[x] ? [j] : [])); return [...f.slice(0, k), PARTE[f[k]], PARTE[f[k]], ...f.slice(k + 1)]; },
  separar:(f, r) => { const ks = f.flatMap((x, j) => CRECE[x] && f[j + 1] === x ? [j] : []); if (!ks.length) return null; const k = r.pick(ks); return [...f.slice(0, k), CRECE[f[k]], ...f.slice(k + 2)]; },
  cambiar:(f, r) => { const ks = f.slice(0, -1).flatMap((x, j) => x !== f[j + 1] ? [j] : []); if (!ks.length) return null; const k = r.pick(ks), g = [...f]; [g[k], g[k + 1]] = [g[k + 1], g[k]]; return g; },
  pintar:(f, r) => { const ks = f.flatMap((x, j) => PINTA[x] ? [j] : []); if (!ks.length) return null; const k = r.pick(ks), g = [...f]; g[k] = PINTA[PINTA[g[k]]]; return g; },   // dos pasos atrás = uno adelante
  anular:(f, r) => { const k = r.int(0, f.length), par = r.next() < 0.5 ? ['bla', 'neg'] : ['neg', 'bla']; return [...f.slice(0, k), ...par, ...f.slice(k)]; },
};
function problemaFig(r, n, ops, pasos){
  for (let intento = 0; intento < 30; intento++){
    const meta = Array.from({length:n}, () => r.pick(BASICAS)); let f = [...meta];
    for (let p = 0; p < pasos; p++){ const g = DESHACER[r.pick(ops)](f, r); if (g) f = g; }
    if (f.join() !== meta.join() && f.length <= 6) return filaFig(f, meta);
  }
  return filaFig(['tri', 'tri'], ['rom']);
}
const tiposFiguras = [
  new ProblemType({id:'g1', name:'Juntar iguales', mode:'expr', needs:[], tier:1, make: r => problemaFig(r, r.int(2, 3), ['juntar'], 1)}),
  new ProblemType({id:'g2', name:'Ordenar', mode:'expr', needs:[], tier:1, make: r => problemaFig(r, 3, ['cambiar'], r.int(1, 2))}),
  new ProblemType({id:'g3', name:'Juntar y ordenar', mode:'expr', needs:[], tier:2, make: r => problemaFig(r, 3, ['juntar', 'cambiar', 'separar'], 2)}),
  new ProblemType({id:'g4', name:'Colores y opuestos', mode:'expr', needs:[], tier:2, make: r => problemaFig(r, 3, ['pintar', 'anular'], 2)}),
  new ProblemType({id:'g5', name:'Todas las reglas', mode:'expr', needs:[], tier:3, make: r => problemaFig(r, 3, ['juntar', 'separar', 'cambiar', 'pintar', 'anular'], 3)}),
];
const cartasFig = cartasFiguras();
DOMINIOS.desp = new Dominio({id:'desp', nombre:'Figuras', icon:'🔷', cartas:cartasFig, key:keyFig, tex:texFig, htmlExpr:htmlFig, resuelto:resueltoFig, normalizar:b => b, sinLibre:true,
  mano(){ return this.cartas.all(); }, piezas:() => [], ayudaLibre:() => '', libre:() => ({error:'En El Despertar no hay paso libre: usa las cartas.'}),
  consigna:() => 'Llega a la meta con las reglas', distractores:() => [], prellenar:() => [], vista:() => '', tipos:tiposFiguras});
