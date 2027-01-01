// Procura questões com o texto parecido, no próprio aparelho (são milhares de comparações).
const limpar = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/** Pedaços de 3 letras de cada palavra: textos parecidos têm muitos pedaços em comum. */
function pedacos(s) {
  const r = new Set();
  for (const p of limpar(s).split(' ')) { const x = `  ${p} `; for (let i = 0; i < x.length - 2; i++) r.add(x.slice(i, i + 3)); }
  return r;
}
/**
 * Compara cada questão de "proprias" com as outras próprias e com as de "banco".
 * Devolve até 100 pares, dos mais parecidos para os menos: { a, a_code, a_statement, b, b_code, b_statement, similarity }.
 */
export function parecidas(proprias, banco = [], minimo = 0.6) {
  const alvo = proprias.map(q => ({ q, p: pedacos(q.statement) })), onde = new Map(), pares = [];
  alvo.forEach(({ p }, i) => p.forEach(t => { if (!onde.has(t)) onde.set(t, []); onde.get(t).push(i); }));
  const meus = new Set(proprias.map(q => q.id));
  const comparar = (q, ate) => {
    const p = pedacos(q.statement), comuns = new Map();
    for (const t of p) for (const i of onde.get(t) || []) if (i < ate) comuns.set(i, (comuns.get(i) || 0) + 1);
    for (const [i, n] of comuns) {
      const similarity = n / (p.size + alvo[i].p.size - n), a = alvo[i].q;
      if (similarity >= minimo) pares.push({ a: a.id, a_code: a.code, a_statement: a.statement.slice(0, 200), b: q.id, b_code: q.code, b_statement: q.statement.slice(0, 200), similarity });
    }
  };
  proprias.forEach((q, i) => comparar(q, i));
  for (const q of banco) if (!meus.has(q.id)) comparar(q, alvo.length);
  return pares.sort((x, y) => y.similarity - x.similarity).slice(0, 100);
}
