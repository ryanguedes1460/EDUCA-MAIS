// Testes de ponta a ponta: navegador Chromium de verdade + servidor novo.
// Cobrem cadastro, login, senha provisória, persistência,
// memória entre aparelhos, offline e sincronização, personalização, modos de tela,
// permissões de administrador e proteção contra XSS.
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setup, teardown, newPage, open, go, waitSynced, login, createConfirmedUser, tornarAdmin, sql, BASE } from './ajuda.mjs';

async function until(fn, timeout = 15000) {
  const t0 = Date.now();
  while (!fn()) { if (Date.now() - t0 > timeout) throw new Error('condição não atingida: ' + fn); await new Promise(r => setTimeout(r, 300)); }
}
const uid = () => randomUUID().slice(0, 8);
before(setup);
// Cria um aluno confirmado e entra com ele (o app não tem mais "usar sem conta").
async function entrarAluno(page) {
  const e = `rapido-${uid()}@teste.educamais.dev`;
  await createConfirmedUser('Aluno Rápido', e, 'senhaRapida1');
  await login(page, e, 'senhaRapida1');
}
after(teardown);

async function answerFirstQuestionWrong(page) {
  await go(page, 'questoes');
  await page.click('[data-action=open]');
  // escolhe uma alternativa errada (a correta da EM-0001 é "7")
  await page.waitForSelector('.opt');
  const opts = page.locator('.opt');
  const n = await opts.count();
  for (let i = 0; i < n; i++) { const t = await opts.nth(i).innerText(); if (!t.includes('7')) { await opts.nth(i).click(); break; } }
  await page.click('#confirmBtn');
  await page.waitForSelector('#qExp:not([hidden])');
  await page.waitForFunction(() => /flashcard/.test(document.querySelector('#toast')?.textContent || ''));
}

