// Versão 3.2: Comunidade (amigos, salas de estudo e chat). Conferido no banco real (local).
import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import { newUser, newAdmin, sql } from './ambiente.mjs';

let ryan, ana, bruno, carla;
const ok = r => { assert.ifError(r.error); return r.data; };
before(async () => {
  ryan = await newAdmin('Ryan');
  ana = await newUser('Ana Comunidade');
  bruno = await newUser('Bruno Comunidade');
  carla = await newUser('Carla Comunidade');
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
    const { data } = await carla.client.from('friendships').select('*');
    assert.equal(data.length, 0);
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
    ok(await ana.client.from('room_messages').insert({ room_id: direta, user_id: ana.id, body: 'oi Bruno' }));
    const r = await carla.client.from('room_messages').insert({ room_id: direta, user_id: carla.id, body: 'intrusa' });
    assert.ok(r.error, 'Carla não escreve na conversa dos outros');
    const { data } = await carla.client.from('room_messages').select('*').eq('room_id', direta);
    assert.equal(data.length, 0, 'Carla não lê a conversa dos outros');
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
    ok(await ana.client.from('room_messages').insert({ room_id: publica, user_id: ana.id, body: 'bora estudar' }));
    const det = ok(await carla.client.rpc('room_detail', { p_room: publica }));
    assert.equal(det.members.length, 2);
    assert.ok(det.invite_code);
  });

  test('sala fechada: só entra com o código; sala cheia recusa', async () => {
    fechada = ok(await carla.client.rpc('room_create', { p_name: 'Grupo fechado', p_kind: 'private', p_topic: null, p_description: null, p_max: 2 }));
    assert.ok((await ana.client.rpc('room_join', { p_room: fechada, p_code: null })).error);
    assert.ok(!ok(await ana.client.rpc('room_search', { p_q: 'Grupo fechado' })).some(s => s.id === fechada), 'sala fechada não aparece na busca');
    const codigo = sql(`select invite_code from public.study_rooms where id = '${fechada}'`);
    ok(await ana.client.rpc('room_join', { p_room: null, p_code: codigo.toLowerCase() }));
    assert.ok((await bruno.client.rpc('room_join', { p_room: null, p_code: codigo })).error, 'sala com 2 vagas já está cheia');
  });

  test('apagar: autor e dono da sala podem; outros não', async () => {
    const m = ok(await ana.client.from('room_messages').insert({ room_id: publica, user_id: ana.id, body: 'vou apagar' }).select().single());
    ok(await bruno.client.rpc('room_join', { p_room: publica, p_code: null }));
    assert.ok((await bruno.client.rpc('message_delete', { p_id: m.id })).error);
    ok(await carla.client.rpc('message_delete', { p_id: m.id }));
    const { data } = await ana.client.from('room_messages').select('deleted, body').eq('id', m.id).single();
    assert.equal(data.deleted, true);
    assert.ok((await ana.client.from('room_messages').update({ body: 'editada' }).eq('id', m.id)).error, 'ninguém edita mensagens direto na tabela');
  });

  test('dono sai: a sala passa para outra pessoa', async () => {
    ok(await carla.client.rpc('room_leave', { p_room: publica }));
    const dono = sql(`select owner_id from public.study_rooms where id = '${publica}'`);
    assert.equal(dono, ana.id);
  });
});

describe('segurança da comunidade', () => {
  test('bloqueio desfaz a amizade e impede pedido e mensagem direta', async () => {
    const direta = ok(await ana.client.rpc('direct_open', { p_user: bruno.id }));
    ok(await bruno.client.rpc('user_block', { p_user: ana.id, p_block: true }));
    assert.ok((await ana.client.from('room_messages').insert({ room_id: direta, user_id: ana.id, body: 'ainda aí?' })).error);
    assert.ok((await ana.client.rpc('friend_request', { p_user: bruno.id })).error);
    const achados = ok(await ana.client.rpc('social_search', { p_q: 'Bruno Comu' }));
    assert.ok(!achados.some(p => p.id === bruno.id), 'quem bloqueou some da busca');
    ok(await bruno.client.rpc('user_block', { p_user: ana.id, p_block: false }));
  });

  test('denúncia: só a administração vê e resolve', async () => {
    const sala = ok(await ana.client.rpc('room_create', { p_name: 'Sala da denúncia', p_kind: 'public', p_topic: null, p_description: null, p_max: 10 }));
    ok(await carla.client.rpc('room_join', { p_room: sala, p_code: null }));
    const m = ok(await carla.client.from('room_messages').insert({ room_id: sala, user_id: carla.id, body: 'mensagem ruim' }).select().single());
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
