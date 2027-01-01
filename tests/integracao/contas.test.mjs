// Contas, sincronização e arquivos no servidor novo: o que antes era feito pronto pelo Supabase.
import { AVISO } from '../../servidor/contas.js';
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import { newUser, newAdmin, anonClient, servidor, sql, uuid, Q1, URL_TESTE } from './ambiente.mjs';
import { derivarSenha, senhaProvisoria } from '../../js/core/senha.js';

const auth = (caminho, corpo, cab = {}) => fetch(`${URL_TESTE}/auth/v1/${caminho}`, { method: 'POST', headers: { 'content-type': 'application/json', ...cab }, body: JSON.stringify(corpo) });
const entrarCom = async (email, senha) => auth('token?grant_type=password', { email, password: await derivarSenha(email, senha) });
const renovar = t => auth('token?grant_type=refresh_token', { refresh_token: t });

describe('contas', () => {
  test('a senha não chega nem fica guardada no servidor; o código guardado não serve para entrar', async () => {
    const u = await newUser('Segura');
    const guardada = sql(`select senha from usuarios where id = '${u.id}'`);
    const codigo = await derivarSenha(u.email, u.password);
    assert.ok(!guardada.includes(u.password) && !guardada.includes(codigo));
    for (const password of [guardada, u.password, '', null, 'v1.' + 'A'.repeat(43) + '=']) assert.equal((await auth('token?grant_type=password', { email: u.email, password })).status, 400);
    assert.equal((await entrarCom(u.email.toUpperCase(), u.password)).status, 200, 'maiúsculas no e-mail não atrapalham');
  });
  test('cadastro recusa senha digitada sem o cálculo, e-mail inválido e repetido, e não deixa escolher o cargo', async () => {
    const e = `novo-${uuid().slice(0, 8)}@teste.educamais.dev`, password = await derivarSenha(e, 'umaSenha12');
    assert.equal((await auth('signup', { email: e, password: 'umaSenha12' })).status, 422);
    assert.equal((await auth('signup', { email: 'sem-arroba', password })).status, 422);
    assert.equal((await auth('signup', { email: e, password, data: { display_name: '<b>Nome', role: 'admin', account_type: 'professor', idade: 'maior', aviso: AVISO } })).status, 200);
    assert.equal(sql(`select role, display_name from profiles where id = (select id from usuarios where email = '${e}')`), 'student|bNome');
    assert.equal((await auth('signup', { email: e, password })).status, 422);
  });
  test('cadastro exige idade e aviso de privacidade; menor de 18 informa o responsável e começa sem a Comunidade', async () => {
    const e = `menor-${uuid().slice(0, 8)}@teste.educamais.dev`, password = await derivarSenha(e, 'umaSenha12');
    const tentar = data => auth('signup', { email: e, password, data: { display_name: 'Léo', ...data } });
    assert.equal((await tentar({})).status, 422);
    assert.equal((await tentar({ idade: 'maior', aviso: '2020-01-01' })).status, 422, 'aviso antigo');
    assert.equal((await tentar({ idade: 'menor', aviso: AVISO })).status, 422);
    assert.equal((await tentar({ idade: 'menor', aviso: AVISO, responsavel: 'Maria Souza', responsavel_contato: '123' })).status, 422);
    assert.equal((await tentar({ idade: 'menor', aviso: AVISO, responsavel: 'Maria Souza', responsavel_contato: '(99) 98888-7777' })).status, 200);
    const d = JSON.parse(sql(`select dados from usuarios where email = '${e}'`));
    assert.equal(d.responsavel, 'Maria Souza'); assert.equal(d.aceite.aviso, AVISO); assert.ok(d.aceite.em);
    assert.equal(sql(`select blocked_features from student_controls where user_id = (select id from usuarios where email = '${e}')`), '["comunidade"]');
    const adm = await newAdmin('Ryan'), uid = sql(`select id from usuarios where email = '${e}'`);
    sql(`update student_controls set pending = 1 where user_id = '${uid}'`);
    const { data } = await adm.client.rpc('admin_pending_students'); assert.equal(data.find(p => p.id === uid).responsavel_contato, '(99) 98888-7777');
    const det = await adm.client.rpc('admin_student_access', { p_user: uid }); assert.ifError(det.error); assert.equal(det.data.profile.idade, 'menor');
  });
  test('o aviso de privacidade tem a mesma data na página, na tela de cadastro e no servidor', async () => {
    const { readFileSync } = await import('node:fs'), ler = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
    assert.ok(ler('js/views/entrar.js').includes(`const AVISO = '${AVISO}'`));
    const [a, m, d] = AVISO.split('-').map(Number), meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    assert.ok(ler('privacidade.html').includes(`${d === 1 ? '1º' : d} de ${meses[m - 1]} de ${a}`));
  });
  test('muitas senhas erradas bloqueiam as tentativas por um tempo, mesmo com a senha certa', async () => {
    const u = await newUser('Alvo');
    const errada = 'v1.' + 'B'.repeat(43) + '=';
    for (let i = 0; i < 10; i++) assert.equal((await auth('token?grant_type=password', { email: u.email, password: errada })).status, 400);
    assert.equal((await entrarCom(u.email, u.password)).status, 429);
    sql("delete from limites");
    assert.equal((await entrarCom(u.email, u.password)).status, 200);
  });
  test('a chave de renovação muda a cada uso; reaproveitar uma antiga encerra a sessão', async () => {
    const u = await newUser('Renova'), s1 = await (await entrarCom(u.email, u.password)).json();
    const s2 = await (await renovar(s1.refresh_token)).json();
    assert.notEqual(s2.refresh_token, s1.refresh_token);
    const s3 = await renovar(s1.refresh_token);
    assert.equal(s3.status, 200, 'se a resposta se perdeu, a anterior ainda vale');
    const nova = (await s3.json()).refresh_token, s4 = await (await renovar(nova)).json();
    assert.equal((await renovar(s1.refresh_token)).status, 400);
    assert.equal((await renovar(s4.refresh_token)).status, 400, 'a sessão toda foi encerrada');
    assert.equal((await renovar('lixo')).status, 400);
  });
  test('chave de acesso adulterada ou de outro segredo é recusada', async () => {
    const u = await newUser('Falsa'), s = await (await entrarCom(u.email, u.password)).json();
    const ler = t => fetch(`${URL_TESTE}/rest/v1/profiles?select=id`, { headers: { authorization: 'Bearer ' + t } });
    assert.equal((await ler(s.access_token)).status, 200);
    const [a, b, c] = s.access_token.split('.');
    const outro = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(b, 'base64url')), sub: uuid() })).toString('base64url');
    for (const t of [`${a}.${outro}.${c}`, `${Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url')}.${b}.x`, `${a}.${b}.${'A'.repeat(43)}`]) assert.equal((await ler(t)).status, 401);
  });
  test('esqueci a senha: a administração vê o pedido, cria a provisória e a pessoa troca', async () => {
    const adm = await newAdmin('Ryan'), u = await newUser('Esquecida'), outro = await newUser('Curiosa');
    const antes = await (await entrarCom(u.email, u.password)).json();
    assert.equal((await auth('recover', { email: u.email })).status, 200);
    assert.equal((await auth('recover', { email: 'nao-existe@teste.educamais.dev' })).status, 200, 'não revela se a conta existe');
    const pedidos = await adm.client.rpc('admin_password_requests');
    assert.deepEqual(pedidos.data.map(p => p.id), [u.id]);
    for (const c of [outro.client, anonClient()]) {
      assert.ok((await c.rpc('admin_password_requests')).error);
      assert.ok((await c.rpc('admin_set_password', { p_user: u.id, p_senha: await derivarSenha(u.email, 'invadida123') })).error);
    }
    const provisoria = senhaProvisoria();
    assert.ifError((await adm.client.rpc('admin_set_password', { p_user: u.id, p_senha: await derivarSenha(u.email, provisoria) })).error);
    assert.equal((await adm.client.rpc('admin_password_requests')).data.length, 0);
    assert.equal((await entrarCom(u.email, u.password)).status, 400, 'a senha antiga deixa de valer');
    assert.equal((await renovar(antes.refresh_token)).status, 400, 'os aparelhos antigos saem');
    const c = anonClient(); assert.ifError((await c.auth.signInWithPassword({ email: u.email, password: await derivarSenha(u.email, provisoria) })).error);
    assert.equal((await c.rpc('my_profile')).data.trocar_senha, true);
    assert.ifError((await c.auth.updateUser({ password: await derivarSenha(u.email, 'minhaNova123') })).error);
    assert.equal((await c.rpc('my_profile')).data.trocar_senha, false);
    assert.equal((await entrarCom(u.email, 'minhaNova123')).status, 200);
  });
});