describe('fluxo completo do estudante', () => {
  const email = `aluno-${uid()}@teste.educamais.dev`;
  const pass1 = 'primeira123', pass2 = 'segunda456';
  let ctxA, A;

  test('sem conta, o app sempre abre na tela de entrada', async () => {
    ({ context: ctxA, page: A } = await newPage());
    await open(A, 'questoes');
    assert.equal(await A.getAttribute('html', 'data-view'), 'entrar');
    assert.equal(await A.locator('#guest').count(), 0, 'não existe mais "usar sem conta"');
  });

  test('cadastro e entrada na conta', async () => {
    await go(A, 'entrar');
    await A.click('[data-tab=cadastro]');
    await A.fill('input[name=name]', 'Joana Teste');
    await A.fill('input[name=email]', email);
    await A.fill('input[name=password]', pass1);
    await A.fill('input[name=password2]', pass1);
    await A.click('.ent-chip:has(input[value=maior])');
    await A.check('input[name=terms]');
    await A.click('form button[type=submit]');
    await A.waitForSelector('html[data-view="inicio"]', { timeout: 15000 });
    await waitSynced(A, 20000);
    assert.match(await A.innerText('#who'), /Joana/);
    assert.doesNotMatch(sql(`select senha from usuarios where email = '${email}'`), /primeira/);
  });

  test('erra uma questão e ela vira flashcard; os dados persistem e vão para a nuvem', async () => {
    await answerFirstQuestionWrong(A);
    assert.match(await A.innerText('#qExp'), /incorreta/);
    await waitSynced(A, 20000);
    await A.reload(); await A.waitForSelector('html[data-ready="1"]');
    await go(A, 'flashcards');
    assert.match(await A.innerText('#view'), /Questões que errei/);
    await go(A, 'resultados/respostas');
    assert.match(await A.innerText('#view'), /questões respondidas/);
    const me = { id: sql(`select id from usuarios where email = '${email}'`) };
    await until(() => sql(`select count(*) from answers where user_id = '${me.id}'`) === '1');
    assert.equal(sql(`select count(*) from flashcards where user_id = '${me.id}' and source_question_id is not null`), '1');
    assert.equal(sql(`select is_correct from answers where user_id = '${me.id}'`), '0');
  });

  test('personalização e dados aparecem em outro aparelho (memória na conta)', async () => {
    await go(A, 'perfil');
    await A.click('button.swatch[aria-label="Cor de fundo: #0b1530"]');
    await A.click('button.swatch[aria-label="Cor de destaque: #22c55e"]');
    await A.click('.fundo-op:has-text("Pontinhos")');
    await go(A, 'anotacoes');
    await A.click('[data-action=new]');
    await A.fill('#noteTitle', 'Resumo de Biologia');
    await A.fill('#noteBody', 'Mitocôndria: respiração celular.');
    await A.waitForTimeout(900);
    await waitSynced(A, 20000);

    const { context: ctxB, page: B } = await newPage();
    await login(B, email, pass1);
    await waitSynced(B, 20000);
    assert.equal(await B.getAttribute('html', 'data-theme'), 'dark');
    const brand = await B.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim());
    assert.equal(brand, '#22c55e');
    assert.equal(await B.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()), '#0b1530');
    assert.equal(await B.getAttribute('html', 'data-fundo'), 'pontos');
    await go(B, 'anotacoes');
    assert.match(await B.innerText('#view'), /Resumo de Biologia/);
    await go(B, 'flashcards');
    assert.match(await B.innerText('#view'), /Questões que errei/);
    await ctxB.close();

    // Outro usuário não é afetado pela personalização da Joana
    const other = `outro-${uid()}@teste.educamais.dev`;
    await createConfirmedUser('Outro', other, 'senhaOutro1');
    const { context: ctxC, page: C } = await newPage();
    await login(C, other, 'senhaOutro1');
    await waitSynced(C, 20000);
    assert.equal(await C.getAttribute('html', 'data-theme'), 'auto');
    await go(C, 'anotacoes');
    assert.doesNotMatch(await C.innerText('#view'), /Resumo de Biologia/);
    await ctxC.close();
  });

  test('offline: grava sem internet e sincroniza quando a conexão volta', async () => {
    // abre a tela antes (sem service worker neste contexto, o código da tela precisa já estar carregado)
    await go(A, 'cronograma');
    await A.waitForSelector('#addTask');
    await ctxA.setOffline(true);
    await A.evaluate(() => dispatchEvent(new Event('offline')));
    await A.click('#addTask');
    await A.fill('#taskTitle', `Revisar química offline ${email}`);
    await A.click('#saveTask');
    await A.waitForFunction(() => /Offline.*pendente/.test(document.querySelector('#syncLabel')?.textContent || ''));
    const label = await A.innerText('#syncLabel');
    assert.match(label, /pendente/);
    const before = sql(`select count(*) from plan_tasks where title = 'Revisar química offline ${email}'`);
    assert.equal(before, '0');
    await ctxA.setOffline(false);
    await A.evaluate(() => dispatchEvent(new Event('online')));
    await waitSynced(A, 20000);
    assert.equal(sql(`select count(*) from plan_tasks where title = 'Revisar química offline ${email}'`), '1');
  });

  test('alterar senha exige a senha atual; senha provisória pela administração funciona', async () => {
    await go(A, 'conta');
    await A.click('[data-action=password]');
    await A.fill('dialog input[name=cur]', 'senhaErrada1');
    await A.fill('dialog input[name=pw]', pass2);
    await A.fill('dialog input[name=pw2]', pass2);
    await A.click('dialog button[type=submit]');
    await A.waitForSelector('dialog [data-err]:not([hidden])');
    assert.match(await A.innerText('dialog [data-err]'), /senha atual/i);
    await A.click('dialog [data-cancel]');

    // Esqueci a senha (em outro aparelho)
    const { context: ctxR, page: R } = await newPage();
    await open(R, 'entrar');
    await R.click('[data-tab=recuperar]');
    await R.fill('input[name=email]', email);
    await R.click('form button[type=submit]');
    await R.waitForSelector('[data-msg].ok');

    // A administração vê o pedido e cria a senha provisória
    const adm = `adm-${uid()}@teste.educamais.dev`;
    await createConfirmedUser('Ryan', adm, 'adminSenha1'); tornarAdmin(adm, 'Ryan');
    const { context: ctxM, page: M } = await newPage();
    await login(M, adm, 'adminSenha1');
    await go(M, 'admin/usuarios');
    await M.click('#pedidosSenha [data-action=senha]');
    await M.click('dialog [data-ok]');
    const provisoria = await M.innerText('#senhaProvisoria');
    assert.match(provisoria, /^[a-z]{4}-\d{4}-[a-z]{4}$/);
    await M.click('dialog button[type=submit]');
    await M.waitForSelector('#pedidosSenha', { state: 'detached' });
    await ctxM.close();

    await R.click('[data-tab=entrar]');
    await R.fill('input[name=email]', email); await R.fill('input[name=password]', provisoria);
    await R.click('form button[type=submit]');
    await R.waitForSelector('text=Crie uma nova senha', { timeout: 15000 });
    await R.fill('input[name=password]', pass2);
    await R.fill('input[name=password2]', pass2);
    await R.click('form button[type=submit]');
    await R.waitForSelector('html[data-view="inicio"]', { timeout: 15000 });
    await ctxR.close();

    const { context: ctxO, page: O } = await newPage();
    await open(O, 'entrar');
    await O.fill('input[name=email]', email); await O.fill('input[name=password]', pass1);
    await O.click('form button[type=submit]');
    await O.waitForSelector('[data-msg]:not([hidden])');
    assert.match(await O.innerText('[data-msg]'), /incorretos/);
    await O.fill('input[name=password]', pass2);
    await O.click('form button[type=submit]');
    await O.waitForSelector('html[data-view="inicio"]');
    await ctxO.close();
  });

  test('sair da conta remove os dados pessoais do aparelho', async () => {
    await go(A, 'conta');
    await A.click('[data-action=logout]');
    await A.waitForSelector('html[data-view="entrar"]');
    const dbs = await A.evaluate(async () => (await indexedDB.databases()).map(d => d.name));
    assert.ok(!dbs.some(n => /educa-mais:[0-9a-f]{8}-/.test(n)), 'banco local da conta deveria ter sido apagado: ' + dbs.join(','));
    assert.deepEqual(A.errors, []);
    await ctxA.close();
  });
});

