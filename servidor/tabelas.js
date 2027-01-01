// Regras de cada tabela: quem lê, quem grava e o que o servidor confere antes de aceitar.
//   ler / alterar / apagar  → pedaço de SQL que diz quais linhas a pessoa alcança
//   inserir / aceitar       → confere a linha nova (depois de "antes")
//   antes                   → completa ou corrige as linhas; pode recusar
//   estudo: true            → dado de estudo da própria pessoa (a última edição vence)
//   auditar / conteudo      → registra na auditoria / avisa os aparelhos que o conteúdo mudou
import { COLUNAS } from './colunas.js';
import { Erro, agora, uuid, lit, linhas, linha, negar, paraBusca, limitar, data } from './comum.js';
import { PARTES, meu, meuAtivo, se, listaVisivel, naTurma, donoDaTurma, lerQuestao, editarQuestao, lerQuestaoId, editarQuestaoId, liberado, planoInclui } from './contexto.js';

const COR = /^#[0-9a-fA-F]{6}$/, LINK = /^https:\/\/[^\s<>"]{4,490}$/, CAMINHO = /^[A-Za-z0-9/_.-]{3,200}$/, APARELHO = /^[A-Za-z0-9-]{8,64}$/, CODIGO = /^[a-z][a-z0-9_]{1,30}$/, FACULDADE = /^ies:[1-9][0-9]{0,6}$/;
const lista = max => v => Array.isArray(v) && v.length <= max && v.every(x => typeof x === 'string' && x.length <= 80);
const objeto = max => v => v && typeof v === 'object' && !Array.isArray(v) && JSON.stringify(v).length <= max;

const estudo = (mais = {}) => ({ estudo: true, ler: meuAtivo, alterar: meuAtivo, apagar: meuAtivo, ...mais });
const soInsere = (mais = {}) => ({ estudo: true, soInsere: true, ler: meuAtivo, ...mais });
const catalogo = (mais = {}) => ({
  ler: c => c.ativo ? '1' : '0', inserir: c => c.pode('content.manage'), alterar: c => se(c, 'content.manage'), apagar: c => se(c, 'content.manage'),
  toca: true, auditar: true, conteudo: true, ...mais
});
const gestao = c => c.pode('users.manage');

