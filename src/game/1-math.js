/* =====================================================================
   DEFENSA ALGEBRAICA · 1) Núcleo matemático
   - Q: números racionales exactos (sin errores de redondeo).
   - Árbol de expresión inmutable (patrón Composite):
       Num(q) · X · Add([términos]) · Mul(k, f)  (coeficiente k por X o por un grupo Add)
       Div(numerador, k) · Eq(izq, der)
   - Visitantes funcionales: texOf (dibuja LaTeX), evalAt (evalúa), keyOf (clave canónica).
   - Cartas (patrón Strategy): cada propiedad sabe dónde se puede aplicar y cómo transforma.
   - Solver (BFS) mide "qué tan cerca" está del resultado: la energía depende de eso.
   - ProblemFactory (patrón Factory + Registry): genera problemas según lo desbloqueado.
   ===================================================================== */

/* ---------- Utilidades ---------- */
class EventBus {                                   // patrón Observer
  #h = new Map();
  on(type, fn){ (this.#h.get(type) ?? this.#h.set(type, []).get(type)).push(fn); return () => this.off(type, fn); }
  off(type, fn){ const a = this.#h.get(type); if (a) this.#h.set(type, a.filter(f => f !== fn)); }
  emit(type, payload){ (this.#h.get(type) ?? []).forEach(f => f(payload)); }
}
// Q (racionales) y gcd viven en src/expr.js (compartidos)

class Rng {                                         // xorshift: reproducible si se da semilla
  constructor(seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0){ this.s = seed || 1; }
  next(){ let s = this.s; s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; this.s = s >>> 0; return this.s / 4294967296; }
  int(a, b){ return a + Math.floor(this.next() * (b - a + 1)); }
  nonZero(a, b){ let v; do v = this.int(a, b); while (v === 0); return v; }
  pick(arr){ return arr[Math.floor(this.next() * arr.length)]; }
  shuffle(arr){ const a = [...arr]; for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(this.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
}

/* ---------- Árbol de expresión (Composite) ---------- */
class Expr { get children(){ return []; } withChildren(){ return this; } }
class Num extends Expr { constructor(q){ super(); this.q = Q.of(q); Object.freeze(this); } }
class X   extends Expr { constructor(){ super(); Object.freeze(this); } }
class Add extends Expr {
  constructor(terms){ super(); this.terms = Object.freeze([...terms]); Object.freeze(this); }
  get children(){ return this.terms; }
  withChildren(ch){ return new Add(ch); }
}
class Mul extends Expr {                            // k · f   (f es X o un grupo Add)
  constructor(k, f){ super(); this.k = Q.of(k); this.f = f; Object.freeze(this); }
  get children(){ return [this.f]; }
  withChildren([f]){ return new Mul(this.k, f); }
}
class Div extends Expr {                            // numerador / k
  constructor(num, den){ super(); this.num = num; this.den = Q.of(den); Object.freeze(this); }
  get children(){ return [this.num]; }
  withChildren([n]){ return new Div(n, this.den); }
}
class Eq extends Expr {
  constructor(l, r){ super(); this.l = l; this.r = r; Object.freeze(this); }
  get children(){ return [this.l, this.r]; }
  withChildren([l, r]){ return new Eq(l, r); }
}

/** Recorre el árbol entregando [nodo, ruta]. La ruta son índices de hijos. */
function* walk(node, path = []){
  yield [node, path];
  for (const [i, c] of node.children.entries()) yield* walk(c, [...path, i]);
}
const nodeAt = (root, path) => path.reduce((n, i) => n.children[i], root);
function replaceAt(root, path, repl){
  if (!path.length) return repl;
  const [i, ...rest] = path, ch = [...root.children];
  ch[i] = replaceAt(ch[i], rest, repl);
  return root.withChildren(ch);
}

/** Multiplica un término por k sin repartir dentro de los grupos. */
function scale(t, k){
  k = Q.of(k);
  if (t instanceof Num) return new Num(t.q.mul(k));
  if (t instanceof X)   return new Mul(k, t);
  if (t instanceof Mul) return new Mul(t.k.mul(k), t.f);
  if (t instanceof Div) return new Div(scale(t.num, k), t.den);
  if (t instanceof Add) return new Mul(k, t);
  throw new TypeError('No se puede escalar');
}
const negate = t => scale(t, -1);

/** Forma normal: aplana sumas, quita coeficientes 1, simplifica signos del denominador. */
function normalize(n){
  if (n instanceof Num || n instanceof X) return n;
  if (n instanceof Eq) return new Eq(normalize(n.l), normalize(n.r));
  if (n instanceof Div){
    let num = normalize(n.num), den = n.den;
    if (den.sign < 0){ num = normalize(negate(num)); den = den.neg(); }
    return den.isOne ? num : new Div(num, den);
  }
  if (n instanceof Mul){
    const f = normalize(n.f);
    if (n.k.isZero) return new Num(0);
    if (f instanceof Num) return new Num(f.q.mul(n.k));
    if (f instanceof Mul) return normalize(new Mul(n.k.mul(f.k), f.f));
    if (n.k.isOne) return f;
    return new Mul(n.k, f);
  }
  if (n instanceof Add){
    const flat = n.terms.map(normalize).flatMap(t => t instanceof Add ? t.terms : [t]);
    const sinCeros = flat.filter(t => !(t instanceof Num && t.q.isZero));
    if (sinCeros.length && sinCeros.length < flat.length) flat.splice(0, flat.length, ...sinCeros);
    if (!flat.length) return new Num(0);
    return flat.length === 1 ? flat[0] : new Add(flat);
  }
  return n;
}

/* ---------- Visitantes: LaTeX, evaluación, clave ---------- */
/** Dibuja en LaTeX. `marks` (Map ruta→id) envuelve los objetivos tocables con \htmlData. */
function texOf(n, marks = null, path = []){
  const wrap = s => { const id = marks?.get(path.join('.')); return id == null ? s : `\\htmlData{t=${id}}{${s}}`; };
  const coef = k => k.isOne ? '' : k.equals(-1) ? '-' : k.toTex();
  if (n instanceof Num) return wrap(n.q.toTex());
  if (n instanceof X)   return wrap('x');
  if (n instanceof Mul){
    const inner = texOf(n.f, marks, [...path, 0]);
    return wrap(n.f instanceof X ? `${coef(n.k)}${inner}` : `${coef(n.k)}\\left(${inner}\\right)`);
  }
  if (n instanceof Div) return wrap(`\\frac{${texOf(n.num, marks, [...path, 0])}}{${n.den.toTex()}}`);
  if (n instanceof Eq)  return `${texOf(n.l, marks, [0])} = ${texOf(n.r, marks, [1])}`;
  if (n instanceof Add){
    const parts = n.terms.map((t, i) => {
      const p = [...path, i], id = marks?.get(p.join('.'));
      const neg = (t instanceof Num && t.q.sign < 0) || (t instanceof Mul && t.k.sign < 0);
      const body = texOf(neg ? negate(t) : t, id == null ? marks : null, p);   // negar conserva la forma del árbol
      const signed = i === 0 ? (neg ? `-${body}` : body) : `${neg ? '-' : '+'} ${body}`;
      return id == null ? signed : `\\htmlData{t=${id}}{${signed}}`;
    });
    return wrap(parts.join(' '));
  }
  return '?';
}
const keyOf = n => texOf(n);

function evalAt(n, x){
  x = Q.of(x);
  if (n instanceof Num) return n.q;
  if (n instanceof X)   return x;
  if (n instanceof Add) return n.terms.reduce((s, t) => s.add(evalAt(t, x)), Q.of(0));
  if (n instanceof Mul) return n.k.mul(evalAt(n.f, x));
  if (n instanceof Div) return evalAt(n.num, x).div(n.den);
  throw new TypeError('No evaluable');
}
/** Forma lineal a·x + b de una expresión (o de izq − der en una ecuación). */
function linearForm(n){
  const f = n instanceof Eq ? (v => evalAt(n.l, v).sub(evalAt(n.r, v))) : (v => evalAt(n, v));
  const b = f(0), a = f(1).sub(b);
  for (const v of [2, -3, 5]) if (!f(v).equals(a.mul(v).add(b))) return null;   // no es lineal
  return {a, b};
}
/** ¿Dos ecuaciones tienen la misma solución? ¿Dos expresiones valen lo mismo para todo x? */
function equivalent(a, b){
  if ((a instanceof Eq) !== (b instanceof Eq)) return false;
  const fa = linearForm(a), fb = linearForm(b);
  if (!fa || !fb) return false;
  if (a instanceof Eq){
    if (fa.a.isZero || fb.a.isZero) return false;
    return fa.b.div(fa.a).equals(fb.b.div(fb.a));
  }
  return fa.a.equals(fb.a) && fa.b.equals(fb.b);
}

/* ---------- Parser: convierte lo armado con piezas en un árbol ---------- */
class ParseError extends Error {}
function parsePieces(src){
  const s = src.replace(/\s+/g, '').replace(/−/g, '-');
  let i = 0;
  const eat = t => s.startsWith(t, i) ? (i += t.length, true) : false;
  const startsFactor = () => /[\d(x]/.test(s[i] ?? '') || s.startsWith('frac{', i);
  function product(a, b){
    if (a instanceof Num) return scale(b, a.q);
    if (b instanceof Num) return scale(a, b.q);
    throw new ParseError('Solo se permiten ecuaciones lineales (no x·x).');
  }
  function factor(){
    if (eat('(')){ const e = expr(); if (!eat(')')) throw new ParseError('Falta cerrar un paréntesis.'); return e; }
    if (eat('x')) return new X();
    if (eat('frac{')){
      const num = expr(); if (!eat('}{')) throw new ParseError('Fracción incompleta.');
      const den = expr(); if (!eat('}')) throw new ParseError('Fracción incompleta.');
      const lf = linearForm(den);
      if (!lf || !lf.a.isZero || lf.b.isZero) throw new ParseError('El denominador debe ser un número distinto de 0.');
      return new Div(num, lf.b);
    }
    const m = /^\d+(\.\d+)?/.exec(s.slice(i));
    if (m){ i += m[0].length; const [ent, dec = ''] = m[0].split('.'); return new Num(new Q(Number(ent + dec), 10 ** dec.length)); }
    throw new ParseError(`No entiendo "${s.slice(i, i + 6) || 'el final'}".`);
  }
  function term(){
    let f = factor();
    while (eat('·') || startsFactor()){ f = product(f, factor()); }
    return f;
  }
  function expr(){
    const terms = [];
    let sign = eat('-') ? -1 : (eat('+'), 1);
    terms.push(sign < 0 ? negate(term()) : term());
    for (;;){
      if (eat('+')) terms.push(term());
      else if (eat('-')) terms.push(negate(term()));
      else break;
    }
    return terms.length === 1 ? terms[0] : new Add(terms);
  }
  if (!s) throw new ParseError('El lienzo está vacío.');
  const left = expr();
  const out = eat('=') ? new Eq(left, expr()) : left;
  if (i < s.length) throw new ParseError(`Sobra "${s.slice(i)}".`);
  return normalize(out);
}

/* ---------- Cartas (Strategy) ---------- */
const likeKey = t => t instanceof Num ? 'c' : (t instanceof X || (t instanceof Mul && t.f instanceof X)) ? 'x' : null;
const coefOf  = t => t instanceof Num ? t.q : t instanceof X ? Q.of(1) : t.k;

class Card {
  /** @param {{id:string,name:string,icon:string,desc:string,free?:boolean}} info */
  constructor(info){ Object.assign(this, {modes:['eq', 'expr']}, info); }
  /** Rutas donde se puede aplicar. */ targets(root){ return []; }
  /** Rutas de los nodos que se resaltan para un objetivo (un grupo puede abarcar varios términos). */ marcas(root, path){ return [path]; }
  /** Devuelve el nuevo árbol (normalizado). */ apply(root, path){ return root; }
}
class DistributivaCard extends Card {
  constructor(){ super({id:'dist', name:'Distributiva', icon:'✳️', desc:'Reparte el número del paréntesis', formula:String.raw`k(a+b)=ka+kb`}); }
  targets(root){ return [...walk(root)].filter(([n]) => (n instanceof Mul && n.f instanceof Add) || (n instanceof Div && n.num instanceof Add)).map(([, p]) => p); }
  apply(root, path){
    const m = nodeAt(root, path);
    if (m instanceof Div) return normalize(replaceAt(root, path, new Add(m.num.terms.map(t => scale(t, Q.of(1).div(m.den))))));
    return normalize(replaceAt(root, path, new Add(m.f.terms.map(t => scale(t, m.k)))));
  }
}
class SemejantesCard extends Card {
  constructor(){ super({id:'seme', name:'Términos semejantes', icon:'🧲', desc:'Junta un grupo de términos iguales', formula:String.raw`3x+2x=5x`}); }
  /** Un objetivo por grupo: [...ruta de la suma, 'gx' | 'gc']. */
  targets(root){
    return [...walk(root)].filter(([n]) => n instanceof Add).flatMap(([n, p]) =>
      ['x', 'c'].filter(k => n.terms.filter(t => likeKey(t) === k).length > 1).map(k => [...p, 'g' + k]));
  }
  marcas(root, path){
    const k = path.at(-1).slice(1), base = path.slice(0, -1);
    return nodeAt(root, base).terms.flatMap((t, i) => likeKey(t) === k ? [[...base, i]] : []);
  }
  /** En el modo semiautomático solo se pregunta el RESULTADO del grupo (p. ej. 7x), no toda la expresión. */
  opcionesCortas(root, path, rng, n = 2){
    const k = path.at(-1).slice(1), add = nodeAt(root, path.slice(0, -1));
    const suma = add.terms.filter(t => likeKey(t) === k).reduce((q, t) => q.add(coefOf(t)), Q.of(0));
    const termino = q => k === 'x' ? (q.isZero ? new Num(0) : q.isOne ? new X() : new Mul(q, new X())) : new Num(q);
    const vistos = new Set([suma.n + '/' + suma.d]), malos = [];
    for (const q of rng.shuffle([suma.add(1), suma.sub(1), suma.neg(), suma.add(2), suma.mul(2)])){
      const key = q.n + '/' + q.d; if (vistos.has(key)) continue; vistos.add(key); malos.push(termino(q)); if (malos.length >= n) break;
    }
    return {correcta:termino(suma), distractores:malos};
  }
  apply(root, path){
    const k = path.at(-1).slice(1), base = path.slice(0, -1), add = nodeAt(root, base);
    const suma = add.terms.filter(t => likeKey(t) === k).reduce((q, t) => q.add(coefOf(t)), Q.of(0));
    let puesto = false; const out = [];
    for (const t of add.terms){
      if (likeKey(t) !== k){ out.push(t); continue; }
      if (puesto) continue; puesto = true;               // el resultado queda donde estaba el primer término del grupo
      if (!suma.isZero) out.push(k === 'x' ? new Mul(suma, new X()) : new Num(suma));
    }
    return normalize(replaceAt(root, base, new Add(out)));
  }
  /** Todos los términos que se pueden arrastrar (los de cualquier suma). */
  terminosPar(root){ return [...walk(root)].filter(([n]) => n instanceof Add).flatMap(([n, p]) => n.terms.flatMap((t, i) => likeKey(t) ? [[...p, i]] : [])); }
  /** Junta el término `a` sobre el `b` (queda donde estaba `b`); null si no son semejantes o están en sumas distintas. */
  juntarPar(root, a, b){
    const pa = a.slice(0, -1); if (pa.join('.') !== b.slice(0, -1).join('.') || a.at(-1) === b.at(-1)) return null;
    const add = nodeAt(root, pa), ta = add.terms[a.at(-1)], tb = add.terms[b.at(-1)], k = likeKey(ta);
    if (!k || k !== likeKey(tb)) return null;
    const hacer = q => k === 'x' ? (q.isZero ? new Num(0) : q.isOne ? new X() : new Mul(q, new X())) : new Num(q), suma = coefOf(ta).add(coefOf(tb));
    const out = []; add.terms.forEach((t, i) => { if (i === a.at(-1)) return; if (i === b.at(-1)){ if (!suma.isZero) out.push(hacer(suma)); return; } out.push(t); });
    return {raiz:normalize(replaceAt(root, pa, out.length ? new Add(out) : new Num(0))), suma, hacer};
  }
}
class MoverCard extends Card {
  constructor(){ super({id:'mover', name:'Pasar al otro lado', icon:'↔️', desc:'Lo que suma pasa restando', formula:String.raw`a+b=c\Rightarrow a=c-b`, modes:['eq']}); }
  targets(root){
    if (!(root instanceof Eq)) return [];
    return [0, 1].flatMap(s => root.children[s] instanceof Add ? root.children[s].terms.map((_, i) => [s, i]) : []);
  }
  apply(root, [s, i]){
    const side = root.children[s], other = root.children[1 - s], t = side.terms[i];
    const rest = new Add(side.terms.filter((_, j) => j !== i));
    const moved = new Add([...(other instanceof Add ? other.terms : [other]), negate(t)]);
    return normalize(s === 0 ? new Eq(rest, moved) : new Eq(moved, rest));
  }
}
class DividirCard extends Card {
  constructor(){ super({id:'div', name:'Dividir ambos lados', icon:'➗', desc:'Quita el número que multiplica a un lado', formula:String.raw`k\,A=b\Rightarrow A=\tfrac{b}{k}`, modes:['eq']}); }
  targets(root){
    if (!(root instanceof Eq)) return [];
    return [0, 1].filter(s => { const n = root.children[s]; return n instanceof Mul && !n.k.isOne; }).map(s => [s]);
  }
  apply(root, [s]){
    const {k, f} = root.children[s], other = root.children[1 - s];
    return normalize(s === 0 ? new Eq(f, new Div(other, k)) : new Eq(new Div(other, k), f));
  }
}
class OperarCard extends Card {
  constructor(){ super({id:'oper', name:'Operar números', icon:'🧮', desc:'Calcula divisiones', formula:String.raw`\tfrac{8}{2}=4`}); }
  targets(root){ return [...walk(root)].filter(([n]) => n instanceof Div && n.num instanceof Num).map(([, p]) => p); }
  apply(root, path){ const d = nodeAt(root, path); return normalize(replaceAt(root, path, new Num(d.num.q.div(d.den)))); }
}
class PasoLibreCard extends Card {
  constructor(){ super({id:'libre', name:'Paso libre', icon:'✍️', desc:'Escribe tú el paso con piezas', formula:String.raw`\text{tu idea}`, free:true}); }
}

/** Registro de cartas (Open/Closed: añadir una carta = registrar una clase nueva). */
class CardRegistry {
  #cards = new Map();
  register(card){ this.#cards.set(card.id, card); return this; }
  get(id){ return this.#cards.get(id); }
  forMode(mode){ return [...this.#cards.values()].filter(c => c.modes.includes(mode)); }
  auto(mode){ return this.forMode(mode).filter(c => !c.free); }
  all(){ return [...this.#cards.values()]; }
}
const defaultCards = () => new CardRegistry()
  .register(new DistributivaCard()).register(new SemejantesCard()).register(new MoverCard())
  .register(new DividirCard()).register(new OperarCard()).register(new PasoLibreCard());

/* ---------- ¿Está resuelto? ¿Qué tan lejos está? ---------- */
const isSolved = root => root instanceof Eq
  ? ((root.l instanceof X && root.r instanceof Num) || (root.r instanceof X && root.l instanceof Num))
  : ![...walk(root)].some(([n]) =>
      (n instanceof Mul && n.f instanceof Add) || (n instanceof Div && (n.num instanceof Num || n.num instanceof Add)) ||
      (n instanceof Add && ['x', 'c'].some(k => n.terms.filter(t => likeKey(t) === k).length > 1)));

class Solver {
  /** @param {Card[]} cards cartas automáticas que puede usar */
  constructor(cards, {maxDepth = 10, cap = 4000, key = keyOf, resuelto = isSolved} = {}){ Object.assign(this, {cards, maxDepth, cap, key, resuelto}); this.cache = new Map(); this.finales = new Map(); }
  neighbors(root){
    const out = [];
    for (const c of this.cards) for (const p of c.targets(root)){ try { out.push(c.apply(root, p)); } catch {} }
    return out;
  }
  /** Mínimo número de cartas para llegar al resultado (Infinity si no se encuentra). */
  distance(root){
    const k0 = this.key(root);
    if (this.cache.has(k0)) return this.cache.get(k0);
    let frontier = [root], seen = new Set([k0]), d = 0, count = 0, res = Infinity, final = null;
    while (frontier.length && d <= this.maxDepth && count < this.cap){
      final = frontier.find(this.resuelto);
      if (final){ res = d; break; }
      const next = [];
      for (const n of frontier) for (const m of this.neighbors(n)){
        const k = this.key(m); if (seen.has(k)) continue; seen.add(k); next.push(m); count++;
      }
      frontier = next; d++;
    }
    this.cache.set(k0, res); this.finales.set(k0, final);
    return res;
  }
  /** Un resultado final alcanzable (para comprobar el paso libre en derivadas e integrales). */
  resolver(root){ this.distance(root); return this.finales.get(this.key(root)) ?? null; }
}

/* ---------- Generadores de problemas (Factory + Registry) ---------- */
class ProblemType {
  /** @param {{id,name,mode,needs:string[],tier:number,make:(rng:Rng)=>Expr}} o */
  constructor(o){ Object.assign(this, o); }
  unlocked(doneKeys){ return this.needs.every(prefix => doneKeys.some(k => k.startsWith(prefix))); }
}
const mx = (k, f) => normalize(new Mul(k, f));
const PROBLEM_TYPES = [
  new ProblemType({id:'lin1', name:'Ecuaciones ax + b = c', mode:'eq', needs:[], tier:1,
    make: r => { const x0 = r.nonZero(-9, 9), a = r.pick([2,3,4,5,6,-2,-3]), b = r.nonZero(-12, 12);
      return new Eq(new Add([mx(a, new X()), new Num(b)]), new Num(a * x0 + b)); }}),
  new ProblemType({id:'simp1', name:'Simplificar: términos semejantes', mode:'expr', needs:[], tier:1,
    make: r => { const a = r.nonZero(-6, 7), b = r.nonZero(-9, 9), c = r.nonZero(-6, 7), d = r.nonZero(-9, 9);
      return normalize(new Add(r.shuffle([mx(a, new X()), new Num(b), mx(c, new X()), new Num(d)]))); }}),
  new ProblemType({id:'lin2', name:'Ecuaciones ax + b = cx + d', mode:'eq', needs:['f-lineales-'], tier:2,
    make: r => { const x0 = r.nonZero(-8, 8), a = r.int(3, 8), c = r.int(1, a - 1) * r.pick([1, -1]), b = r.nonZero(-10, 10);
      return new Eq(new Add([mx(a, new X()), new Num(b)]), new Add([mx(c, new X()), new Num(a * x0 + b - c * x0)])); }}),
  new ProblemType({id:'simp2', name:'Simplificar con distributiva', mode:'expr', needs:['f-multdiv-'], tier:2,
    make: r => { const k = r.pick([2,3,4,5,-2,-3]), a = r.int(1, 4), b = r.nonZero(-6, 6), c = r.nonZero(-5, 5), d = r.nonZero(-9, 9);
      return normalize(new Add([new Mul(k, new Add([mx(a, new X()), new Num(b)])), mx(c, new X()), new Num(d)])); }}),
  new ProblemType({id:'dist', name:'Ecuaciones k(ax + b) = c', mode:'eq', needs:['f-multdiv-', 'f-lineales-'], tier:3,
    make: r => { const x0 = r.nonZero(-7, 7), k = r.pick([2,3,4,5,-2,-3]), a = r.int(1, 4), b = r.nonZero(-6, 6);
      return new Eq(new Mul(k, new Add([mx(a, new X()), new Num(b)])), new Num(k * (a * x0 + b))); }}),
  // Simplificaciones cada vez más largas: más sumas y restas, paréntesis restando y dos distributivas
  new ProblemType({id:'simp3', name:'Simplificar: sumas y restas', mode:'expr', needs:['f-lineales-'], tier:2,
    make: r => normalize(new Add(r.shuffle([...[0, 1, 2].map(() => mx(r.nonZero(-9, 9), new X())), ...[0, 1, 2].map(() => new Num(r.nonZero(-12, 12)))])))}),
  new ProblemType({id:'simp4', name:'Simplificar: restar un paréntesis', mode:'expr', needs:['f-multdiv-'], tier:3,
    make: r => { const par = new Mul(r.pick([-1, -1, -2, -3]), new Add([mx(r.nonZero(-6, 6), new X()), new Num(r.nonZero(-9, 9))]));
      return normalize(new Add([mx(r.nonZero(-7, 7), new X()), new Num(r.nonZero(-9, 9)), par, ...(r.next() < 0.5 ? [mx(r.nonZero(-5, 5), new X())] : [new Num(r.nonZero(-9, 9))])])); }}),
  new ProblemType({id:'simp5', name:'Simplificar con dos distributivas', mode:'expr', needs:['f-multdiv-', 'f-lineales-'], tier:3,
    make: r => { const p = () => new Add([mx(r.int(1, 5), new X()), new Num(r.nonZero(-7, 7))]);
      return normalize(new Add([new Mul(r.pick([2, 3, 4, 5]), p()), new Mul(r.pick([-1, -2, -3, -4]), p()), mx(r.nonZero(-6, 6), new X()), new Num(r.nonZero(-9, 9))])); }}),
];

class ProblemFactory {
  /** @param {Object<string,Dominio>} dominios  @param {Rng} rng */
  constructor(dominios, rng){ this.dominios = dominios; this.rng = rng; }
  tipos(modo){ return Object.values(this.dominios).filter(d => modo === 'todo' || d.id === modo || d.mundo === modo).flatMap(d => d.tipos); }
  /** `ok` (opcional) decide si un tipo está desbloqueado (Ruta, Aprender o modo desarrollo). */
  disponibles(modo, doneKeys, todo, ok = t => todo || t.unlocked(doneKeys)){ return this.tipos(modo).filter(ok); }
  /** Problema según el modo; en misiones altas pesan más los tipos difíciles. */
  /** `peso(t)` (opcional) reparte la probabilidad de cada tipo; `pasos` = [mínimo, máximo] de pasos preferidos (dificultad). */
  create({doneKeys, mision, modo, todo, ok, peso, pasos = [1, 10]}){
    let pool = this.disponibles(modo, doneKeys, todo, ok);
    if (!pool.length) pool = this.tipos(modo).filter(t => t.tier === 1);
    const maxTier = Math.max(...pool.map(t => t.tier));
    const weighted = pool.flatMap(t => Array(peso ? Math.max(1, Math.round(peso(t))) : t.tier >= Math.min(maxTier, mision) ? 3 : 1).fill(t));
    let reserva = null;
    for (let tries = 0; tries < 60; tries++){
      const type = this.rng.pick(weighted), dom = type.dominio, root = dom.normalizar(type.make(this.rng));
      if (dom.resuelto(root)) continue;
      const par = dom.solver.distance(root);
      if (!(Number.isFinite(par) && par >= (type.mode === 'expr' ? 1 : 2) && par <= 10)) continue;
      const p = {type, dom, root, par};
      const holgura = Math.floor(tries / 12);                           // si cuesta encontrar uno del largo pedido, se acepta poco a poco uno más corto
      const nuevo = peso && peso(type) >= 4 && this.rng.next() < 0.35;   // el concepto nuevo de la misión también sale aunque sea corto
      if ((par >= pasos[0] - holgura || nuevo) && par <= pasos[1]) return {...p, solucion:dom.solver.resolver(root)};   // largo según la dificultad
      if (!reserva || Math.abs(par - pasos[0]) < Math.abs(reserva.par - pasos[0])) reserva = p;
    }
    if (reserva) return {...reserva, solucion:reserva.dom.solver.resolver(reserva.root)};
    throw new Error('No se pudo generar un problema');
  }
}
