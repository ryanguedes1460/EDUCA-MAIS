// Meu Vestibular no navegador: pedir uma faculdade da lista do INEP e abrir a área particular (conteúdo de teste).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, teardown, newPage, go, login, sql, servidor } from './ajuda.mjs';
import { newAdmin, newUser } from '../integracao/ambiente.mjs';
import { agora } from '../../servidor/comum.js';
const db = servidor.DB.direto;
before(setup); after(teardown);

test('quem assina pede uma faculdade e vê o prazo; não vê área particular', { timeout: 90000 }, async () => {
  const u = await newUser('Ana'); db.prepare("UPDATE profiles SET role = 'teacher' WHERE id = ?").run(u.id);
  const { page, context } = await newPage(); await login(page, u.email, u.password); await go(page, 'vestibular');
  await page.waitForFunction(() => /faculdades, mostrando/.test(document.querySelector('#view').innerText));
  assert.equal(await page.locator('.ap-dias').count(), 0);
  await page.locator('#view input[type=search]').fill('anhembi'); await page.locator('.mv-lista button', { hasText: 'Anhembi' }).first().click();
  assert.match(await page.locator('.mv-pedido').innerText(), /até um dia/);
  await page.click('text=Montar meu treino'); await page.waitForSelector('text=Faculdades que você pediu');
  assert.match(await page.locator('#view').innerText(), /Em preparação/);
  assert.equal(sql(`SELECT count(*) FROM faculty_requests WHERE user_id = '${u.id}'`), '1');
  assert.deepEqual(page.errors, []); await context.close();
});

test('área particular: abre com a contagem, guarda o andamento e funciona depois sem servidor', { timeout: 90000 }, async () => {
  const u = await newAdmin('Dona'), partes = {
    geral: { saudacao: 'Olá, Teste', titulo: 'Curso', sigla: 'XYZ', prova: { data: '2099-12-09', oficial: false, nota: 'Nota' }, formato: [['1º dia', 'x']], aviso: '', redacao: [[2020, 'Tema']], regras: ['Regra'], grupos: [['1fase', '1ª fase']], estilos: ['Estilo ENEM'] },
    provas: [{ ano: 2020, dia: 1, prova: null, res: 'https://x.dev/r.pdf', data: 'dez' }], videos: [{ g: '1fase', m: 'Biologia', ano: 2020, y: 'aaaaaaaaaaa', t: 'Aula', c: 'Canal' }],
    conteudos: [{ id: 'gen', m: 'Biologia', n: 'Genética', obj: 1, diss: 0, anos: [2020], p: 1, sub: 'heranças', ess: 'Resumo dela', v: [] }], cartoes: [{ k: '1', c: 'gen', f: 'Pergunta um', b: 'Resposta' }]
  };
  for (const [k, v] of Object.entries(partes)) db.prepare('INSERT INTO private_area VALUES (?, ?, ?, ?)').run(u.id, k, JSON.stringify(v), agora());
  const { page, context } = await newPage(); await login(page, u.email, u.password); await go(page, 'vestibular');
  await page.waitForSelector('.ap-dias'); assert.match(await page.locator('#view').innerText(), /previsão/);
  await page.click('text=Abrir a revisão total'); await page.click('text=Conferir o resumo'); await page.click('.ap-rev button:has-text("Mais ou menos")'); await page.waitForSelector('text=Revisão em dia');
  await page.locator('#view .tabs button', { hasText: 'Flashcards' }).click(); await page.locator('button.primary', { hasText: 'novos' }).click(); await page.waitForSelector('text=Pergunta um');
  for (let i = 0; i < 30 && !sql("SELECT body FROM private_area WHERE part = 'estado'"); i++) await page.waitForTimeout(200);
  assert.match(sql("SELECT body FROM private_area WHERE part = 'estado'"), /"gen":\{"n":2/);
  await context.route('**/rest/v1/**', r => r.abort()); await go(page, 'inicio'); await go(page, 'vestibular');
  await page.waitForSelector('text=Olá, Teste');
  assert.deepEqual(page.errors, []); await context.close();
});
