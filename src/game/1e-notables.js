/* =====================================================================
   DEFENSA ALGEBRAICA · 1e) Dominio de Productos notables (Planeta Ábaco)
   Lo contrario de factorizar: «descomprimir» un producto en una suma.
   Distributiva, producto de binomios, cuadrado de un binomio y suma por
   diferencia. El producto de binomios deja términos semejantes, que se
   juntan con 🧲 (arrastrando uno sobre otro).
   ===================================================================== */
/** Polinomio (suma o monomio) → lista de monomios [q, g], o null. */
const monosN = e => { const l = e.k === '+' ? e.a : [e], m = l.map(monoF); return m.every(Boolean) ? m : null; };
const termN = ([q, g]) => q.isZero ? null : g === 0 ? A.n(q) : (() => { const v = g === 1 ? A.X : A.pow(A.X, g); return q.isOne ? v : A.mul([A.n(q), v]); })();
const porN = (a, b) => [a[0].mul(b[0]), a[1] + b[1]];
const sumaN = l => { const t = l.map(termN).filter(Boolean); return t.length > 1 ? A.add(t) : t[0] ?? A.n(0); };
const mismoN = (a, b) => a.length === b.length && a.every((m, i) => m[0].equals(b[i][0]) && m[1] === b[i][1]);
const opuestoN = (a, b) => a.length === 2 && b.length === 2 && mismoN([a[0]], [b[0]]) && a[1][1] === b[1][1] && a[1][0].equals(b[1][0].neg());

/** Carta de desarrollo: reconoce un producto (nodo '*' o '^') y lo escribe como suma. */
class CartaNotable extends Card {
  constructor(info, desarrollar, erronea){ super({modes:['expr'], ...info}); Object.assign(this, {desarrollar, erronea}); }
  targets(root){ return [...A.recorrer(root)].filter(([e]) => { try { return !!this.desarrollar(e); } catch { return false; } }).map(([, p]) => p); }
  apply(root, p){ return aplanar(A.reemplazar(root, p, this.desarrollar(A.en(root, p)))); }
  /** Con ⚙️ Preguntas: el producto desarrollado bien y uno con el error típico. */
  tarjetas(root, p, rng){
    const e = A.en(root, p), bien = this.desarrollar(e); let mal = null; try { mal = this.erronea(e, rng); } catch {}
    if (!mal || A.key(aplanar(mal)) === A.key(aplanar(bien))) mal = A.mul([A.n(-1), bien]);
    return {bien:aplanar(bien), mal:aplanar(mal)};
  }
}
/** Factores de un producto: [monomios del factor suma, monomios del otro] para k·(…) o (…)(…). */
const dosFactoresN = e => {
  if (e.k !== '*') return null;
  const sumas = e.a.filter(f => f.k === '+'), otros = e.a.filter(f => f.k !== '+');
  if (sumas.length === 2 && !otros.length) return [monosN(sumas[0]), monosN(sumas[1])];
  if (sumas.length === 1 && otros.length){ const k = monosN(otros.length === 1 ? otros[0] : A.mul(otros)); return k && k.length === 1 ? [k, monosN(sumas[0])] : null; }
  return null;
};
const cartasNotables = () => new CardRegistry()
  .register(new CartaNotable({id:'n-dist', name:'Distributiva', icon:'🌧️', desc:'El de afuera multiplica a cada término del paréntesis', formula:F_`a(b+c)=ab+ac`, pista:'Un número o una x multiplica a un paréntesis.'},
    e => { const F = dosFactoresN(e); if (!F || !F[0] || !F[1] || F[0].length !== 1) return null; return sumaN(F[1].map(m => porN(F[0][0], m))); },
    e => { const F = dosFactoresN(e); return sumaN(F[1].map((m, i) => i ? m : porN(F[0][0], m))); }))      // error típico: multiplicar solo el primero
  .register(new CartaNotable({id:'n-binom', name:'Producto de binomios', icon:'✖️', desc:'Cada término del primero por cada término del segundo', formula:F_`(a+b)(c+d)=ac+ad+bc+bd`, pista:'Dos paréntesis multiplicándose: todos contra todos.'},
    e => { const F = dosFactoresN(e); if (!F || !F[0] || !F[1] || F[0].length !== 2 || F[1].length !== 2 || mismoN(F[0], F[1]) || opuestoN(F[0], F[1])) return null;
      return sumaN(F[0].flatMap(a => F[1].map(b => porN(a, b)))); },
    e => { const F = dosFactoresN(e); return sumaN([porN(F[0][0], F[1][0]), porN(F[0][1], F[1][1])]); }))   // error típico: solo primeros y últimos
  .register(new CartaNotable({id:'n-cuad', name:'Cuadrado de un binomio', icon:'🟦', desc:'El primero al cuadrado, más el doble del producto, más el segundo al cuadrado', formula:F_`(a+b)^2=a^2+2ab+b^2`, pista:'Un paréntesis de dos términos elevado al cuadrado.'},
    e => { if (e.k !== '^' || e.e.k !== 'n' || !e.e.q.equals(Q.of(2))) return null; const B = monosN(e.b); if (!B || B.length !== 2) return null;
      return sumaN([porN(B[0], B[0]), porN(porN(B[0], B[1]), [Q.of(2), 0]), porN(B[1], B[1])]); },
    e => { const B = monosN(e.b); return sumaN([porN(B[0], B[0]), porN(B[1], B[1])]); }))            // error típico: olvidar el doble producto
  .register(new CartaNotable({id:'n-sumdif', name:'Suma por diferencia', icon:'⚖️', desc:'(a + b)(a − b) da el cuadrado del primero menos el del segundo', formula:F_`(a+b)(a-b)=a^2-b^2`, pista:'Dos paréntesis iguales salvo el signo del segundo término.'},
    e => { const F = dosFactoresN(e); if (!F || !F[0] || !F[1] || !opuestoN(F[0], F[1])) return null; return sumaN([porN(F[0][0], F[0][0]), porN(porN(F[0][1], F[0][1]), [Q.of(-1), 0])]); },
    e => { const F = dosFactoresN(e); return sumaN([porN(F[0][0], F[0][0]), porN(F[0][1], F[0][1])]); }))   // error típico: + en vez de −
  .register(new CartaSemejantesF('n-seme'))
  .register(new PasoLibreCard());

