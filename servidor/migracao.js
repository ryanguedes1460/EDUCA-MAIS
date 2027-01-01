// TEMPORÁRIO (dez/2026): traz para o servidor novo as contas que nasceram no Supabase.
// A pessoa entra com o e-mail e a senha de antes; o aparelho confirma a senha no Supabase e manda para cá só a chave de
// acesso que recebeu. Aqui perguntamos ao Supabase de quem é a chave: é isso que prova que a conta é da pessoa.
// Quando o Supabase for desligado, apague este arquivo, "antigo" no config.js e o trecho em js/core/auth.js.
import { Erro, linha, cmd, agora, daqui, DIA } from './comum.js';
import { COLUNAS } from './colunas.js';
import { PEDACO } from './arquivos.js';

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
  return { id: u.id, email: u.email, perfil, token };
}
/** Conta que não estava na lista trazida com a administração: mantém o papel, a liberação e as partes desligadas que já tinha. */
export async function manterSituacao(db, dono) {
  const r = await pedir(`/rest/v1/student_controls?user_id=eq.${dono.id}&select=pending,blocked_features`, dono.token), k = r.ok ? (await r.json())[0] : null, t = agora();
  const pendente = k && dono.perfil.role === 'student' ? +!!k.pending : dono.perfil.role === 'student' ? null : 0;
  await db.batch([
    cmd(db, "UPDATE user_settings SET updated_at = '2000-01-01T00:00:00.000000Z' WHERE user_id = ?", dono.id),   // valem as preferências antigas
    ...(['admin', 'teacher'].includes(dono.perfil.role) ? [cmd(db, 'UPDATE profiles SET role = ? WHERE id = ?', dono.perfil.role, dono.id)] : []),
    ...(pendente === null ? [] : [cmd(db, 'INSERT INTO student_controls (user_id, pending, blocked_features, updated_at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT DO UPDATE SET pending = excluded.pending, blocked_features = excluded.blocked_features', dono.id, pendente, JSON.stringify(k?.blocked_features || []), t)]),
    cmd(db, "INSERT INTO audit_log (actor_id, action, target_table, target_id, details, created_at) VALUES (?1, 'conta.trazida', 'profiles', ?1, ?2, ?3)", dono.id, JSON.stringify({ papel: dono.perfil.role }), t)]);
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
  // Linha que já existe aqui só muda se a antiga for mais recente.
  const mudar = cols.some(([c]) => c === 'updated_at') ? ` ON CONFLICT DO UPDATE SET ${cols.map(([c]) => `${c} = excluded.${c}`).join(', ')} WHERE excluded.updated_at > ${tabela}.updated_at` : '';
  return `INSERT OR IGNORE INTO ${tabela} (${cols.map(c => c[0]).join(', ')}) SELECT ${cols.map(v).join(', ')} FROM json_each(?1) j WHERE ${dono} AND ?3 = ?3 AND ?4 = ?4${mudar}`;
}

// O plano grátis permite 50 pedidos para fora por vez; por isso são duas partes.
const TABELAS = Object.keys(COLUNAS), PARTES = [TABELAS.slice(0, 26), TABELAS.slice(26)];
const DE_ESTUDO = ['user_settings', 'decks', 'flashcards', 'flashcard_reviews', 'notes', 'plan_tasks', 'goals', 'favorites', 'exam_attempts', 'answers', 'study_sessions', 'app_usage', 'lesson_progress'];
/** Guarda no KV uma cópia do que a conta antiga consegue ler e põe no banco os estudos da própria pessoa. */
export async function guardarCopia(env, uid, { token, parte }) {
  if (![0, 1, 2].includes(parte)) throw new Erro('Parte inválida.', '22023');
  const dono = await donoAntigo(token), u = await linha(env.DB, 'SELECT email FROM usuarios WHERE id = ?', uid);
  if (dono.id !== uid && String(dono.email).toLowerCase() !== u?.email) throw new Erro('A chave é de outra conta.', 'forbidden', 403);
  // Repetir no mesmo dia não copia de novo. Cada cópia fica em um nome próprio: nenhuma substitui a outra.
  const nome = `migracao/${uid}/${parte}`, copia = `${nome}-${agora().slice(0, 10)}`;
  if (parte === 2) { if (dono.perfil.role !== 'admin') return; if (await trazerVideos(env, dono, token)) return { falta: true }; }
  if (await linha(env.DB, 'SELECT 1 FROM guardados WHERE chave = ? AND em > ?', nome, daqui(-DIA))) return;
  if (parte === 2) await listaDeContas(env, copia, token);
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
    await env.ARQUIVOS.put(copia, `{${partes.join(',')}}`);
    if (dono.id === uid) await gravarEstudos(env, uid, paginas);
  }
  await cmd(env.DB, 'INSERT INTO guardados VALUES (?1, CAST(1 AS TEXT), ?2) ON CONFLICT DO UPDATE SET em = excluded.em', nome, agora()).run();
}
async function gravarEstudos(env, uid, paginas) {
  const base = agora().slice(0, 19), cs = [], n = {};
  for (const t of DE_ESTUDO) for (const p of paginas) if (p.t === t && p.ok && p.texto.length > 2) { cs.push(cmd(env.DB, sqlTrazer(t, p.texto), p.texto, uid, base, n[t] || 0)); n[t] = (n[t] || 0) + 1000; }
  if (!cs.length) return;
  cs.push(cmd(env.DB, 'UPDATE profiles SET total_respostas = (SELECT count(*) FROM answers WHERE user_id = ?1) WHERE id = ?1', uid));
  await env.DB.batch(cs);
}

