// Servidor para testar o app inteiro no computador: o site e o servidor novo, com um banco na memória.
//   node scripts/servidor.mjs            → http://127.0.0.1:8080 (os dados somem ao fechar)
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { atender } from '../servidor/index.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PORT = +process.env.PORT || 8080;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.md': 'text/plain; charset=utf-8' };
const BLOCK = /^\/(node_modules|tests|supabase|servidor|scripts|\.git)(\/|$)/;

async function api(req, res, env) {
  const partes = []; for await (const p of req) partes.push(p);
  const r = await atender(new Request(new URL(req.url, 'http://127.0.0.1'), { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(partes) }), env);
  if (!r) return false;
  res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer())); return true;
}
export function startServer(port = PORT, env = null) {
  const server = createServer(async (req, res) => {
    try {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (env && /^\/(auth|rest|storage)\/v1\//.test(p) && await api(req, res, env)) return;
      if (BLOCK.test(p)) { res.writeHead(404); return res.end(); }
      if (p.endsWith('/')) p += 'index.html';
      const file = normalize(join(ROOT, p));
      if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
      await stat(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' });
      res.end(await readFile(file));
    } catch (e) { if (e?.code !== 'ENOENT') console.error(e); if (!res.headersSent) res.writeHead(404); res.end('não encontrado'); }
  });
  return new Promise(r => server.listen(port, '127.0.0.1', () => r(server)));
}
export async function ambienteLocal() {
  const { abrirBanco, abrirArquivos } = await import('../tests/apoio/d1.mjs');
  return { DB: abrirBanco({ grande: true }), ARQUIVOS: abrirArquivos(), SEGREDO: 'segredo-so-para-testes-no-computador-0123456789' };
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) startServer(PORT, await ambienteLocal()).then(() => console.log(`Educa Mais em http://127.0.0.1:${PORT} (banco na memória)`));
