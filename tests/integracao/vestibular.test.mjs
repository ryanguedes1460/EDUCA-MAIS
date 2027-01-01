// Meu Vestibular: pedidos de faculdades, resposta da administração e área particular.
import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import { newUser, newAdmin, sql, servidor } from './ambiente.mjs';
import { agora } from '../../servidor/comum.js';
const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
const db = servidor.DB.direto;
const assinar = id => db.prepare("UPDATE profiles SET role = 'teacher' WHERE id = ?").run(id);   // professor tem todos os recursos

describe('Meu Vestibular', () => {
  let adm, adm2, aluno, outro, semPlano;
  before(async () => {
    [adm, adm2, aluno, outro, semPlano] = [await newAdmin(), await newAdmin('Outra'), await newUser('Assina'), await newUser('Assina também'), await newUser('Grátis')];
    assinar(aluno.id); assinar(outro.id);
    for (const [u, t] of [[adm, 'dono'], [aluno, 'aluno']]) db.prepare("INSERT INTO private_area VALUES (?, 'geral', ?, ?)").run(u.id, JSON.stringify({ t }), agora());
  });
  const pedir = (u, faculdade, mais = {}) => u.client.from('faculty_requests').insert({ faculdade, ...mais }).select('*');

  test('quem assina pede; o prazo de um dia é do servidor', async () => {
    const [p] = ok(await pedir(aluno, 'ies:322', { due_at: '2030-01-01T00:00:00Z' })), h = (Date.parse(p.due_at) - Date.now()) / 36e5;
    assert.ok(h > 23.9 && h < 24.1, String(h));
    assert.ok((await pedir(aluno, 'USP')).error); assert.ok((await pedir(semPlano, 'ies:322')).error);
    assert.ok((await pedir(aluno, 'ies:5', { user_id: outro.id })).error);
  });
  test('cada pessoa vê só os seus pedidos; a administração vê todos', async () => {
    ok(await pedir(outro, 'ies:322'));
    assert.equal(ok(await aluno.client.from('faculty_requests').select('*')).length, 1);
    assert.equal(ok(await adm.client.from('faculty_requests').select('*')).length, 2);
    await aluno.client.from('faculty_requests').update({ due_at: '2030-01-01T00:00:00Z' }).eq('faculdade', 'ies:322');
    assert.equal(sql("SELECT count(*) FROM faculty_requests WHERE due_at > '2030'"), '0');
    await aluno.client.from('faculty_requests').delete().eq('faculdade', 'ies:322');
    assert.equal(sql('SELECT count(*) FROM faculty_requests'), '1');
  });
  test('só a administração responde, e quem assina lê', async () => {
    const kit = { faculdade: 'ies:322', situacao: 'pronta', estilos: ['Estilo Unesp'], recado: null };
    assert.ok((await aluno.client.from('faculty_kits').insert(kit)).error);
    ok(await adm.client.from('faculty_kits').upsert(kit, { onConflict: 'faculdade' })); ok(await adm.client.from('faculty_kits').upsert({ ...kit, recado: 'Oi' }, { onConflict: 'faculdade' }));
    assert.deepEqual(ok(await aluno.client.from('faculty_kits').select('estilos, recado')), [{ estilos: ['Estilo Unesp'], recado: 'Oi' }]);
    assert.equal((await semPlano.client.from('faculty_kits').select('*')).data?.length || 0, 0);
    assert.ok((await adm.client.from('faculty_kits').insert({ ...kit, faculdade: 'ies:9', estilos: [] })).error);
  });
  test('área particular: só a dona lê, nem outra administração', async () => {
    assert.deepEqual(ok(await adm.client.from('private_area').select('part, body')), [{ part: 'geral', body: { t: 'dono' } }]);
    for (const u of [adm2, outro, semPlano]) assert.equal((await u.client.from('private_area').select('*')).data?.length || 0, 0);
  });
  test('pela internet só muda o andamento, e só quem já tem a área', async () => {
    const gravar = (u, part, body, owner_id = u.id) => u.client.from('private_area').upsert({ owner_id, part, body }, { onConflict: 'owner_id,part' });
    ok(await gravar(adm, 'estado', { p: {} })); ok(await gravar(adm, 'estado', { p: { a: 1 } }));
    assert.equal(sql(`SELECT body FROM private_area WHERE owner_id = '${adm.id}' AND part = 'estado'`), '{"p":{"a":1}}');
    await gravar(adm, 'geral', { t: 'x' }); await gravar(adm2, 'estado', {}); await gravar(adm2, 'estado', { x: 1 }, adm.id); await gravar(adm2, 'geral', {});
    await adm.client.from('private_area').delete().eq('part', 'geral');
    assert.equal(sql(`SELECT body FROM private_area WHERE owner_id = '${adm.id}' ORDER BY part`), '{"p":{"a":1}}\n{"t":"dono"}');
    assert.equal(sql(`SELECT count(*) FROM private_area WHERE owner_id = '${adm2.id}'`), '0');
  });
});
