// TEMPORÁRIO (dez/2026): traz para o servidor novo as contas que nasceram no Supabase.
// A pessoa entra com o e-mail e a senha de antes; o aparelho confirma a senha no Supabase e manda para cá só a chave de
// acesso que recebeu. Aqui perguntamos ao Supabase de quem é a chave: é isso que prova que a conta é da pessoa.
// Quando o Supabase for desligado, apague este arquivo, "antigo" no config.js e o trecho em js/core/auth.js.
import { Erro, linha, cmd, agora } from './comum.js';
import { COLUNAS } from './colunas.js';

export const ANTIGO = 'https://aisordjzjqxomwoenymj.supabase.co', CHAVE = 'sb_publishable_XMLAS5NLoNym3FmFf25smw_k5xlfmuE';
const pedir = (caminho, token, cab = {}) => fetch(ANTIGO + caminho, { headers: { apikey: CHAVE, authorization: `Bearer ${token}`, ...cab } });

/** O dono da chave antiga ({ id, email, dados, papel }), confirmado pelo Supabase. */
export async function donoAntigo(token) {
  if (typeof token !== 'string' || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) throw new Erro('Chave inválida.', 'validation_failed', 422);
  const r = await pedir('/auth/v1/user', token);
  if (!r.ok) throw new Erro('Não foi possível confirmar a conta antiga.', 'invalid_credentials', 400);
  const u = await r.json();
  const p = await pedir(`/rest/v1/profiles?id=eq.${u.id}&select=display_name,study_profile,role,status`, token);
  const perfil = p.ok ? (await p.json())[0] : null;
  if (!perfil || perfil.status !== 'active') throw new Erro('Não foi possível confirmar a conta antiga.', 'invalid_credentials', 400);
  return { id: u.id, email: u.email, perfil };
}
/** Administração e professores continuam com o papel que já tinham, sem esperar liberação. */
export async function manterPapel(db, dono) {
  if (!['admin', 'teacher'].includes(dono.perfil.role)) return;
  await db.batch([
    cmd(db, 'UPDATE profiles SET role = ? WHERE id = ?', dono.perfil.role, dono.id),
    cmd(db, 'DELETE FROM student_controls WHERE user_id = ?', dono.id),
    cmd(db, "INSERT INTO audit_log (actor_id, action, target_table, target_id, details, created_at) VALUES (?1, 'conta.trazida', 'profiles', ?1, ?2, ?3)", dono.id, JSON.stringify({ papel: dono.perfil.role }), agora())]);
}

// O plano grátis permite 50 pedidos para fora por vez; por isso são duas partes.
const TABELAS = Object.keys(COLUNAS), PARTES = [TABELAS.slice(0, 26), TABELAS.slice(26)];
/** Guarda uma cópia do que a conta antiga consegue ler, para ser conferida e colocada no banco novo. */
export async function guardarCopia(env, uid, { token, parte }) {
  if (!PARTES[parte]) throw new Erro('Parte inválida.', '22023');
  const dono = await donoAntigo(token), u = await linha(env.DB, 'SELECT email FROM usuarios WHERE id = ?', uid);
  if (dono.id !== uid && String(dono.email).toLowerCase() !== u?.email) throw new Erro('A chave é de outra conta.', 'forbidden', 403);
  const nome = `migracao/${uid}/${parte}`;
  if (await linha(env.DB, 'SELECT 1 FROM guardados WHERE chave = ?', nome)) return;
  const fora = '(id.lt.e1000000-0000-4000-a000-000000000000,id.gt.e4000000-0000-4000-a000-ffffffffffff)';
  const filtro = { questions: `&or=${fora}`, question_options: `&or=${fora.replace(/id\./g, 'question_id.')}` };
  const partes = [];
  for (let i = 0; i < PARTES[parte].length; i += 6) partes.push(...await Promise.all(PARTES[parte].slice(i, i + 6).map(async t => {
    const r = await pedir(`/rest/v1/${t}?select=*&limit=1000${filtro[t] || ''}`, token, { prefer: 'count=exact' });
    return `${JSON.stringify(t)}:{"situacao":${r.status},"total":${JSON.stringify(r.headers.get('content-range'))},"linhas":${await r.text() || 'null'}}`;
  })));
  await env.ARQUIVOS.put(nome, `{${partes.join(',')}}`);
  await cmd(env.DB, 'INSERT INTO guardados VALUES (?1, CAST(1 AS TEXT), ?2) ON CONFLICT DO NOTHING', nome, agora()).run();
}
