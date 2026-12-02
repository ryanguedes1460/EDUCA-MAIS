// Gera a área "Educa Mais — Formação de Condutores" (preparação para a prova teórica do DETRAN).
//   - questões AUTORAIS escritas à mão (scripts/condutores/questoes/*.mjs), com fundamento legal;
//   - questões de placas, a partir das placas desenhadas em scripts/condutores/placas.mjs;
//   - questões "qual é a natureza desta infração?", a partir da tabela de infrações do CTB;
//   - resumos, aulas e informações gerais (scripts/condutores/materiais.mjs).
// Determinístico: rodar de novo gera os mesmos ids (respostas antigas continuam valendo).
// Saídas:
//   conteudo/condutores.json                                       app sem conta e offline (ids e4000000-…)
//   conteudo/placas/*.svg                                          desenhos das placas
//   supabase/migrations/20261202001500_formacao_condutores.sql     categoria, tabela de materiais, permissões
//   supabase/banco-de-questoes/condutores-01.sql                   questões (colar no SQL Editor)
// Uso: node scripts/gerar-condutores.mjs
import { writeFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { rng } from './banco/util.mjs';
import PLACAS from './condutores/placas.mjs';
import MATERIAIS from './condutores/materiais.mjs';
import LEGISLACAO from './condutores/questoes/legislacao.mjs';
import CIRCULACAO from './condutores/questoes/circulacao.mjs';
import DEFENSIVA from './condutores/questoes/defensiva.mjs';
import SOCORROS from './condutores/questoes/socorros.mjs';
import AMBIENTE from './condutores/questoes/ambiente.mjs';
import MECANICA from './condutores/questoes/mecanica.mjs';
import INFRACOES, { TABELA, NATUREZAS } from './condutores/questoes/infracoes.mjs';
import SINALIZACAO from './condutores/questoes/sinalizacao.mjs';
import PRATICAS from './condutores/questoes/praticas.mjs';

const root = new URL('..', import.meta.url);
const P = rel => new URL(rel, root).pathname;

// ---------------- Catálogo ----------------
export const AREA = { id: 6, name: 'Formação de Condutores (CNH)', position: 6 };
export const BOARD = { id: 90, name: 'Educa Mais · Formação de Condutores', kind: 'autoral' };
const MATERIAS = [
  [40, 'Legislação de Trânsito', '#1d4f9c', 'LEG'], [41, 'Placas e Sinalização', '#c8102e', 'PLA'], [42, 'Circulação e Conduta', '#0e7490', 'CIR'],
  [43, 'Direção Defensiva', '#15803d', 'DEF'], [44, 'Primeiros Socorros', '#b91c1c', 'SOC'], [45, 'Meio Ambiente e Cidadania', '#4d7c0f', 'AMB'],
  [46, 'Mecânica Básica', '#57534e', 'MEC'], [47, 'Infrações e Penalidades', '#a16207', 'INF'], [48, 'Situações Práticas', '#7c3aed', 'PRA']
];
const subjects = MATERIAS.map(([id, name, color], i) => ({ id, area_id: AREA.id, name, color, position: 60 + i }));
const sid = name => { const s = MATERIAS.find(m => m[1] === name); if (!s) throw new Error('Matéria desconhecida: ' + name); return s[0]; };
const sigla = id => MATERIAS.find(m => m[0] === id)[3];
const topics = [];
let nextTopic = 900;   // 900–999 reservados a esta área (o servidor cria os seus acima de 1000)
const topicId = (subject, name) => { let t = topics.find(x => x.subject_id === subject && x.name === name); if (!t) { t = { id: nextTopic++, subject_id: subject, parent_id: null, name }; topics.push(t); } return t.id; };

const NAO_OFICIAL = 'Não é questão oficial do DETRAN nem do Banco Nacional de Questões da SENATRAN.';
const fonte = f => `Questão autoral da Educa Mais · Formação de Condutores (2026). Fundamento: ${f}. ${NAO_OFICIAL}`.slice(0, 300);
const questoes = [];
const vistos = new Set();
let semente = 20261202;
const push = q => {
  if (vistos.has(q.statement)) throw new Error('Enunciado repetido: ' + q.statement.slice(0, 60));
  if (q.options.length !== 4 || new Set(q.options).size !== 4 || q.correct < 0 || q.correct > 3) throw new Error('Questão mal formada: ' + q.statement.slice(0, 60));
  vistos.add(q.statement); questoes.push(q);
};

// ---------------- 1) Escritas à mão ----------------
const BLOCOS = [...LEGISLACAO, ...SINALIZACAO, ...CIRCULACAO, ...DEFENSIVA, ...SOCORROS, ...AMBIENTE, ...MECANICA, ...INFRACOES, ...PRATICAS];
for (const b of BLOCOS) {
  const s = sid(b.subject), t = topicId(s, b.topic);
  for (const [dif, statement, alts, explanation, fundamento] of b.questoes) {
    if (alts.length !== 4) throw new Error('Precisa de 4 alternativas: ' + statement.slice(0, 60));
    const ordem = rng(semente++ * 7919).shuffle([0, 1, 2, 3]);
    push({ subject: s, topic: t, difficulty: dif, theme: b.topic, statement, explanation, options: ordem.map(i => alts[i]), correct: ordem.indexOf(0), source: fonte(fundamento) });
  }
}
const escritas = questoes.length;

// ---------------- 2) Placas ----------------
const sPla = sid('Placas e Sinalização');
const TOP_PLACA = { regulamentacao: 'Placas de regulamentação', advertencia: 'Placas de advertência', indicacao: 'Placas de indicação, serviços e obras' };
const imagem = p => `![Placa de trânsito](conteudo/placas/${p.file}.svg)`;
for (const p of PLACAS) {
  const r = rng(semente++ * 104729);
  const mesmas = PLACAS.filter(x => x.cat === p.cat && x.code !== p.code);
  const erradas = r.sample(mesmas, 3);
  const ordem = r.shuffle([p, ...erradas]);
  push({ subject: sPla, topic: topicId(sPla, TOP_PLACA[p.cat]), difficulty: p.cat === 'indicacao' ? 1 : 2, theme: TOP_PLACA[p.cat],
    statement: `Qual é o significado da placa abaixo?\n\n${imagem(p)}`, explanation: `${p.code.startsWith('R-') || p.code.startsWith('A-') ? p.code + ', ' : ''}${p.name}. ${p.desc}`,
    options: ordem.map(x => x.name), correct: ordem.indexOf(p), source: fonte(`Manual Brasileiro de Sinalização de Trânsito (CONTRAN), placa ${p.code}; desenho da Educa Mais`) });
}
// "Qual destas placas significa…?" (alternativas com imagem), para as placas de regulamentação e advertência
for (const p of PLACAS.filter(x => x.cat !== 'indicacao')) {
  const r = rng(semente++ * 15485863);
  const erradas = r.sample(PLACAS.filter(x => x.cat === p.cat && x.code !== p.code), 3);
  const ordem = r.shuffle([p, ...erradas]);
  push({ subject: sPla, topic: topicId(sPla, TOP_PLACA[p.cat]), difficulty: 3, theme: TOP_PLACA[p.cat],
    statement: `Qual destas placas significa "${p.name}"?`, explanation: `A placa correta é a ${p.code}. ${p.desc}`,
    options: ordem.map(imagem), correct: ordem.indexOf(p), source: fonte(`Manual Brasileiro de Sinalização de Trânsito (CONTRAN), placa ${p.code}; desenho da Educa Mais`) });
}

// ---------------- 3) Natureza das infrações ----------------
const sInf = sid('Infrações e Penalidades'), tNat = topicId(sInf, 'Natureza das infrações');
const PONTOS = { leve: 3, 'média': 4, grave: 5, 'gravíssima': 7 };
for (const [conduta, nat, art, obs] of TABELA) {
  push({ subject: sInf, topic: tNat, difficulty: 3, theme: 'Natureza das infrações',
    statement: `Segundo o Código de Trânsito Brasileiro, ${conduta} é infração de natureza:`,
    explanation: `${conduta[0].toUpperCase() + conduta.slice(1)} é infração ${nat} (CTB, ${art}) e soma ${PONTOS[nat]} pontos.${obs ? ' ' + obs : ''}`,
    options: [...NATUREZAS], correct: NATUREZAS.indexOf(nat), source: fonte(`CTB, ${art}`) });
}

// ---------------- Ids e códigos ----------------
const hex = (n, w) => n.toString(16).padStart(w, '0');
const qid = n => `e4000000-0000-4000-a000-${hex(n, 12)}`;
const oid = (n, p) => `e4000000-0000-4000-b000-${hex(n * 10 + p, 12)}`;
const cont = {};
questoes.forEach((q, i) => { q.n = i + 1; q.id = qid(q.n); const sg = sigla(q.subject); cont[sg] = (cont[sg] || 0) + 1; q.code = `CNH-${sg}-${String(cont[sg]).padStart(4, '0')}`; });

// ---------------- Materiais ----------------
const mid = n => `e4000000-0000-4000-c000-${hex(n, 12)}`;
const materiais = MATERIAIS.map((m, i) => ({ id: mid(i + 1), kind: m.kind, subject_id: m.subject ? sid(m.subject) : null, uf: m.uf || null, title: m.title, summary: m.summary || null, body: m.body,
  video_url: m.video_url || null, legal_basis: m.legal_basis || null, source_url: m.source_url || null, reviewed_at: m.reviewed_at || null, duration_min: m.duration_min || null,
  position: m.position || 0, status: 'published', updated_at: '2026-11-28T00:00:00.000Z' }));

// ---------------- Placas (arquivos) ----------------
mkdirSync(P('conteudo/placas'), { recursive: true });
for (const f of readdirSync(P('conteudo/placas'))) rmSync(P('conteudo/placas/' + f));
for (const p of PLACAS) writeFileSync(P(`conteudo/placas/${p.file}.svg`), p.svg + '\n');

// ---------------- JSON do app ----------------
const REGRAS = { questoes: 30, acertos: 20, minutos: 60, alternativas: 4, fonte: 'Resolução CONTRAN nº 1.020/2025, arts. 31 a 34', conferido_em: '2026-12-01' };
const app = {
  areas: [AREA], subjects, topics, boards: [BOARD], regras: REGRAS,
  placas: PLACAS.map(p => ({ code: p.code, file: p.file, cat: p.cat, name: p.name, desc: p.desc })),
  materiais,
  // [código, matéria, conteúdo, nível, dificuldade, tema, enunciado, resolução, dica, alternativas, correta, banca, ano, referência]
  q: questoes.map(q => [q.code, q.subject, q.topic, 'cnh', q.difficulty, q.theme, q.statement, q.explanation, null, q.options, q.correct, BOARD.id, 2026, q.source])
};
writeFileSync(P('conteudo/condutores.json'), JSON.stringify(app));
// Lista das placas para a tela (pequena; fica no cache do app para funcionar offline)
writeFileSync(P('js/data/placas-cnh.js'), '// Gerado por scripts/gerar-condutores.mjs (não edite à mão). Placas desenhadas pela Educa Mais em conteudo/placas/.\nexport default ' + JSON.stringify(app.placas, null, 0).replace(/\},\{/g, '},\n  {') + ';\n');

// ---------------- SQL ----------------
const lit = v => v == null ? 'null' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
const ESQUEMA = `-- =====================================================================
-- Educa Mais · Migração 15: área "Formação de Condutores" (preparação para a prova teórica do DETRAN).
-- Gerado por scripts/gerar-condutores.mjs. Não apaga nada; pode rodar de novo.
--  - nível de questão "cnh" e perfil de estudo "cnh";
--  - parte "condutores" que a administração libera ou bloqueia por aluno;
--  - tabela driver_materials (resumos, aulas, regras por estado), editável pelo painel;
--  - regras da prova (app_settings.cnh_regras), editáveis pelo painel;
--  - área, matérias, conteúdos e banca autoral da categoria.
-- As questões ficam em supabase/banco-de-questoes/condutores-01.sql.
-- =====================================================================

alter table public.questions drop constraint if exists questions_level_check;
alter table public.questions add constraint questions_level_check check (level in ('fundamental', 'medio', 'enem', 'concurso', 'cnh'));
alter table public.profiles drop constraint if exists profiles_study_profile_check;
alter table public.profiles add constraint profiles_study_profile_check check (study_profile in ('enem', 'medio', 'fundamental', 'concurso', 'cnh'));

alter table public.student_controls drop constraint if exists student_controls_blocked_features_check;
alter table public.student_controls add constraint student_controls_blocked_features_check check (blocked_features <@ array[
  'questoes', 'flashcards', 'plano', 'foco', 'anotacoes', 'desempenho', 'resultados', 'redacao', 'aulas', 'materiais', 'turmas', 'duvidas', 'condutores',
  'prof_banco', 'prof_listas', 'prof_turmas', 'prof_pdf', 'prof_pesquisa', 'prof_banco_geral']);

-- ---------------------------------------------------------------------
-- Materiais da Formação de Condutores
-- ---------------------------------------------------------------------
create table if not exists public.driver_materials (
  id           uuid primary key default gen_random_uuid(),
  kind         text not null check (kind in ('resumo', 'aula', 'regra_estadual', 'aviso')),
  subject_id   bigint references public.subjects (id) on delete set null,
  uf           text check (uf ~ '^[A-Z]{2}$'),                         -- só para regras de um estado (vazio = nacional)
  title        text not null check (char_length(btrim(title)) between 2 and 160),
  summary      text check (char_length(summary) <= 600),
  body         text not null default '' check (char_length(body) <= 60000),
  video_url    text check (video_url ~ '^https://[^\\s<>"]{4,490}$'),
  legal_basis  text check (char_length(legal_basis) <= 300),          -- fundamento legal (CTB, resolução)
  source_url   text check (source_url ~ '^https://[^\\s<>"]{4,490}$'), -- link oficial (DETRAN, SENATRAN, CONTRAN)
  reviewed_at  date,                                                  -- última conferência com a legislação
  duration_min smallint check (duration_min between 1 and 600),
  position     integer not null default 0,
  status       text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_by   uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists driver_materials_order_idx on public.driver_materials (kind, subject_id, position);
comment on table public.driver_materials is 'Resumos, aulas e regras por estado da área Formação de Condutores. Edição: content.manage.';

drop trigger if exists touch_driver_materials on public.driver_materials;
create trigger touch_driver_materials before update on public.driver_materials for each row execute function public.touch_updated_at();
drop trigger if exists set_created_by on public.driver_materials;
create trigger set_created_by before insert on public.driver_materials for each row execute function public.set_created_by();
drop trigger if exists audit_driver_materials on public.driver_materials;
create trigger audit_driver_materials after insert or update or delete on public.driver_materials for each row execute function public.audit_trg();

alter table public.driver_materials enable row level security;
grant select, insert, update, delete on public.driver_materials to authenticated;
drop policy if exists driver_materials_read on public.driver_materials;
create policy driver_materials_read on public.driver_materials for select to authenticated
  using (((select public.is_active()) and status = 'published' and not (select public.feature_blocked('condutores')))
         or (select public.has_permission('content.manage')) or (select public.has_permission('teacher.area')));
drop policy if exists driver_materials_insert on public.driver_materials;
create policy driver_materials_insert on public.driver_materials for insert to authenticated with check ((select public.has_permission('content.manage')));
drop policy if exists driver_materials_update on public.driver_materials;
create policy driver_materials_update on public.driver_materials for update to authenticated
  using ((select public.has_permission('content.manage'))) with check ((select public.has_permission('content.manage')));
drop policy if exists driver_materials_delete on public.driver_materials;
create policy driver_materials_delete on public.driver_materials for delete to authenticated using ((select public.has_permission('content.manage')));

-- Regras da prova teórica (a administração atualiza quando a legislação mudar)
insert into public.app_settings (key, value, description, is_public) values
  ('cnh_regras', ${lit(JSON.stringify(REGRAS))}::jsonb, 'Formação de Condutores: questões, acertos mínimos e tempo do simulado completo, com a fonte legal.', true)
on conflict (key) do nothing;
`;
const mig = [ESQUEMA,
  '-- Área, matérias, conteúdos e banca autoral',
  `insert into public.areas (id, name, position) overriding system value values (${AREA.id}, ${lit(AREA.name)}, ${AREA.position}) on conflict (id) do nothing;`,
  'insert into public.subjects (id, area_id, name, color, position) overriding system value values',
  subjects.map(s => `  (${s.id}, ${s.area_id}, ${lit(s.name)}, ${lit(s.color)}, ${s.position})`).join(',\n') + '\non conflict (id) do nothing;',
  'insert into public.topics (id, subject_id, parent_id, name) overriding system value values',
  topics.map(t => `  (${t.id}, ${t.subject_id}, null, ${lit(t.name)})`).join(',\n') + '\non conflict (id) do nothing;',
  `insert into public.exam_boards (id, name, kind) overriding system value values (${BOARD.id}, ${lit(BOARD.name)}, ${lit(BOARD.kind)}) on conflict (id) do nothing;`,
  '',
  '-- Resumos, aulas e informações gerais (a administração edita pelo painel)',
  'insert into public.driver_materials (id, kind, subject_id, uf, title, summary, body, video_url, legal_basis, source_url, reviewed_at, duration_min, position, status, updated_at) values',
  materiais.map(m => `  (${lit(m.id)}, ${lit(m.kind)}, ${m.subject_id ?? 'null'}, ${lit(m.uf)}, ${lit(m.title)}, ${lit(m.summary)}, ${lit(m.body)}, ${lit(m.video_url)}, ${lit(m.legal_basis)}, ${lit(m.source_url)}, ${lit(m.reviewed_at)}, ${m.duration_min ?? 'null'}, ${m.position}, 'published', ${lit(m.updated_at)})`).join(',\n') + '\non conflict (id) do nothing;'
];
writeFileSync(P('supabase/migrations/20261202001500_formacao_condutores.sql'), mig.join('\n') + '\n');

const now = '2026-11-28T00:00:00.000Z';
const sq = [`-- Educa Mais · Formação de Condutores: ${questoes.length} questões AUTORAIS (gerado por scripts/gerar-condutores.mjs)`,
  '-- Rode DEPOIS da migração 20261202001500_formacao_condutores.sql. Cole no Supabase > SQL Editor e clique em Run. Pode rodar de novo sem duplicar nada.',
  'begin;',
  'insert into public.questions (id, code, subject_id, topic_id, level, difficulty, board_id, year, qtype, theme, statement, explanation, hint, source, status, updated_at) values',
  questoes.map(q => `  (${lit(q.id)}, ${lit(q.code)}, ${q.subject}, ${q.topic}, 'cnh', ${q.difficulty}, ${BOARD.id}, 2026, 'multiple_choice', ${lit(q.theme)}, ${lit(q.statement)}, ${lit(q.explanation)}, null, ${lit(q.source)}, 'published', ${lit(now)})`).join(',\n') + '\non conflict (id) do nothing;',
  'insert into public.question_options (id, question_id, position, body, is_correct) values',
  questoes.flatMap(q => q.options.map((o, i) => `  (${lit(oid(q.n, i))}, ${lit(q.id)}, ${i}, ${lit(o)}, ${i === q.correct})`)).join(',\n') + '\non conflict (id) do nothing;',
  'commit;'];
writeFileSync(P('supabase/banco-de-questoes/condutores-01.sql'), sq.join('\n') + '\n');

const por = f => questoes.reduce((m, q) => (m[f(q)] = (m[f(q)] || 0) + 1, m), {});
console.log(`ok: ${questoes.length} questões (${escritas} escritas à mão), ${PLACAS.length} placas, ${materiais.length} materiais, ${topics.length} conteúdos`);
console.log('por matéria:', por(q => MATERIAS.find(m => m[0] === q.subject)[1]));
console.log('gabarito A/B/C/D:', por(q => 'ABCD'[q.correct]));
