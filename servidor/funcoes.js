// Funções do servidor: /rest/v1/rpc/<nome>. São as mesmas que o site já chamava, com as mesmas regras e mensagens.
import { Erro, responder, linhas, linha, cmd, agora, daqui, data, uuid, lit, negar, limitar, cortar, guardado, novaVersao, UUID, DIA } from './comum.js';
import { PARTES, lerQuestao, editarQuestaoId, liberado, assinaturaAtiva } from './contexto.js';
import { TABELAS, ler, config, BANCO_MIN, BANCO_MAX } from './tabelas.js';
import { gravar, ordemAlfabetica } from './rest.js';
import { guardarSenha } from './contas.js';
import { COMUNIDADE, dadosComunidade } from './comunidade.js';

const J = JSON.stringify;
const id = v => { const s = String(v ?? '').toLowerCase(); if (!UUID.test(s)) throw new Erro('invalid input syntax for type uuid', '22P02'); return s; };
const idOuNulo = v => v == null || v === '' ? null : id(v);
const num = (v, min, max, padrao) => Math.min(Math.max(Number.isFinite(+v) && v != null ? Math.trunc(+v) : padrao, min), max);
const entrou = c => c.ativo || negar('Faça login.');
/** Conta ativa e já liberada pela administração. */
const liberada = c => { entrou(c); if (c.perfil.role === 'student' && c.perfil.pending) negar('Sua conta ainda aguarda a liberação da administração.'); };
/** Converte as colunas de sim/não e de JSON das linhas devolvidas. */
const tratar = (ls, { sn = [], json = [] } = {}) => ls.map(l => { for (const k of sn) if (l[k] != null) l[k] = !!l[k]; for (const k of json) if (l[k] != null) l[k] = JSON.parse(l[k]); return l; });
const auditar = (c, acao, tab, alvo, detalhes = {}) => cmd(c.db, 'INSERT INTO audit_log (actor_id, action, target_table, target_id, details, created_at) VALUES (?, ?, ?, ?, ?, ?)', c.uid, acao, tab, alvo, J(detalhes), agora());
const existe = async (c, tab, v) => !!(await linha(c.db, `SELECT 1 FROM ${tab} WHERE id = ?`, v));
const verGente = c => c.pode('users.view') || c.pode('audit.view') || negar();
async function perfilDe(c, uid) {
  const p = await linha(c.db, `SELECT p.*, u.email, u.dados, r.permissions, c.pending, c.blocked_features FROM profiles p JOIN usuarios u ON u.id = p.id JOIN roles r ON r.id = p.role LEFT JOIN student_controls c ON c.user_id = p.id WHERE p.id = ?`, uid);
  if (!p) throw new Erro('Usuário não encontrado.', 'P0002');
  p.blocked_features = JSON.parse(p.blocked_features || '[]'); p.permissions = JSON.parse(p.permissions);
  return p;
}
async function mudarUma(c, tab, v, campos, erro) {
  const t = TABELAS[tab], l = await linha(c.db, `SELECT * FROM ${tab} WHERE id = ?`, id(v));
  if (!l) throw new Erro(erro, 'P0002');
  const antigo = ler(t, l);
  await gravar(c, t, [], [{ antigo, novo: { ...antigo, ...campos } }], { conferido: true });
}

