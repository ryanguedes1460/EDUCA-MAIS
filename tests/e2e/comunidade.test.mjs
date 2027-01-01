// Comunidade, cadastro de menor de 18 anos, aviso de privacidade e roleta com conta, no navegador.
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, teardown, newPage, open, go, login, createConfirmedUser, tornarAdmin, sql, BASE } from './ajuda.mjs';

const fotos = process.env.FOTOS, foto = (p, n) => fotos ? p.screenshot({ path: `${fotos}/${n}.png` }) : null;
const celular = { context: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } };
before(setup); after(teardown);

describe('comunidade e cadastro', () => {
  test('menor de 18 informa o responsável; a administração vê e libera sem a Comunidade', async () => {
    sql("update app_settings set value = 'true' where key = 'liberacao_manual'");
    const { page, context } = await newPage(celular);
    await open(page, 'entrar/cadastro');
    await page.fill('[name=name]', 'Léo Menor'); await page.fill('[name=email]', 'leo@teste.dev'); await page.fill('[name=password]', 'senhaLeo123'); await page.fill('[name=password2]', 'senhaLeo123');
    await page.check('[name=terms]'); await page.click('form button[type=submit]');
    assert.match(await page.innerText('[data-msg]'), /18 anos/);
    await page.click('.ent-chip:has(input[value=menor])'); await page.click('form button[type=submit]');
    assert.match(await page.innerText('[data-msg]'), /responsável/);
    await page.fill('[name=resp]', 'Maria Souza'); await page.fill('[name=respContato]', '(99) 98888-7777');
    await foto(page, 'cadastro-menor');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sem rolagem lateral');
    await page.click('form button[type=submit]');
    await page.waitForSelector('html[data-view="inicio"]');
    await createConfirmedUser('Ryan', 'adm@teste.dev', 'senhaAdm123', { idade: 'maior' }); tornarAdmin('adm@teste.dev', 'Ryan');
    const a = await newPage(); await login(a.page, 'adm@teste.dev', 'senhaAdm123'); await go(a.page, 'admin/alunos');
    await a.page.waitForSelector('text=Maria Souza');
    await a.page.click('[data-action=aprovar]');
    assert.equal(await a.page.isChecked('dialog [value=comunidade]'), false); assert.equal(await a.page.isChecked('dialog [value=questoes]'), true);
    await foto(a.page, 'liberar-menor');
    await a.page.click('dialog button[type=submit], dialog [data-ok]'); await a.page.waitForSelector('text=Conta liberada');
    assert.match(sql("select blocked_features from student_controls where user_id = (select id from usuarios where email = 'leo@teste.dev')"), /comunidade/);
    // contato; número sem DDD é recusado
    await go(a.page, 'admin/vendas'); await a.page.click('[data-t=contato]');
    await a.page.fill('[name="contato.email"]', 'oi@educamais.dev'); await a.page.fill('[name="contato.whatsapp"]', '(99) 91234-5678'); await a.page.click('#contcfg [type=submit]'); await a.page.waitForSelector('text=Contato salvo');
    await foto(a.page, 'contato');
    await a.page.fill('[name="contato.whatsapp"]', '91234-5678'); await a.page.click('#contcfg [type=submit]'); await a.page.waitForSelector('text=Confira o WhatsApp');
    assert.deepEqual([...page.errors, ...a.page.errors], []);
    await context.close(); await a.context.close();
    const v = await newPage(celular); await v.page.goto(BASE + 'privacidade.html'); await v.page.waitForSelector('a[href="mailto:oi@educamais.dev"]');
    assert.equal(await v.page.getAttribute('[data-contato=whatsapp]', 'href'), 'https://wa.me/5599912345678'); await foto(v.page, 'privacidade');
    await v.page.goto(BASE); await v.page.waitForSelector('.v-rodape a[href="mailto:oi@educamais.dev"]'); await v.page.locator('.v-rodape').scrollIntoViewIfNeeded(); await foto(v.page, 'rodape');
    assert.deepEqual(v.page.errors, []); await v.context.close();
    sql("update app_settings set value = 'false' where key = 'liberacao_manual'");
  });

  test('assinar abre o WhatsApp com o plano escolhido; a administração libera com desconto', async () => {
    await createConfirmedUser('Caio Lima', 'caio@teste.dev', 'senhaCaio12', { idade: 'maior' });
    const texto = async l => new URL(await l.getAttribute('href')).searchParams.get('text');
    const v = await newPage(celular); await v.page.goto(BASE); const q = v.page.locator('[data-plano=enem] .v-zap'); await q.waitFor();
    assert.match(await texto(q), /plano ENEM do Educa Mais \(R\$ 199, por ano\)\.$/);
    await v.page.click('[data-periodo=curto]'); assert.match(await texto(q), /R\$ 24,90, por mês/);
    await q.scrollIntoViewIfNeeded(); await foto(v.page, 'precos'); assert.deepEqual(v.page.errors, []); await v.context.close();
    const c = await newPage(celular); await c.context.route('https://wa.me/**', r => r.fulfill({ body: 'zap' }));
    await login(c.page, 'caio@teste.dev', 'senhaCaio12'); await go(c.page, 'planos');
    const b = c.page.locator('.plano:has(h3:text-is("ENEM")) a.btn'); await b.waitFor();
    const t = await texto(b); assert.match(t, /plano ENEM/); assert.match(t, /R\$ 199,00/); assert.match(t, /Caio Lima \(caio@teste\.dev\)/); console.log(t);
    await b.scrollIntoViewIfNeeded(); await foto(c.page, 'planos');
    const [aba] = await Promise.all([c.context.waitForEvent('page'), b.click()]); await aba.waitForURL(/^https:\/\/wa\.me\/5599912345678\?text=/); await aba.close();
    await c.page.waitForSelector('text=Seus pedidos');
    const d = await Promise.all([c.context.waitForEvent('page'), b.click()]); await d[0].close(); await c.page.waitForTimeout(600);
    assert.equal(Number(sql("select count(*) from payments")), 1, 'tocar duas vezes não cria dois pedidos');
    assert.equal(await c.page.locator('text=/pix/i').count(), 0);
    const a = await newPage(); await login(a.page, 'adm@teste.dev', 'senhaAdm123'); await go(a.page, 'admin/vendas');
    await a.page.click('[data-action=confirmar]'); await a.page.fill('dialog [name=v]', '150,00'); await foto(a.page, 'liberar-plano'); await a.page.click('dialog button[type=submit]'); await a.page.waitForSelector('text=plano liberado');
    assert.equal(Number(sql("select amount_cents from payments where status = 'paid'")), 15000);
    await go(c.page, 'inicio'); await go(c.page, 'planos'); await c.page.waitForSelector('text=Ativo até');
    assert.deepEqual([...c.page.errors, ...a.page.errors], []); await c.context.close(); await a.context.close();
  });

  test('dois alunos viram amigos e conversam; a mensagem chega sozinha', async () => {
    for (const n of ['ana', 'bia']) await createConfirmedUser(n === 'ana' ? 'Ana Souza' : 'Bia Lima', n + '@teste.dev', 'senhaAluna1', { idade: 'maior' });
    const A = await newPage(), B = await newPage(celular);
    await login(A.page, 'ana@teste.dev', 'senhaAluna1'); await login(B.page, 'bia@teste.dev', 'senhaAluna1');
    await go(B.page, 'comunidade/amigos'); await B.page.waitForSelector('text=@bia.lima');
    await go(A.page, 'comunidade/amigos'); await A.page.fill('input[aria-label="Buscar pessoas"]', 'bia'); await A.page.click('text=Adicionar'); await A.page.waitForSelector('text=Pedido de amizade enviado');
    await go(B.page, 'comunidade'); await go(B.page, 'comunidade/amigos'); await B.page.click('button:text-is("Aceitar")'); await B.page.waitForSelector('text=Meus amigos (1)'); await foto(B.page, 'amigos');
    await go(A.page, 'comunidade'); await A.page.click('button:has-text("Criar sala") >> nth=0');
    await A.page.fill('.modal input >> nth=0', 'Revisão de Matemática'); await A.page.click('.modal .btn.primary'); await A.page.waitForSelector('.cm-envio');
    await go(B.page, 'comunidade'); await B.page.click('.cm-sala button:has-text("Entrar")'); await B.page.waitForSelector('.cm-envio');
    assert.equal(await A.page.locator('text=Videochamada').count(), 0, 'sem LiveKit ligado, o botão não aparece');
    await A.page.fill('.cm-envio textarea', 'Oi, Bia! Vamos de porcentagem?'); await A.page.press('.cm-envio textarea', 'Enter');
    await B.page.waitForSelector('.cm-bolha:has-text("porcentagem")', { timeout: 12000 });
    await B.page.fill('.cm-envio textarea', 'Bora!'); await B.page.click('.cm-envio button'); await A.page.waitForSelector('.cm-bolha:has-text("Bora!")', { timeout: 12000 });
    await A.page.waitForSelector('text=2 aqui agora', { timeout: 12000 });
    await foto(A.page, 'sala-computador'); await foto(B.page, 'sala-celular');
    assert.ok(await B.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sem rolagem lateral');
    await A.page.click('.cm-msg.minha .cm-bolha'); await A.page.click('text=Apagar mensagem'); await B.page.waitForSelector('text=Mensagem apagada', { timeout: 12000 });
    await A.page.reload(); await A.page.waitForSelector('.cm-envio', { timeout: 15000 });
    assert.deepEqual([...A.page.errors, ...B.page.errors], []);
    // Início em abas e roleta, com conta
    await go(A.page, 'inicio'); for (const t of ['Meu desempenho', 'Explorar', 'Hoje']) { await A.page.click(`.home-abas button:has-text("${t}")`); await foto(A.page, 'inicio-' + t.replace(/\W/g, '')); }
    await A.page.click('button:has-text("Roleta de matérias")'); await A.page.waitForSelector('.roleta canvas', { timeout: 15000 });
    await go(A.page, 'roleta/fisica/mecanica'); await A.page.waitForSelector('.roleta-enun', { timeout: 20000 }); await foto(A.page, 'roleta');
    assert.deepEqual(A.page.errors, []);
    await A.context.close(); await B.context.close();
  });
});
