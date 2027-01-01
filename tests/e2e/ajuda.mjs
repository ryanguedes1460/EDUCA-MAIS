// Ajudantes dos testes de ponta a ponta (navegador real + servidor novo com banco na memória).
import { chromium } from 'playwright';
import { criarUsuario, servidor, sql, tornarAdmin } from '../integracao/ambiente.mjs';
import { startServer } from '../../scripts/servidor.mjs';

export { servidor, sql, tornarAdmin };
export const PORT = +process.env.PORTA_E2E || 8123;
export const BASE = `http://127.0.0.1:${PORT}/`;

let server, browser;
export async function setup() {
  server = await startServer(PORT, servidor);
  browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  return browser;
}
export async function teardown() { await browser?.close(); server?.close(); }

/** Novo contexto (como outro navegador/aparelho), com coleta de erros. */
export async function newPage(opts = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 850 }, serviceWorkers: opts.sw ? 'allow' : 'block', ...opts.context });
  // Adia a pergunta "Meu objetivo" do primeiro acesso (botão "responder depois"), que não é o assunto destes testes
  await context.addInitScript(() => { try { localStorage.setItem('em:objetivo-depois', String(Date.now())); } catch {} });
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', e => page.errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|status of 4\d\d/.test(m.text())) page.errors.push(m.text()); });
  return { context, page };
}

export async function open(page, hash = '') {
  await page.goto(BASE + '#' + (hash || 'inicio'));
  await page.waitForSelector('html[data-ready="1"]', { timeout: 15000 });
}

export async function go(page, hash) {
  await page.evaluate(h => { location.hash = h; }, hash);
  await page.waitForTimeout(300);
  // Com o banco grande, a primeira tela depois de abrir o app pode levar um pouco mais para montar
  await page.waitForFunction(() => !/^(Carregando…)?$/.test((document.querySelector('#view')?.innerText || '').trim()), null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(100);
}

/** Espera a sincronização terminar (chip "Sincronizado" sem pendências). */
export async function waitSynced(page, timeout = 15000) {
  await page.waitForFunction(() => /^Sincronizado$/.test(document.querySelector('#syncLabel')?.textContent || ''), null, { timeout });
}

export async function login(page, email, password) {
  await open(page, 'entrar');
  await page.fill('input[name=email]', email);
  await page.fill('input[name=password]', password);
  await page.click('form button[type=submit]');
  await page.waitForSelector('html[data-view="inicio"]', { timeout: 15000 });
}

export const createConfirmedUser = criarUsuario;
