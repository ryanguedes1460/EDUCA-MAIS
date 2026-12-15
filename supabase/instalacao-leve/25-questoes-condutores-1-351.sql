-- Educa Mais · instalação leve, questões 9 de 9: condutores.json, questões 1 a 351 de 351 (gerado por scripts/gerar-sql-leve.mjs)
-- O banco baixa o arquivo do GitHub (commit fixo), confere o MD5 e grava. Pode rodar de novo sem duplicar nada.
do $carga$
declare
  v_url  text := 'https://raw.githubusercontent.com/ryanguedes1460/EDUCA-MAIS/18ed4dbba8963c0b6eda327aef11c03f1a06530b/conteudo/condutores.json';
  v_md5  text := '2b9acaf11384229e8a62245c4ebd515d';
  v_pref text := 'e4';
  v_data timestamptz := '2026-11-28T00:00:00.000Z';
  v_de   int := 1;
  v_ate  int := 351;
  v_status int; v_txt text; v_raw jsonb; v_q int; v_o int;
begin
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '180');
  select h.status, h.content into v_status, v_txt from extensions.http_get(v_url) h;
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

  raise notice 'Educa Mais: % questões e % alternativas novas gravadas (questões % a % de %).', v_q, v_o, v_de, v_ate, 'condutores.json';
end
$carga$;

-- Última carga: desliga a extensão de download e mostra o total por nível.
drop extension if exists http;
select level, count(*) as questoes from public.questions where status = 'published' group by level order by level;
