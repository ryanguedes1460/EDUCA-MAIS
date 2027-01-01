// Comunidade: amigos, salas, mensagens, denúncias, videochamada e a mudança para o banco que já existe.
import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { newUser, newAdmin, sql } from './ambiente.mjs';

let ryan, ana, bruno, carla;
const ok = r => { assert.ifError(r.error); return r.data; };
before(async () => {
  ryan = await newAdmin('Ryan');
  ana = await newUser('Ana Comunidade', { idade: 'maior' });
  bruno = await newUser('Bruno Comunidade', { idade: 'maior' });
  carla = await newUser('Carla Comunidade', { idade: 'maior' });
  for (const u of [ana, bruno, carla]) ok(await u.client.rpc('social_me'));
});

describe('amigos', () => {
  test('busca pelo nome, pedido, aceite e lista de amigos', async () => {
    const achados = ok(await ana.client.rpc('social_search', { p_q: 'Bruno Comu' }));
    const b = achados.find(p => p.id === bruno.id);
    assert.ok(b, 'Bruno aparece na busca');
    assert.equal(b.relation, 'none');
    assert.ok(!('email' in b), 'a busca nunca mostra e-mail');
    assert.equal(ok(await ana.client.rpc('friend_request', { p_user: bruno.id })), 'sent');
    const pedidos = ok(await bruno.client.rpc('social_friends'));
    assert.ok(pedidos.received.some(p => p.id === ana.id));
    assert.equal(ok(await bruno.client.rpc('friend_respond', { p_user: ana.id, p_accept: true })), 'friend');
    const lista = ok(await ana.client.rpc('social_friends'));
    assert.ok(lista.friends.some(p => p.id === bruno.id));
  });

  test('quem não participa não vê amizades dos outros', async () => {
    for (const t of ['friendships', 'room_messages', 'social_reports', 'study_rooms', 'guardados']) assert.ok((await carla.client.from(t).select('*')).error, t + ' não é aberta');
    assert.equal(ok(await carla.client.rpc('social_friends')).friends.length, 0);
  });

  test('quem se esconde da busca não aparece para estranhos', async () => {
    const me = ok(await carla.client.rpc('social_me'));
    ok(await carla.client.rpc('social_update', { p_handle: me.handle, p_searchable: false, p_bio: '' }));
    const achados = ok(await ana.client.rpc('social_search', { p_q: 'Carla Comu' }));
    assert.ok(!achados.some(p => p.id === carla.id));
    ok(await carla.client.rpc('social_update', { p_handle: me.handle, p_searchable: true, p_bio: '' }));
  });
});

describe('salas e mensagens', () => {
  let direta, publica, fechada;
  test('conversa direta só entre amigos; estranho não lê nem escreve', async () => {
    direta = ok(await ana.client.rpc('direct_open', { p_user: bruno.id }));
    ok(await ana.client.rpc('room_send', { p_room: direta, p_body: 'oi Bruno' }));
    const r = await carla.client.rpc('room_send', { p_room: direta, p_body: 'intrusa' });
    assert.ok(r.error, 'Carla não escreve na conversa dos outros');
    for (const fn of ['room_messages', 'room_sync', 'room_detail', 'room_video_token']) assert.ok((await carla.client.rpc(fn, { p_room: direta })).error, fn);
    assert.ok((await ryan.client.rpc('room_messages', { p_room: direta })).error, 'nem a administração lê conversa direta');
    const salas = ok(await bruno.client.rpc('my_rooms'));
    const d = salas.find(s => s.id === direta);
    assert.equal(d.unread, 1);
    assert.equal(d.name, 'Ana Comunidade');
    const e = await carla.client.rpc('direct_open', { p_user: ana.id });
    assert.ok(e.error, 'sem amizade não há conversa direta');
  });

  test('sala pública: aparece na busca, qualquer um entra e conversa', async () => {
    publica = ok(await carla.client.rpc('room_create', { p_name: 'Matemática ENEM', p_kind: 'public', p_topic: 'Matemática', p_description: 'treino', p_max: 3 }));
    const achadas = ok(await ana.client.rpc('room_search', { p_q: 'matem' }));
    assert.ok(achadas.some(s => s.id === publica && !s.is_member));
    ok(await ana.client.rpc('room_join', { p_room: publica, p_code: null }));
    ok(await ana.client.rpc('room_send', { p_room: publica, p_body: 'bora estudar' }));
    const det = ok(await carla.client.rpc('room_detail', { p_room: publica }));
    assert.equal(det.members.length, 2);
    assert.ok(det.invite_code);
  });

  test('sala fechada: só entra com o código; sala cheia recusa', async () => {
    fechada = ok(await carla.client.rpc('room_create', { p_name: 'Grupo fechado', p_kind: 'private', p_topic: null, p_description: null, p_max: 2 }));
    assert.ok((await ana.client.rpc('room_join', { p_room: fechada, p_code: null })).error);
    assert.ok(!ok(await ana.client.rpc('room_search', { p_q: 'Grupo fechado' })).some(s => s.id === fechada), 'sala fechada não aparece na busca');
    const codigo = sql(`select invite_code from study_rooms where id = '${fechada}'`);
    ok(await ana.client.rpc('room_join', { p_room: null, p_code: codigo.toLowerCase() }));
    assert.ok((await bruno.client.rpc('room_join', { p_room: null, p_code: codigo })).error, 'sala com 2 vagas já está cheia');
  });

  test('apagar: autor e dono da sala podem; outros não', async () => {
    const m = ok(await ana.client.rpc('room_send', { p_room: publica, p_body: 'vou apagar' }));
    ok(await bruno.client.rpc('room_join', { p_room: publica, p_code: null }));
    assert.ok((await bruno.client.rpc('message_delete', { p_id: m.id })).error);
    ok(await carla.client.rpc('message_delete', { p_id: m.id }));
    const data = ok(await ana.client.rpc('room_messages', { p_room: publica })).find(x => x.id === m.id);
    assert.equal(data.deleted, true); assert.equal(data.body, '[apagada]');
  });

  test('acompanhar a sala: só o que é novo, o que foi apagado, quem está aqui e o que já foi lido', async () => {
    const m = ok(await ana.client.rpc('room_send', { p_room: publica, p_body: 'nova' }));
    assert.equal(ok(await carla.client.rpc('my_rooms')).find(s => s.id === publica).unread, 2);
    const r = ok(await carla.client.rpc('room_sync', { p_room: publica, p_after: m.id - 1, p_call: true }));
    assert.deepEqual(r.messages.map(x => x.body), ['nova']); assert.ok(r.deleted.length);
    assert.equal(ok(await carla.client.rpc('my_rooms')).find(s => s.id === publica).unread, 0);
    const dAna = ok(await ana.client.rpc('room_sync', { p_room: publica, p_after: m.id }));
    assert.deepEqual(dAna.here.map(p => [p.nome, p.chamada]), [['Carla Comunidade', true]]); assert.equal(dAna.messages.length, 0);
    ok(await carla.client.rpc('room_sync', { p_room: publica, p_leave: true }));
    assert.ok(!ok(await ana.client.rpc('room_sync', { p_room: publica, p_after: m.id })).here.some(p => p.id === carla.id));
  });

  test('dono sai: a sala passa para outra pessoa', async () => {
    ok(await carla.client.rpc('room_leave', { p_room: publica }));
    const dono = sql(`select owner_id from study_rooms where id = '${publica}'`);
    assert.equal(dono, ana.id);
  });
});

