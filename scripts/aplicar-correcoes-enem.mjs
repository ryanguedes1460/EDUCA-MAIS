// Completa enunciados do ENEM que vieram incompletos da fonte aberta (enem-api), usando o caderno oficial
// do INEP (2º dia, caderno AZUL, que tem a mesma numeração do banco). Também corrige alternativas e gabaritos
// quando a fonte trouxe erro. As correções ficam em scripts/provas/enem-correcoes.json:
//   { "ENEM-2013-138": { "antes": "texto que faltava antes do enunciado", "fonte": "...",
//                        "enunciado": "(opcional) enunciado inteiro", "alternativas": [...], "correta": 0-4 } }
// Saídas: conteudo/provas.json (no lugar) e supabase/banco-de-questoes/correcoes-enem.sql (para o SQL Editor).
// Uso: node scripts/aplicar-correcoes-enem.mjs   (pode rodar várias vezes: não duplica o texto)
import { readFileSync, writeFileSync } from 'node:fs';

const raiz = new URL('../', import.meta.url);
const arqProvas = new URL('conteudo/provas.json', raiz);
const provas = JSON.parse(readFileSync(arqProvas));
const correcoes = JSON.parse(readFileSync(new URL('scripts/provas/enem-correcoes.json', raiz)));
const porCodigo = new Map(provas.q.map(q => [q[0], q]));
// Texto original da fonte aberta de cada questão corrigida (guardado na primeira vez), para poder
// refazer a correção quando ela muda sem duplicar texto.
const arqOrig = new URL('scripts/provas/enem-originais.json', raiz);
const originais = JSON.parse(readFileSync(arqOrig));
const lit = v => `'${String(v).replace(/'/g, "''")}'`;
const sql = ['-- Educa Mais · enunciados do ENEM completados pelo caderno oficial do INEP (gerado por scripts/aplicar-correcoes-enem.mjs)',
  '-- Cole no Supabase > SQL Editor e clique em Run. Pode rodar de novo sem problema.', 'begin;'];
let mudou = 0;
const erros = [];
for (const [code, c] of Object.entries(correcoes)) {
  const q = porCodigo.get(code);
  if (!q) { erros.push(`${code} não existe em provas.json`); continue; }
  if (!originais[code]) originais[code] = { enunciado: q[6] };
  const base = originais[code].enunciado;
  let st = base;
  if (c.enunciado) st = c.enunciado;
  else if (c.antes) st = c.antes.trim() + '\n\n' + base;
  if (st !== q[6]) { q[6] = st; mudou++; }
  if (c.alternativas) { if (c.alternativas.length !== 5) erros.push(`${code}: precisa de 5 alternativas`); q[9] = c.alternativas; }
  if (c.correta != null) q[10] = c.correta;
  const where = `code = ${lit(code)}`;
  sql.push(`update public.questions set statement = ${lit(q[6])}, updated_at = now() where ${where};`);
  if (c.alternativas) c.alternativas.forEach((a, i) => sql.push(`update public.question_options set body = ${lit(a)} where position = ${i} and question_id = (select id from public.questions where ${where});`));
  if (c.correta != null) sql.push(`update public.question_options set is_correct = (position = ${c.correta}) where question_id = (select id from public.questions where ${where});`);
}
if (erros.length) { console.error(erros.join('\n')); process.exit(1); }
sql.push('commit;');
writeFileSync(arqProvas, JSON.stringify(provas));
writeFileSync(arqOrig, JSON.stringify(Object.fromEntries(Object.entries(originais).sort()), null, 1) + '\n');
writeFileSync(new URL('supabase/banco-de-questoes/correcoes-enem.sql', raiz), sql.join('\n') + '\n');
console.log(`correções do ENEM: ${Object.keys(correcoes).length} questões (${mudou} enunciados mudaram agora)`);