describe('sincronização em um pedido só', () => {
  test('sync_pull traz só o que é da pessoa e só o que mudou', async () => {
    const a = await newUser('A'), b = await newUser('B');
    assert.ifError((await a.client.from('notes').insert([{ id: uuid(), title: 'um', body: 'x' }, { id: uuid(), title: 'dois', body: 'y' }])).error);
    const zero = { notes: '1970-01-01T00:00:00Z', goals: '1970-01-01T00:00:00Z' };
    const r = (await a.client.rpc('sync_pull', { p_desde: zero })).data;
    assert.deepEqual(r.notes.map(n => n.title), ['um', 'dois']); assert.ok(!r.goals);
    assert.deepEqual((await b.client.rpc('sync_pull', { p_desde: zero })).data, {});
    assert.deepEqual((await a.client.rpc('sync_pull', { p_desde: { notes: r.notes[1].synced_at } })).data, {});
    assert.deepEqual((await a.client.rpc('sync_pull', { p_desde: { usuarios: '1970-01-01', profiles: '1970-01-01', 'notes; drop table notes': '1970-01-01' } })).data, {}, 'só tabelas de estudo');
    assert.ok((await anonClient().rpc('sync_pull', { p_desde: zero })).error);
  });
  test('content_pull: só diferenças do banco grande, resposta curta quando nada mudou e avisa o que saiu', async () => {
    const adm = await newAdmin('Ryan'), a = await newUser('A');
    const { DATA, ID_MIN, ID_MAX } = await import('../../js/core/banco.js');
    const pedir = (p = {}) => a.client.rpc('content_pull', { p_versao: null, p_arquivo: DATA, p_desde: '1970-01-01T00:00:00Z', p_pular: 0, ...p }).then(r => { assert.ifError(r.error); return r.data; });
    const r = await pedir();
    assert.ok(r.questions.length && r.questions.length < 100, 'o banco grande não vem linha por linha');
    assert.ok(r.questions.every(q => q.options.length >= 2) && r.subjects.length && r.fora.includes(Q1));
    assert.ok(!('visual.foto' in r.app_settings));
    assert.deepEqual(await pedir({ p_versao: r.versao }), { versao: r.versao, igual: true });
    const grande = sql(`select id from questions where id between '${ID_MIN}' and '${ID_MAX}' limit 1`);
    assert.ifError((await adm.client.from('questions').update({ status: 'archived' }).eq('id', grande)).error);
    const r2 = await pedir({ p_versao: r.versao });
    assert.deepEqual(r2.retiradas, [grande]);
    const desde = (await pedir({ p_arquivo: null })); assert.equal(desde.questions.length, 300); assert.equal(desde.mais, true);
  });
});

