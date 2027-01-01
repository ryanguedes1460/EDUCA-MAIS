// Servidor do Educa Mais no Cloudflare (Pages Functions): contas, dados e arquivos.
// O site chama os mesmos endereços de antes (/auth/v1, /rest/v1, /storage/v1), agora neste mesmo domínio.
// Só esses endereços passam por aqui; as páginas e as questões são arquivos estáticos (veja _routes.json em scripts/publicar.mjs).
import { CORS, Erro, responder, traduzErro } from './comum.js';
import { contexto } from './contexto.js';
import { contas, identificar } from './contas.js';
import { rest } from './rest.js';
import { funcao } from './funcoes.js';
import { arquivos } from './arquivos.js';

export async function atender(req, env) {
  const url = new URL(req.url);
  const m = /^\/(auth|rest|storage)\/v1\/(.+?)\/?$/.exec(url.pathname);
  if (!m) return null;
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  try {
    if (m[1] === 'auth') return await contas(env, m[2], url, req);
    const c = await contexto(env, (await identificar(env, req))?.sub);
    if (m[1] === 'storage') return await arquivos(c, m[2], url, req);
    if (m[2].startsWith('rpc/')) return await funcao(c, m[2].slice(4), url, req);
    return await rest(c, m[2], url, req);
  } catch (e) {
    const x = traduzErro(e instanceof SyntaxError ? new Erro('Pedido inválido.', '22P02') : e);
    return responder(m[1] === 'auth' ? { code: x.status, error_code: x.code, msg: x.message } : { code: x.code, message: x.message, details: null, hint: null }, x.status);
  }
}

export default {
  async fetch(req, env) { return (await atender(req, env)) || env.ASSETS.fetch(req); }
};