describe('administração e permissões', () => {
  const adminEmail = `ryan-${uid()}@teste.educamais.dev`, studentEmail = `est-${uid()}@teste.educamais.dev`;
  let studentId;
  before(async () => {
    await createConfirmedUser('Ryan', adminEmail, 'adminSenha1');
    tornarAdmin(adminEmail, 'Ryan');
    studentId = await createConfirmedUser('Estudante', studentEmail, 'alunoSenha1');
  });

  test('estudante não vê nem acessa a administração', async () => {
    const { context, page } = await newPage();
    await login(page, studentEmail, 'alunoSenha1');
    assert.equal(await page.locator('#nav a[data-v=admin]').count(), 0);
    await go(page, 'admin');
    assert.equal(await page.getAttribute('html', 'data-view'), 'inicio');
    await context.close();
  });

  test('Ryan publica cores e foto de fundo para todos; quem não escolheu o seu visual recebe', async () => {
    const { context, page } = await newPage();
    await login(page, adminEmail, 'adminSenha1');
    await waitSynced(page, 60000);
    await go(page, 'perfil');
    await page.click('button.swatch[aria-label="Cor de fundo: #1b1035"]');
    const png = await page.screenshot({ clip: { x: 0, y: 0, width: 400, height: 300 } });
    await page.setInputFiles('#visual input[type=file]', { name: 'fundo.png', mimeType: 'image/png', buffer: png });
    await page.waitForSelector('html[data-fundo="foto"]');
    await page.click('button:has-text("Publicar meu visual para todos")');
    await page.click('dialog [data-ok]');
    await page.waitForSelector('button:has-text("Voltar ao original")', { timeout: 15000 });

    const { context: c2, page: s } = await newPage();
    await login(s, studentEmail, 'alunoSenha1');
    await s.waitForSelector('html[data-fundo="foto"]', { timeout: 60000 });
    assert.equal(await s.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()), '#1b1035');
    await go(s, 'perfil');
    assert.equal(await s.locator('button:has-text("Publicar meu visual para todos")').count(), 0, 'aluno não vê a parte da administração');
    await c2.close();

    await page.click('button:has-text("Voltar ao original")');
    await page.click('dialog [data-ok]');
    await page.waitForSelector('button:has-text("Voltar ao original")', { state: 'detached', timeout: 15000 });
    assert.equal(sql(`select count(*) from app_settings where key like 'visual.%'`), '0');
    assert.deepEqual(page.errors, []);
    await context.close();
  });

  test('Ryan acessa o painel, vê estatísticas, publica questão e bloqueia um usuário', async () => {
    const { context, page } = await newPage();
    await login(page, adminEmail, 'adminSenha1');
    assert.match(await page.innerText('#who'), /Ryan/);
    await go(page, 'admin');
    await page.waitForSelector('#adm .stat');
    assert.match(await page.innerText('#adm'), /usuários/);

    // Nova questão pelo editor
    await go(page, 'admin/questoes');
    await page.click('[data-action=newQ]');
    await page.selectOption('dialog [name=subject_id]', '5');
    const tag = uid();
    await page.fill('dialog [name=statement]', `Qual organela produz energia na célula? (teste e2e ${tag})`);
    await page.fill('dialog [name=opt0]', 'Ribossomo');
    await page.fill('dialog [name=opt1]', 'Mitocôndria');
    await page.check('dialog input[name=correct][value="1"]');
    await page.fill('dialog [name=explanation]', 'A mitocôndria realiza a respiração celular.');
    await page.selectOption('dialog [name=status]', 'published');
    await page.click('dialog button[type=submit]');
    await page.waitForSelector('dialog', { state: 'detached' });
    assert.equal(sql(`select count(*) from questions where statement like '%(teste e2e ${tag})' and status = 'published'`), '1');

    // Bloqueio
    await go(page, 'admin/usuarios');
    await page.fill('#us input[name=s]', 'Estudante');
    await page.click('#us button');
    await page.waitForTimeout(500);
    await page.click(`[data-action=block][data-id="${studentId}"]`);
    await page.fill('dialog input[name=r]', 'Teste de bloqueio');
    await page.click('dialog button[type=submit]');
    await page.waitForSelector(`[data-action=unblock][data-id="${studentId}"]`);
    assert.equal(sql(`select status from profiles where id = '${studentId}'`), 'blocked');
    assert.ok(+sql(`select count(*) from audit_log where action = 'user.block' and target_id = '${studentId}'`) >= 1);

    // Estudante bloqueado vê o aviso
    const { context: c2, page: s } = await newPage();
    await open(s, 'entrar');
    await s.fill('input[name=email]', studentEmail); await s.fill('input[name=password]', 'alunoSenha1');
    await s.click('form button[type=submit]');
    await s.waitForSelector('text=Conta bloqueada', { timeout: 15000 });
    assert.match(await s.innerText('#view'), /Teste de bloqueio/);
    await c2.close();

    await page.click(`[data-action=unblock][data-id="${studentId}"]`);
    await page.waitForSelector(`[data-action=block][data-id="${studentId}"]`);
    assert.deepEqual(page.errors, []);
    await context.close();
  });
});