describe('arquivos', () => {
  const png = new Blob([Uint8Array.from([137, 80, 78, 71, 1, 2, 3, 4])], { type: 'image/png' });
  test('só quem pode envia; o link assinado abre e não serve para outro arquivo', async () => {
    const adm = await newAdmin('Ryan'), a = await newUser('A');
    assert.ok((await a.client.storage.from('question-images').upload('x.png', png)).error);
    assert.ifError((await adm.client.storage.from('question-images').upload('x.png', png)).error);
    assert.ok((await adm.client.storage.from('question-images').upload('x.png', png)).error, 'não troca um arquivo que já existe');
    assert.ok((await adm.client.storage.from('question-images').upload('y.html', new Blob(['<script>'], { type: 'text/html' }))).error);
    assert.ok((await adm.client.storage.from('question-images').upload('../z.png', png)).error);
    const { data, error } = await a.client.storage.from('question-images').createSignedUrl('x.png', 60); assert.ifError(error);
    const f = await fetch(data.signedUrl); assert.equal(f.status, 200); assert.equal((await f.arrayBuffer()).byteLength, 8); assert.equal(f.headers.get('content-type'), 'image/png');
    const pedaco = await fetch(data.signedUrl, { headers: { range: 'bytes=2-3' } }); assert.equal(pedaco.status, 206); assert.equal((await pedaco.arrayBuffer()).byteLength, 2);
    assert.equal((await fetch(data.signedUrl.replace('x.png', 'outro.png'))).status, 400);
    assert.ok((await anonClient().storage.from('question-images').createSignedUrl('x.png', 60)).error);
    assert.ifError((await adm.client.storage.from('question-images').remove(['x.png'])).error);
    assert.equal((await fetch(data.signedUrl)).status, 404);
  });
});