const TABELAS = {
  // ---------- estudo ----------
  user_settings: estudo({ apagar: undefined, pk: ['user_id'], confere: { color_primary: COR, color_secondary: COR, color_accent: COR, home_sections: lista(30), custom_themes: v => Array.isArray(v) && v.length <= 12 && JSON.stringify(v).length < 8000, study_goal: objeto(6000) } }),
  decks: estudo({ confere: { color: COR } }),
  flashcards: estudo({ limite: ['flashcards', 3000, 3600], confere: { interval_days: v => v >= 0 && v <= 36500 }, padrao: { due_at: agora } }),
  flashcard_reviews: soInsere({ limite: ['reviews', 5000, 3600], padrao: { reviewed_at: agora } }),
  notes: estudo({ limite: ['notes', 600, 3600] }),
  plan_tasks: estudo({ confere: { start_time: /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, done_on: /^\d{4}-\d\d-\d\d$/ } }),
  goals: estudo({ pk: ['user_id', 'kind'] }),
  favorites: estudo({ pk: ['user_id', 'question_id'] }),
  exam_attempts: estudo({ padrao: { started_at: agora }, confere: { filters: objeto(4000) }, antes: conferirLista }),
  answers: soInsere({ limite: ['answers', 1500, 3600], padrao: { answered_at: agora }, antes: corrigirRespostas, depois: recontarProvas }),
  study_sessions: soInsere(),
  app_usage: estudo({ antes: (c, ls) => { for (const { novo: n } of ls) if (n.ended_at < n.started_at || Date.parse(n.ended_at) - Date.parse(n.started_at) > 864e5) throw new Erro('violates check constraint "app_usage_check"', '23514'); } }),
  lesson_progress: estudo({ pk: ['user_id', 'lesson_id'], ler: (c, a) => gestao(c) ? '1' : meuAtivo(c, a) }),

  // ---------- conta ----------
  profiles: {
    ler: (c, a) => c.pode('users.view') ? '1' : meu(c, a, 'id'), alterar: (c, a) => c.ativo ? meu(c, a, 'id') : '0', colunasAlterar: ['display_name', 'study_profile', 'school_year', 'last_seen_at'], toca: true
  },
  student_controls: { pk: ['user_id'], ler: (c, a) => gestao(c) ? '1' : meu(c, a), confere: { blocked_features: v => Array.isArray(v) && v.every(x => PARTES.includes(x)) } },
  login_sessions: { ler: meu, inserir: (c, n) => n.user_id === c.uid, alterar: meu, colunasAlterar: ['last_seen_at', 'ended_at'], padrao: { user_id: c => c.uid, started_at: agora, last_seen_at: agora }, confere: { device_id: APARELHO } },
  activity_log: {
    ler: c => c.pode('users.view') || c.pode('audit.view') ? '1' : '0', inserir: c => c.ativo, limite: ['activity', 1500, 3600],
    confere: { action: /^[a-z][a-z0-9_.]{1,40}$/, details: objeto(2000), device_id: APARELHO },
    antes(c, ls) {
      for (const { novo: n } of ls) {
        n.user_id = c.uid; n.created_at = agora(); n.details ??= {};
        // data do aparelho: aceita até 7 dias para trás (ações feitas sem internet), nunca no futuro
        const t = Date.parse(n.at); if (!t || t > Date.now() + 3e5 || t < Date.now() - 7 * 864e5) n.at = agora();
      }
    }
  },

  // ---------- conteúdo ----------
  areas: catalogo(), subjects: catalogo({ confere: { color: COR } }), exam_boards: catalogo(),
  topics: catalogo({ aceitar: (c, n) => n.parent_id == null || n.parent_id !== n.id }),
  driver_materials: catalogo({
    ler: (c, a) => c.pode('content.manage') || c.professor ? '1' : !c.ativo || c.bloqueada('condutores') ? '0' : `${a}.status = 'published'`,
    padrao: { id: uuid, created_by: c => c.uid }, confere: { uf: /^[A-Z]{2}$/, video_url: LINK, source_url: LINK, reviewed_at: /^\d{4}-\d\d-\d\d$/ }
  }),
  questions: {
    ler: lerQuestao, alterar: editarQuestao, aceitar: podeGravarQuestao, inserir: (c, n) => c.pode('content.manage') || (c.professor && n.owner_id === c.uid && n.visibility === 'private'),
    apagar: editarQuestao, toca: true, auditar: true, conteudo: true, padrao: { id: uuid, status: () => 'draft', visibility: () => 'public', qtype: () => 'multiple_choice', difficulty: () => 2, opcoes: () => [] },
    confere: { code: /^[A-Z0-9-]{3,30}$/, image_path: CAMINHO }, antes: prepararQuestoes, depois: guardarVersoes, internas: ['opcoes', 'busca'], antesDeApagar: naoApagarBanco,
    relacoes: { question_options: ['varios', (p, e) => `${e}.question_id = ${p}.id`] }
  },
  question_options: { visao: true, ler: (c, a) => lerQuestaoId(c, a + '.question_id') },
  question_revisions: { ler: (c, a) => editarQuestaoId(c, a + '.question_id') },
  materials: {
    ler: (c, a) => c.pode('content.manage') ? '1' : !c.ativo ? '0' : `(${a}.status = 'published' AND ${a}.access = 'authenticated' AND ${liberado('material', a, 'visibility', c.uid, c.perfil)})`,
    inserir: c => c.pode('content.manage'), alterar: c => se(c, 'content.manage'), apagar: c => se(c, 'content.manage'), toca: true, auditar: true, padrao: { id: uuid, created_by: c => c.uid }, confere: { storage_path: CAMINHO }
  },
  lessons: {
    ler: (c, a) => c.pode('content.manage') ? '1' : c.uid ? `(${a}.status = 'published' AND ${liberado('lesson', a, 'access', c.uid, c.perfil)})` : '0',
    inserir: c => c.pode('content.manage'), alterar: c => se(c, 'content.manage'), apagar: c => se(c, 'content.manage'), toca: true, auditar: true, padrao: { id: uuid, created_by: c => c.uid },
    confere: { pre_codes: lista(50), post_codes: lista(50) },
    aceitar(c, n) {
      const r = { youtube: /^[A-Za-z0-9_-]{6,20}$/, vimeo: /^[0-9]{5,12}$/, arquivo: CAMINHO, link: LINK }[n.video_provider];
      return n.video_provider == null || !!r?.test(n.video_ref || '');
    }
  },
  question_comments: {
    ler: (c, a) => c.pode('content.manage') ? '1' : !c.ativo ? '0' : `((${a}.status = 'visible' OR ${meu(c, a)}) AND ${lerQuestaoId(c, a + '.question_id')})`,
    inserir: async (c, n) => c.ativo && !(c.perfil.role === 'student' && c.perfil.pending) && n.user_id === c.uid && (await config(c, 'comentarios_ativos')) !== false, alterar: c => se(c, 'content.manage'), colunasAlterar: ['status'],
    apagar: (c, a) => c.pode('content.manage') ? '1' : meu(c, a), limite: ['comments', 30, 3600], padrao: { id: uuid, user_id: c => c.uid }, relacoes: { questions: ['um', (p, e) => `${e}.id = ${p}.question_id`] }
  },
  app_settings: {
    pk: ['key'], publica: true, ler: (c, a) => c.pode('settings.manage') ? '1' : `${a}.is_public = 1`, inserir: c => c.pode('settings.manage'), alterar: c => se(c, 'settings.manage'), apagar: c => se(c, 'settings.manage'),
    toca: true, auditar: true, conteudo: true, confere: { key: /^[a-z][a-z0-9_.]{1,60}$/ }, antes: (c, ls) => { for (const l of ls) l.novo.updated_by = c.uid; }
  },
  roles: {
    ler: c => c.ativo ? '1' : '0', inserir: c => c.pode('roles.manage'), alterar: c => se(c, 'roles.manage'), apagar: c => se(c, 'roles.manage'), toca: true, auditar: true,
    confere: { id: CODIGO, permissions: lista(60) },
    antes(c, ls) {
      for (const { novo: n, antigo: v } of ls) {
        if (!v) { n.is_system = false; continue; }
        if (v.id === 'admin' && !n.permissions.includes('*')) negar('A categoria Administrador precisa manter acesso total.');
        n.is_system = v.is_system; n.id = v.id;
      }
    },
    antesDeApagar: (c, ls) => { if (ls.some(l => l.is_system)) negar('Esta categoria é do sistema e não pode ser apagada.'); }
  },

  // ---------- professores, turmas e listas ----------
  teacher_requests: { pk: ['user_id'], ler: (c, a) => gestao(c) ? '1' : meu(c, a) },
  classes: {
    ler: (c, a) => c.pode('content.manage') ? '1' : `(${c.professor ? meu(c, a, 'owner_id') + ' OR ' : ''}${naTurma(c, a + '.id')})`, ...daPessoa(), limite: ['classes', 30, 3600],
    padrao: { id: uuid, owner_id: c => c.uid, join_code: () => uuid().replace(/-/g, '').slice(0, 8).toUpperCase() }, confere: { join_code: /^[A-Z0-9]{6,12}$/ },
    relacoes: { class_members: ['varios', (p, e) => `${e}.class_id = ${p}.id`] }
  },
  class_members: {
    pk: ['class_id', 'user_id'], ler: (c, a) => c.pode('content.manage') ? '1' : `(${meu(c, a)} OR ${donoDaTurma(c, a + '.class_id')})`,
    alterar: (c, a) => `(${meu(c, a)} OR ${donoDaTurma(c, a + '.class_id')})`, colunasAlterar: ['share_progress', 'status'], toca: true,
    conteudo: true, aceitar: (c, n) => (n.user_id === c.uid ? ['active', 'left'] : ['active', 'removed']).includes(n.status),
    antes(c, ls) {
      for (const { novo: n, antigo: v } of ls) {
        if (n.user_id !== c.uid) n.share_progress = v.share_progress;                       // o professor não liga o compartilhamento por conta própria
        else if (v.status === 'removed') negar();                                           // quem foi removido não volta sozinho
      }
    }
  },
  lists: {
    ler: (c, a) => c.pode('content.manage') ? '1' : `(${c.professor ? meu(c, a, 'owner_id') + ' OR ' : ''}(${a}.status = 'published' AND ${listaVisivel(c, a + '.id')}))`, ...daPessoa(), limite: ['lists', 120, 3600],
    padrao: { id: uuid, owner_id: c => c.uid },
    relacoes: { list_items: ['varios', (p, e) => `${e}.list_id = ${p}.id`], list_assignments: ['varios', (p, e) => `${e}.list_id = ${p}.id`] }
  },
  list_items: {
    pk: ['list_id', 'question_id'], ler: (c, a) => `(${minhaLista(c, a + '.list_id')} OR ${listaVisivel(c, a + '.list_id')})`,
    inserir: () => true, alterar: (c, a) => minhaLista(c, a + '.list_id'), apagar: (c, a) => minhaLista(c, a + '.list_id'), antes: conferirItens, conteudo: true,
    relacoes: { questions: ['um', (p, e) => `${e}.id = ${p}.question_id`] }
  },
  list_assignments: {
    ler: (c, a) => `(${meuEnvio(c, a)} OR (${naTurma(c, a + '.class_id')} AND ${a}.opens_at <= ${lit(c.agora)}))`, alterar: meuEnvio, apagar: meuEnvio, inserir: () => true, auditar: true, conteudo: true,
    padrao: { id: uuid, created_by: c => c.uid, opens_at: agora }, antes: conferirEnvios, aceitar: (c, n) => n.due_at == null || n.due_at > n.opens_at
  },
  correction_requests: {
    ler: (c, a) => c.pode('content.manage') ? '1' : meu(c, a, 'requested_by'), auditar: true, limite: ['corrections', 30, 3600], padrao: { id: uuid, requested_by: c => c.uid, status: () => 'open' },
    inserir: async (c, n) => c.professor && n.requested_by === c.uid && n.status === 'open' && n.resolved_by == null && n.response == null
      && !!(await linha(c.db, `SELECT 1 FROM questions q WHERE q.id = ? AND ${lerQuestao(c, 'q')}`, n.question_id)),
    relacoes: { questions: ['um', (p, e) => `${e}.id = ${p}.question_id`] }
  },

  // ---------- administração de alunos ----------
  student_groups: { ler: c => se(c, 'users.manage'), inserir: gestao, alterar: c => se(c, 'users.manage'), apagar: c => se(c, 'users.manage'), toca: true, auditar: true, padrao: { id: uuid } },
  student_group_members: { pk: ['group_id', 'user_id'], ler: (c, a) => gestao(c) ? '1' : meu(c, a), inserir: gestao, apagar: c => se(c, 'users.manage'), padrao: { added_at: agora } },
  access_rules: { ler: c => se(c, 'users.manage'), apagar: c => se(c, 'users.manage') },
  doubts: {
    ler: (c, a) => gestao(c) ? '1' : meuAtivo(c, a), inserir: c => c.ativo, alterar: (c, a) => gestao(c) ? '1' : meuAtivo(c, a), limite: ['doubts', 20, 86400],
    padrao: { id: uuid, recipient: () => 'professor', kind: () => 'duvida' }, antes: conferirDuvidas, toca: true
  },

  // ---------- planos ----------
  plans: { publica: true, ler: (c, a) => c.pode('settings.manage') ? '1' : `${a}.active = 1` },
  subscriptions: { ler: (c, a) => gestao(c) ? '1' : `(${meu(c, a, 'owner_id')} OR ${a}.id IN (SELECT subscription_id FROM subscription_members WHERE user_id = ${lit(c.uid)}))` },
  subscription_members: { pk: ['subscription_id', 'user_id'], ler: (c, a) => gestao(c) ? '1' : `(${meu(c, a)} OR ${a}.subscription_id IN (SELECT id FROM subscriptions WHERE owner_id = ${lit(c.uid)}))` },
  payments: { ler: (c, a) => gestao(c) ? '1' : meu(c, a) },
  vestibular_cards: { pk: ['code'], ler: async c => await planoInclui(c, 'vestibular') ? '1' : '0' },
  vestibular_profiles: {
    pk: ['user_id'], ler: meu, inserir: async (c, n) => n.user_id === c.uid && planoInclui(c, 'vestibular'), alterar: meu, aceitar: c => planoInclui(c, 'vestibular'), apagar: meu, toca: true,
    padrao: { user_id: c => c.uid }, confere: { faculdades: v => lista(5)(v) && v.length >= 1, dificuldades: lista(12) }
  },
  // Faculdades que ainda não têm treino próprio: a pessoa pede, e o prazo é marcado aqui.
  faculty_requests: {
    pk: ['user_id', 'faculdade'], ler: (c, a) => c.pode('content.manage') ? '1' : meu(c, a), inserir: async (c, n) => n.user_id === c.uid && planoInclui(c, 'vestibular'), apagar: meu, limite: ['faculdades', 30, 86400],
    padrao: { user_id: c => c.uid, created_at: agora, due_at: agora }, confere: { faculdade: FACULDADE },
    antes: (c, ls) => { for (const { novo: n } of ls) { n.created_at = agora(); n.due_at = data(Date.now() + 864e5); } }
  },
  faculty_kits: catalogo({
    pk: ['faculdade'], ler: async c => c.pode('content.manage') || await planoInclui(c, 'vestibular') ? '1' : '0', conteudo: false,
    confere: { faculdade: FACULDADE, situacao: /^(pronta|sem_material)$/, estilos: lista(10) }, padrao: { estilos: () => [] },
    aceitar: (c, n) => n.situacao !== 'pronta' || n.estilos.length > 0, antes: (c, ls) => { for (const l of ls) l.novo.updated_by = c.uid; }
  }),
  // Área particular: só a própria conta lê, nem outra administração vê. Pela internet só muda a parte "estado".
  private_area: {
    pk: ['owner_id', 'part'], ler: (c, a) => c.ativo ? meu(c, a, 'owner_id') : '0', alterar: (c, a) => c.ativo ? `(${meu(c, a, 'owner_id')} AND ${a}.part = 'estado')` : '0', toca: true,
    inserir: async (c, n) => n.owner_id === c.uid && n.part === 'estado' && !!(await linha(c.db, "SELECT 1 FROM private_area WHERE owner_id = ? AND part = 'geral'", c.uid)),
    aceitar: (c, n) => n.owner_id === c.uid && n.part === 'estado', padrao: { owner_id: c => c.uid }, confere: { body: objeto(60000) }
  },

  // ---------- registros ----------
  audit_log: { ler: c => se(c, 'audit.view') }, security_events: { ler: c => se(c, 'audit.view') },
  lesson_access_log: { ler: (c, a) => c.pode('audit.view') ? '1' : meu(c, a) }, material_access_log: { ler: (c, a) => c.pode('audit.view') ? '1' : meu(c, a) }
};