// ---------- a própria pessoa ----------
const F = {
  ...COMUNIDADE,
  my_profile: c => {
    const p = c.perfil; if (!p) return null;
    return { id: p.id, display_name: p.display_name, role: p.role, status: p.status, blocked_reason: p.blocked_reason, study_profile: p.study_profile, school_year: p.school_year, created_at: p.created_at, permissions: p.permissions, role_name: p.role_name, trocar_senha: !!p.trocar_senha };
  },
  has_permission: (c, a) => c.pode(String(a.perm)),
  my_controls: c => ({ blocked: c.perfil?.blocked_features || [], pending: !!c.perfil?.pending, requested_role: c.perfil?.requested_role || 'student' }),
  async my_plan(c) {
    if (!c.uid) return null;
    const [limites, s] = await Promise.all([config(c, 'planos.limites_gratis'), assinaturaAtiva(c.db, c.uid)]);
    if (!s) return { plan_id: 'gratis', name: 'Grátis', features: c.pode('admin.access') || c.professor ? ['questoes', 'simulados', 'cnh', 'vestibular'] : [], limits: limites || {} };
    const members = await linhas(c.db, 'SELECT m.user_id, p.display_name AS name FROM subscription_members m JOIN profiles p ON p.id = m.user_id WHERE m.subscription_id = ? ORDER BY m.added_at', s.id);
    return { plan_id: s.plan_id, name: s.plano, features: JSON.parse(s.features), limits: limites || {}, subscription_id: s.id, ends_at: s.ends_at, origin: s.origin, owner: s.owner_id === c.uid, seats: s.seats, members };
  },
  async request_teacher(c, a) {
    entrou(c); if (c.professor) throw new Erro('Você já é professor.', '22023');
    await cmd(c.db, `INSERT INTO teacher_requests (user_id, message, subjects, created_at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (user_id) DO UPDATE SET message = excluded.message, subjects = excluded.subjects,
      status = 'pending', note = NULL, decided_by = NULL, decided_at = NULL, created_at = excluded.created_at WHERE teacher_requests.status <> 'approved'`,
    c.uid, cortar(String(a.p_message ?? '').trim(), 1000), cortar(String(a.p_subjects ?? '').trim(), 300), agora()).run();
  },
  async reset_my_study_data(c) {
    if (!c.uid) negar('Faça login.');
    await c.db.batch([...['answers', 'exam_attempts', 'flashcard_reviews', 'study_sessions', 'app_usage', 'flashcards', 'decks', 'notes', 'plan_tasks', 'goals', 'favorites'].map(t => cmd(c.db, `DELETE FROM ${t} WHERE user_id = ?`, c.uid)),
      cmd(c.db, 'UPDATE profiles SET total_respostas = 0 WHERE id = ?', c.uid)]);
  },
  async reset_lesson_progress(c) { if (c.uid) await cmd(c.db, 'DELETE FROM lesson_progress WHERE user_id = ?', c.uid).run(); },
  async delete_my_account(c) {
    if (!c.uid) negar('Faça login.');
    if (c.perfil.role === 'admin' && (await linha(c.db, "SELECT count(*) AS n FROM profiles WHERE role = 'admin' AND status = 'active'")).n <= 1)
      negar('Você é o único administrador. Nomeie outro administrador antes de excluir a conta.');
    await c.db.batch([auditar(c, 'account.self_delete', 'profiles', c.uid), cmd(c.db, 'DELETE FROM usuarios WHERE id = ?', c.uid), novaVersao(c.db)]);
  },
  async export_my_data(c) {
    if (!c.uid) negar('Faça login.');
    const de = { vestibular: 'vestibular_profiles', faculdades_pedidas: 'faculty_requests', respostas: 'answers', simulados: 'exam_attempts', favoritos: 'favorites', colecoes: 'decks', flashcards: 'flashcards', revisoes: 'flashcard_reviews', anotacoes: 'notes', cronograma: 'plan_tasks', metas: 'goals', sessoes_de_estudo: 'study_sessions', tempo_de_uso: 'app_usage', acessos: 'login_sessions', comentarios: 'question_comments' };
    const r = await c.db.batch([
      cmd(c.db, 'SELECT * FROM profiles WHERE id = ?', c.uid), cmd(c.db, 'SELECT email, criado_em, ultimo_login FROM usuarios WHERE id = ?', c.uid), cmd(c.db, 'SELECT * FROM user_settings WHERE user_id = ?', c.uid),
      ...Object.values(de).map(t => cmd(c.db, `SELECT * FROM ${t} WHERE user_id = ?`, c.uid))]);
    const u = r[1].results[0], out = { gerado_em: agora(), perfil: ler(TABELAS.profiles, r[0].results[0]), conta: { email: u.email, criada_em: u.criado_em, ultimo_login: u.ultimo_login }, preferencias: r[2].results[0] ? ler(TABELAS.user_settings, r[2].results[0]) : null };
    Object.entries(de).forEach(([k, t], i) => { out[k] = r[i + 3].results.map(l => ler(TABELAS[t], l)); });
    out.comunidade = await dadosComunidade(c);
    return out;
  },

  // ---------- sincronização ----------
  /** Tudo o que mudou nas tabelas de estudo, em um pedido só. p_desde: { tabela: data da última linha recebida }. */
  async sync_pull(c, a) {
    entrou(c);
    const ts = Object.entries(a.p_desde || {}).filter(([t]) => Object.hasOwn(TABELAS, t) && TABELAS[t].estudo);
    if (!ts.length) return {};
    const r = await c.db.batch(ts.map(([t, desde]) => cmd(c.db, `SELECT * FROM ${t} WHERE user_id = ?1 AND synced_at > ?2 ORDER BY synced_at LIMIT 500`, c.uid, data(desde))));
    return Object.fromEntries(ts.map(([t], i) => [t, r[i].results.map(l => ler(TABELAS[t], l))]).filter(([, ls]) => ls.length));
  },
  /**
   * Conteúdo para estudar sem internet. As questões do banco grande vêm dos arquivos do site; daqui sai só o que mudou.
   * p_versao: a última versão recebida (se nada mudou, a resposta é curta); p_desde/p_pular: página das questões.
   */
  async content_pull(c, a) {
    entrou(c);
    const v = `${(await linha(c.db, "SELECT valor FROM guardados WHERE chave = 'versao'")).valor}:${c.perfil.role}:${c.perfil.pending || 0}:${c.perfil.blocked_features.join()}`;
    if (a.p_versao === v) return { versao: v, igual: true };
    const pular = num(a.p_pular, 0, 1e6, 0), desde = data(a.p_desde || 0), P = 300, banco = `BETWEEN ${lit(BANCO_MIN)} AND ${lit(BANCO_MAX)}`;
    const arquivo = a.p_arquivo ? `q.id IN (SELECT id FROM questions WHERE id < ${lit(BANCO_MIN)} UNION ALL SELECT id FROM questions WHERE id > ${lit(BANCO_MAX)} UNION ALL SELECT id FROM questions WHERE updated_at > ${lit(data(a.p_arquivo))})` : '1';   // cada parte usa um índice: sem isso, o banco inteiro seria lido a cada pedido
    const visivel = `q.status = 'published' AND ${lerQuestao(c, 'q')}`;
    const cs = [cmd(c.db, `SELECT id, code, subject_id, topic_id, level, difficulty, board_id, year, qtype, theme, statement, image_path, image_alt, explanation, hint, source, status, visibility, updated_at, opcoes
      FROM questions q WHERE ${arquivo} AND ${a.p_arquivo ? '+' : ''}q.updated_at >= ?1 AND ${visivel} ORDER BY q.updated_at, q.id LIMIT ${P} OFFSET ${pular}`, desde)];
    if (!pular) {
      for (const t of ['areas', 'subjects', 'topics', 'exam_boards']) cs.push(cmd(c.db, `SELECT * FROM ${t}`));
      cs.push(cmd(c.db, `SELECT id, kind, subject_id, uf, title, summary, body, video_url, legal_basis, source_url, reviewed_at, duration_min, position, status, updated_at FROM driver_materials a WHERE status = 'published' AND ${TABELAS.driver_materials.ler(c, 'a')}`),
        cmd(c.db, `SELECT key, value FROM app_settings a WHERE key <> 'visual.foto' AND ${TABELAS.app_settings.ler(c, 'a')}`),
        // para o aparelho saber o que apagar: ids de fora do banco grande que ainda valem, e ids do banco grande que saíram
        cmd(c.db, `SELECT id FROM questions q WHERE (id < ${lit(BANCO_MIN)} OR id > ${lit(BANCO_MAX)}) AND ${visivel}`),
        cmd(c.db, `SELECT id FROM questions q WHERE (status <> 'published' OR visibility <> 'public') AND id ${banco} AND NOT coalesce(${visivel}, 0)`));
    }
    const r = (await c.db.batch(cs)).map(x => x.results);
    const out = { versao: v, questions: r[0].map(({ opcoes, ...q }) => ({ ...q, options: JSON.parse(opcoes) })), mais: r[0].length === P };
    if (!pular) Object.assign(out, { areas: r[1], subjects: r[2], topics: r[3], exam_boards: r[4], driver_materials: r[5], app_settings: Object.fromEntries(r[6].map(s => [s.key, JSON.parse(s.value)])), fora: r[7].map(x => x.id), retiradas: r[8].map(x => x.id) });
    return out;
  },

  // ---------- aulas e materiais ----------
  async open_lesson(c, a) {
    entrou(c);
    const l = await linha(c.db, `SELECT id FROM lessons l WHERE id = ? AND ${TABELAS.lessons.ler(c, 'l')}`, id(a.p_lesson));
    if (!l) negar('Aula não disponível para você.');
    await limitar(c, 'lessons', 120, 3600);
    await cmd(c.db, 'INSERT INTO lesson_access_log (lesson_id, user_id, accessed_at) VALUES (?, ?, ?)', l.id, c.uid, agora()).run();
  },
  async request_material(c, a) {
    entrou(c);
    const m = await linha(c.db, `SELECT *, ${TABELAS.materials.ler(c, 'm')} AS _pode FROM materials m WHERE id = ?`, id(a.p_material));
    if (!m || (m.status !== 'published' && !c.pode('content.manage'))) throw new Erro('Material não encontrado.', 'P0002');
    if (!m._pode) negar();
    await limitar(c, 'materials', 60, 3600);
    const t = agora();
    const r = await c.db.batch([cmd(c.db, 'INSERT INTO material_access_log (material_id, user_id, accessed_at) VALUES (?, ?, ?)', m.id, c.uid, t),
      cmd(c.db, 'SELECT count(DISTINCT material_id) AS n FROM material_access_log WHERE user_id = ? AND accessed_at > ?', c.uid, daqui(-6e5))]);
    const n = r[1].results[0].n;
    if (n >= 15) await cmd(c.db, "INSERT INTO security_events (user_id, kind, details, created_at) VALUES (?, 'material.bulk_access', ?, ?)", c.uid, J({ materiais_em_10min: n }), t).run();
    return m.storage_path;
  },

  // ---------- turmas e listas ----------
  async join_class(c, a) {
    liberada(c); await limitar(c, 'join_class', 20, 3600);
    const t = await linha(c.db, 'SELECT * FROM classes WHERE join_code = ? AND archived_at IS NULL', String(a.p_code ?? '').trim().toUpperCase());
    if (!t) throw new Erro('Código de turma não encontrado.', 'P0002');
    if (!t.is_open) negar('Esta turma não está aceitando novos alunos.');
    if (t.owner_id === c.uid) throw new Erro('Você é o professor desta turma.', '22023');
    if ((await linha(c.db, 'SELECT status FROM class_members WHERE class_id = ? AND user_id = ?', t.id, c.uid))?.status === 'removed') negar('O professor removeu você desta turma.');
    await c.db.batch([cmd(c.db, "INSERT INTO class_members (class_id, user_id, joined_at, updated_at) VALUES (?1, ?2, ?3, ?3) ON CONFLICT DO UPDATE SET status = 'active', updated_at = excluded.updated_at", t.id, c.uid, agora()), novaVersao(c.db)]);
    return t.id;
  },
  my_classes: async c => c.ativo ? tratar(await linhas(c.db, `SELECT t.id AS class_id, t.name, t.description, p.display_name AS teacher_name, m.share_progress, m.joined_at FROM class_members m JOIN classes t ON t.id = m.class_id JOIN profiles p ON p.id = t.owner_id
    WHERE m.user_id = ? AND m.status = 'active' AND t.archived_at IS NULL ORDER BY m.joined_at DESC`, c.uid), { sn: ['share_progress'] }) : [],
  my_assignments: async c => c.ativo ? linhas(c.db, `SELECT a.id AS assignment_id, l.id AS list_id, t.name AS class_name, l.title, l.description, l.mode, l.time_limit_min, a.opens_at, a.due_at, (SELECT count(*) FROM list_items i WHERE i.list_id = l.id) AS n_questions
    FROM class_members m JOIN classes t ON t.id = m.class_id AND t.archived_at IS NULL JOIN list_assignments a ON a.class_id = t.id JOIN lists l ON l.id = a.list_id AND l.status = 'published'
    WHERE m.user_id = ?1 AND m.status = 'active' AND a.opens_at <= ?2 ORDER BY a.due_at IS NULL, a.due_at, a.opens_at DESC`, c.uid, agora()) : [],
  async class_roster(c, a) {
    await donoOuEquipe(c, a.p_class);
    return tratar(await linhas(c.db, `SELECT m.user_id, p.display_name, m.status, m.share_progress, m.joined_at FROM class_members m JOIN profiles p ON p.id = m.user_id WHERE m.class_id = ? ORDER BY ${ordemAlfabetica('p.display_name')}`, a.p_class), { sn: ['share_progress'] });
  },
  async class_results(c, a) {
    await donoOuEquipe(c, a.p_class);
    return linhas(c.db, `SELECT a.id AS assignment_id, l.title AS list_title, m.user_id, p.display_name, e.total, e.correct, e.started_at, e.finished_at
      FROM list_assignments a JOIN lists l ON l.id = a.list_id JOIN class_members m ON m.class_id = a.class_id AND m.status = 'active' AND m.share_progress = 1 JOIN profiles p ON p.id = m.user_id
      LEFT JOIN exam_attempts e ON e.id = (SELECT x.id FROM exam_attempts x WHERE x.assignment_id = a.id AND x.user_id = m.user_id AND x.deleted_at IS NULL ORDER BY x.finished_at IS NULL, x.finished_at DESC, x.started_at DESC LIMIT 1)
      WHERE a.class_id = ? ORDER BY a.created_at DESC, ${ordemAlfabetica('p.display_name')}`, a.p_class);
  },

  // ---------- questões ----------
  save_question: salvarQuestao,
  admin_save_question: (c, a) => { c.exigir('content.manage'); return salvarQuestao(c, a); },
  async request_public(c, a) {
    const l = c.professor && await linha(c.db, "SELECT id FROM questions WHERE id = ? AND owner_id = ? AND visibility = 'private' AND status = 'published'", id(a.p_question), c.uid);
    if (!l) negar('Só questões suas, publicadas e privadas podem ser enviadas ao banco geral.');
    await mudarUma(c, 'questions', l.id, { visibility: 'pending_public' });
  },
  async admin_set_visibility(c, a) {
    c.exigir('content.manage');
    if (!['private', 'public'].includes(a.p_visibility)) throw new Erro('Visibilidade inválida.', '22023');
    await mudarUma(c, 'questions', a.p_question, { visibility: a.p_visibility }, 'Questão não encontrada.');
  },
  admin_question_stats(c) {
    c.exigir('stats.view');
    return guardado(c.db, 'questoes', 10, () => linhas(c.db, 'SELECT question_id, count(*) AS answers, round(100.0 * avg(is_correct), 1) AS accuracy FROM answers GROUP BY question_id'));
  },
  /** Questões criadas ou guardadas fora do banco grande. A comparação de textos é feita no aparelho (js/lib/duplicadas.js). */
  admin_own_questions(c) {
    c.exigir('content.manage');
    return linhas(c.db, `SELECT id, code, statement FROM questions WHERE (id < ${lit(BANCO_MIN)} OR id > ${lit(BANCO_MAX)}) AND status <> 'archived' ORDER BY updated_at DESC LIMIT 1000`);
  },
  async admin_resolve_correction(c, a) {
    c.exigir('content.manage');
    if (!['resolved', 'rejected'].includes(a.p_status)) throw new Erro('Situação inválida.', '22023');
    await mudarUma(c, 'correction_requests', a.p_id, { status: a.p_status, response: cortar(a.p_response, 2000), resolved_by: c.uid, resolved_at: agora() }, 'Pedido não encontrado.');
  },

  // ---------- administração: pessoas ----------
  async admin_list_users(c, a) {
    c.exigir('users.view');
    const s = String(a.p_search ?? '').toLowerCase().slice(0, 100);
    return linhas(c.db, `SELECT p.id, u.email, p.display_name, p.role, p.status, p.blocked_reason, p.created_at, u.ultimo_login AS last_sign_in_at, p.total_respostas AS answers, count(*) OVER () AS total
      FROM profiles p JOIN usuarios u ON u.id = p.id WHERE (?1 = '' OR p.role = ?1) AND (?2 = '' OR instr(lower(p.display_name), ?2) > 0 OR instr(u.email, ?2) > 0)
      ORDER BY p.created_at DESC LIMIT ?3 OFFSET ?4`, String(a.p_role ?? ''), s, num(a.p_limit, 1, 200, 50), num(a.p_offset, 0, 1e6, 0));
  },
  async admin_set_user_status(c, a) {
    c.exigir('users.manage');
    if (!['active', 'blocked'].includes(a.p_status)) throw new Erro('Situação inválida.', '22023');
    if (a.p_user === c.uid) negar('Você não pode bloquear a própria conta.');
    const p = await perfilDe(c, id(a.p_user)), bloquear = a.p_status === 'blocked'; protegerAdmin(c, p);
    await c.db.batch([cmd(c.db, 'UPDATE profiles SET status = ?, blocked_reason = ?, updated_at = ? WHERE id = ?', a.p_status, bloquear ? cortar(a.p_reason, 300) : null, agora(), p.id),
      ...(bloquear ? [cmd(c.db, 'DELETE FROM sessoes WHERE user_id = ?', p.id)] : []), auditar(c, bloquear ? 'user.block' : 'user.unblock', 'profiles', p.id, { reason: a.p_reason ?? null })]);
  },
  async admin_set_user_role(c, a) {
    c.exigir('roles.manage');
    if (!(await existe(c, 'roles', String(a.p_role)))) throw new Erro('Categoria inexistente.', '22023');
    if (a.p_user === c.uid) negar('Você não pode mudar a própria categoria.');
    const p = await perfilDe(c, id(a.p_user));
    await c.db.batch([cmd(c.db, 'UPDATE profiles SET role = ?, updated_at = ? WHERE id = ?', a.p_role, agora(), p.id), auditar(c, 'user.role', 'profiles', p.id, { from: p.role, to: a.p_role })]);
  },
  /** Senha provisória para quem esqueceu a sua. O aparelho da administração manda só o código calculado, nunca a senha. */
  async admin_set_password(c, a) {
    c.exigir('users.manage');
    if (a.p_user === c.uid) negar('Para trocar a sua senha, use Minha conta.');
    const p = await perfilDe(c, id(a.p_user)); protegerAdmin(c, p);
    await c.db.batch([cmd(c.db, 'UPDATE usuarios SET senha = ?, trocar_senha = 1 WHERE id = ?', await guardarSenha(a.p_senha), p.id), cmd(c.db, 'DELETE FROM sessoes WHERE user_id = ?', p.id),
      cmd(c.db, 'DELETE FROM pedidos_senha WHERE user_id = ?', p.id), cmd(c.db, 'DELETE FROM limites WHERE chave = ?', 'senha:' + p.email), auditar(c, 'user.password', 'profiles', p.id)]);
  },
  admin_password_requests(c) {
    c.exigir('users.manage');
    return linhas(c.db, 'SELECT p.id, p.display_name, u.email, s.criado_em AS created_at FROM pedidos_senha s JOIN usuarios u ON u.id = s.user_id JOIN profiles p ON p.id = u.id ORDER BY s.criado_em DESC LIMIT 200');
  },
  async admin_dismiss_password_request(c, a) { c.exigir('users.manage'); await cmd(c.db, 'DELETE FROM pedidos_senha WHERE user_id = ?', id(a.p_user)).run(); },
  admin_pending_students(c) {
    c.exigir('users.manage');
    return linhas(c.db, "SELECT p.id, p.display_name, u.email, u.dados ->> 'idade' AS idade, u.dados ->> 'responsavel' AS responsavel, u.dados ->> 'responsavel_contato' AS responsavel_contato, k.requested_role, p.study_profile, p.school_year, p.created_at FROM student_controls k JOIN profiles p ON p.id = k.user_id JOIN usuarios u ON u.id = p.id WHERE k.pending = 1 ORDER BY p.created_at");
  },
  async admin_approve_student(c, a) {
    c.exigir('users.manage'); const u = id(a.p_user), b = partes(a.p_blocked), g = idOuNulo(a.p_group), t = agora(); await perfilDe(c, u);
    await c.db.batch([
      cmd(c.db, `INSERT INTO student_controls (user_id, blocked_features, pending, approved_at, updated_at, updated_by) VALUES (?1, ?2, 0, ?3, ?3, ?4)
        ON CONFLICT DO UPDATE SET blocked_features = excluded.blocked_features, pending = 0, approved_at = excluded.approved_at, updated_at = excluded.updated_at, updated_by = excluded.updated_by`, u, J(b), t, c.uid),
      ...(g ? [cmd(c.db, 'INSERT INTO student_group_members VALUES (?, ?, ?) ON CONFLICT DO NOTHING', g, u, t)] : []),
      ...(a.p_all_content ? [cmd(c.db, `INSERT INTO access_rules (item_kind, item_id, target_kind, target_id, allow, created_by, created_at) SELECT x.k, x.id, 'user', ?1, 1, ?2, ?3 FROM (SELECT 'lesson' AS k, id FROM lessons WHERE status = 'published'
        UNION ALL SELECT 'material', id FROM materials WHERE status = 'published' AND access = 'authenticated') x WHERE 1 ON CONFLICT DO UPDATE SET allow = 1`, u, c.uid, t)] : []),
      auditar(c, 'aluno.liberar', 'student_controls', u, { bloqueadas: b, grupo: g, tudo: !!a.p_all_content })]);
  },
  async admin_approve_account(c, a) {
    c.exigir('users.manage');
    if (!['student', 'teacher'].includes(a.p_role)) throw new Erro('Papel inválido.', '22023');
    if (a.p_user === c.uid) negar('Você não pode mudar a própria conta.');
    await F.admin_approve_student(c, a);
    if (a.p_role === 'teacher') await F.admin_decide_teacher(c, { p_user: a.p_user, p_approve: true, p_note: 'Liberado como professor no cadastro' });
    await auditar(c, 'conta.liberar', 'profiles', id(a.p_user), { papel: a.p_role, bloqueadas: partes(a.p_blocked) }).run();
  },
  async admin_reject_account(c, a) {
    c.exigir('users.manage'); if (a.p_user === c.uid) negar('Você não pode recusar a própria conta.');
    const p = await perfilDe(c, id(a.p_user)), t = agora(); protegerAdmin(c, p);
    await c.db.batch([cmd(c.db, "UPDATE profiles SET status = 'blocked', blocked_reason = ?, updated_at = ? WHERE id = ?", cortar(a.p_reason ?? 'Cadastro não aprovado.', 300), t, p.id),
      cmd(c.db, 'UPDATE student_controls SET pending = 0, updated_at = ?, updated_by = ? WHERE user_id = ?', t, c.uid, p.id), auditar(c, 'conta.recusar', 'profiles', p.id, { motivo: a.p_reason ?? null })]);
  },
  async admin_set_features(c, a) {
    c.exigir('users.manage'); const u = id(a.p_user), b = partes(a.p_blocked);
    await c.db.batch([cmd(c.db, `INSERT INTO student_controls (user_id, blocked_features, note, pending, approved_at, updated_at, updated_by) VALUES (?1, ?2, ?3, 0, ?4, ?4, ?5)
      ON CONFLICT DO UPDATE SET blocked_features = excluded.blocked_features, note = excluded.note, pending = 0, approved_at = coalesce(student_controls.approved_at, excluded.approved_at), updated_at = excluded.updated_at, updated_by = excluded.updated_by`, u, J(b), cortar(a.p_note, 500), agora(), c.uid),
    auditar(c, 'aluno.partes', 'student_controls', u, { bloqueadas: b })]);
  },
  async admin_set_access(c, a) {
    c.exigir('users.manage'); const item = id(a.p_item), alvo = id(a.p_target), ch = [a.p_kind, item, a.p_target_kind, alvo];
    await c.db.batch([a.p_allow == null ? cmd(c.db, 'DELETE FROM access_rules WHERE item_kind = ? AND item_id = ? AND target_kind = ? AND target_id = ?', ...ch)
      : cmd(c.db, `INSERT INTO access_rules (item_kind, item_id, target_kind, target_id, allow, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (item_kind, item_id, target_kind, target_id) DO UPDATE SET allow = excluded.allow, created_by = excluded.created_by, created_at = excluded.created_at`, ...ch, a.p_allow ? 1 : 0, c.uid, agora()),
    auditar(c, 'access.' + (a.p_allow == null ? 'padrao' : a.p_allow ? 'liberar' : 'bloquear'), a.p_kind, item, { alvo: a.p_target_kind, alvo_id: alvo })]);
  },
  async admin_student_access(c, a) {
    c.exigir('users.manage'); const u = id(a.p_user), p = await perfilDe(c, u);
    const itens = (tab, tipo, acesso, extra) => cmd(c.db, `SELECT x.id, x.title, x.subject_id, ${tab === 'lessons' ? 'x.module, ' : ''}x.${acesso} AS access, x.status, (SELECT r.allow FROM access_rules r WHERE r.item_kind = '${tipo}' AND r.item_id = x.id AND r.target_kind = 'user' AND r.target_id = ?1) AS rule,
      ${liberado(tipo, 'x', acesso, u, p)} AS allowed FROM ${tab} x WHERE x.status <> 'archived' ${extra}`, u);
    const q = (sql, ...v) => cmd(c.db, sql, u, ...v);
    const r = (await c.db.batch([
      q('SELECT max(started_at) AS v FROM login_sessions WHERE user_id = ?'),
      q('SELECT a.accessed_at, l.id AS lesson_id, l.title FROM lesson_access_log a JOIN lessons l ON l.id = a.lesson_id WHERE a.user_id = ? ORDER BY a.accessed_at DESC LIMIT 30'),
      q('SELECT a.accessed_at, m.title FROM material_access_log a JOIN materials m ON m.id = a.material_id WHERE a.user_id = ? ORDER BY a.accessed_at DESC LIMIT 20'),
      q('SELECT CAST(round(coalesce(sum(duration_sec), 0) / 60.0) AS INTEGER) AS v FROM study_sessions WHERE user_id = ? AND started_at > ?', daqui(-7 * DIA)),
      q('SELECT count(*) AS n, coalesce(sum(is_correct), 0) AS ok FROM answers WHERE user_id = ?'),
      q('SELECT * FROM student_controls WHERE user_id = ?'), q('SELECT group_id FROM student_group_members WHERE user_id = ?'),
      itens('lessons', 'lesson', 'access', `ORDER BY x.subject_id IS NULL, x.subject_id, x.module IS NULL, ${ordemAlfabetica('x.module')}, x.position, ${ordemAlfabetica('x.title')}`),
      itens('materials', 'material', 'visibility', `AND x.access <> 'staff' ORDER BY ${ordemAlfabetica('x.title')}`),
      q('SELECT lesson_id, completed_at FROM lesson_progress WHERE user_id = ? AND deleted_at IS NULL')])).map(x => x.results);
    const dados = JSON.parse(p.dados || '{}');
    const { display_name, status, study_profile, school_year, created_at, last_seen_at } = p, sn = { sn: ['rule', 'allowed'] };
    return { profile: { id: u, idade: dados.idade ?? null, responsavel: dados.responsavel ?? null, responsavel_contato: dados.responsavel_contato ?? null, display_name, status, study_profile, school_year, created_at, last_seen_at }, last_login: r[0][0].v, recent_lessons: r[1], recent_materials: r[2], study_7d_min: r[3][0].v, answers_total: r[4][0].n, answers_correct: r[4][0].ok,
      controls: r[5][0] ? ler(TABELAS.student_controls, r[5][0]) : null, groups: r[6].map(g => g.group_id), lessons: tratar(r[7], sn), materials: tratar(r[8], sn), progress: r[9] };
  },
  admin_accounts_overview(c) {
    verGente(c);
    return linhas(c.db, `SELECT p.id AS user_id, p.display_name, u.email, p.role, p.status, count(DISTINCT coalesce(s.device_id, s.user_agent, '')) FILTER (WHERE s.id IS NOT NULL) AS devices,
      count(DISTINCT coalesce(s.device_id, s.user_agent, '')) FILTER (WHERE s.id IS NOT NULL AND s.ended_at IS NULL AND s.last_seen_at > ?1) AS active_devices, count(s.id) FILTER (WHERE s.started_at > ?1) AS logins_30d,
      (SELECT count(*) FROM activity_log a WHERE a.user_id = p.id AND a.at > ?1) AS actions_30d, (SELECT max(a.at) FROM activity_log a WHERE a.user_id = p.id) AS last_action
      FROM profiles p JOIN usuarios u ON u.id = p.id LEFT JOIN login_sessions s ON s.user_id = p.id GROUP BY p.id ORDER BY last_action IS NULL, last_action DESC, p.display_name LIMIT 500`, daqui(-30 * DIA));
  },
  async admin_activity_feed(c, a) {
    verGente(c); const u = idOuNulo(a.p_user), acao = a.p_action == null ? null : String(a.p_action).slice(0, 41);
    return tratar(await linhas(c.db, `SELECT a.at, a.user_id, p.display_name, p.role, a.action, a.target, a.details, a.screen, a.device_id FROM activity_log a JOIN profiles p ON p.id = a.user_id
      WHERE (?1 IS NULL OR a.at < ?1) AND (?2 IS NULL OR substr(a.action, 1, length(?2)) = ?2) ${u ? `AND a.user_id = ${lit(u)}` : ''} ORDER BY a.id DESC LIMIT ?3`, data(a.p_before), acao, num(a.p_limit, 10, 500, 200)), { json: ['details'] })
      .sort((x, y) => x.at < y.at ? 1 : -1);
  },
  async admin_user_activity(c, a) {
    verGente(c); const u = id(a.p_user), p = await perfilDe(c, u), mes = daqui(-30 * DIA);
    const r = (await c.db.batch([
      cmd(c.db, 'SELECT study_goal FROM user_settings WHERE user_id = ?', u),
      cmd(c.db, 'SELECT id, started_at, last_seen_at, ended_at, device, platform, device_id, substr(user_agent, 1, 160) AS user_agent FROM login_sessions WHERE user_id = ? ORDER BY started_at DESC LIMIT 100', u),
      cmd(c.db, `SELECT coalesce(device_id, 'ua:' || coalesce(user_agent, '')) AS key, max(device) AS device, max(platform) AS platform, count(*) AS logins, min(started_at) AS first_seen, max(last_seen_at) AS last_seen,
        max(ended_at IS NULL AND last_seen_at > ?2) AS active FROM login_sessions WHERE user_id = ?1 GROUP BY 1 ORDER BY last_seen DESC`, u, mes),
      cmd(c.db, 'SELECT at, action, target, details, screen, device_id FROM activity_log WHERE user_id = ? ORDER BY at DESC LIMIT ?', u, num(a.p_limit, 10, 1000, 200)),
      cmd(c.db, 'SELECT action, count(*) AS n FROM activity_log WHERE user_id = ? AND at > ? GROUP BY action', u, mes)])).map(x => x.results);
    return { profile: { id: u, display_name: p.display_name, role: p.role, status: p.status, created_at: p.created_at, last_seen_at: p.last_seen_at, email: p.email, objetivo: JSON.parse(r[0][0]?.study_goal || 'null') },
      logins: r[1], devices: tratar(r[2], { sn: ['active'] }), actions: tratar(r[3], { json: ['details'] }), counts: Object.fromEntries(r[4].map(x => [x.action, x.n])) };
  },

  // ---------- administração: professores ----------
  admin_list_teacher_requests(c) {
    c.exigir('users.manage');
    return linhas(c.db, `SELECT r.user_id, p.display_name, u.email, r.message, r.subjects, r.status, r.created_at FROM teacher_requests r JOIN profiles p ON p.id = r.user_id JOIN usuarios u ON u.id = r.user_id ORDER BY r.status = 'pending' DESC, r.created_at DESC LIMIT 200`);
  },
  async admin_decide_teacher(c, a) {
    c.exigir('users.manage'); const p = await perfilDe(c, id(a.p_user)), sim = !!a.p_approve, t = agora();
    const papel = sim && p.role === 'student' ? 'teacher' : !sim && p.role === 'teacher' ? 'student' : null;
    await c.db.batch([cmd(c.db, `INSERT INTO teacher_requests (user_id, status, note, decided_by, decided_at, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?5)
      ON CONFLICT DO UPDATE SET status = excluded.status, note = excluded.note, decided_by = excluded.decided_by, decided_at = excluded.decided_at`, p.id, sim ? 'approved' : 'rejected', cortar(a.p_note, 500), c.uid, t),
    ...(papel ? [cmd(c.db, 'UPDATE profiles SET role = ?, updated_at = ? WHERE id = ?', papel, t, p.id)] : []), auditar(c, sim ? 'teacher.approve' : 'teacher.reject', 'profiles', p.id, { note: a.p_note ?? null })]);
  },
  admin_teacher_overview(c) {
    c.exigir('stats.view');
    return linha(c.db, `SELECT (SELECT count(*) FROM profiles WHERE role = 'teacher' AND status = 'active') AS professores, (SELECT count(*) FROM teacher_requests WHERE status = 'pending') AS pedidos_professor, (SELECT count(*) FROM classes WHERE archived_at IS NULL) AS turmas,
      (SELECT count(*) FROM lists WHERE status = 'published') AS listas, (SELECT count(*) FROM questions WHERE owner_id IS NOT NULL AND visibility <> 'public') AS questoes_professores,
      (SELECT count(*) FROM questions WHERE (status <> 'published' OR visibility <> 'public') AND visibility = 'pending_public') AS aguardando_banco_geral, (SELECT count(*) FROM correction_requests WHERE status = 'open') AS correcoes_abertas`);
  },
  admin_overview(c) {
    c.exigir('stats.view');
    return guardado(c.db, 'resumo', 10, async () => {
      const sem = daqui(-7 * DIA), hoje = agora().slice(0, 10);
      const r = (await c.db.batch([
        cmd(c.db, `SELECT count(*) AS usuarios, coalesce(sum(status = 'blocked'), 0) AS usuarios_bloqueados, coalesce(sum(created_at > ?), 0) AS novos_7d FROM profiles`, sem),
        cmd(c.db, 'SELECT count(DISTINCT user_id) FILTER (WHERE answered_at > ?1) AS ativos_7d, count(*) AS respostas, coalesce(sum(answered_at > ?1), 0) AS respostas_7d, round(100.0 * avg(is_correct), 1) AS taxa_acerto FROM answers', sem),
        cmd(c.db, "SELECT coalesce(sum(status = 'published'), 0) AS questoes_publicadas, coalesce(sum(status = 'draft'), 0) AS questoes_rascunho FROM questions"),
        cmd(c.db, 'SELECT (SELECT count(*) FROM flashcards WHERE deleted_at IS NULL) AS flashcards, (SELECT coalesce(sum(duration_sec), 0) / 60 FROM study_sessions WHERE started_at > ?1) AS minutos_estudo_7d, (SELECT count(*) FROM security_events WHERE created_at > ?1) AS eventos_seguranca_7d', sem),
        cmd(c.db, 'SELECT substr(answered_at, 1, 10) AS dia, count(*) AS n FROM answers WHERE answered_at > ? GROUP BY 1', daqui(-14 * DIA)),
        cmd(c.db, `SELECT s.name AS disciplina, count(*) AS respostas, round(100.0 * avg(a.is_correct), 1) AS acerto FROM answers a JOIN questions q ON q.id = a.question_id JOIN subjects s ON s.id = q.subject_id GROUP BY s.id ORDER BY ${ordemAlfabetica('s.name')}`)])).map(x => x.results);
      const dias = new Map(r[4].map(d => [d.dia, d.n]));
      return { ...r[0][0], ...r[1][0], ...r[2][0], ...r[3][0], por_disciplina: r[5], por_dia: Array.from({ length: 14 }, (_, i) => { const dia = new Date(Date.parse(hoje) - (13 - i) * DIA).toISOString().slice(0, 10); return { dia, respostas: dias.get(dia) || 0 }; }) };
    });
  },

  // ---------- planos e pagamentos ----------
  async request_payment(c, a) {
    if (!c.ativo) negar('Entre na sua conta para assinar.');
    const p = await linha(c.db, 'SELECT * FROM plans WHERE id = ? AND active = 1 AND self_service = 1', String(a.p_plan));
    if (!p) throw new Erro('Plano indisponível.', '22023');
    if (!['short', 'long'].includes(a.p_period)) throw new Erro('Período inválido.', '22023');
    const pix = await dadosPix(c);
    if (!pix.pix_chave) throw new Erro('O pagamento por Pix ainda não foi configurado. Tente mais tarde.');
    if ((await linha(c.db, "SELECT count(*) AS n FROM payments WHERE user_id = ? AND status = 'waiting' AND created_at > ?", c.uid, daqui(-DIA))).n >= 5) throw new Erro('Você já tem pedidos de pagamento em aberto. Use um deles ou espere a confirmação.');
    const pg = { id: uuid(), txid: 'EM' + uuid().replace(/-/g, '').slice(0, 18).toUpperCase(), amount_cents: p[a.p_period + '_cents'], days: p[a.p_period + '_days'] };
    await cmd(c.db, 'INSERT INTO payments (id, user_id, plan_id, period, days, amount_cents, txid, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', pg.id, c.uid, p.id, a.p_period, pg.days, pg.amount_cents, pg.txid, agora()).run();
    return { ...pg, plan: p.name, ...pix };
  },
  async payment_pix(c, a) {
    const p = await linha(c.db, "SELECT g.id, g.txid, g.amount_cents, g.days, p.name AS plan FROM payments g JOIN plans p ON p.id = g.plan_id WHERE g.id = ? AND g.user_id = ? AND g.status = 'waiting'", id(a.p_id), c.uid);
    return p && { ...p, ...await dadosPix(c) };
  },
  async cancel_my_payment(c, a) { await cmd(c.db, "UPDATE payments SET status = 'canceled' WHERE id = ? AND user_id = ? AND status = 'waiting'", id(a.p_id), c.uid).run(); },
  async add_plan_member(c, a) {
    const s = c.uid && await linha(c.db, "SELECT s.id, p.seats, (SELECT count(*) FROM subscription_members m WHERE m.subscription_id = s.id) AS usadas FROM subscriptions s JOIN plans p ON p.id = s.plan_id WHERE s.owner_id = ? AND s.status = 'active' AND s.ends_at > ? AND p.seats > 1 ORDER BY s.ends_at DESC LIMIT 1", c.uid, agora());
    if (!s) negar('Só quem paga um plano Duo ou Família pode adicionar pessoas.');
    if (s.usadas >= s.seats - 1) throw new Erro('O plano já está com todas as vagas ocupadas.');   // quem paga ocupa uma vaga
    const u = await porEmail(c, a.p_email, 'Não existe conta com esse e-mail. Peça para a pessoa se cadastrar primeiro.');
    if (u === c.uid) throw new Erro('Você já faz parte do plano.');
    await cmd(c.db, 'INSERT INTO subscription_members SELECT ?1, ?2, ?3 WHERE (SELECT count(*) FROM subscription_members WHERE subscription_id = ?1) < ?4 ON CONFLICT DO NOTHING', s.id, u, agora(), s.seats - 1).run();
  },
  async remove_plan_member(c, a) {
    await cmd(c.db, 'DELETE FROM subscription_members WHERE user_id = ?1 AND (?1 = ?2 OR subscription_id IN (SELECT id FROM subscriptions WHERE owner_id = ?2))', id(a.p_user), c.uid ?? '').run();
  },
  admin_payments(c, a) {
    c.exigir('users.manage');
    return linhas(c.db, `SELECT g.id, g.user_id, pr.display_name, u.email, g.plan_id, pl.name AS plan_name, g.period, g.days, g.amount_cents, g.txid, g.status, g.created_at, g.paid_at FROM payments g JOIN profiles pr ON pr.id = g.user_id JOIN usuarios u ON u.id = g.user_id JOIN plans pl ON pl.id = g.plan_id
      WHERE ?1 = '' OR g.status = ?1 ORDER BY g.created_at DESC LIMIT ?2`, String(a.p_status === undefined ? 'waiting' : a.p_status ?? ''), num(a.p_limit, 1, 500, 100));
  },
  async admin_confirm_payment(c, a) {
    c.exigir('users.manage');
    const g = await linha(c.db, 'SELECT * FROM payments WHERE id = ?', id(a.p_id)), t = agora();
    // muda de "esperando" para "pago" antes de tudo: dois toques seguidos não somam os dias duas vezes
    const feito = g && await linha(c.db, "UPDATE payments SET status = 'paid', paid_at = ?1, confirmed_by = ?2, method = 'pix' WHERE id = ?3 AND status = 'waiting' RETURNING id", t, c.uid, g.id);
    if (!feito) throw new Erro('Pagamento não encontrado ou já tratado.');
    const s = await linha(c.db, "SELECT id, ends_at FROM subscriptions WHERE owner_id = ? AND plan_id = ? AND status = 'active' AND ends_at > ? ORDER BY ends_at DESC LIMIT 1", g.user_id, g.plan_id, t);
    const sid = s?.id || uuid(), fim = data(Date.parse(s?.ends_at || t) + g.days * DIA);
    await c.db.batch([s ? cmd(c.db, 'UPDATE subscriptions SET ends_at = ?, updated_at = ? WHERE id = ?', fim, t, sid)
      : cmd(c.db, "INSERT INTO subscriptions (id, owner_id, plan_id, starts_at, ends_at, origin, created_by, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, 'pix', ?6, ?4, ?4)", sid, g.user_id, g.plan_id, t, fim, c.uid),
    cmd(c.db, 'UPDATE payments SET subscription_id = ? WHERE id = ?', sid, g.id), auditar(c, 'pagamento.confirmar', 'payments', g.id, { plano: g.plan_id, dias: g.days })]);
    return sid;
  },
  async admin_cancel_payment(c, a) { c.exigir('users.manage'); await cmd(c.db, "UPDATE payments SET status = 'canceled', note = ?, confirmed_by = ? WHERE id = ? AND status = 'waiting'", cortar(a.p_note, 300), c.uid, id(a.p_id)).run(); },
  admin_subscriptions(c, a) {
    c.exigir('users.manage');
    return linhas(c.db, `SELECT s.id, s.owner_id, pr.display_name, u.email, s.plan_id, pl.name AS plan_name, s.status, s.starts_at, s.ends_at, s.origin, s.note, (SELECT count(*) FROM subscription_members m WHERE m.subscription_id = s.id) AS members
      FROM subscriptions s JOIN profiles pr ON pr.id = s.owner_id JOIN usuarios u ON u.id = s.owner_id JOIN plans pl ON pl.id = s.plan_id WHERE ?1 = 0 OR (s.status = 'active' AND s.ends_at > ?2) ORDER BY s.ends_at DESC LIMIT 500`, a.p_only_active === false ? 0 : 1, agora());
  },
  async admin_end_subscription(c, a) { c.exigir('users.manage'); const t = agora(); await cmd(c.db, "UPDATE subscriptions SET status = 'canceled', ends_at = min(ends_at, ?1), updated_at = ?1 WHERE id = ?2", t, id(a.p_id)).run(); },
  async admin_grant_plan(c, a) {
    c.exigir('users.manage');
    const u = await porEmail(c, a.p_email, 'Não existe conta com esse e-mail.'), dias = Number(a.p_days), t = agora(), sid = uuid();
    if (!(await existe(c, 'plans', String(a.p_plan)))) throw new Erro('Plano inválido.', '22023');
    if (!Number.isInteger(dias) || dias < 1 || dias > 800) throw new Erro('Dias inválidos.', '22023');
    await cmd(c.db, 'INSERT INTO subscriptions (id, owner_id, plan_id, starts_at, ends_at, origin, note, created_by, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?4, ?4)',
      sid, u, a.p_plan, t, daqui(dias * DIA), a.p_plan === 'instituicao' ? 'escola' : 'cortesia', cortar(a.p_note, 300), c.uid).run();
    return sid;
  }
};

