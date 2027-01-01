// Quem está pedindo e o que essa pessoa pode fazer.
// As regras que dependem só da pessoa são resolvidas aqui; as que dependem da linha viram pedaços de SQL.
import { linha, lit, agora, negar } from './comum.js';

export const PARTES = ['questoes', 'flashcards', 'plano', 'foco', 'anotacoes', 'desempenho', 'resultados', 'redacao', 'aulas', 'materiais', 'turmas', 'duvidas', 'condutores', 'comunidade', 'prof_banco', 'prof_listas', 'prof_turmas', 'prof_pdf', 'prof_pesquisa', 'prof_banco_geral'];

const SQL_PESSOA = `SELECT p.*, r.permissions, r.name AS role_name, u.email, u.trocar_senha, c.pending, c.blocked_features, c.requested_role
  FROM profiles p JOIN roles r ON r.id = p.role JOIN usuarios u ON u.id = p.id LEFT JOIN student_controls c ON c.user_id = p.id WHERE p.id = ?`;

export async function contexto(env, uid) {
  const c = { env, db: env.DB, uid: null, perfil: null, ativo: false, agora: agora(), pode: () => false, professor: false, bloqueada: () => false, exigir: () => negar() };
  if (!uid) return c;
  const p = await linha(env.DB, SQL_PESSOA, uid);
  if (!p) return c;
  p.permissions = JSON.parse(p.permissions);
  p.blocked_features = JSON.parse(p.blocked_features || '[]');
  c.uid = uid; c.perfil = p; c.ativo = p.status === 'active';
  c.pode = perm => c.ativo && (p.permissions.includes('*') || p.permissions.includes(perm));
  c.exigir = perm => c.pode(perm) || negar();
  c.professor = c.pode('teacher.area');
  c.bloqueada = parte => parteBloqueada(p, parte);
  return c;
}
export const parteBloqueada = (p, parte) =>
  (p.role === 'student' && (!!p.pending || p.blocked_features.includes(parte))) ||
  (p.role === 'teacher' && parte.startsWith('prof_') && p.blocked_features.includes(parte));

// ---------- pedaços de SQL (a = apelido da tabela) ----------
const sim = v => v ? '1' : '0';
export const meu = (c, a, col = 'user_id') => c.uid ? `${a}.${col} = ${lit(c.uid)}` : '0';
export const meuAtivo = (c, a) => c.ativo ? meu(c, a) : '0';
export const se = (c, perm) => sim(c.pode(perm));

const envios = (c, onde) => `EXISTS (SELECT 1 FROM list_assignments la JOIN lists ls ON ls.id = la.list_id AND ls.status = 'published'
  JOIN class_members cm ON cm.class_id = la.class_id AND cm.user_id = ${lit(c.uid)} AND cm.status = 'active' WHERE la.opens_at <= ${lit(c.agora)} AND ${onde})`;
export const listaVisivel = (c, col) => c.ativo ? envios(c, `la.list_id = ${col}`) : '0';
export const questaoNasMinhasListas = (c, col) => c.ativo ? `EXISTS (SELECT 1 FROM list_items li WHERE li.question_id = ${col} AND ${envios(c, 'la.list_id = li.list_id')})` : '0';
export const naTurma = (c, col) => c.ativo ? `EXISTS (SELECT 1 FROM class_members cm WHERE cm.class_id = ${col} AND cm.user_id = ${lit(c.uid)} AND cm.status = 'active')` : '0';
export const donoDaTurma = (c, col) => c.professor ? `EXISTS (SELECT 1 FROM classes ct WHERE ct.id = ${col} AND ct.owner_id = ${lit(c.uid)})` : '0';

export const lerQuestao = (c, a) => c.pode('content.manage') ? '1' : !c.ativo ? '0'
  : `((${a}.status = 'published' AND ${a}.visibility = 'public')${c.professor ? ` OR ${meu(c, a, 'owner_id')}` : ''} OR (${a}.status = 'published' AND ${questaoNasMinhasListas(c, a + '.id')}))`;
export const editarQuestao = (c, a) => c.pode('content.manage') ? '1' : c.professor ? `(${meu(c, a, 'owner_id')} AND ${a}.visibility <> 'public')` : '0';
export const lerQuestaoId = (c, col) => `EXISTS (SELECT 1 FROM questions qx WHERE qx.id = ${col} AND ${lerQuestao(c, 'qx')})`;
export const editarQuestaoId = (c, col) => `EXISTS (SELECT 1 FROM questions qx WHERE qx.id = ${col} AND ${editarQuestao(c, 'qx')})`;

/** Aula ou material liberado para a pessoa: a regra individual vence a do grupo, que vence o padrão do item. */
export function liberado(tipo, a, acesso, uid, perfil) {
  if (!uid || perfil.status !== 'active' || parteBloqueada(perfil, tipo === 'lesson' ? 'aulas' : 'materiais')) return '0';
  return `coalesce((SELECT r1.allow FROM access_rules r1 WHERE r1.item_kind = '${tipo}' AND r1.item_id = ${a}.id AND r1.target_kind = 'user' AND r1.target_id = ${lit(uid)}),
    (SELECT max(r2.allow) FROM access_rules r2 JOIN student_group_members gm ON gm.group_id = r2.target_id AND gm.user_id = ${lit(uid)} WHERE r2.item_kind = '${tipo}' AND r2.item_id = ${a}.id AND r2.target_kind = 'group'),
    ${a}.${acesso} = 'todos')`;
}

export const assinaturaAtiva = (db, uid) => linha(db, `SELECT s.*, p.name AS plano, p.features, p.seats FROM subscriptions s JOIN plans p ON p.id = s.plan_id
  WHERE s.status = 'active' AND s.ends_at > ?1 AND s.starts_at <= ?1 AND (s.owner_id = ?2 OR s.id IN (SELECT subscription_id FROM subscription_members WHERE user_id = ?2)) ORDER BY s.ends_at DESC LIMIT 1`, agora(), uid);
/** O plano da pessoa inclui este recurso? (administração e professores: sempre) */
export async function planoInclui(c, recurso) {
  if (c.pode('admin.access') || c.professor) return true;
  if (!c.uid) return false;
  const s = await assinaturaAtiva(c.db, c.uid);
  return !!s && JSON.parse(s.features).includes(recurso);
}
