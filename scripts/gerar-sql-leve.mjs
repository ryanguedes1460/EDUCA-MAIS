// Instalação "leve" do banco no Supabase, em arquivos pequenos (até 80 KB cada).
// Serve para quem instala por uma ferramenta que precisa passar o SQL inteiro de uma vez,
// como um conector ou um assistente, e não consegue mandar os 27 MB de banco-de-questoes/.
//   1) estrutura.sql: as migrações de supabase/migrations, inteiras e na ordem, uma por arquivo.
//      Têm tabelas, segurança (RLS), funções, catálogo e materiais, mas nenhuma questão.
//   2) questoes-NN.sql: cada arquivo é um bloco pequeno que o próprio banco executa. O bloco baixa um dos
//      arquivos conteudo/*.json do GitHub, num commit fixo, confere o MD5 e grava as questões
//      com os mesmos ids, códigos e textos que o app usa offline e que os arquivos banco-de-questoes/*.sql gravariam.
//      Usa a extensão "http" do Supabase, que é ligada no primeiro arquivo e desligada no último.
// Todos podem ser rodados de novo sem duplicar nada (on conflict do nothing).
// Saída: supabase/instalacao-leve/. Uso: node scripts/gerar-sql-leve.mjs
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const root = new URL('..', import.meta.url).pathname;
const OUT = root + 'supabase/instalacao-leve/';
const LIMITE = 80 * 1024;
const REPO = 'ryanguedes1460/EDUCA-MAIS';
const POR_ARQUIVO = 4000; // questões por arquivo de carga

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const saidas = [];
const salvar = (nome, txt) => { writeFileSync(OUT + nome, txt); saidas.push([nome, Buffer.byteLength(txt)]); };

// ---------------- 1) Estrutura ----------------
const migDir = root + 'supabase/migrations/';
const migs = readdirSync(migDir).filter(f => f.endsWith('.sql')).sort().map(f => [f, readFileSync(migDir + f, 'utf8')]);
// Uma migração por arquivo: cada uma foi feita para rodar na sua própria transação
// (juntar duas pode falhar, por exemplo, ao alterar uma tabela que acabou de receber linhas).
const grupos = migs.map(([f, sql]) => {
  if (Buffer.byteLength(sql) > LIMITE - 1024) throw new Error(`A migração ${f} passa de 80 KB: divida-a em duas.`);
  return { sql: `\n-- >>>>>>>>>> ${f}\n${sql}`, files: [f] };
});
let n = 0;
for (const g of grupos) {
  n++;
  salvar(`${String(n).padStart(2, '0')}-estrutura.sql`, `-- Educa Mais · instalação leve, estrutura ${n} de ${grupos.length} (gerado por scripts/gerar-sql-leve.mjs)
-- Rode os arquivos desta pasta na ordem dos números. Inclui: ${g.files.join(', ')}
${g.sql}`);
}

// ---------------- 2) Questões ----------------
const ARQ = [['banco', 'e1', '2026-11-26T00:00:00.000Z'], ['provas', 'e2', '2026-11-28T00:00:00.000Z'], ['colecao', 'e3', '2026-11-28T00:00:00.000Z'], ['condutores', 'e4', '2026-11-28T00:00:00.000Z']];
const cargas = [];
for (const [nome, pref, data] of ARQ) {
  const rel = `conteudo/${nome}.json`;
  const buf = readFileSync(root + rel);
  const md5 = createHash('md5').update(buf).digest('hex');
  // Commit fixo: o último que mexeu no arquivo. Precisa estar no GitHub.
  const sha = execFileSync('git', ['log', '-1', '--format=%H', '--', rel], { cwd: root, encoding: 'utf8' }).trim();
  if (!sha) throw new Error(rel + ' ainda não está num commit');
  const comitado = execFileSync('git', ['show', `${sha}:${rel}`], { cwd: root, maxBuffer: 64 << 20 });
  if (!comitado.equals(buf)) throw new Error(rel + ' mudou depois do último commit: faça o commit antes de gerar');
  const total = JSON.parse(buf).q.length;
  for (let de = 1; de <= total; de += POR_ARQUIVO) cargas.push({ nome, pref, data, url: `https://raw.githubusercontent.com/${REPO}/${sha}/${rel}`, md5, de, ate: Math.min(total, de + POR_ARQUIVO - 1), total });
}

