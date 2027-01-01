// Comunidade: amigos, salas de estudo, mensagens, denúncias e a entrada da videochamada (LiveKit).
// Tudo passa por estas funções (/rest/v1/rpc/<nome>); as tabelas não são abertas em tabelas.js.
// Não há conexão permanente: o aparelho pergunta de tempos em tempos o que mudou (room_sync).
import { Erro, linhas, linha, cmd, agora, daqui, uuid, negar, limitar, cortar, paraBusca, UUID } from './comum.js';
import { assinar } from './contas.js';

const id = v => { const s = String(v ?? '').toLowerCase(); if (!UUID.test(s)) throw new Erro('invalid input syntax for type uuid', '22P02'); return s; };
const par = (a, b) => a < b ? `${a}:${b}` : `${b}:${a}`;
const ONLINE = () => daqui(-5 * 6e4), AQUI = () => daqui(-75e3);
const limpo = (v, n) => cortar(String(v ?? '').trim(), n) || null;
const sn = (ls, ...ks) => { for (const l of ls) for (const k of ks) l[k] = !!l[k]; return ls; };
const num = (v, min, max, padrao) => Math.min(Math.max(Math.trunc(Number(v)) || padrao, min), max);

/** Conta ativa, liberada e com a parte "comunidade" ligada. */
function guarda(c) {
  if (!c.ativo) negar('Sua conta está bloqueada.');
  if (c.bloqueada('comunidade')) negar('A Comunidade não está liberada para a sua conta.');
  return c.uid;
}
const admin = c => c.pode('admin.access');
const soAdmin = c => { if (!admin(c)) negar('Área restrita à administração.'); };

/** Cria o perfil social na primeira vez, com um @ tirado do nome (ex.: ana.souza4821). */
async function garantir(c, uid) {
  const p = await linha(c.db, 'SELECT p.display_name, s.handle, s.busca FROM profiles p LEFT JOIN social_profiles s ON s.user_id = p.id WHERE p.id = ?', uid);
  const busca = paraBusca(p.display_name);
  if (p.handle) { if (p.busca !== busca) await cmd(c.db, 'UPDATE social_profiles SET busca = ? WHERE user_id = ?', busca, uid).run(); return; }
  let base = busca.replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '').slice(0, 14); if (base.length < 3) base += 'aluno';
  for (let i = 0; i < 12; i++) {
    const h = base + String(crypto.getRandomValues(new Uint32Array(1))[0] % 10000).padStart(4, '0');
    await cmd(c.db, 'INSERT INTO social_profiles (user_id, handle, busca, last_active_at, created_at) VALUES (?1, ?2, ?3, ?4, ?4) ON CONFLICT DO NOTHING', uid, h, busca, agora()).run();
    if (await linha(c.db, 'SELECT 1 FROM social_profiles WHERE user_id = ?', uid)) return;
  }
  throw new Erro('Não foi possível criar o nome de usuário. Tente de novo.');
}
const amigos = async (c, a, b) => !!b && !!(await linha(c.db, "SELECT 1 FROM friendships WHERE par = ? AND status = 'accepted'", par(a, b)));
const bloqueio = async (c, a, b) => !!b && !!(await linha(c.db, 'SELECT 1 FROM user_blocks WHERE (blocker_id = ?1 AND blocked_id = ?2) OR (blocker_id = ?2 AND blocked_id = ?1)', a, b));
const SEM_BLOQUEIO = col => `NOT EXISTS (SELECT 1 FROM user_blocks k WHERE (k.blocker_id = ?1 AND k.blocked_id = ${col}) OR (k.blocker_id = ${col} AND k.blocked_id = ?1))`;
const membro = (c, sala) => linha(c.db, 'SELECT m.*, r.kind, r.archived, r.owner_id FROM room_members m JOIN study_rooms r ON r.id = m.room_id WHERE m.room_id = ? AND m.user_id = ?', sala, c.uid);
const participa = async (c, sala) => (await membro(c, sala)) || negar('Você não participa desta sala.');
const ULTIMA = '(SELECT coalesce(max(x.id), 0) FROM room_messages x WHERE x.room_id = ?1)';
const entrarNaSala = (c, sala, uid, papel = 'member') => cmd(c.db, `INSERT INTO room_members (room_id, user_id, role, joined_at, last_read_id) VALUES (?1, ?2, ?3, ?4, ${ULTIMA}) ON CONFLICT DO NOTHING`, sala, uid, papel, agora());
function dadosSala(a) {
  const nome = String(a.p_name ?? '').trim(), t = limpo(a.p_topic, 60), d = limpo(a.p_description, 400);
  if (!['public', 'friends', 'private'].includes(a.p_kind)) throw new Erro('Tipo de sala inválido.', '22023');
  if (nome.length < 2 || nome.length > 60) throw new Erro('O nome da sala precisa ter de 2 a 60 letras.', '22023');
  return [nome, a.p_kind, t, d, num(a.p_max, 2, 50, 20), paraBusca(nome, t, d)];
}
const VIDEO = 'video:livekit';
async function video(c) {
  const g = await linha(c.db, 'SELECT valor FROM guardados WHERE chave = ?', VIDEO);
  return g ? JSON.parse(g.valor) : null;
}
const passe = (v, dono, direitos, seg) => { const t = Math.floor(Date.now() / 1000); return assinar({ SEGREDO: v.segredo }, { iss: v.chave, ...dono, nbf: t - 10, exp: t + seg, video: direitos }); };