/** Só administração: e-mails de quem ainda vai entrar e o que mudou nas questões, para conferência. */
async function listaDeContas(env, copia, token) {
  const r = await fetch(ANTIGO + '/rest/v1/rpc/admin_list_users', { method: 'POST', headers: { apikey: CHAVE, authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: '{"p_search":"","p_limit":200,"p_offset":0,"p_role":null}' });
  const contas = r.ok ? await r.json() : { erro: r.status, texto: (await r.text()).slice(0, 300) };
  if (Array.isArray(contas) && contas.length) await env.DB.batch(contas.map(c => cmd(env.DB, 'UPDATE OR IGNORE usuarios SET email = ? WHERE id = ? AND senha = ?', String(c.email).toLowerCase(), c.id, AGUARDANDO)));
  const [edicoes, acoes] = await Promise.all(['question_revisions?select=*&version=gt.1&limit=1000', 'audit_log?select=*&actor_id=not.is.null&order=id.desc&limit=1000'].map(async c => { const x = await pedir('/rest/v1/' + c, token); return { situacao: x.status, linhas: await x.json().catch(() => null) }; }));
  await env.ARQUIVOS.put(copia, JSON.stringify({ contas, edicoes, acoes }));
}
/**
 * Vídeos das aulas, em pedaços de 8 MB (o KV aceita até 25 MB por item). Cada chamada traz até 5 pedaços e o andamento fica
 * em "guardados"; devolve true enquanto faltar. Vídeo com mais de 400 MB fica de fora, para não encher o espaço grátis.
 */
async function trazerVideos(env, dono, token) {
  const r = await pedir("/rest/v1/lessons?select=video_ref&video_provider=eq.arquivo", token);
  const refs = r.ok ? await r.json() : [];
  let vez = 5;
  for (const { video_ref: ref } of refs) {
    if (!ref || await linha(env.DB, "SELECT 1 FROM arquivos WHERE balde = 'aulas' AND nome = ?", ref)) continue;
    const chave = 'video/' + ref, andou = await linha(env.DB, 'SELECT valor FROM guardados WHERE chave = ?', chave);
    if (andou?.valor === 'fora') continue;
    for (let n = +(andou?.valor || 0); ; n++) {
      if (!vez--) return true;
      const f = await pedir('/storage/v1/object/authenticated/aulas/' + ref.split('/').map(encodeURIComponent).join('/'), token, { range: `bytes=${n * PEDACO}-${(n + 1) * PEDACO - 1}` });
      const total = +(f.headers.get('content-range') || '').split('/')[1];
      const anotar = v => cmd(env.DB, 'INSERT INTO guardados VALUES (?1, ?2, ?3) ON CONFLICT DO UPDATE SET valor = excluded.valor, em = excluded.em', chave, String(v), agora()).run();
      if (f.status !== 206 || !total || total > 4e8) { await f.body?.cancel(); await anotar('fora'); break; }
      await env.ARQUIVOS.put(`aulas/${ref}${total > PEDACO ? `#${n}` : ''}`, await f.arrayBuffer());
      await anotar(n + 1);
      if ((n + 1) * PEDACO >= total) {
        await cmd(env.DB, 'INSERT OR IGNORE INTO arquivos VALUES (?, ?, ?, ?, ?, ?, ?)', 'aulas', ref, (f.headers.get('content-type') || 'video/mp4').split(';')[0], total, dono.id, agora(), total > PEDACO ? n + 1 : 0).run();
        break;
      }
    }
  }
  return false;
}