describe('interface, segurança e offline', () => {
  test('modos de dispositivo: detecção automática e escolha manual', async () => {
    const { context, page } = await newPage({ context: { viewport: { width: 390, height: 800 } } });
    await entrarAluno(page);
    assert.equal(await page.getAttribute('html', 'data-device'), 'mobile');
    assert.ok(await page.locator('.bottom-nav').isVisible());
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    assert.equal(overflow, false, 'não pode haver rolagem horizontal no celular');
    await page.setViewportSize({ width: 900, height: 800 }); await page.waitForTimeout(300);
    assert.equal(await page.getAttribute('html', 'data-device'), 'tablet');
    await page.setViewportSize({ width: 1300, height: 800 }); await page.waitForTimeout(300);
    assert.equal(await page.getAttribute('html', 'data-device'), 'desktop');
    // Na versão 2.0 a tela se ajusta sozinha ao tamanho (sem escolha manual de modo)
    assert.equal(await page.locator('.bottom-nav').isVisible(), false);
    await context.close();
  });

  test('texto malicioso não executa código (XSS)', async () => {
    const { context, page } = await newPage();
    await entrarAluno(page);
    await go(page, 'anotacoes');
    await page.click('[data-action=new]');
    await page.fill('#noteTitle', '<img src=x onerror="window.__xss=1">');
    await page.fill('#noteBody', '<script>window.__xss=2</script>');
    await page.waitForTimeout(800);
    await go(page, 'inicio'); await go(page, 'anotacoes');
    assert.equal(await page.evaluate(() => window.__xss), undefined);
    assert.match(await page.innerText('.note-item'), /<img src=x/);
    await context.close();
  });

  test('funciona offline depois da primeira visita (service worker)', async () => {
    const { context, page } = await newPage({ sw: true });
    await entrarAluno(page);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload(); await page.waitForSelector('html[data-ready="1"]');
    await context.setOffline(true);
    await page.reload(); await page.waitForSelector('html[data-ready="1"]', { timeout: 15000 });
    await go(page, 'questoes');
    assert.match(await page.innerText('#view'), /questões encontradas/);
    await context.close();
  });

  test('o modo offline nunca guarda respostas do servidor nem outras páginas no lugar do início', async () => {
    const { context, page } = await newPage({ sw: true });
    await entrarAluno(page);
    await page.evaluate(async () => { await navigator.serviceWorker.ready; const c = await caches.open('educa-mais-com-defeito'); await c.put('/rest/v1/notes?select=id', new Response('[]')); });
    await page.reload(); await page.waitForSelector('html[data-ready="1"]');
    await page.goto(BASE + 'privacidade.html'); await page.goto(BASE + 'criar-senha.html');
    await open(page);
    const r = await page.evaluate(async () => {
      const a = await (await fetch('/rest/v1/plans?select=id')).text(), b = await (await fetch('/rest/v1/plans?select=name')).text();
      const k = (await caches.keys()).find(x => x.startsWith('educa-mais-') && x !== 'educa-mais-com-defeito'), c = await caches.open(k);
      return { iguais: a === b, controla: !!navigator.serviceWorker.controller, servidor: (await c.keys()).filter(x => /\/v1\//.test(x.url)).length, inicio: await (await c.match('./')).text() };
    });
    assert.deepEqual([r.controla, r.iguais, r.servidor], [true, false, 0]);
    assert.match(r.inicio, /js\/main\.js/);
    await context.close();
  });

  test('a política de segurança (CSP) não bloqueia nada do próprio app', async () => {
    const { context, page } = await newPage();
    const csp = [];
    page.on('console', m => { if (/Content Security Policy/i.test(m.text())) csp.push(m.text()); });
    await entrarAluno(page);
    for (const v of ['inicio', 'estudar', 'praticar', 'questoes', 'desafio', 'erros', 'flashcards', 'cronograma', 'foco', 'anotacoes', 'progresso', 'progresso/horas', 'progresso/conquistas', 'redacao', 'aulas', 'duvidas', 'materiais', 'perfil', 'conta']) await go(page, v);
    assert.deepEqual(csp, []);
    assert.deepEqual(page.errors, []);
    await context.close();
  });
});

describe('telas de estudo', () => {
  test('cronograma cabe no tablet e no computador, e o automático gera tarefas', async () => {
    const { context, page } = await newPage({ context: { viewport: { width: 1024, height: 800 } } });
    await entrarAluno(page);
    await go(page, 'cronograma');
    await page.click('[data-action=gerar]');
    await page.waitForSelector('.modal-bg');
    await page.click('.modal-foot .btn.primary');
    await page.waitForSelector('.modal-bg', { state: 'detached' });
    await page.waitForSelector('.task');
    const larguras = await page.$$eval('.task', els => els.slice(0, 5).map(e => e.getBoundingClientRect().width));
    assert.ok(larguras.every(w => w >= 180), 'cada tarefa precisa de espaço para ler: ' + larguras.join(','));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    assert.equal(overflow, false);
    assert.deepEqual(page.errors, []);
    await context.close();
  });

  test('aluno envia dúvida para a professora e vê na lista', async () => {
    const { context, page } = await newPage();
    await entrarAluno(page);
    await go(page, 'duvidas');
    await page.fill('#nova textarea[name=body]', 'Não entendi porcentagem sucessiva, pode explicar?');
    await page.click('#nova button[type=submit]');
    await page.waitForSelector('text=Aguardando resposta');
    assert.deepEqual(page.errors, []);
    await context.close();
  });
});

describe('tempo de estudo', () => {
  const abrirQuestao = async page => { await go(page, 'questoes'); await page.click('[data-action=open]'); await page.waitForSelector('.opt'); };

  test('mede o app aberto e as questões, mostra na Sala de foco e guarda na conta', async () => {
    const { context, page } = await newPage();
    await entrarAluno(page);
    await abrirQuestao(page);
    await page.waitForTimeout(7000);
    await go(page, 'foco');
    await page.click('.seg button:has-text("Tempo de estudo")');
    await page.waitForSelector('#tempoTotais');
    const hoje = await page.innerText('#tempoTotais tbody tr:first-child');
    assert.match(hoje, /Hoje\s+(\d+ s|\d+ min)\s+([7-9]|[1-5]\d) s\s+([7-9]|[1-5]\d) s\s+1/);
    assert.match(await page.innerText('#tempoHorarios'), /aberto agora/);
    await page.click('.seg button:has-text("2 anos")');
    await page.waitForSelector('.tg-col');
    await waitSynced(page, 20000);
    const id = await page.evaluate(() => Object.keys(localStorage).find(k => k.startsWith('em:uso:')).split(':')[2]);
    assert.equal(sql(`select count(*) from app_usage where user_id = '${id}' and kind = 'questoes'`), '1');
    // Sair da conta envia o que faltava e não deixa os dados neste aparelho
    await go(page, 'conta');
    await page.click('[data-action=logout]');
    await page.waitForSelector('html[data-view="entrar"]');
    assert.equal(sql(`select count(*) from app_usage where user_id = '${id}' and kind = 'aberto'`), '1');
    assert.ok(!(await page.evaluate(async () => (await indexedDB.databases()).map(d => d.name))).includes('educa-mais:' + id));
    assert.deepEqual(page.errors, []);
    await context.close();
  });

  test('sem internet o tempo continua sendo contado no aparelho e sincroniza na volta', async () => {
    const { context, page } = await newPage();
    await entrarAluno(page);
    await abrirQuestao(page);
    await page.waitForTimeout(6000);
    await go(page, 'foco');           // sem o service worker, a tela precisa ter sido aberta antes
    await context.setOffline(true);   // também funciona sem internet
    await go(page, 'foco/tempo');
    assert.match(await page.innerText('#tempoTotais'), /Hoje/);
    await context.setOffline(false);
    await waitSynced(page, 30000);
    await go(page, 'anotacoes');
    await go(page, 'foco/tempo');
    assert.match(await page.innerText('#tempoResumo'), /([6-9]|[1-9]\d) s\s+fazendo questões/);
    await context.close();
  });
});