/** Bloco que baixa um arquivo JSON e grava as questões de..ate. */
function blocoCarga(c, { baixar } = {}) {
  const lit = s => `'${String(s).replace(/'/g, "''")}'`;
  const fetch = baixar || `perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '180');
  select h.status, h.content into v_status, v_txt from extensions.http_get(v_url) h;`;
  return `do $carga$
declare
  v_url  text := ${lit(c.url)};
  v_md5  text := ${lit(c.md5)};
  v_pref text := ${lit(c.pref)};
  v_data timestamptz := ${lit(c.data)};
  v_de   int := ${c.de};
  v_ate  int := ${c.ate};
  v_status int; v_txt text; v_raw jsonb; v_q int; v_o int;
begin
  ${fetch}
  if v_status is distinct from 200 then raise exception 'Não consegui baixar % (resposta %)', v_url, v_status; end if;
  if md5(v_txt) <> v_md5 then raise exception 'O arquivo baixado é diferente do esperado (MD5). Nada foi gravado.'; end if;
  v_raw := v_txt::jsonb;

  create temp table _carga on commit drop as
  select t.n::int as n,
         v_pref || '000000-0000-4000-a000-' || lpad(to_hex(t.n), 12, '0') as id,
         t.e,
         coalesce(nullif(t.e->>11, '')::int, 0) as board_raw
    from jsonb_array_elements(v_raw->'q') with ordinality as t(e, n)
   where t.n between v_de and v_ate;

  insert into public.questions (id, code, subject_id, topic_id, level, difficulty, board_id, year, qtype, theme, statement, explanation, hint, source, status, updated_at)
  select c.id::uuid, c.e->>0, (c.e->>1)::bigint, (c.e->>2)::bigint, c.e->>3, (c.e->>4)::smallint,
         coalesce(nullif(c.board_raw, 0), 1),
         coalesce(nullif(nullif(c.e->>12, '')::int, 0), 2026),
         'multiple_choice', c.e->>5, c.e->>6, c.e->>7, c.e->>8,
         coalesce(nullif(c.e->>13, ''),
                  case when coalesce(nullif(c.board_raw, 0), 1) = 1 then 'Questão autoral da Educa Mais (2026).'
                       else 'Questão autoral da Educa Mais no estilo da prova ' || coalesce(b.nome, 'undefined') || ' (2026). Não é uma questão oficial.' end),
         'published', v_data
    from _carga c
    left join (select (x->>'id')::int as id, regexp_replace(x->>'name', 'Estilo ', '') as nome
                 from jsonb_array_elements(coalesce(v_raw->'boards', '[]'::jsonb)) x) b on b.id = c.board_raw
  on conflict (id) do nothing;
  get diagnostics v_q = row_count;

  insert into public.question_options (id, question_id, position, body, is_correct)
  select (v_pref || '000000-0000-4000-b000-' || lpad(to_hex(c.n * 10 + (o.p - 1)), 12, '0'))::uuid, c.id::uuid, (o.p - 1)::smallint, o.body,
         (o.p - 1) = (c.e->>10)::int
    from _carga c, jsonb_array_elements_text(c.e->9) with ordinality as o(body, p)
  on conflict (id) do nothing;
  get diagnostics v_o = row_count;

  raise notice 'Educa Mais: % questões e % alternativas novas gravadas (questões % a % de %).', v_q, v_o, v_de, v_ate, ${lit(c.nome + '.json')};
end
$carga$;
`;
}

n = grupos.length;
cargas.forEach((c, i) => {
  n++;
  const primeiro = i === 0, ultimo = i === cargas.length - 1;
  salvar(`${String(n).padStart(2, '0')}-questoes-${c.nome}-${c.de}-${c.ate}.sql`, `-- Educa Mais · instalação leve, questões ${i + 1} de ${cargas.length}: ${c.nome}.json, questões ${c.de} a ${c.ate} de ${c.total} (gerado por scripts/gerar-sql-leve.mjs)
-- O banco baixa o arquivo do GitHub (commit fixo), confere o MD5 e grava. Pode rodar de novo sem duplicar nada.
${primeiro ? 'create extension if not exists http with schema extensions;\n' : ''}${blocoCarga(c)}${ultimo ? `
-- Última carga: desliga a extensão de download e mostra o total por nível.
drop extension if exists http;
select level, count(*) as questoes from public.questions where status = 'published' group by level order by level;
` : ''}`);
});

n++;
salvar(`${String(n).padStart(2, '0')}-tornar-administrador.sql`, `-- Educa Mais · último passo: dar o acesso de administração.
-- A pessoa precisa ANTES se cadastrar no site (já ligado a este projeto) e confirmar o e-mail.
-- Troque o e-mail e o nome e rode. Ninguém consegue se tornar administrador pelo site.
select public.bootstrap_admin('email@exemplo.com', 'Nome');
`);

if (process.argv[1] && process.argv[1].endsWith('gerar-sql-leve.mjs')) {
  for (const [f, b] of saidas) console.log(String(Math.round(b / 1024)).padStart(4) + ' KB  ' + f);
  console.log(`ok: ${saidas.length} arquivos em supabase/instalacao-leve/ (maior: ${Math.round(Math.max(...saidas.map(s => s[1])) / 1024)} KB)`);
}