export const COMUNIDADE = {
  // ---------- perfil e amigos ----------
  async social_me(c) {
    const uid = guarda(c); await garantir(c, uid);
    const s = await linha(c.db, 'UPDATE social_profiles SET last_active_at = ? WHERE user_id = ? RETURNING handle, searchable, bio', agora(), uid);
    return sn([s], 'searchable')[0];
  },
  async social_update(c, a) {
    const uid = guarda(c), h = String(a.p_handle ?? '').trim().toLowerCase();
    if (!/^[a-z0-9_.]{3,20}$/.test(h)) throw new Erro('O nome de usuário precisa ter de 3 a 20 letras minúsculas, números, ponto ou _.', '22023');
    await garantir(c, uid);
    if (await linha(c.db, 'SELECT 1 FROM social_profiles WHERE handle = ? AND user_id <> ?', h, uid)) throw new Erro('Esse nome de usuário já está em uso.', '23505');
    await cmd(c.db, 'UPDATE social_profiles SET handle = ?, searchable = ?, bio = ? WHERE user_id = ?', h, a.p_searchable === false ? 0 : 1, limpo(a.p_bio, 160), uid).run();
    return COMUNIDADE.social_me(c);
  },
  /** "Online agora": grava no máximo uma vez a cada 2 minutos. */
  async social_ping(c) { if (c.ativo) await cmd(c.db, 'UPDATE social_profiles SET last_active_at = ? WHERE user_id = ? AND coalesce(last_active_at, \'\') < ?', agora(), c.uid, daqui(-12e4)).run(); },
  async social_search(c, a) {
    const uid = guarda(c), q = paraBusca(a.p_q).trim().replace(/^@/, '').slice(0, 40);
    if (q.length < 2) return [];
    await limitar(c, 'busca_pessoas', 120, 3600);
    return sn(await linhas(c.db, `SELECT p.id, p.display_name, s.handle, coalesce(s.last_active_at > ?3, 0) AS online,
        coalesce((SELECT CASE WHEN f.status = 'accepted' THEN 'friend' WHEN f.requester_id = ?1 THEN 'sent' ELSE 'received' END FROM friendships f WHERE f.par = min(?1, p.id) || ':' || max(?1, p.id)), 'none') AS relation
      FROM social_profiles s JOIN profiles p ON p.id = s.user_id
      WHERE s.user_id <> ?1 AND p.status = 'active' AND (instr(s.busca, ?2) > 0 OR instr(s.handle, ?2) = 1) AND ${SEM_BLOQUEIO('p.id')}
        AND (s.searchable = 1 OR EXISTS (SELECT 1 FROM friendships f WHERE f.par = min(?1, p.id) || ':' || max(?1, p.id) AND f.status = 'accepted'))
      ORDER BY instr(s.handle, ?2) = 1 DESC, s.busca LIMIT 20`, uid, q, ONLINE()), 'online');
  },
  async friend_request(c, a) {
    const uid = guarda(c), u = id(a.p_user);
    if (u === uid) throw new Erro('Escolha outra pessoa.', '22023');
    if (!(await linha(c.db, "SELECT 1 FROM profiles p JOIN social_profiles s ON s.user_id = p.id WHERE p.id = ? AND p.status = 'active'", u))) throw new Erro('Pessoa não encontrada.', 'P0002');
    if (await bloqueio(c, uid, u)) negar('Não é possível adicionar esta pessoa.');
    await limitar(c, 'pedidos_amizade', 40, 3600); await garantir(c, uid);
    // se a outra pessoa já tinha pedido, viram amigos na hora
    const f = await linha(c.db, `INSERT INTO friendships (par, requester_id, addressee_id, created_at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (par) DO UPDATE SET
      responded_at = CASE WHEN status = 'pending' AND addressee_id = ?2 THEN ?4 ELSE responded_at END, status = CASE WHEN addressee_id = ?2 THEN 'accepted' ELSE status END RETURNING status`, par(uid, u), uid, u, agora());
    return f.status === 'accepted' ? 'friend' : 'sent';
  },
  async friend_respond(c, a) {
    const uid = guarda(c), p = [par(uid, id(a.p_user)), uid];
    if (!a.p_accept) { await cmd(c.db, "DELETE FROM friendships WHERE par = ? AND addressee_id = ? AND status = 'pending'", ...p).run(); return 'none'; }
    if (!(await linha(c.db, "UPDATE friendships SET status = 'accepted', responded_at = ? WHERE par = ? AND addressee_id = ? AND status = 'pending' RETURNING 1 AS ok", agora(), ...p))) throw new Erro('Pedido não encontrado.', 'P0002');
    return 'friend';
  },
  async friend_remove(c, a) { await cmd(c.db, 'DELETE FROM friendships WHERE par = ?', par(c.uid, id(a.p_user))).run(); },
  async user_block(c, a) {
    const u = id(a.p_user); if (u === c.uid) throw new Erro('Escolha outra pessoa.', '22023');
    if (a.p_block === false) return void await cmd(c.db, 'DELETE FROM user_blocks WHERE blocker_id = ? AND blocked_id = ?', c.uid, u).run();
    await c.db.batch([cmd(c.db, 'INSERT INTO user_blocks SELECT ?, id, ? FROM profiles WHERE id = ? ON CONFLICT DO NOTHING', c.uid, agora(), u), cmd(c.db, 'DELETE FROM friendships WHERE par = ?', par(c.uid, u))]);
  },
  async social_friends(c) {
    const uid = guarda(c); await garantir(c, uid);
    const pessoa = 'p.id, p.display_name, s.handle';
    const r = (await c.db.batch([
      cmd(c.db, `SELECT ${pessoa}, coalesce(s.last_active_at > ?2, 0) AS online, s.last_active_at, f.responded_at AS since FROM (SELECT addressee_id AS u, responded_at FROM friendships WHERE requester_id = ?1 AND status = 'accepted'
        UNION ALL SELECT requester_id, responded_at FROM friendships WHERE addressee_id = ?1 AND status = 'accepted') f JOIN profiles p ON p.id = f.u LEFT JOIN social_profiles s ON s.user_id = p.id ORDER BY online DESC, s.busca`, uid, ONLINE()),
      cmd(c.db, `SELECT ${pessoa}, f.created_at AS at FROM friendships f JOIN profiles p ON p.id = f.requester_id LEFT JOIN social_profiles s ON s.user_id = p.id WHERE f.addressee_id = ? AND f.status = 'pending' ORDER BY f.created_at DESC`, uid),
      cmd(c.db, `SELECT ${pessoa}, f.created_at AS at FROM friendships f JOIN profiles p ON p.id = f.addressee_id LEFT JOIN social_profiles s ON s.user_id = p.id WHERE f.requester_id = ? AND f.status = 'pending' ORDER BY f.created_at DESC`, uid),
      cmd(c.db, `SELECT ${pessoa} FROM user_blocks k JOIN profiles p ON p.id = k.blocked_id LEFT JOIN social_profiles s ON s.user_id = p.id WHERE k.blocker_id = ?`, uid)])).map(x => x.results);
    return { friends: sn(r[0], 'online'), received: r[1], sent: r[2], blocked: r[3] };
  },

  // ---------- salas ----------
  async room_create(c, a) {
    const uid = guarda(c), d = dadosSala(a), sala = uuid();
    await limitar(c, 'criar_salas', 10, 86400);
    await c.db.batch([cmd(c.db, 'INSERT INTO study_rooms (id, name, kind, topic, description, max_members, busca, owner_id, invite_code, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', sala, ...d, uid, codigo(), agora()), entrarNaSala(c, sala, uid, 'owner')]);
    return sala;
  },
  async room_update(c, a) {
    guarda(c);
    const r = await linha(c.db, `UPDATE study_rooms SET name = ?, kind = ?, topic = ?, description = ?, max_members = ?, busca = ? WHERE id = ? AND kind <> 'direct' AND (owner_id = ? OR ${admin(c) ? 1 : 0}) RETURNING 1 AS ok`, ...dadosSala(a), id(a.p_room), c.uid);
    if (!r) negar('Só quem criou a sala pode mudar.');
  },
  async room_search(c, a) {
    const uid = guarda(c), q = paraBusca(a.p_q).trim().slice(0, 60);
    return sn(await linhas(c.db, `SELECT r.id, r.kind, r.name, r.topic, r.description, p.display_name AS owner_name, r.max_members, r.last_message_at,
        (SELECT count(*) FROM room_members m WHERE m.room_id = r.id) AS members,
        (SELECT count(*) FROM room_members m JOIN social_profiles s ON s.user_id = m.user_id WHERE m.room_id = r.id AND s.last_active_at > ?3) AS online,
        EXISTS (SELECT 1 FROM room_members m WHERE m.room_id = r.id AND m.user_id = ?1) AS is_member
      FROM study_rooms r LEFT JOIN profiles p ON p.id = r.owner_id
      WHERE r.archived = 0 AND (r.kind = 'public' OR (r.kind = 'friends' AND (r.owner_id = ?1 OR EXISTS (SELECT 1 FROM friendships f WHERE f.par = min(?1, r.owner_id) || ':' || max(?1, r.owner_id) AND f.status = 'accepted'))))
        AND (r.owner_id IS NULL OR ${SEM_BLOQUEIO('r.owner_id')}) AND (?2 = '' OR instr(r.busca, ?2) > 0)
      ORDER BY r.last_message_at IS NULL, r.last_message_at DESC, r.created_at DESC LIMIT 60`, uid, q, ONLINE()), 'is_member');
  },
  async room_join(c, a) {
    const uid = guarda(c), cod = String(a.p_code ?? '').trim().toUpperCase();
    if (cod) await limitar(c, 'codigo_sala', 30, 3600);
    const r = cod ? await linha(c.db, "SELECT * FROM study_rooms WHERE invite_code = ? AND kind <> 'direct'", cod) : await linha(c.db, 'SELECT * FROM study_rooms WHERE id = ?', id(a.p_room));
    if (!r || r.archived) throw new Erro('Sala não encontrada.', 'P0002');
    if (await linha(c.db, 'SELECT 1 FROM room_members WHERE room_id = ? AND user_id = ?', r.id, uid)) return r.id;
    if (r.kind === 'direct') throw new Erro('Sala não encontrada.', 'P0002');
    if (!cod && r.kind !== 'public' && !(r.kind === 'friends' && await amigos(c, uid, r.owner_id))) negar('Esta sala é fechada. Peça o código de convite para quem criou.');
    if (await bloqueio(c, uid, r.owner_id)) negar('Não é possível entrar nesta sala.');
    const ok = await linha(c.db, `INSERT INTO room_members (room_id, user_id, joined_at, last_read_id) SELECT ?1, ?2, ?3, ${ULTIMA} WHERE (SELECT count(*) FROM room_members WHERE room_id = ?1) < ?4 ON CONFLICT DO NOTHING RETURNING 1 AS ok`, r.id, uid, agora(), r.max_members);
    if (!ok) throw new Erro('A sala está cheia. Não há mais vagas.', '53400');
    return r.id;
  },
  /** Se quem criou sair, a sala passa para quem está há mais tempo; vazia, ela é encerrada. */
  async room_leave(c, a) {
    const sala = id(a.p_room), m = await membro(c, sala); if (!m) return;
    const cs = [cmd(c.db, 'DELETE FROM room_members WHERE room_id = ? AND user_id = ?', sala, c.uid)];
    if (m.kind !== 'direct' && m.owner_id === c.uid) cs.push(
      cmd(c.db, 'UPDATE study_rooms SET owner_id = (SELECT user_id FROM room_members WHERE room_id = ?1 ORDER BY joined_at LIMIT 1) WHERE id = ?1', sala),
      cmd(c.db, 'UPDATE study_rooms SET archived = 1 WHERE id = ? AND owner_id IS NULL', sala),
      cmd(c.db, "UPDATE room_members SET role = 'owner' WHERE room_id = ?1 AND user_id = (SELECT owner_id FROM study_rooms WHERE id = ?1)", sala));
    await c.db.batch(cs);
  },
  async room_remove_member(c, a) {
    guarda(c); const sala = id(a.p_room), u = id(a.p_user);
    if (u === c.uid || !(await linha(c.db, "SELECT 1 FROM study_rooms WHERE id = ? AND kind <> 'direct' AND (owner_id = ? OR ?)", sala, c.uid, admin(c) ? 1 : 0))) negar('Só quem criou a sala pode remover participantes.');
    // o código muda, para quem foi removido não voltar com o antigo
    await c.db.batch([cmd(c.db, 'DELETE FROM room_members WHERE room_id = ? AND user_id = ?', sala, u), cmd(c.db, 'UPDATE study_rooms SET invite_code = ? WHERE id = ?', codigo(), sala)]);
  },
  async room_close(c, a) {
    if (!(await linha(c.db, "UPDATE study_rooms SET archived = 1 WHERE id = ? AND kind <> 'direct' AND (owner_id = ? OR ?) RETURNING 1 AS ok", id(a.p_room), c.uid, admin(c) ? 1 : 0))) negar('Só quem criou a sala pode encerrar.');
  },
  async direct_open(c, a) {
    const uid = guarda(c), u = id(a.p_user), k = par(uid, u);
    if (!(await amigos(c, uid, u))) negar('Vocês precisam ser amigos para conversar.');
    const r = await linha(c.db, "INSERT INTO study_rooms (id, kind, name, max_members, direct_key, invite_code, created_at) VALUES (?, 'direct', 'Conversa', 2, ?, ?, ?) ON CONFLICT (direct_key) DO UPDATE SET archived = 0 RETURNING id", uuid(), k, codigo(), agora());
    await c.db.batch([entrarNaSala(c, r.id, uid), entrarNaSala(c, r.id, u)]);
    return r.id;
  },
  async my_rooms(c) {
    const uid = guarda(c); await garantir(c, uid);
    return sn(await linhas(c.db, `SELECT r.id, r.kind, CASE WHEN r.kind = 'direct' THEN coalesce(o.display_name, 'Conversa') ELSE r.name END AS name, r.topic, r.last_message_at, o.id AS other_id, r.owner_id IS ?1 AS is_owner,
        (SELECT count(*) FROM room_members m WHERE m.room_id = r.id) AS members,
        (SELECT count(*) FROM room_members m JOIN social_profiles s ON s.user_id = m.user_id WHERE m.room_id = r.id AND m.user_id <> ?1 AND s.last_active_at > ?2) AS online,
        (SELECT count(*) FROM (SELECT 1 FROM room_messages x WHERE x.room_id = r.id AND x.id > me.last_read_id AND x.user_id <> ?1 AND x.deleted = 0 LIMIT 100)) AS unread,
        (SELECT CASE WHEN x.deleted THEN 'Mensagem apagada' ELSE substr(x.body, 1, 120) END FROM room_messages x WHERE x.room_id = r.id ORDER BY x.id DESC LIMIT 1) AS last_body
      FROM room_members me JOIN study_rooms r ON r.id = me.room_id LEFT JOIN profiles o ON r.kind = 'direct' AND o.id = (SELECT m.user_id FROM room_members m WHERE m.room_id = r.id AND m.user_id <> ?1 LIMIT 1)
      WHERE me.user_id = ?1 AND r.archived = 0 ORDER BY coalesce(r.last_message_at, me.joined_at) DESC LIMIT 100`, uid, ONLINE()), 'is_owner');
  },
  async room_detail(c, a) {
    const uid = guarda(c), sala = id(a.p_room), r = await linha(c.db, 'SELECT * FROM study_rooms WHERE id = ?', sala);
    if (!r || !(admin(c) && r.kind !== 'direct') && !(await membro(c, sala))) negar('Você não participa desta sala.');
    if (r.archived) negar('Esta sala foi encerrada.');
    const members = sn(await linhas(c.db, `SELECT p.id, p.display_name, s.handle, m.role, coalesce(s.last_active_at > ?3, 0) AS online, EXISTS (SELECT 1 FROM friendships f WHERE f.par = min(?2, p.id) || ':' || max(?2, p.id) AND f.status = 'accepted') AS friend
      FROM room_members m JOIN profiles p ON p.id = m.user_id LEFT JOIN social_profiles s ON s.user_id = p.id WHERE m.room_id = ?1 ORDER BY m.role DESC, s.busca`, sala, uid, ONLINE()), 'online', 'friend');
    return { id: r.id, kind: r.kind, name: r.name, topic: r.topic, description: r.description, max_members: r.max_members, is_owner: r.owner_id === uid, owner_id: r.owner_id, invite_code: r.kind === 'direct' ? null : r.invite_code, video: !!(await video(c)), members };
  },

  // ---------- mensagens ----------
  async room_messages(c, a) {
    guarda(c); const sala = id(a.p_room); if (!admin(c)) await participa(c, sala);
    else if (!(await membro(c, sala)) && (await linha(c.db, 'SELECT kind FROM study_rooms WHERE id = ?', sala))?.kind === 'direct') negar('Você não participa desta sala.');
    return sn(await linhas(c.db, 'SELECT id, user_id, body, deleted, created_at FROM room_messages WHERE room_id = ?1 AND id < ?2 ORDER BY id DESC LIMIT 80', sala, num(a.p_before, 1, Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER)), 'deleted').reverse();
  },
  async room_send(c, a) {
    const uid = guarda(c), sala = id(a.p_room), corpo = limpo(a.p_body, 2000), m = await participa(c, sala);
    if (!corpo) throw new Erro('Escreva uma mensagem.', '22023');
    if (m.archived) negar('Esta sala foi encerrada.');
    if (m.kind === 'direct') { const o = await linha(c.db, 'SELECT user_id FROM room_members WHERE room_id = ? AND user_id <> ?', sala, uid); if (!o || await bloqueio(c, uid, o.user_id) || !(await amigos(c, uid, o.user_id))) negar('Não é possível enviar mensagens para esta pessoa.'); }
    await limitar(c, 'mensagens_min', 20, 60); await limitar(c, 'mensagens', 400, 3600);
    const t = agora(), r = await c.db.batch([
      cmd(c.db, 'INSERT INTO room_messages (room_id, user_id, body, created_at) VALUES (?, ?, ?, ?) RETURNING id, user_id, body, deleted, created_at', sala, uid, corpo, t),
      cmd(c.db, 'UPDATE study_rooms SET last_message_at = ? WHERE id = ?', t, sala)]);
    return sn(r[0].results, 'deleted')[0];
  },
  /** O que mudou na sala desde a última mensagem recebida, e quem está nela agora. */
  async room_sync(c, a) {
    guarda(c); const sala = id(a.p_room), m = await participa(c, sala), desde = num(a.p_after, 0, Number.MAX_SAFE_INTEGER, 0), chamada = a.p_call ? 1 : 0;
    if (m.archived) negar('Esta sala foi encerrada.');
    if (a.p_leave) return void await cmd(c.db, 'UPDATE room_members SET seen_at = NULL, in_call = 0 WHERE room_id = ? AND user_id = ?', sala, c.uid).run();
    const r = (await c.db.batch([
      cmd(c.db, 'SELECT id, user_id, body, deleted, created_at FROM room_messages WHERE room_id = ? AND id > ? ORDER BY id LIMIT 200', sala, desde),
      cmd(c.db, 'SELECT id FROM room_messages WHERE room_id = ? AND deleted = 1 ORDER BY id DESC LIMIT 50', sala),
      cmd(c.db, 'SELECT p.id, p.display_name AS nome, m.in_call AS chamada FROM room_members m JOIN profiles p ON p.id = m.user_id WHERE m.room_id = ? AND m.seen_at > ?', sala, AQUI())])).map(x => x.results);
    // grava só quando muda algo ou a cada 40 segundos (cada gravação conta no limite do dia)
    const ultima = Math.max(desde, r[0].at(-1)?.id || 0);
    if (ultima > m.last_read_id || chamada !== m.in_call || !m.seen_at || m.seen_at < daqui(-4e4))
      await cmd(c.db, 'UPDATE room_members SET seen_at = ?, in_call = ?, last_read_id = max(last_read_id, ?) WHERE room_id = ? AND user_id = ?', agora(), chamada, ultima, sala, c.uid).run();
    return { messages: sn(r[0], 'deleted'), deleted: r[1].map(x => x.id), here: sn(r[2], 'chamada') };
  },
  async message_delete(c, a) {
    if (!(await linha(c.db, `UPDATE room_messages SET deleted = 1, body = '[apagada]' WHERE id = ?1 AND (user_id = ?2 OR ?3 OR room_id IN (SELECT id FROM study_rooms WHERE owner_id = ?2)) RETURNING 1 AS ok`, num(a.p_id, 0, Number.MAX_SAFE_INTEGER, 0), c.uid, admin(c) ? 1 : 0))) negar('Você não pode apagar esta mensagem.');
  },

  // ---------- denúncias ----------
  async social_report(c, a) {
    const motivo = limpo(a.p_reason, 500); let m = null, alvo = a.p_target ? id(a.p_target) : null;
    if (!motivo || motivo.length < 3) throw new Erro('Conte o que aconteceu.', '22023');
    await limitar(c, 'denuncias', 20, 86400);
    if (a.p_message != null) {
      m = await linha(c.db, 'SELECT x.* FROM room_messages x JOIN room_members r ON r.room_id = x.room_id AND r.user_id = ? WHERE x.id = ?', c.uid, num(a.p_message, 0, Number.MAX_SAFE_INTEGER, 0));
      if (!m) throw new Erro('Mensagem não encontrada.', 'P0002'); alvo = m.user_id;
    }
    await cmd(c.db, 'INSERT INTO social_reports (id, reporter_id, target_id, room_id, message_txt, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', uuid(), c.uid, alvo, m?.room_id ?? null, m?.body ?? null, motivo, agora()).run();
  },
  admin_social_reports(c) {
    soAdmin(c);
    return linhas(c.db, `SELECT x.id, x.reason, x.message_txt AS message, x.created_at, x.status, r.name AS room, a.display_name AS reporter, x.target_id, b.display_name AS target FROM social_reports x
      LEFT JOIN study_rooms r ON r.id = x.room_id LEFT JOIN profiles a ON a.id = x.reporter_id LEFT JOIN profiles b ON b.id = x.target_id ORDER BY x.status, x.created_at DESC LIMIT 200`);
  },
  async admin_resolve_report(c, a) { soAdmin(c); await cmd(c.db, "UPDATE social_reports SET status = 'resolved', resolved_by = ?, resolved_at = ? WHERE id = ?", c.uid, agora(), id(a.p_id)).run(); },

  // ---------- videochamada ----------
  /** Chave de entrada da chamada, só para quem participa da sala. */
  async room_video_token(c, a) {
    guarda(c); const sala = id(a.p_room), m = await participa(c, sala), v = await video(c);
    if (m.archived) negar('Esta sala foi encerrada.');
    if (!v) throw new Erro('A videochamada ainda não foi ativada pela administração.', 'P0001', 503);
    if (m.kind === 'direct') { const o = await linha(c.db, 'SELECT user_id FROM room_members WHERE room_id = ? AND user_id <> ?', sala, c.uid); if (!o || !(await amigos(c, c.uid, o.user_id))) negar('Vocês precisam ser amigos para conversar.'); }
    return { url: v.url, token: await passe(v, { sub: c.uid, name: c.perfil.display_name }, { room: `sala-${sala}`, roomJoin: true, canPublish: true, canSubscribe: true, canPublishData: true }, 600) };
  },
  async admin_video_status(c) { c.exigir('settings.manage'); const v = await video(c); return { ativo: !!v, url: v?.url ?? null }; },
  /** Liga (ou desliga, com tudo vazio) a videochamada. As chaves são conferidas no LiveKit e nunca voltam para o aparelho. */
  async admin_set_video(c, a) {
    c.exigir('settings.manage');
    const v = { url: String(a.p_url ?? '').trim().replace(/\/+$/, ''), chave: String(a.p_key ?? '').trim(), segredo: String(a.p_secret ?? '').trim() };
    if (!v.url && !v.chave && !v.segredo) { await cmd(c.db, 'DELETE FROM guardados WHERE chave = ?', VIDEO).run(); return { ativo: false }; }
    if (!/^wss:\/\/[a-z0-9-]+\.livekit\.cloud$/.test(v.url)) throw new Erro('O endereço precisa ser como wss://seu-projeto.livekit.cloud, copiado do LiveKit.', '22023');
    if (!/^[A-Za-z0-9]{8,64}$/.test(v.chave) || !/^[A-Za-z0-9]{32,128}$/.test(v.segredo)) throw new Erro('Confira a API Key e a API Secret: elas não parecem completas. São só letras e números.', '22023');
    const r = await fetch(v.url.replace('wss:', 'https:') + '/twirp/livekit.RoomService/ListRooms', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + await passe(v, {}, { roomList: true }, 60) }, body: '{}', signal: AbortSignal.timeout(15000) }).catch(() => null);
    if (!r?.ok) throw new Erro('O LiveKit não aceitou estes dados. Copie de novo o endereço, a API Key e a API Secret do mesmo projeto.', '22023');
    await cmd(c.db, 'INSERT INTO guardados VALUES (?1, ?2, ?3) ON CONFLICT (chave) DO UPDATE SET valor = excluded.valor, em = excluded.em', VIDEO, JSON.stringify(v), agora()).run();
    return { ativo: true };
  }
};

/** Código de convite: 8 letras e números, sem os que se confundem (0/O, 1/I). */
function codigo() { const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return [...crypto.getRandomValues(new Uint8Array(8))].map(b => L[b % 32]).join(''); }

/** Para "baixar meus dados": perfil social, amigos e mensagens da pessoa. */
export async function dadosComunidade(c) {
  const r = (await c.db.batch([cmd(c.db, 'SELECT handle, searchable, bio, created_at FROM social_profiles WHERE user_id = ?', c.uid),
    cmd(c.db, 'SELECT requester_id, addressee_id, status, created_at FROM friendships WHERE requester_id = ?1 OR addressee_id = ?1', c.uid), cmd(c.db, 'SELECT room_id, body, created_at FROM room_messages WHERE user_id = ? ORDER BY id', c.uid)])).map(x => x.results);
  return { perfil: r[0][0] || null, amizades: r[1], mensagens: r[2] };
}