// ---------- ajudantes ----------
/** Quem cuida de usuários, mas não é da administração geral, não mexe na conta de quem é. */
function protegerAdmin(c, p) { if (p.permissions.includes('*') && !c.perfil.permissions.includes('*')) negar(); }
function partes(v) { const b = Array.isArray(v) ? [...new Set(v)] : []; if (b.some(x => !PARTES.includes(x))) throw new Erro('violates check constraint "student_controls_blocked_features_check"', '23514'); return b; }
async function porEmail(c, email, erro) { const u = await linha(c.db, 'SELECT id FROM usuarios WHERE email = ?', String(email ?? '').trim().toLowerCase()); if (!u) throw new Erro(erro); return u.id; }
async function dadosPix(c) {
  const r = Object.fromEntries((await linhas(c.db, "SELECT key, value FROM app_settings WHERE key IN ('pagamento.pix_chave', 'pagamento.pix_nome', 'pagamento.pix_cidade')")).map(l => [l.key.replace('pagamento.', ''), JSON.parse(l.value)]));
  return { pix_chave: r.pix_chave ?? null, pix_nome: r.pix_nome ?? null, pix_cidade: r.pix_cidade ?? null };
}
async function donoOuEquipe(c, turma) {
  if (!c.pode('content.manage') && !(c.professor && await linha(c.db, 'SELECT 1 FROM classes WHERE id = ? AND owner_id = ?', id(turma), c.uid))) negar();
}

