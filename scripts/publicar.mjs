// Monta em dist/ só o que precisa ir ao ar: os arquivos do site e o servidor (sem testes e scripts).
//   node scripts/publicar.mjs
// O Cloudflare Pages roda este comando a cada mudança na main e publica a pasta dist/.
// SITE_URL (opcional) é o endereço público, usado no canonical, no compartilhamento e no sitemap.
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const ENDERECO_NO_CODIGO = 'https://ryanguedes1460.github.io/EDUCA-MAIS/';
const ITENS = ['index.html', 'criar-senha.html', 'privacidade.html', 'sw.js', 'config.js', 'manifest.webmanifest', 'sitemap.xml', 'css', 'js', 'vendor', 'vendor-extra', 'icons', 'img', 'conteudo'];

export function publicar(destino = join(ROOT, 'dist'), siteUrl = process.env.SITE_URL || 'https://educa-mais.pages.dev/') {
  const url = siteUrl.replace(/\/*$/, '/');
  rmSync(destino, { recursive: true, force: true });
  mkdirSync(destino, { recursive: true });
  for (const item of ITENS) cpSync(join(ROOT, item), join(destino, item), { recursive: true });
  for (const f of ['index.html', 'sitemap.xml']) {
    writeFileSync(join(destino, f), readFileSync(join(ROOT, f), 'utf8').replaceAll(ENDERECO_NO_CODIGO, url));
  }
  writeFileSync(join(destino, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${url}sitemap.xml\n`);
  // Sem um 404.html, o Pages responde a página inicial no lugar de qualquer arquivo que falte.
  writeFileSync(join(destino, '404.html'), '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Página não encontrada · Educa Mais</title><body style="font-family:system-ui;text-align:center;padding:15vh 20px"><h1>Página não encontrada</h1><p><a href="/">Voltar ao Educa Mais</a></p></body></html>\n');
  writeFileSync(join(destino, '_headers'), `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Strict-Transport-Security: max-age=31536000
  Permissions-Policy: camera=(self), microphone=(self), display-capture=(self), geolocation=(), payment=()
  Content-Security-Policy: frame-ancestors 'none'
/sw.js
  Cache-Control: no-cache
/config.js
  Cache-Control: no-cache
`);
  // O servidor: o Pages junta os arquivos de _worker.js/ em um programa só.
  mkdirSync(join(destino, '_worker.js'));
  for (const f of readdirSync(join(ROOT, 'servidor')).filter(f => f.endsWith('.js'))) cpSync(join(ROOT, 'servidor', f), join(destino, '_worker.js', f));
  // Só estes endereços contam no limite de pedidos do servidor; o resto são arquivos, sem limite.
  writeFileSync(join(destino, '_routes.json'), JSON.stringify({ version: 1, include: ['/auth/v1/*', '/rest/v1/*', '/storage/v1/*'], exclude: [] }));
  return url;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  console.log('dist/ pronto para', publicar());
}