for (const [nome, t] of Object.entries(TABELAS)) {
  t.nome = nome; t.pk ||= ['id']; t.relacoes ||= {}; t.confere ||= {}; t.padrao ||= {};
  t.colunas = Object.fromEntries(COLUNAS[nome].split(' ').map(x => { const [n, k] = x.split(':'); return [n, { tipo: k[0], obrigatoria: k.endsWith('!') }]; }));
}
TABELAS.questions.colunas.opcoes = { tipo: 'j', obrigatoria: true }; TABELAS.questions.colunas.busca = { tipo: 't', obrigatoria: true };
export { TABELAS };
export const tabela = nome => Object.hasOwn(TABELAS, nome) ? TABELAS[nome] : (() => { throw new Erro(`Could not find the table 'public.${nome}' in the schema cache`, 'PGRST205'); })();

/** Linha do banco → valores do JavaScript (sim/não e JSON). */
export function ler(t, l) {
  const o = {};
  for (const k in l) { const tipo = t.colunas[k]?.tipo; o[k] = l[k] == null ? null : tipo === 'b' ? !!l[k] : tipo === 'j' ? JSON.parse(l[k]) : l[k]; }
  return o;
}

// ---------- ajudantes das regras ----------
function daPessoa() {
  return {
    inserir: (c, n) => c.pode('content.manage') || (c.professor && n.owner_id === c.uid), aceitar: (c, n) => c.pode('content.manage') || (c.professor && n.owner_id === c.uid),
    alterar: (c, a) => c.pode('content.manage') ? '1' : c.professor ? meu(c, a, 'owner_id') : '0', apagar: (c, a) => c.pode('content.manage') ? '1' : c.professor ? meu(c, a, 'owner_id') : '0', toca: true, auditar: true, conteudo: true
  };
}
function minhaLista(c, col) {
  return c.pode('content.manage') ? '1' : c.professor ? `EXISTS (SELECT 1 FROM lists lx WHERE lx.id = ${col} AND lx.owner_id = ${lit(c.uid)})` : '0';
}
function meuEnvio(c, a) { return c.pode('content.manage') ? '1' : `(${donoDaTurma(c, a + '.class_id')} AND ${minhaLista(c, a + '.list_id')})`; }
export async function config(c, chave) {
  const r = await linha(c.db, 'SELECT value FROM app_settings WHERE key = ?', chave);
  return r ? JSON.parse(r.value) : undefined;
}

