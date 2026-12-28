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

/** Marca de quem já está na lista da administração, mas ainda não entrou no servidor novo. Não confere com senha nenhuma. */
export const AGUARDANDO = 'aguardando.entrada';

// ---------- levar as linhas para o banco ----------
/**
 * SQL que grava em "tabela" uma página do Supabase (JSON, no parâmetro ?1). ?2 = dono das linhas (ou NULL para todas),
 * ?3 = agora até os segundos, ?4 = número da primeira linha. O banco faz a conversão, para gastar pouco processamento.
 * synced_at é sempre novo e diferente em cada linha, para os aparelhos receberem tudo na próxima sincronização.
 */
export function sqlTrazer(tabela, pagina) {
  const cols = COLUNAS[tabela].split(' ').map(c => c.replace('!', '').split(':')).filter(([c]) => pagina.includes(`"${c}":`));
  const v = ([c, tipo]) => {
    const x = `(j.value ->> '${c}')`;
    if (c === 'synced_at') return "?3 || '.' || printf('%06d', ?4 + j.key) || 'Z'";
    if (tipo === 'd') return `CASE WHEN ${x} IS NULL THEN NULL ELSE substr(${x}, 1, 19) || '.' || CASE WHEN substr(${x}, 20, 1) = '.' THEN substr(replace(replace(substr(${x}, 21), '+00:00', ''), 'Z', '') || '000000', 1, 6) ELSE '000000' END || 'Z' END`;
    return tipo === 'j' ? `CASE WHEN ${x} IS NULL THEN NULL ELSE j.value -> '${c}' END` : x;
  };
  const dono = cols.some(([c]) => c === 'user_id') ? "(?2 IS NULL OR j.value ->> 'user_id' = ?2)" : '?2 IS NULL';
  return `INSERT OR ${tabela === 'user_settings' ? 'REPLACE' : 'IGNORE'} INTO ${tabela} (${cols.map(c => c[0]).join(', ')}) SELECT ${cols.map(v).join(', ')} FROM json_each(?1) j WHERE ${dono} AND ?3 = ?3 AND ?4 = ?4`;
}