describe('segurança da comunidade', () => {
  test('bloqueio desfaz a amizade e impede pedido e mensagem direta', async () => {
    const direta = ok(await ana.client.rpc('direct_open', { p_user: bruno.id }));
    ok(await bruno.client.rpc('user_block', { p_user: ana.id, p_block: true }));
    assert.ok((await ana.client.rpc('room_send', { p_room: direta, p_body: 'ainda aí?' })).error);
    assert.ok((await ana.client.rpc('friend_request', { p_user: bruno.id })).error);
    const achados = ok(await ana.client.rpc('social_search', { p_q: 'Bruno Comu' }));
    assert.ok(!achados.some(p => p.id === bruno.id), 'quem bloqueou some da busca');
    ok(await bruno.client.rpc('user_block', { p_user: ana.id, p_block: false }));
  });

  test('denúncia: só a administração vê e resolve', async () => {
    const sala = ok(await ana.client.rpc('room_create', { p_name: 'Sala da denúncia', p_kind: 'public', p_topic: null, p_description: null, p_max: 10 }));
    ok(await carla.client.rpc('room_join', { p_room: sala, p_code: null }));
    const m = ok(await carla.client.rpc('room_send', { p_room: sala, p_body: 'mensagem ruim' }));
    ok(await ana.client.rpc('social_report', { p_target: null, p_message: m.id, p_reason: 'ofensa' }));
    assert.ok((await ana.client.rpc('admin_social_reports')).error, 'aluno não vê denúncias');
    const lista = ok(await ryan.client.rpc('admin_social_reports'));
    const d = lista.find(x => x.message === 'mensagem ruim');
    assert.ok(d);
    ok(await ryan.client.rpc('admin_resolve_report', { p_id: d.id }));
  });

  test('a administração pode desligar a Comunidade de um aluno', async () => {
    ok(await ryan.client.rpc('admin_set_features', { p_user: carla.id, p_blocked: ['comunidade'], p_note: null }));
    assert.ok((await carla.client.rpc('my_rooms')).error);
    assert.ok((await carla.client.rpc('social_search', { p_q: 'Ana' })).error);
    ok(await ryan.client.rpc('admin_set_features', { p_user: carla.id, p_blocked: [], p_note: null }));
  });

  test('sem conta não há acesso', async () => {
    const { anonClient } = await import('./ambiente.mjs');
    const r = await anonClient().rpc('social_search', { p_q: 'Ana' });
    assert.ok(r.error);
  });
});

