/* =====================================================================
   DEFENSA ALGEBRAICA · 1f) Dominio de Figuras (mundo «El Despertar»)
   Álgebra sin números: una balanza de figuras de colores.
     🔺 🟦 🔺 = 🔺 🟦 🟦 🟦      →      🔺 = 🟦 🟦
   Tres cartas con las mismas ideas del álgebra:
     🧲 Agrupar iguales (términos semejantes: misma forma Y mismo color)
     ⚖️ Quitar de ambos lados (lo que se hace en un lado, en el otro)
     ✂️ Repartir en partes iguales (dividir ambos lados)
   Meta: dejar UNA figura sola en un lado (y que no aparezca en el otro).
   ===================================================================== */
/** Figuras: misma forma con distinto color NO son iguales (como 3x y 3x²). */
const FIGURAS = {
  tri:'🔺', cir:'🔵', cua:'🟩', est:'⭐', rom:'🔶', cor:'💜', cir2:'🔴', cua2:'🟦', rom2:'🔷', cua3:'🟨',
};
const NOMBRE_FIG = {tri:'triángulo rojo', cir:'círculo azul', cua:'cuadrado verde', est:'estrella', rom:'rombo naranja', cor:'corazón morado', cir2:'círculo rojo', cua2:'cuadrado azul', rom2:'rombo azul', cua3:'cuadrado amarillo'};
/** Balanza: {l:[{f, n}], r:[{f, n}]} (cada grupo son n figuras iguales juntas). */
const balanza = (l, r) => ({k:'bal', l, r});
const ladoDe = (b, s) => s === 0 ? b.l : b.r;
const conLado = (b, s, g) => s === 0 ? balanza(g, b.r) : balanza(b.l, g);
const totalFig = (g, f) => g.filter(x => x.f === f).reduce((t, x) => t + x.n, 0);
const keyFig = b => [b.l, b.r].map(g => g.map(x => `${x.f}${x.n}`).join(',')).join('=');
function texFig(b, marcas){
  const lado = s => ladoDe(b, s).map((x, i) => { const t = `\\text{${FIGURAS[x.f].repeat(x.n)}}`, id = marcas?.get(`${s}.${i}`); return id == null ? t : `\\htmlData{t=${id}}{${t}}`; }).join('\\;\\;');
  return `${lado(0)}\\;\\;=\\;\\;${lado(1)}`;
}
const repetidas = g => new Set(g.map(x => x.f)).size < g.length;
/** Resuelto: una figura sola en un lado, que no está en el otro, y nada sin agrupar. */
/** Dibujo en HTML (sin KaTeX): cada grupo es un recuadro tocable/arrastrable con data-t. */
function htmlFig(b, marcas){
  const lado = s => ladoDe(b, s).map((x, i) => { const id = marcas?.get(`${s}.${i}`), [k, sel] = String(id ?? '').split(',');
    return `<span ${id != null ? `data-t="${k}" ${sel ? 'data-sel' : ''}` : ''} class="inline-flex items-center rounded-xl px-1.5 py-0.5 text-[1.7rem] leading-none tracking-[-.08em]">${FIGURAS[x.f].repeat(x.n)}</span>`; }).join('<span class="w-2"></span>');
  return `<span class="inline-flex flex-wrap items-center justify-center gap-1 py-1">${lado(0)}<b class="mx-3 text-3xl text-zinc-300">=</b>${lado(1)}</span>`;
}
const resueltoFig = b => !repetidas(b.l) && !repetidas(b.r) && [0, 1].some(s => { const g = ladoDe(b, s); return g.length === 1 && g[0].n === 1 && !totalFig(ladoDe(b, 1 - s), g[0].f); });

