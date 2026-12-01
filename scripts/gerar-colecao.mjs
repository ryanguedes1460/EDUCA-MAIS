// Gera a COLEÇÃO CURADA 2.4 da Educa Mais (conteudo/colecao.json): questões AUTORAIS para o
// Ensino Fundamental (1º ao 9º ano), o Ensino Médio e a preparação para o ENEM e vestibulares.
//   - questões escritas à mão (scripts/provas/colecao24/*.mjs), com gabarito e explicação;
//   - famílias de Matemática do fundamental com números (a conta é feita pelo próprio código).
// Não depende de internet e é determinístico: rodar de novo gera o mesmo arquivo, com os mesmos ids.
// Saídas:
//   conteudo/colecao.json                                     (o app usa sem conta e offline; ids e3000000-…)
//   supabase/migrations/20261201001400_catalogo_colecao.sql   (matéria Ciências e conteúdos novos)
//   supabase/banco-de-questoes/colecao-NN.sql                 (colar no SQL Editor, uma parte por vez)
// Uso: node scripts/gerar-colecao.mjs
import { writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { rng } from './banco/util.mjs';
import { ETAPA, NIVEL, conferir } from './provas/colecao24/base.mjs';
import PORTUGUES from './provas/colecao24/portugues.mjs';
import MATEMATICA, { FAMILIAS_MAT } from './provas/colecao24/matematica.mjs';
import CIENCIAS from './provas/colecao24/ciencias.mjs';
import HUMANAS from './provas/colecao24/humanas.mjs';
import INGLES from './provas/colecao24/ingles.mjs';
import MEDIO_ENEM from './provas/colecao24/medio-enem.mjs';
import EXTRA from './provas/colecao24/extra.mjs';

const root = new URL('..', import.meta.url);
const P = rel => new URL(rel, root).pathname;
const ler = f => JSON.parse(readFileSync(P(f)));
const cat = ler('conteudo/catalogo.json'), banco = ler('conteudo/banco.json'), provas = ler('conteudo/provas.json');

// ---------------- Catálogo ----------------
const NOVAS_MATERIAS = [{ id: 23, area: 3, name: 'Ciências', color: '#0f766e' }];
const subjects = [...cat.subjects, ...banco.subjects, ...provas.subjects].map(s => ({ id: s.id, name: s.name })).concat(NOVAS_MATERIAS);
const topics = [
  ...cat.topics.map(t => ({ id: t.id, subject: t.subject, parent: t.parent ?? null, name: t.name })),
  ...[...banco.topics, ...provas.topics].map(t => ({ id: t.id, subject: t.subject_id, parent: t.parent_id ?? null, name: t.name }))
];
const novosTopicos = [];
let nextTopic = 700;   // provas.json usa 400–624; o servidor cria os seus acima de 1000
const sid = name => { const s = subjects.find(x => x.name === name); if (!s) throw new Error('Matéria desconhecida: ' + name); return s.id; };
function topicId(subjectId, [pai, filho]) {
  let p = topics.find(t => t.subject === subjectId && t.name === pai && !t.parent);
  if (!p) { p = { id: nextTopic++, subject: subjectId, parent: null, name: pai }; topics.push(p); novosTopicos.push(p); }
  let f = topics.find(t => t.subject === subjectId && t.name === filho && t.parent === p.id);
  if (!f) { f = { id: nextTopic++, subject: subjectId, parent: p.id, name: filho }; topics.push(f); novosTopicos.push(f); }
  return f.id;
}
const SIGLA = { 'Português': 'POR', 'Inglês': 'ING', 'Matemática': 'MAT', 'Biologia': 'BIO', 'Física': 'FIS', 'Química': 'QUI', 'História': 'HIS', 'Geografia': 'GEO', 'Literatura': 'LIT', 'Sociologia': 'SOC', 'Filosofia': 'FIL', 'Ciências': 'CIE', 'Artes': 'ART', 'Educação Física': 'EDF', 'Espanhol': 'ESP' };
const fonte = (etapa, unidade) => `Questão autoral da Educa Mais (coleção 2.4) · ${ETAPA(etapa)} · ${typeof etapa === 'number' ? 'BNCC, unidade temática' : 'Área'}: ${unidade}. Não é uma questão oficial.`;

// Enunciados que já existem nos outros arquivos não entram de novo
const vistos = new Set([...banco.q, ...provas.q].map(q => q[6]));
const ruim = /NaN|undefined|Infinity|null|\[object/;
const questoes = [];
let repetidas = 0;

// ---------------- 1) Questões escritas à mão ----------------
const blocos = [...PORTUGUES, ...MATEMATICA, ...CIENCIAS, ...HUMANAS, ...INGLES, ...MEDIO_ENEM, ...EXTRA].map(conferir);
let semente = 20261201;
for (const b of blocos) {
  const s = sid(b.subject), t = topicId(s, b.topic);
  for (const [etapa, dif, statement, alts, explanation] of b.questoes) {
    if (vistos.has(statement)) { repetidas++; continue; }
    vistos.add(statement);
    // Embaralha as alternativas de forma fixa (a correta é a primeira na fonte)
    const r = rng(semente++ * 7919);
    const ordem = r.shuffle([0, 1, 2, 3, 4]);
    questoes.push({ subject: s, sigla: SIGLA[b.subject], topic: t, level: NIVEL(etapa), difficulty: dif, theme: b.topic[1], statement, explanation, hint: null, options: ordem.map(i => alts[i]), correct: ordem.indexOf(0), source: fonte(etapa, b.unidade), etapa });
  }
}
const escritas = questoes.length;

// ---------------- 2) Famílias de Matemática do fundamental ----------------
for (const fam of FAMILIAS_MAT) {
  const s = sid(fam.subject), t = topicId(s, fam.topic);
  const r = rng(semente++ * 104729);
  let feitas = 0;
  for (let tent = 0; feitas < fam.n && tent < fam.n * 10; tent++) {
    const q = fam.make(r, tent);
    if (!q || vistos.has(q.statement)) continue;
    if (q.options.length !== 5 || new Set(q.options).size !== 5 || q.correct < 0) throw new Error('Questão mal formada em ' + fam.topic[1]);
    if (ruim.test(q.statement + q.explanation + q.options.join('|'))) continue;
    vistos.add(q.statement); feitas++;
    questoes.push({ subject: s, sigla: 'MAT', topic: t, level: 'fundamental', difficulty: fam.difficulty, theme: fam.topic[1], statement: q.statement, explanation: q.explanation, hint: q.hint || null, options: q.options, correct: q.correct, source: fonte(fam.ano, fam.unidade), etapa: fam.ano });
  }
}

// ---------------- Saídas ----------------
const hex = (n, w) => n.toString(16).padStart(w, '0');
const qid = n => `e3000000-0000-4000-a000-${hex(n, 12)}`;
const oid = (n, p) => `e3000000-0000-4000-b000-${hex(n * 10 + p, 12)}`;
const contador = {};
const todas = questoes.map((q, i) => {
  contador[q.sigla] = (contador[q.sigla] || 0) + 1;
  return { ...q, code: `C24-${q.sigla}-${String(contador[q.sigla]).padStart(5, '0')}`, id: qid(i + 1), n: i + 1 };
});
const app = {
  versao: 1,
  boards: [],
  subjects: NOVAS_MATERIAS.map((s, i) => ({ id: s.id, area_id: s.area, name: s.name, color: s.color, position: 30 + i })),
  topics: novosTopicos.map(t => ({ id: t.id, subject_id: t.subject, parent_id: t.parent, name: t.name })),
  // [código, matéria, conteúdo, nível, dificuldade, tema, enunciado, resolução, dica, alternativas, correta, banca, ano, referência]
  q: todas.map(q => [q.code, q.subject, q.topic, q.level, q.difficulty, q.theme, q.statement, q.explanation, q.hint, q.options, q.correct, 1, 2026, q.source])
};
writeFileSync(P('conteudo/colecao.json'), JSON.stringify(app));

const lit = v => v == null ? 'null' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
const mig = [
  '-- Gerado por scripts/gerar-colecao.mjs. Matéria Ciências (ensino fundamental) e conteúdos da coleção curada 2.4.',
  'insert into public.subjects (id, area_id, name, color, position) overriding system value values',
  app.subjects.map(s => `  (${s.id}, ${s.area_id}, ${lit(s.name)}, ${lit(s.color)}, ${s.position})`).join(',\n') + '\non conflict (id) do nothing;',
  'insert into public.topics (id, subject_id, parent_id, name) overriding system value values',
  app.topics.filter(t => !t.parent_id).concat(app.topics.filter(t => t.parent_id)).map(t => `  (${t.id}, ${t.subject_id}, ${t.parent_id ?? 'null'}, ${lit(t.name)})`).join(',\n') + '\non conflict (id) do nothing;'
];
writeFileSync(P('supabase/migrations/20261201001400_catalogo_colecao.sql'), mig.join('\n') + '\n');

const dir = P('supabase/banco-de-questoes/');
for (const f of readdirSync(dir).filter(f => f.startsWith('colecao-'))) rmSync(dir + f);
// Mesma data das provas: quem já tem os arquivos no aparelho não baixa estas questões de novo do servidor
const now = '2026-11-28T00:00:00.000Z';
const POR_PARTE = 500;
const partes = Math.ceil(todas.length / POR_PARTE);
for (let p = 0; p < partes; p++) {
  const lote = todas.slice(p * POR_PARTE, (p + 1) * POR_PARTE);
  const s = [`-- Educa Mais · coleção curada 2.4 (fundamental, médio e ENEM), parte ${p + 1} de ${partes} (gerado por scripts/gerar-colecao.mjs)`,
    '-- Cole no Supabase > SQL Editor e clique em Run. Pode rodar de novo sem duplicar nada.',
    'begin;',
    'insert into public.questions (id, code, subject_id, topic_id, level, difficulty, board_id, year, qtype, theme, statement, explanation, hint, source, status, updated_at) values',
    lote.map(q => `  (${lit(q.id)}, ${lit(q.code)}, ${q.subject}, ${q.topic}, ${lit(q.level)}, ${q.difficulty}, 1, 2026, 'multiple_choice', ${lit(q.theme)}, ${lit(q.statement)}, ${lit(q.explanation)}, ${lit(q.hint)}, ${lit(q.source)}, 'published', ${lit(now)})`).join(',\n') + '\non conflict (id) do nothing;',
    'insert into public.question_options (id, question_id, position, body, is_correct) values',
    lote.flatMap(q => q.options.map((o, i) => `  (${lit(oid(q.n, i))}, ${lit(q.id)}, ${i}, ${lit(o)}, ${i === q.correct})`)).join(',\n') + '\non conflict (id) do nothing;',
    'commit;'];
  writeFileSync(`${dir}colecao-${String(p + 1).padStart(2, '0')}.sql`, s.join('\n') + '\n');
}

// Resumo
const por = (f) => todas.reduce((m, q) => (m[f(q)] = (m[f(q)] || 0) + 1, m), {});
const nome = id => subjects.find(s => s.id === id).name;
console.log(`ok: ${todas.length} questões (${escritas} escritas à mão, ${todas.length - escritas} de Matemática com números), ${novosTopicos.length} conteúdos novos, ${partes} partes SQL, ${repetidas} repetidas puladas`);
console.log('por nível:', por(q => q.level));
console.log('por dificuldade:', por(q => q.difficulty));
console.log('por matéria:', por(q => nome(q.subject)));
console.log('fundamental por ano:', por(q => typeof q.etapa === 'number' ? q.etapa + 'º' : q.etapa));