describe('idade, videochamada e banco que já existe', () => {
  test('quem não informou ter 18 anos começa com a Comunidade desligada', async () => {
    const u = await newUser('Sem Idade');
    assert.match((await u.client.rpc('social_me')).error.message, /não está liberada/);
    assert.ok((await ana.client.rpc('friend_request', { p_user: u.id })).error, 'e não recebe pedidos');
  });

  test('a videochamada só liga com chaves aceitas pelo LiveKit, e só quem está na sala recebe a entrada', async () => {
    const original = globalThis.fetch, url = 'wss://educa-teste.livekit.cloud', segredo = 's'.repeat(43); let aceitar = false, pedido;
    globalThis.fetch = (u, o) => String(u).includes('livekit.cloud') ? (pedido = { u: String(u), o }, Promise.resolve(new Response('{}', { status: aceitar ? 200 : 401 }))) : original(u, o);
    try {
      const sala = ok(await ana.client.rpc('room_create', { p_name: 'Chamada', p_kind: 'public' })), entrada = u => u.client.rpc('room_video_token', { p_room: sala }), ligar = (u, d = {}) => u.client.rpc('admin_set_video', { p_url: url, p_key: 'APIteste12345', p_secret: segredo, ...d });
      assert.match((await entrada(ana)).error.message, /não foi ativada/);
      assert.ok((await ligar(ana)).error); assert.ok((await ligar(ryan, { p_url: 'wss://evil.example' })).error);
      assert.match((await ligar(ryan)).error.message, /não aceitou/);
      aceitar = true; ok(await ligar(ryan));
      assert.equal(pedido.u, 'https://educa-teste.livekit.cloud/twirp/livekit.RoomService/ListRooms');
      assert.ok(!JSON.stringify(ok(await ryan.client.rpc('admin_video_status'))).includes(segredo));
      assert.equal(ok(await ana.client.rpc('room_detail', { p_room: sala })).video, true);
      const t = ok(await entrada(ana)), d = JSON.parse(Buffer.from(t.token.split('.')[1], 'base64url'));
      assert.equal(t.url, url); assert.equal(d.sub, ana.id); assert.equal(d.iss, 'APIteste12345'); assert.equal(d.video.room, 'sala-' + sala);
      const { createHmac } = await import('node:crypto'), [a, b, ass] = t.token.split('.');
      assert.equal(createHmac('sha256', segredo).update(`${a}.${b}`).digest('base64url'), ass);
      assert.ok((await entrada(carla)).error);
      ok(await ryan.client.rpc('admin_set_video', {})); assert.ok((await entrada(ana)).error);
    } finally { globalThis.fetch = original; }
  });

  test('apagar a conta leva as mensagens, e os dados baixados trazem a Comunidade', async () => {
    const u = await newUser('Vai Embora', { idade: 'maior' }), sala = ok(await u.client.rpc('room_create', { p_name: 'Minha sala', p_kind: 'public' }));
    ok(await u.client.rpc('room_send', { p_room: sala, p_body: 'tchau' }));
    assert.equal(ok(await u.client.rpc('export_my_data')).comunidade.mensagens[0].body, 'tchau');
    ok(await u.client.rpc('delete_my_account'));
    assert.equal(sql(`select count(*) from room_messages where room_id = '${sala}'`), '0');
  });

  test('o arquivo de mudança deixa o banco antigo igual ao novo', () => {
    const ler = p => readFileSync(new URL('../../servidor/' + p, import.meta.url), 'utf8'), esquema = ler('esquema.sql'), corte = esquema.indexOf('-- Comunidade: nome de usuário');
    const tabelas = d => d.prepare("SELECT name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite%' ORDER BY name").all().map(x => ({ ...x }));
    const novo = new DatabaseSync(':memory:'), velho = new DatabaseSync(':memory:'), t = '2026-12-01T00:00:00.000000Z';
    novo.exec(esquema); novo.exec(ler('semente.sql')); velho.exec(esquema.slice(0, corte)); velho.exec(ler('semente.sql')); velho.exec("DELETE FROM app_settings WHERE key LIKE 'contato.%'");
    for (const [i, c] of [['a', '["foco"]'], ['b', null]]) {
      velho.prepare('INSERT INTO usuarios (id, email, senha, criado_em) VALUES (?, ?, ?, ?)').run(i, i, 'x', t); velho.prepare('INSERT INTO profiles (id, display_name, created_at, updated_at) VALUES (?, ?, ?, ?)').run(i, i, t, t);
      if (c) velho.prepare('INSERT INTO student_controls (user_id, blocked_features, updated_at) VALUES (?, ?, ?)').run(i, c, t);
    }
    velho.exec(ler('mudancas/20270101_comunidade_e_contato.sql'));
    velho.exec(ler('mudancas/20270101_meu_vestibular_pedidos.sql'));
    assert.deepEqual(tabelas(velho), tabelas(novo));
    assert.deepEqual(velho.prepare('SELECT blocked_features AS b FROM student_controls ORDER BY user_id').all().map(x => x.b), ['["foco","comunidade"]', '["comunidade"]']);
    assert.equal(velho.prepare("SELECT count(*) AS n FROM app_settings WHERE key LIKE 'contato.%'").get().n, 5);
  });
});