async function conferirItens(c, ls) {
  const pares = JSON.stringify(ls.map(({ novo: n }) => [n.list_id, n.question_id]));
  const r = await linha(c.db, `SELECT count(*) AS n FROM json_each(?1) j WHERE EXISTS (SELECT 1 FROM lists l JOIN questions q ON q.id = j.value ->> 1
    WHERE l.id = j.value ->> 0 AND ${minhaLista(c, 'l.id')} AND (q.owner_id = l.owner_id OR (q.visibility = 'public' AND q.status = 'published') OR ${se(c, 'content.manage')}))`, pares);
  if (r.n !== ls.length) negar('Esta questão não pode entrar na lista.');
}
async function conferirEnvios(c, ls) {
  const r = await linha(c.db, `SELECT count(*) AS n FROM json_each(?1) j WHERE ${meuEnvio(c, 'v')
    .replaceAll('v.class_id', 'j.value ->> 1').replaceAll('v.list_id', 'j.value ->> 0')}`, JSON.stringify(ls.map(({ novo: n }) => [n.list_id, n.class_id])));
  if (r.n !== ls.length) negar();
}

function conferirDuvidas(c, ls) {
  for (const { novo: n, antigo: v } of ls) {
    if (!v) {
      if (c.bloqueada('duvidas') && n.recipient !== 'desenvolvedor') negar('O envio de dúvidas está desativado para sua conta.');
      Object.assign(n, { user_id: c.uid, status: 'aberta', answer: null, answered_by: null, answered_at: null, seen_at: null });
    } else if (gestao(c)) {
      if (n.answer != null && n.answer !== v.answer) Object.assign(n, { answered_by: c.uid, answered_at: agora(), status: 'respondida', seen_at: null });
    } else {
      // quem perguntou só pode marcar como lida ou encerrar a própria mensagem
      for (const k in n) if (n[k] !== v[k] && !['seen_at', 'status', 'updated_at'].includes(k)) negar('Alteração não permitida.');
      if (n.status !== v.status && n.status !== 'fechada') negar('Alteração não permitida.');
    }
  }
}

