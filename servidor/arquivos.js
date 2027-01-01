// Arquivos enviados: imagens de questões, materiais e vídeos curtos de aulas. Endereços em /storage/v1/object/.
// O conteúdo fica no Workers KV (grátis até 1 GB no total e 25 MB por arquivo); a ficha de cada um, na tabela "arquivos".
import { Erro, responder, linha, cmd, agora, daqui, CORS } from './comum.js';
import { lerQuestao, liberado } from './contexto.js';
import { assinar, abrir } from './contas.js';

/** Arquivo grande fica dividido em pedaços deste tamanho (nome#0, nome#1...). */
export const PEDACO = 8 * 1048576;
const MB = 1048576, IMAGEM = /^image\/(png|jpeg|webp|gif)$/;
const BALDES = {
  'question-images': { max: 2 * MB, tipo: IMAGEM },
  materials: { max: 24 * MB, tipo: /^(application\/(pdf|zip|epub\+zip|msword|vnd\.[\w.+-]+)|image\/(png|jpeg|webp|gif)|text\/(plain|csv)|audio\/[\w.+-]+|video\/(mp4|webm))$/ },
  aulas: { max: 24 * MB, tipo: /^(video\/(mp4|webm|quicktime|ogg)|audio\/[\w.+-]+|application\/pdf)$/ }
};
const NOME = /^(?!.*\.\.)[A-Za-z0-9_][A-Za-z0-9/_.-]{1,199}$/;

async function podeLer(c, balde, nome) {
  if (!c.uid) return false;
  if (c.pode('content.manage')) return true;
  if (balde === 'question-images') {
    if (!c.ativo) return false;
    if (!nome.startsWith('t/') || nome.split('/')[1] === c.uid) return true;
    return !!(await linha(c.db, `SELECT 1 FROM questions q WHERE q.image_path = ? AND ${lerQuestao(c, 'q')} LIMIT 1`, nome));
  }
  if (balde === 'materials') return !!(await linha(c.db, `SELECT 1 FROM material_access_log l JOIN materials m ON m.id = l.material_id WHERE l.user_id = ?1 AND l.accessed_at > ?2 AND m.storage_path = ?3 LIMIT 1`, c.uid, daqui(-12e4), nome));
  return !!(await linha(c.db, `SELECT 1 FROM lessons l WHERE l.video_provider = 'arquivo' AND l.video_ref = ? AND l.status = 'published' AND ${liberado('lesson', 'l', 'access', c.uid, c.perfil)} LIMIT 1`, nome));
}
const podeGravar = (c, balde, nome) => c.pode('content.manage') || (balde === 'question-images' && c.professor && nome.startsWith(`t/${c.uid}/`));

async function entregar(env, balde, nome, req) {
  const f = await linha(env.DB, 'SELECT tipo, tamanho, pedacos FROM arquivos WHERE balde = ? AND nome = ?', balde, nome);
  if (f?.pedacos) return emPedacos(env, `${balde}/${nome}`, f, req);
  const corpo = f && await env.ARQUIVOS.get(`${balde}/${nome}`, 'arrayBuffer');
  if (!corpo) return naoAchei();
  const cab = { ...CORS, 'content-type': f.tipo, 'cache-control': 'private, max-age=3600', 'accept-ranges': 'bytes', 'x-content-type-options': 'nosniff' };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || '');   // os vídeos no iPhone pedem em pedaços
  if (!m || (!m[1] && !m[2])) return new Response(corpo, { headers: cab });
  const ini = m[1] ? +m[1] : Math.max(corpo.byteLength - +m[2], 0), fim = m[1] && m[2] ? Math.min(+m[2], corpo.byteLength - 1) : corpo.byteLength - 1;
  if (ini > fim) return new Response(null, { status: 416, headers: { ...cab, 'content-range': `bytes */${corpo.byteLength}` } });
  return new Response(corpo.slice(ini, fim + 1), { status: 206, headers: { ...cab, 'content-range': `bytes ${ini}-${fim}/${corpo.byteLength}` } });
}
/** Cada resposta entrega no máximo um pedaço (206): os navegadores pedem o resto sozinhos enquanto o vídeo toca. */
async function emPedacos(env, chave, f, req) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || ''), total = f.tamanho;
  const cab = { ...CORS, 'content-type': f.tipo, 'cache-control': 'private, max-age=3600', 'accept-ranges': 'bytes', 'x-content-type-options': 'nosniff' };
  const ini = m?.[1] ? +m[1] : m?.[2] ? Math.max(total - +m[2], 0) : 0, n = Math.floor(ini / PEDACO);
  if (ini >= total) return new Response(null, { status: 416, headers: { ...cab, 'content-range': `bytes */${total}` } });
  const fim = Math.min(m?.[1] && m[2] ? +m[2] : total - 1, (n + 1) * PEDACO - 1, total - 1);
  const corpo = await env.ARQUIVOS.get(`${chave}#${n}`, 'arrayBuffer');
  if (!corpo || fim < ini) return naoAchei();
  return new Response(corpo.slice(ini - n * PEDACO, fim - n * PEDACO + 1), { status: 206, headers: { ...cab, 'content-range': `bytes ${ini}-${fim}/${total}` } });
}
const naoAchei = () => responder({ statusCode: '404', error: 'not_found', message: 'Object not found' }, 404);
const negado = () => responder({ statusCode: '403', error: 'Unauthorized', message: 'new row violates row-level security policy' }, 403);