class CartaFig extends Card { constructor(info){ super({modes:['eq'], ...info}); } marcas(root, path){ return [path]; } }
/** 🧲 Agrupar iguales: se arrastra una figura sobre otra igual (o se tocan las dos). */
class AgruparFig extends CartaFig {
  constructor(){ super({id:'g-seme', name:'Agrupar iguales', icon:'🧲', desc:'Junta figuras iguales (misma forma y mismo color)', formulaHTML:'🔺 🔺 → 🔺🔺', pista:'Hay dos grupos de la misma figura en un lado: júntalos.',
    rechazo:'❌ No son iguales: solo se agrupan figuras con la <b>misma forma y el mismo color</b>.'}); }
  targets(root){ return [0, 1].flatMap(s => { const g = ladoDe(root, s), vistos = new Set(); return g.flatMap((x, i) => { if (vistos.has(x.f) || g.filter(y => y.f === x.f).length < 2) return []; vistos.add(x.f); return [[s, i]]; }); }); }
  marcas(root, [s, i]){ const g = ladoDe(root, s); return g.flatMap((x, j) => x.f === g[i].f ? [[s, j]] : []); }
  apply(root, [s, i]){ const g = ladoDe(root, s), f = g[i].f, out = []; let puesto = false;
    for (const x of g){ if (x.f !== f){ out.push(x); continue; } if (puesto) continue; puesto = true; out.push({f, n:totalFig(g, f)}); }
    return conLado(root, s, out); }
  terminosPar(root){ return [0, 1].flatMap(s => ladoDe(root, s).map((_, i) => [s, i])); }
  juntarPar(root, [sa, ia], [sb, ib]){
    if (sa !== sb || ia === ib) return null; const g = ladoDe(root, sa); if (g[ia].f !== g[ib].f) return null;
    const out = g.flatMap((x, i) => i === ia ? [] : i === ib ? [{f:x.f, n:x.n + g[ia].n}] : [x]);
    return {raiz:conLado(root, sa, out)};
  }
}
/** ⚖️ Quitar de ambos lados: la misma figura sale de los dos platillos (la balanza sigue equilibrada). */
class QuitarFig extends CartaFig {
  constructor(){ super({id:'g-quitar', name:'Quitar de ambos lados', icon:'⚖️', desc:'Saca la misma figura de los dos lados: la balanza sigue igual', formulaHTML:'🔺🟦 = 🟦🟦🟦<br>→ 🔺 = 🟦🟦', pista:'Una figura está en los dos lados: quítala de ambos.'}); }
  targets(root){ return [0, 1].flatMap(s => ladoDe(root, s).flatMap((x, i) => { const otro = ladoDe(root, 1 - s), k = Math.min(totalFig(ladoDe(root, s), x.f), totalFig(otro, x.f));
    const quedan = (g, f) => g.reduce((t, y) => t + (y.f === f ? 0 : y.n), 0) + Math.max(0, totalFig(g, f) - k);
    return k && quedan(ladoDe(root, s), x.f) > 0 && quedan(otro, x.f) > 0 ? [[s, i]] : []; })); }   // nunca deja un platillo vacío
  apply(root, [s, i]){
    const f = ladoDe(root, s)[i].f, k = Math.min(totalFig(root.l, f), totalFig(root.r, f));
    const quitar = g => { let falta = k; return g.map(x => { if (x.f !== f || !falta) return x; const q = Math.min(falta, x.n); falta -= q; return {f, n:x.n - q}; }).filter(x => x.n > 0); };
    return balanza(quitar(root.l), quitar(root.r));
  }
}
/** ✂️ Repartir: si un lado es un solo grupo de n figuras iguales, ambos lados se reparten en n partes. */
class RepartirFig extends CartaFig {
  constructor(){ super({id:'g-repartir', name:'Repartir en partes iguales', icon:'✂️', desc:'Si hay varias figuras iguales solas en un lado, reparte los dos lados en ese número de partes', formulaHTML:'🔺🔺 = 🟦🟦🟦🟦<br>→ 🔺 = 🟦🟦', pista:'Un lado tiene solo figuras iguales: reparte los dos lados en partes iguales.'}); }
  targets(root){ return [0, 1].filter(s => { const g = ladoDe(root, s), n = g[0]?.n; return g.length === 1 && n > 1 && ladoDe(root, 1 - s).every(x => x.n % n === 0); }).map(s => [s, 0]); }
  marcas(root, [s]){ return [0, 1].flatMap(t => ladoDe(root, t).map((_, j) => [t, j])); }
  apply(root, [s]){ const n = ladoDe(root, s)[0].n, rep = g => g.map(x => ({f:x.f, n:x.n / n})); return balanza(rep(root.l), rep(root.r)); }
}
const cartasFiguras = () => new CardRegistry().register(new AgruparFig()).register(new QuitarFig()).register(new RepartirFig());

/* ---------- Problemas: se arman desde la solución (🔺 = k figuras) ---------- */
const sacarFig = (r, n) => r.shuffle(Object.keys(FIGURAS)).slice(0, n);
/** Reparte n figuras f en 1 o 2 grupos (para que haya que agruparlas). */
const gruposFig = (r, f, n, partir) => n >= 2 && partir ? (k => [{f, n:k}, {f, n:n - k}])(r.int(1, n - 1)) : [{f, n}];
const tiposFiguras = [
  new ProblemType({id:'g1', name:'Quitar de ambos lados', mode:'expr', needs:[], tier:1,
    make: r => { const [A, B, C] = sacarFig(r, 3), c = r.int(1, 2), k = r.int(1, 2), otra = r.next() < 0.5;
      return balanza(r.shuffle([{f:A, n:1}, {f:B, n:c}]), r.shuffle([{f:B, n:c + k}, ...(otra ? [{f:C, n:1}] : [])])); }}),
  new ProblemType({id:'g2', name:'Agrupar y quitar', mode:'expr', needs:[], tier:1,
    make: r => { const [A, B] = sacarFig(r, 2), c = r.int(2, 3), k = r.int(1, 2);
      return balanza(r.shuffle([{f:A, n:1}, ...gruposFig(r, B, c, true)]), r.shuffle([...gruposFig(r, B, c + k, r.next() < 0.5)])); }}),
  new ProblemType({id:'g3', name:'Repartir', mode:'expr', needs:[], tier:2,
    make: r => { const [A, B, C] = sacarFig(r, 3), a = r.int(2, 3), k = r.int(1, 2), otra = r.next() < 0.4;
      return balanza([{f:A, n:a}], r.shuffle([{f:B, n:a * k}, ...(otra ? [{f:C, n:a}] : [])])); }}),
  new ProblemType({id:'g4', name:'Agrupar, quitar y repartir', mode:'expr', needs:[], tier:3,
    make: r => { const [A, B] = sacarFig(r, 2), a = 2, k = r.int(1, 2), c = r.int(1, 2);
      return balanza(r.shuffle([...gruposFig(r, A, a, true), {f:B, n:c}]), r.shuffle([{f:B, n:a * k + c}])); }}),
];
const cartasFig = cartasFiguras();
DOMINIOS.desp = new Dominio({id:'desp', nombre:'Figuras', icon:'🔷', cartas:cartasFig, key:keyFig, tex:texFig, htmlExpr:htmlFig, resuelto:resueltoFig, normalizar:b => b, sinLibre:true,
  mano(){ return this.cartas.all(); }, piezas:() => [], ayudaLibre:() => '', libre:() => ({error:'En El Despertar no hay paso libre: usa las cartas.'}),
  consigna:() => 'Deja una figura sola en un lado', distractores:() => [], prellenar:() => [], vista:() => '', tipos:tiposFiguras});