// ---------- provas e respostas ----------
async function conferirLista(c, ls) {
  const com = ls.filter(l => l.novo.assignment_id != null); if (!com.length) return;
  const r = await linha(c.db, `SELECT count(*) AS n FROM json_each(?1) j WHERE
      EXISTS (SELECT 1 FROM exam_attempts e WHERE e.id = j.value ->> 0 AND e.user_id = ${lit(c.uid)} AND e.assignment_id = j.value ->> 1)
      OR EXISTS (SELECT 1 FROM list_assignments a WHERE a.id = j.value ->> 1 AND ${naTurma(c, 'a.class_id')} AND ${listaVisivel(c, 'a.list_id')})`,
  JSON.stringify(com.map(({ novo: n }) => [n.id, n.assignment_id])));
  if (r.n !== com.length) negar('Lista indisponível para você.');
}
/** A correção é do servidor: o que o aparelho disser em is_correct não conta. */
async function corrigirRespostas(c, ls) {
  const r = await linhas(c.db, `SELECT q.id AS q, (SELECT o.value ->> 'is_correct' FROM json_each(q.opcoes) o WHERE o.value ->> 'id' = j.value ->> 1) AS certa
    FROM json_each(?1) j LEFT JOIN questions q ON q.id = j.value ->> 0 AND ${lerQuestao(c, 'q')} AND (q.status = 'published' OR ${editarQuestao(c, 'q')}) ORDER BY j.key`,
  JSON.stringify(ls.map(({ novo: n }) => [n.question_id, n.option_id ?? ''])));
  ls.forEach(({ novo: n }, i) => {
    if (!r[i].q) throw new Erro('Questão indisponível.', '23503');
    if (n.option_id != null && r[i].certa == null) throw new Erro('Alternativa não pertence à questão.', '23514');
    n.is_correct = n.option_id != null && !!r[i].certa;
  });
}
function recontarProvas(c, ls) {
  const provas = [...new Set(ls.map(l => l.novo.exam_attempt_id).filter(Boolean))];
  const p = (sql, ...v) => c.db.prepare(sql).bind(...v);
  return [
    p('UPDATE profiles SET total_respostas = total_respostas + changes() WHERE id = ?', c.uid),   // precisa vir logo depois da gravação
    ...(provas.length ? [p(`UPDATE exam_attempts SET correct = (SELECT count(*) FROM answers x WHERE x.exam_attempt_id = exam_attempts.id AND x.is_correct = 1), synced_at = ?1
      WHERE user_id = ?2 AND id IN (SELECT value FROM json_each(?3))`, agora(), c.uid, JSON.stringify(provas))] : [])
  ];
}