async function enviar(c, balde, nome, req) {
  if (!podeGravar(c, balde, nome)) return negado();
  const { max, tipo } = BALDES[balde], grande = () => responder({ statusCode: '413', error: 'Payload too large', message: `O arquivo passa de ${max / MB} MB.` }, 413);
  if (+req.headers.get('content-length') > max + 1e5) return grande();
  let corpo, mime = req.headers.get('content-type') || '';
  if (mime.startsWith('multipart/form-data')) {
    const f = [...(await req.formData()).values()].find(v => typeof v !== 'string');
    if (!f) throw new Erro('Arquivo não recebido.', '22023');
    corpo = await f.arrayBuffer(); mime = f.type;
  } else corpo = await req.arrayBuffer();
  mime = mime.split(';')[0].trim().toLowerCase();
  if (corpo.byteLength > max) return grande();
  if (!corpo.byteLength || !tipo.test(mime)) return responder({ statusCode: '415', error: 'invalid_mime_type', message: 'Tipo de arquivo não aceito.' }, 415);
  if (await linha(c.db, 'SELECT 1 FROM arquivos WHERE balde = ? AND nome = ?', balde, nome)) return responder({ statusCode: '409', error: 'Duplicate', message: 'The resource already exists' }, 409);
  await c.env.ARQUIVOS.put(`${balde}/${nome}`, corpo);
  await cmd(c.db, 'INSERT INTO arquivos VALUES (?, ?, ?, ?, ?, ?, 0)', balde, nome, mime, corpo.byteLength, c.uid, agora()).run();
  return responder({ Key: `${balde}/${nome}`, Id: `${balde}/${nome}` });
}

export async function arquivos(c, caminho, url, req) {
  const p = caminho.split('/').map(decodeURIComponent);
  if (p.shift() !== 'object') return naoAchei();
  const assinado = p[0] === 'sign'; if (assinado) p.shift();
  if (['authenticated', 'info'].includes(p[0])) p.shift();
  const balde = p.shift(), nome = p.join('/');
  if (!Object.hasOwn(BALDES, balde || '')) return naoAchei();

  if (req.method === 'DELETE') {
    const nomes = nome ? [nome] : ((await req.json()).prefixes || []).slice(0, 100), feitos = [];
    for (const n of nomes) {
      if (!NOME.test(n) || !podeGravar(c, balde, n)) continue;
      const f = await linha(c.db, 'SELECT pedacos FROM arquivos WHERE balde = ? AND nome = ?', balde, n);
      for (let i = 0; i < (f?.pedacos || 0); i++) await c.env.ARQUIVOS.delete(`${balde}/${n}#${i}`);
      await c.env.ARQUIVOS.delete(`${balde}/${n}`); await cmd(c.db, 'DELETE FROM arquivos WHERE balde = ? AND nome = ?', balde, n).run(); feitos.push({ name: n });
    }
    return responder(feitos);
  }
  if (!NOME.test(nome)) return naoAchei();
  if (assinado && req.method === 'GET') {
    const d = await abrir(c.env, url.searchParams.get('token'));
    return d?.arquivo === `${balde}/${nome}` ? entregar(c.env, balde, nome, req) : responder({ statusCode: '400', error: 'InvalidJWT', message: 'Link expirado.' }, 400);
  }
  if (assinado && req.method === 'POST') {
    if (!(await podeLer(c, balde, nome)) || !(await linha(c.db, 'SELECT 1 FROM arquivos WHERE balde = ? AND nome = ?', balde, nome))) return naoAchei();
    const seg = Math.min(Math.max(+(await req.json()).expiresIn || 60, 1), 86400);
    const token = await assinar(c.env, { arquivo: `${balde}/${nome}`, exp: Math.floor(Date.now() / 1000) + seg });
    return responder({ signedURL: `/object/sign/${balde}/${nome}?token=${token}` });
  }
  if (req.method === 'GET') return (await podeLer(c, balde, nome)) ? entregar(c.env, balde, nome, req) : naoAchei();
  if (req.method === 'POST' && c.uid) return enviar(c, balde, nome, req);
  return negado();
}