// O plano grátis permite 50 pedidos para fora por vez; por isso são duas partes.
const TABELAS = Object.keys(COLUNAS), PARTES = [TABELAS.slice(0, 26), TABELAS.slice(26)];
const DE_ESTUDO = ['user_settings', 'decks', 'flashcards', 'flashcard_reviews', 'notes', 'plan_tasks', 'goals', 'favorites', 'exam_attempts', 'answers', 'study_sessions', 'app_usage', 'lesson_progress'];
/** Guarda no KV uma cópia do que a conta antiga consegue ler e põe no banco os estudos da própria pessoa. */
export async function guardarCopia(env, uid, { token, parte }) {
  if (![0, 1, 2].includes(parte)) throw new Erro('Parte inválida.', '22023');
  const dono = await donoAntigo(token), u = await linha(env.DB, 'SELECT email FROM usuarios WHERE id = ?', uid);
  if (dono.id !== uid && String(dono.email).toLowerCase() !== u?.email) throw new Erro('A chave é de outra conta.', 'forbidden', 403);
  const nome = `migracao/${uid}/${parte}`;
  if (await linha(env.DB, 'SELECT 1 FROM guardados WHERE chave = ?', nome)) return;
  if (parte === 2) await listaDeContas(env, nome, dono, token);
  else {
    const fora = '(id.lt.e1000000-0000-4000-a000-000000000000,id.gt.e4000000-0000-4000-a000-ffffffffffff)';
    const filtro = { questions: `&or=${fora}`, question_options: `&or=${fora.replace(/id\./g, 'question_id.')}` };
    const buscar = async (t, pular = 0) => {
      const r = await pedir(`/rest/v1/${t}?select=*&limit=1000&offset=${pular}${COLUNAS[t].startsWith('id:') ? '&order=id' : ''}${filtro[t] || ''}`, token, { prefer: 'count=exact' });
      return { t, ok: r.ok, situacao: r.status, faixa: r.headers.get('content-range'), texto: await r.text() || 'null' };
    };
    const paginas = [];
    for (let i = 0; i < PARTES[parte].length; i += 6) paginas.push(...await Promise.all(PARTES[parte].slice(i, i + 6).map(t => buscar(t))));
    let folga = 18;   // páginas a mais (acima de 1.000 linhas), só dos estudos
    for (const p of [...paginas]) for (let n = 1000, total = +(p.faixa || '').split('/')[1] || 0; DE_ESTUDO.includes(p.t) && n < total && folga > 0; n += 1000, folga--) paginas.push(await buscar(p.t, n));
    const vistas = {}, partes = paginas.map(p => { const n = vistas[p.t] = (vistas[p.t] || 0) + 1; return `${JSON.stringify(n > 1 ? `${p.t}#${n}` : p.t)}:{"situacao":${p.situacao},"total":${JSON.stringify(p.faixa)},"linhas":${p.texto}}`; });
    await env.ARQUIVOS.put(nome, `{${partes.join(',')}}`);
    if (dono.id === uid) await gravarEstudos(env, uid, paginas);
  }
  await cmd(env.DB, 'INSERT INTO guardados VALUES (?1, CAST(1 AS TEXT), ?2) ON CONFLICT DO NOTHING', nome, agora()).run();
}
async function gravarEstudos(env, uid, paginas) {
  const base = agora().slice(0, 19), cs = [], n = {};
  for (const t of DE_ESTUDO) for (const p of paginas) if (p.t === t && p.ok && p.texto.length > 2) { cs.push(cmd(env.DB, sqlTrazer(t, p.texto), p.texto, uid, base, n[t] || 0)); n[t] = (n[t] || 0) + 1000; }
  if (!cs.length) return;
  cs.push(cmd(env.DB, 'UPDATE profiles SET total_respostas = (SELECT count(*) FROM answers WHERE user_id = ?1) WHERE id = ?1', uid));
  await env.DB.batch(cs);
}

/** Só administração: e-mails de quem ainda vai entrar e os arquivos das aulas (até 24 MB; os maiores ficam anotados). */
async function listaDeContas(env, nome, dono, token) {
  if (dono.perfil.role !== 'admin') return;
  const r = await fetch(ANTIGO + '/rest/v1/rpc/admin_list_users', { method: 'POST', headers: { apikey: CHAVE, authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: '{"p_search":"","p_limit":200,"p_offset":0,"p_role":null}' });
  const contas = r.ok ? await r.json() : { erro: r.status, texto: (await r.text()).slice(0, 300) }, arquivos = [];
  if (Array.isArray(contas) && contas.length) await env.DB.batch(contas.map(c => cmd(env.DB, 'UPDATE OR IGNORE usuarios SET email = ? WHERE id = ? AND senha = ?', String(c.email).toLowerCase(), c.id, AGUARDANDO)));
  const aulas = await pedir("/rest/v1/lessons?select=id,video_ref&video_provider=eq.arquivo", token);
  for (const { id, video_ref: ref } of (aulas.ok ? await aulas.json() : []).slice(0, 10)) {
    const f = await pedir('/storage/v1/object/authenticated/aulas/' + ref.split('/').map(encodeURIComponent).join('/'), token);
    const tamanho = +f.headers.get('content-length') || null, tipo = (f.headers.get('content-type') || '').split(';')[0];
    let copiado = false;
    if (f.ok && tamanho && tamanho <= 24 * 1048576) {
      await env.ARQUIVOS.put(`aulas/${ref}`, await f.arrayBuffer());
      await cmd(env.DB, 'INSERT OR IGNORE INTO arquivos VALUES (?, ?, ?, ?, ?, ?)', 'aulas', ref, tipo, tamanho, dono.id, agora()).run(); copiado = true;
    } else await f.body?.cancel();
    arquivos.push({ id, ref, situacao: f.status, tamanho, tipo, copiado });
  }
  // Edições feitas nas questões e ações da administração, para conferir se algo do banco de questões mudou depois da instalação.
  const [edicoes, acoes] = await Promise.all(['question_revisions?select=*&version=gt.1&limit=1000', 'audit_log?select=*&actor_id=not.is.null&order=id.desc&limit=1000'].map(async c => { const x = await pedir('/rest/v1/' + c, token); return { situacao: x.status, linhas: await x.json().catch(() => null) }; }));
  await env.ARQUIVOS.put(nome, JSON.stringify({ contas, arquivos, edicoes, acoes }));
}