/* ---------- Problemas «Desarrolla y simplifica» ---------- */
const binN = (r, maxA = 1) => binF(maxA > 1 ? r.int(1, maxA) : 1, r.int(1, 9) * r.pick([1, -1]));
const tiposNotables = [
  new ProblemType({id:'des1', name:'Distributiva', mode:'expr', needs:['f-factorizacion-'], tier:1,
    make: r => r.next() < 0.5 ? A.mul([A.n(r.int(2, 7) * r.pick([1, -1])), binN(r, 3)]) : A.mul([A.X, binN(r, 3)])}),
  new ProblemType({id:'des2', name:'Producto de binomios', mode:'expr', needs:['f-factorizacion-'], tier:2,
    make: r => { let a, b; do { a = binN(r); b = binN(r); } while (A.key(a) === A.key(b) || A.key(aplanar(A.add([a.a[1], b.a[1]]))) === A.key(A.n(0))); return A.mul([a, b]); }}),
  new ProblemType({id:'des3', name:'Cuadrado de un binomio', mode:'expr', needs:['f-cuadraticas-'], tier:2, make: r => A.pow(binN(r, 3), A.n(2))}),
  new ProblemType({id:'des4', name:'Suma por diferencia', mode:'expr', needs:['f-cuadraticas-'], tier:2,
    make: r => { const a = r.int(1, 3), b = r.int(1, 9); return A.mul([binF(a, b), binF(a, -b)]); }}),
  new ProblemType({id:'des5', name:'Desarrolla y simplifica', mode:'expr', needs:['f-cuadraticas-'], tier:3,
    make: r => { const k = r.int(2, 5) * r.pick([1, -1]); return r.next() < 0.5 ? A.add([A.mul([binN(r), binN(r)]), A.mul([A.n(k), binN(r)])]) : A.add([A.pow(binN(r), A.n(2)), A.mul([A.n(k), A.X])]); }}),
];
/** Con ⚙️ Preguntas: un número del resultado cambiado (sin simplificar, para no delatar la buena). */
function distractoresN(correcto, rng, n = 2){
  const out = [], vistos = new Set([A.key(correcto)]);
  for (const [x, p] of rng.shuffle([...A.recorrer(correcto)])){
    if (x.k !== 'n' || x.q.isZero) continue;
    for (const q of rng.shuffle([x.q.neg(), x.q.add(1), x.q.sub(1)]).filter(q => !q.isZero)){
      const c = aplanar(A.reemplazar(correcto, p, A.n(q))), k = A.key(c); if (vistos.has(k)) continue; vistos.add(k); out.push(c); break;
    }
    if (out.length >= n) break;
  }
  return out;
}
const cartasNot = cartasNotables();
DOMINIOS.desa = new Dominio({id:'desa', mundo:'fund', nombre:'Productos notables', icon:'📦', cartas:cartasNot, key:A.key, tex:(r, m) => A.tex(r, m),
  resuelto: r => cartasNot.all().every(c => c.free || !c.targets(r).length), normalizar:aplanar,
  mano(){ return this.cartas.all(); }, piezas:() => PIEZAS_ALG, ayudaLibre:() => 'Escribe la expresión desarrollada (debe valer lo mismo).',
  libre: (src, raiz) => {
    let e; try { e = A.parse(src); } catch (err){ return {error:err.message}; }
    if (e.k === '=') return {error:'Aquí no va “=”.'};
    if (!A.equivalentes(e, raiz)) return {error:'Ese paso cambia el valor de la expresión.'};
    if (A.key(aplanar(e)) === A.key(raiz)) return {error:'Es igual a lo que ya tienes: escribe el siguiente paso.'};
    return {raiz:aplanar(e)};
  },
  consigna:() => 'Desarrolla y simplifica', distractores:distractoresN, prellenar: r => { try { return piezasCalc(r); } catch { return []; } },
  vista: src => A.tex(aplanar(A.parse(src))), tipos:tiposNotables});