test('a lista de colunas do servidor é igual à do banco', async () => {
  const { COLUNAS } = await import('../../servidor/colunas.js');
  for (const [t, cols] of Object.entries(COLUNAS)) {
    const reais = servidor.DB.direto.prepare(`PRAGMA table_xinfo(${t})`).all().map(c => c.name);
    assert.deepEqual((typeof cols === 'string' ? cols.split(' ').map(c => c.split(':')[0]) : Object.keys(cols)).filter(c => !reais.includes(c)), [], t);
  }
});

test('link pessoal: mostra de quem é, troca a senha uma vez só e respeita a validade', async () => {
  const u = await newUser('Convidada'), token = 'c'.repeat(43), s = await (await entrarCom(u.email, u.password)).json();
  const { createHash } = await import('node:crypto'), chave = 'convite:' + createHash('sha256').update(token).digest('base64url');
  const gravar = em => servidor.DB.direto.prepare('INSERT INTO guardados VALUES (?, ?, ?)').run(chave, u.id, em);
  gravar('2020-01-01T00:00:00.000000Z');
  assert.equal((await auth('convite', { token })).status, 404, 'vencido');
  sql(`delete from guardados where chave = '${chave}'`); gravar('2999-01-01T00:00:00.000000Z');
  assert.deepEqual(await (await auth('convite', { token })).json(), { email: u.email, nome: 'Convidada' });
  assert.equal((await auth('convite', { token: 'errado' })).status, 404);
  assert.equal((await auth('convite', { token, password: 'crua12345' })).status, 422, 'senha sem o cálculo não gasta o link');
  const password = await derivarSenha(u.email, 'escolhida123');
  assert.equal((await auth('convite', { token, password })).status, 200);
  assert.equal((await auth('convite', { token, password })).status, 404, 'uso único');
  assert.equal((await entrarCom(u.email, u.password)).status, 400);
  assert.equal((await renovar(s.refresh_token)).status, 400);
  assert.equal((await entrarCom(u.email, 'escolhida123')).status, 200);
});