async function salvarQuestao(c, a) {
  const p = a.p_question || {}, equipe = c.pode('content.manage'), t = TABELAS.questions;
  if (!equipe && !c.professor) negar();
  const vazio = v => v === '' || v == null ? null : v, inteiro = v => vazio(v) == null ? null : Math.trunc(Number(v));
  let vis = vazio(p.visibility) || (equipe ? 'public' : 'private');
  if (!equipe && vis === 'public') vis = 'private';
  const qid = idOuNulo(p.id);
  let antigo = null;
  if (qid) {
    const l = await linha(c.db, `SELECT q.*, ${editarQuestaoId(c, 'q.id')} AS _pode FROM questions q WHERE q.id = ?`, qid);
    if (!l) { if (equipe) throw new Erro('Questão não encontrada.', 'P0002'); negar('Você não pode alterar esta questão.'); }
    if (!l._pode) negar('Você não pode alterar esta questão.');
    delete l._pode; antigo = ler(t, l);
  }
  const alts = a.p_options;
  if (!Array.isArray(alts) || alts.length < 2 || alts.length > 6) throw new Erro('A questão precisa ter de 2 a 6 alternativas.', '22023');
  const novoId = qid || uuid(), conhecidas = new Set((antigo?.opcoes || []).map(o => o.id));
  const opcoes = alts.map((o, i) => {
    const corpo = String(o.body ?? '');
    if (!corpo || corpo.length > 2000) throw new Erro('violates check constraint "question_options_body_check"', '23514');
    return { id: conhecidas.has(o.id) ? o.id : uuid(), question_id: novoId, position: i, body: corpo, is_correct: o.is_correct === true || o.is_correct === 'true' };
  });
  if (new Set(opcoes.map(o => o.id)).size !== opcoes.length) throw new Erro('duplicate key value violates unique constraint', '23505');
  const campos = {
    subject_id: inteiro(p.subject_id), topic_id: inteiro(p.topic_id), level: vazio(p.level), difficulty: inteiro(p.difficulty) ?? 2, board_id: inteiro(p.board_id), year: inteiro(p.year), qtype: vazio(p.qtype) || 'multiple_choice',
    theme: vazio(p.theme), statement: vazio(p.statement), image_path: vazio(p.image_path), image_alt: vazio(p.image_alt), explanation: vazio(p.explanation), hint: vazio(p.hint), source: vazio(p.source), status: vazio(p.status) || 'draft', opcoes
  };
  if (vazio(p.code)) campos.code = String(p.code);
  if (antigo) await gravar(c, t, [], [{ antigo, novo: { ...antigo, ...campos, ...(equipe ? { visibility: vis } : {}) } }], { conferido: true });
  else await gravar(c, t, [{ id: novoId, ...campos, visibility: vis, owner_id: c.uid }], [], { conferido: true });
  return novoId;
}

export async function funcao(c, nome, url, req) {
  if (!Object.hasOwn(F, nome)) throw new Erro(`Could not find the function public.${nome} in the schema cache`, 'PGRST202');
  if (!c.uid) throw new Erro(`permission denied for function ${nome}`, '42501', 401);
  const corpo = req.method === 'POST' ? await req.text() : '';
  const r = await F[nome](c, corpo ? JSON.parse(corpo) : Object.fromEntries(url.searchParams));
  return r === undefined ? responder(null, 204) : responder(JSON.stringify(r));
}