// ---------- questões ----------
function podeGravarQuestao(c, n) { return c.pode('content.manage') || (c.professor && n.owner_id === c.uid && n.visibility !== 'public'); }

async function prepararQuestoes(c, ls) {
  const temas = [...new Set(ls.map(l => l.novo.topic_id).filter(x => x != null))];
  const de = new Map(temas.length ? (await linhas(c.db, 'SELECT id, subject_id FROM topics WHERE id IN (SELECT value FROM json_each(?))', JSON.stringify(temas))).map(t => [t.id, t.subject_id]) : []);
  for (const { novo: n, antigo: v } of ls) {
    n.updated_by = c.uid;
    if (!v) { n.created_by ??= c.uid; n.owner_id ??= n.created_by; n.code ??= 'Q-' + n.id.replace(/-/g, '').slice(0, 8).toUpperCase(); }
    else if (!c.pode('content.manage')) {
      // professor não troca o dono nem publica no banco geral sozinho
      n.owner_id = v.owner_id;
      if (n.visibility === 'public' && v.visibility !== 'public') n.visibility = v.visibility;
    }
    n.busca = paraBusca(n.statement, n.theme, n.explanation);
    if (n.topic_id != null && de.get(n.topic_id) !== n.subject_id) throw new Erro('O conteúdo escolhido não pertence a esta disciplina.', '23514');
    if (n.status !== 'published') continue;
    const total = n.opcoes.length;
    if (n.opcoes.filter(o => o.is_correct).length !== 1) throw new Erro('Uma questão publicada precisa de exatamente uma alternativa correta.', '23514');
    if ((n.qtype === 'true_false' && total !== 2) || (n.qtype === 'multiple_choice' && total < 2)) throw new Erro('Número de alternativas inválido para o tipo da questão.', '23514');
  }
}
const retrato = n => { const { opcoes, busca, ...q } = n; return { ...q, options: opcoes.map(({ id, position, body, is_correct }) => ({ id, position, body, is_correct })) }; };
const semData = n => JSON.stringify({ ...retrato(n), updated_at: 0, updated_by: 0 });
/** Cada mudança de verdade guarda uma versão completa, com quem mudou. */
function guardarVersoes(c, ls) {
  return ls.filter(({ novo, antigo }) => !antigo || semData(novo) !== semData(antigo)).map(({ novo: n }) =>
    c.db.prepare(`INSERT INTO question_revisions (question_id, version, snapshot, changed_by, changed_at)
      SELECT ?1, coalesce(max(version), 0) + 1, ?2, ?3, ?4 FROM question_revisions WHERE question_id = ?1`).bind(n.id, JSON.stringify(retrato(n)), c.uid, agora()));
}
export const BANCO_MIN = 'e1000000-0000-4000-a000-000000000000', BANCO_MAX = 'e4000000-0000-4000-a000-ffffffffffff';
function naoApagarBanco(c, ls) {
  // estas questões também vêm nos arquivos do site: apagar aqui não as tiraria dos aparelhos; arquivar tira
  if (ls.some(q => q.id >= BANCO_MIN && q.id <= BANCO_MAX)) throw new Erro('Questões do banco grande não podem ser excluídas. Arquive a questão.', '23503');
}