describe('contas trazidas do Supabase', () => {
  const T = 'aaa.bbb.ccc', original = globalThis.fetch;
  let id = uuid(), email = `antiga-${id.slice(0, 8)}@teste.educamais.dev`;
  const alunoId = uuid(), notaId = uuid();
  let papel = 'admin';
  const falso = async (url, op) => {
    if (!String(url).startsWith('https://aisordjzjqxomwoenymj.')) return original(url, op);
    const j = (x, s = 200) => new Response(JSON.stringify(x), { status: s, headers: { 'content-range': '0-0/1' } });
    if (op.headers.authorization !== 'Bearer ' + T) return j({}, 401);
    if (String(url).endsWith('/auth/v1/user')) return j({ id, email });
    if (String(url).includes('/profiles?id=eq.')) return j([{ display_name: 'Dona', study_profile: 'enem', role: papel, status: 'active' }]);
    if (String(url).includes('/rpc/admin_list_users')) return j([{ id: alunoId, email: 'Aluno@x.dev' }]);
    if (String(url).includes('/lessons?select=video_ref')) return j([{ id: uuid(), video_ref: 'v.mp4' }]);
    if (String(url).includes('/storage/')) {
      const [, a, b] = /bytes=(\d+)-(\d+)/.exec(op.headers.range), total = 50e6, fim = Math.min(+b, total - 1);
      return new Response(new Uint8Array(fim - a + 1).fill(Math.floor(a / 8388608) + 1), { status: 206, headers: { 'content-type': 'video/mp4', 'content-range': `bytes ${a}-${fim}/${total}` } });
    }
    if (String(url).includes('/v1/notes?')) return j([{ id: notaId, user_id: id, title: 'Minha', body: 'b', subject_id: null, is_favorite: true, created_at: '2026-12-03T10:00:00.12+00:00', updated_at: '2026-12-03T10:00:00+00:00', deleted_at: null, synced_at: '2026-12-03T10:00:00+00:00' }, { id: uuid(), user_id: uuid(), title: 'De outra pessoa', body: '', is_favorite: false, created_at: '2026-12-03T10:00:00+00:00', updated_at: '2026-12-03T10:00:00+00:00', synced_at: '2026-12-03T10:00:00+00:00' }]);
    return j([]);
  };
  test('só entra com chave confirmada pelo Supabase, mantém papel e id e guarda a cópia dos dados', async () => {
    globalThis.fetch = falso;
    try {
      const password = await derivarSenha(email, 'senhaAntiga1');
      assert.equal((await auth('migrar', { token: 'x.y.z', password })).status, 400);
      assert.equal((await auth('migrar', { token: 'http://x', password })).status, 422);
      assert.equal((await auth('migrar', { token: T, password: 'senhaAntiga1' })).status, 422);
      const r = await auth('migrar', { token: T, password }); assert.equal(r.status, 200);
      const s = await r.json(); assert.equal(s.user.id, id);
      assert.equal(sql(`select role from profiles where id = '${id}'`), 'admin');
      assert.equal(sql(`select pending from student_controls where user_id = '${id}'`), '0');
      assert.equal((await entrarCom(email, 'senhaAntiga1')).status, 200);
      assert.equal((await auth('migrar', { token: T, password: await derivarSenha(email, 'outra12345') })).status, 400, 'não troca a senha de conta que já existe');
      const cab = { authorization: 'Bearer ' + s.access_token };
      for (const parte of [0, 1]) assert.equal((await auth('migrar-dados', { token: T, parte }, cab)).status, 200);
      const copia = JSON.parse(await servidor.ARQUIVOS.get(`migracao/${id}/1-${new Date().toISOString().slice(0, 10)}`)); assert.equal(copia.notes.situacao, 200);
      assert.equal(sql(`select title, is_favorite, created_at, updated_at from notes where user_id = '${id}'`), 'Minha|1|2026-12-03T10:00:00.120000Z|2026-12-03T10:00:00.000000Z');
      assert.equal(sql("select count(*) from notes where title = 'De outra pessoa'"), '0');
      // quem ainda não entrou: aparece na lista com as liberações e completa a conta na primeira entrada
      sql(`insert into usuarios values ('${alunoId}', 'antiga@aguardando', 'aguardando.entrada', 0, '{}', '2026-12-03T10:00:00.000000Z', null)`);
      sql(`insert into profiles (id, display_name, created_at, updated_at) values ('${alunoId}', 'Aluno', '2026-12-03T10:00:00.000000Z', '2026-12-03T10:00:00.000000Z')`);
      assert.deepEqual(await (await auth('migrar-dados', { token: T, parte: 2 }, cab)).json(), { falta: true });
      assert.deepEqual(await (await auth('migrar-dados', { token: T, parte: 2 }, cab)).json(), {});
      assert.equal(sql(`select email from usuarios where id = '${alunoId}'`), 'aluno@x.dev');
      assert.equal(sql("select tamanho, pedacos from arquivos where nome = 'v.mp4'"), '50000000|6');
      const cv = createClient(URL_TESTE, 'educa-mais', { auth: { persistSession: false }, global: { headers: cab } });
      const link = (await cv.storage.from('aulas').createSignedUrl('v.mp4', 60)).data.signedUrl, faixa = async r => { const x = await fetch(link, { headers: r ? { range: r } : {} }), b = new Uint8Array(await x.arrayBuffer()); return [x.status, b.length, b[0], x.headers.get('content-range')]; };
      assert.deepEqual(await faixa('bytes=0-'), [206, 8388608, 1, 'bytes 0-8388607/50000000']);
      assert.deepEqual(await faixa('bytes=8388600-8388700'), [206, 8, 1, 'bytes 8388600-8388607/50000000']);
      assert.deepEqual(await faixa('bytes=-10'), [206, 10, 6, 'bytes 49999990-49999999/50000000']);
      // quem já estava dentro do site antigo entra sem digitar a senha, e a senha de quem já tem conta não muda
      assert.equal((await auth('migrar', { token: T })).status, 200); assert.equal((await entrarCom(email, 'senhaAntiga1')).status, 200);
      assert.equal((await entrarCom('aluno@x.dev', 'qualquer12')).status, 400);
      const dona = [id, email]; id = alunoId; email = 'aluno@x.dev'; papel = 'student';
      assert.equal((await auth('migrar', { token: T })).status, 200); assert.equal((await entrarCom('aluno@x.dev', 'qualquer12')).status, 400);
      const ra = await auth('migrar', { token: T, password: await derivarSenha(email, 'doAluno123') }); assert.equal(ra.status, 200);
      assert.equal((await ra.json()).user.id, alunoId); assert.equal((await entrarCom(email, 'doAluno123')).status, 200);
      [id, email] = dona;
      const outro = await newUser('Outro'), so = await (await entrarCom(outro.email, outro.password)).json();
      assert.equal((await auth('migrar-dados', { token: T, parte: 0 }, { authorization: 'Bearer ' + so.access_token })).status, 403);
      assert.equal((await auth('migrar-dados', { token: T, parte: 0 })).status, 401);
    } finally { globalThis.fetch = original; }
  });
});
