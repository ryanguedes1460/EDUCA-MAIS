// Contas: cadastro, entrada, renovação e saída. Endereços em /auth/v1/ no formato que a biblioteca do site espera.
//
// Senha: o aparelho faz o cálculo pesado (js/core/senha.js) e manda só o resultado. Aqui guardamos sal + resumo dele.
// Sessão: uma chave de acesso que vale 1 hora (assinada com SEGREDO) e uma de renovação, que muda a cada uso.
import { donoAntigo, manterSituacao, guardarCopia, AGUARDANDO } from './migracao.js';
import { Erro, responder, linha, cmd, agora, daqui, uuid, contarUso, cortar, UUID, DIA } from './comum.js';

const HORA = 3600, txt = new TextEncoder();
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), x => x.charCodeAt(0));
const aleatorio = n => b64(crypto.getRandomValues(new Uint8Array(n)));
const resumo = async s => b64(await crypto.subtle.digest('SHA-256', txt.encode(s)));
export function iguais(a, b) {
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

// ---------- assinatura (chave de acesso e links de arquivos) ----------
let chaves = {};
function chave(env) {
  if (!env.SEGREDO || env.SEGREDO.length < 32) throw new Error('SEGREDO não configurado');
  return chaves[env.SEGREDO] ||= crypto.subtle.importKey('raw', txt.encode(env.SEGREDO), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
const CAB = b64(txt.encode('{"alg":"HS256","typ":"JWT"}'));
export async function assinar(env, dados) {
  const s = CAB + '.' + b64(txt.encode(JSON.stringify(dados)));
  return s + '.' + b64(await crypto.subtle.sign('HMAC', await chave(env), txt.encode(s)));
}
/** Devolve os dados se a assinatura e a validade estiverem certas; senão, null. */
export async function abrir(env, t) {
  try {
    const [cab, corpo, ass] = String(t).split('.');
    if (cab !== CAB || !ass || !(await crypto.subtle.verify('HMAC', await chave(env), deB64(ass), txt.encode(`${cab}.${corpo}`)))) return null;
    const d = JSON.parse(new TextDecoder().decode(deB64(corpo)));
    return d.exp > Date.now() / 1000 ? d : null;
  } catch { return null; }
}

// ---------- senha ----------
const FORMATO = /^v1\.[A-Za-z0-9+/]{43}=$/;
export async function guardarSenha(senha) {
  if (!FORMATO.test(senha || '')) throw new Erro('Atualize a página e tente de novo.', 'weak_password', 422);
  const sal = aleatorio(16);
  return `${sal}.${await resumo(sal + senha)}`;
}
async function confere(senha, guardada) {
  const [sal, r] = String(guardada || 'x.x').split('.');
  return iguais(await resumo(sal + senha), r) && FORMATO.test(senha || '');
}

// ---------- respostas ----------
const falha = (status, codigo, msg) => responder({ code: status, error_code: codigo, msg }, status);
const EMAIL = /^[^\s@"<>,;:\\()[\]]+@[^\s@"<>,;:\\()[\]]+\.[^\s@"<>,;:\\()[\]]{2,}$/;
const publico = u => ({
  id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, email_confirmed_at: u.criado_em, last_sign_in_at: u.ultimo_login,
  app_metadata: { provider: 'email' }, user_metadata: JSON.parse(u.dados || '{}'), identities: [], created_at: u.criado_em, updated_at: u.criado_em
});
async function entregarSessao(env, u, sessao, renovacao) {
  const exp = Math.floor(Date.now() / 1000) + HORA;
  return responder({
    access_token: await assinar(env, { sub: u.id, email: u.email, role: 'authenticated', aud: 'authenticated', session_id: sessao, exp }),
    token_type: 'bearer', expires_in: HORA, expires_at: exp, refresh_token: `${sessao}.${renovacao}`, user: publico(u)
  });
}
async function abrirSessao(env, u) {
  const id = uuid(), renovacao = aleatorio(24), t = agora();
  await env.DB.batch([
    cmd(env.DB, 'INSERT INTO sessoes (id, user_id, chave, criada_em, usada_em) VALUES (?1, ?2, ?3, ?4, ?4)', id, u.id, await resumo(renovacao), t),
    cmd(env.DB, 'UPDATE usuarios SET ultimo_login = ?1 WHERE id = ?2', t, u.id)]);
  return entregarSessao(env, { ...u, ultimo_login: t }, id, renovacao);
}

// ---------- limites contra tentativas em massa ----------
const quem = async (env, req) => 'ip:' + (await resumo((env.SEGREDO || '') + (req.headers.get('cf-connecting-ip') || 'local'))).slice(0, 22);
async function passou(env, chave, max, seg) { return (await contarUso(env.DB, chave, seg).all()).results[0].usos > max; }
async function usos(env, chave, seg) {
  const r = await linha(env.DB, 'SELECT janela, usos FROM limites WHERE chave = ?', chave);
  return r && r.janela === Math.floor(Date.now() / 1000 / seg) ? r.usos : 0;
}
const muitas = () => falha(429, 'over_request_rate_limit', 'Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.');

// ---------- cadastro ----------
export async function criarConta(db, { id = uuid(), email, senha, senhaPronta, dados = {} }) {
  email = String(email || '').trim().toLowerCase();
  if (!EMAIL.test(email) || email.length > 254) throw new Erro('E-mail inválido.', 'validation_failed', 422);
  let nome = cortar(String(dados.display_name || '').replace(/[<>\u0000-\u001f]/g, '').trim(), 60);
  if (!nome) nome = cortar(email.split('@')[0], 60);
  const perfil = ['enem', 'medio', 'fundamental', 'concurso'].includes(dados.study_profile) ? dados.study_profile : 'enem';
  const pedido = dados.account_type === 'professor' ? 'teacher' : 'student';
  const u = { id, email, senha: senhaPronta || await guardarSenha(senha), criado_em: agora(), ultimo_login: null, dados: JSON.stringify({ display_name: nome, study_profile: perfil, account_type: pedido === 'teacher' ? 'professor' : 'aluno', ...idadeInformada(dados) }) };
  // A Comunidade (conversa com outras pessoas) só começa ligada para quem informou ter 18 anos ou mais; para os outros, a administração decide.
  const partes = dados.idade === 'maior' ? '[]' : '["comunidade"]';
  await db.batch([
    cmd(db, 'INSERT INTO usuarios (id, email, senha, dados, criado_em) VALUES (?1, ?2, ?3, ?4, ?5)', u.id, u.email, u.senha, u.dados, u.criado_em),
    // Sempre "student": ninguém vira administrador nem professor pelo cadastro.
    cmd(db, 'INSERT INTO profiles (id, display_name, study_profile, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?4)', u.id, nome, perfil, u.criado_em),
    cmd(db, 'INSERT INTO user_settings (user_id, updated_at, synced_at) VALUES (?1, ?2, ?2)', u.id, u.criado_em),
    cmd(db, `INSERT INTO student_controls (user_id, pending, requested_role, blocked_features, updated_at) SELECT ?1, EXISTS (SELECT 1 FROM app_settings WHERE key = 'liberacao_manual' AND value = 'true'), ?2, ?3, ?4`, u.id, pedido, partes, u.criado_em)]);
  return u;
}
const texto = (v, n) => cortar(String(v ?? '').replace(/[<>\u0000-\u001f]/g, '').trim(), n);
/** Idade, responsável (menores de 18) e aceite do aviso de privacidade, como informados no cadastro. */
function idadeInformada(d) {
  if (d.idade === 'maior') return { idade: 'maior', aceite: d.aceite };
  if (d.idade === 'menor') return { idade: 'menor', responsavel: texto(d.responsavel, 60), responsavel_contato: texto(d.responsavel_contato, 120), aceite: d.aceite };
  return {};
}
/** Versão do aviso em privacidade.html. Ao mudar o aviso, mude a data nos dois lugares. */
export const AVISO = '2027-01-01';
function conferirAceite(d) {
  if (d.aviso !== AVISO || !['maior', 'menor'].includes(d.idade)) throw new Erro('Feche e abra a página de novo para atualizar o cadastro.', 'validation_failed', 422);
  if (d.idade === 'menor' && (texto(d.responsavel, 60).length < 3 || !/@|(\d\D*){10}/.test(texto(d.responsavel_contato, 120)))) throw new Erro('Informe o nome e o telefone (com DDD) ou e-mail do responsável.', 'validation_failed', 422);
  return { ...d, aceite: { aviso: AVISO, em: agora() } };
}
async function cadastrar(env, req) {
  const b = await req.json();
  const aberto = await linha(env.DB, "SELECT value FROM app_settings WHERE key = 'cadastro_aberto'");
  if (aberto?.value === 'false') return falha(422, 'signup_disabled', 'O cadastro está fechado no momento.');
  if (await passou(env, await quem(env, req) + ':cadastro', 30, HORA)) return muitas();
  if (await linha(env.DB, 'SELECT 1 FROM usuarios WHERE email = ?', String(b.email || '').trim().toLowerCase())) return falha(422, 'user_already_exists', 'User already registered');
  const u = await criarConta(env.DB, { email: b.email, senha: b.password, dados: conferirAceite(b.data || {}) });
  return abrirSessao(env, u);
}

// ---------- entrada e renovação ----------
async function entrar(env, req) {
  const b = await req.json(), email = String(b.email || '').trim().toLowerCase();
  const porEmail = 'senha:' + cortar(email, 254), porIp = await quem(env, req) + ':senha';
  if (await usos(env, porEmail, 900) >= 10 || await usos(env, porIp, 900) >= 100) return muitas();
  const u = await linha(env.DB, 'SELECT * FROM usuarios WHERE email = ?', email);
  if (!(await confere(b.password, u?.senha)) || !u) {
    await env.DB.batch([contarUso(env.DB, porEmail, 900), contarUso(env.DB, porIp, 900)]);
    return falha(400, 'invalid_credentials', 'Invalid login credentials');
  }
  return abrirSessao(env, u);
}
async function renovar(env, req) {
  const ruim = () => falha(400, 'refresh_token_not_found', 'Invalid Refresh Token: Refresh Token Not Found');
  const [id, segredo] = String((await req.json()).refresh_token || '').split('.');
  if (!UUID.test(id) || !segredo) return ruim();
  const s = await linha(env.DB, 'SELECT s.*, s.id AS sessao, u.email, u.dados, u.criado_em, u.ultimo_login FROM sessoes s JOIN usuarios u ON u.id = s.user_id WHERE s.id = ?', id);
  if (!s) return ruim();
  const r = await resumo(segredo), atual = iguais(r, s.chave);
  // A chave anterior ainda vale enquanto a nova não for usada: a resposta pode ter se perdido no caminho (internet instável).
  if (!atual && !(s.chave_anterior && iguais(r, s.chave_anterior)) || s.usada_em < daqui(-120 * DIA)) {
    await cmd(env.DB, 'DELETE FROM sessoes WHERE id = ?', id).run();   // chave antiga reaproveitada: encerra por segurança
    return ruim();
  }
  const nova = aleatorio(24);
  await cmd(env.DB, 'UPDATE sessoes SET chave = ?1, chave_anterior = ?2, usada_em = ?3 WHERE id = ?4', await resumo(nova), r, agora(), id).run();
  return entregarSessao(env, { id: s.user_id, email: s.email, dados: s.dados, criado_em: s.criado_em, ultimo_login: s.ultimo_login }, id, nova);
}

/**
 * Link pessoal de uso único para criar a senha (criar-senha.html). Em "guardados": chave 'convite:' + resumo do código,
 * valor = id da pessoa, em = até quando vale. Sem "password", só diz de quem é; com ela, gasta o link e troca a senha.
 */
async function convite(env, req) {
  if (await passou(env, await quem(env, req) + ':convite', 30, HORA)) return muitas();
  const b = await req.json(), chave = 'convite:' + await resumo(String(b.token || ''));
  const vencido = () => falha(404, 'invite_not_found', 'Este link já foi usado ou venceu. Peça um novo à administração.');
  if (b.password === undefined) {
    const u = await linha(env.DB, 'SELECT u.email, p.display_name AS nome FROM guardados g JOIN usuarios u ON u.id = g.valor JOIN profiles p ON p.id = u.id WHERE g.chave = ? AND g.em > ?', chave, agora());
    return u ? responder(u) : vencido();
  }
  const senha = await guardarSenha(b.password);
  const gasto = await linha(env.DB, 'DELETE FROM guardados WHERE chave = ? AND em > ? RETURNING valor', chave, agora());
  if (!gasto) return vencido();
  const u = await linha(env.DB, 'UPDATE usuarios SET senha = ?, trocar_senha = 0 WHERE id = ? RETURNING email', senha, gasto.valor);
  if (!u) return vencido();
  await env.DB.batch([cmd(env.DB, 'DELETE FROM sessoes WHERE user_id = ?', gasto.valor), cmd(env.DB, 'DELETE FROM pedidos_senha WHERE user_id = ?', gasto.valor), cmd(env.DB, 'DELETE FROM limites WHERE chave = ?', 'senha:' + u.email)]);
  return responder({});
}

/** Quem é o dono da chave de acesso enviada no pedido (ou null, para visitante). */
export async function identificar(env, req) {
  const t = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!t || t.split('.').length !== 3) return null;
  const d = await abrir(env, t);
  if (!d || d.role !== 'authenticated') throw new Erro('JWT expired', 'PGRST301', 401);
  return d;
}

export async function contas(env, caminho, url, req) {
  const rota = `${req.method} ${caminho}`;
  if (rota === 'POST signup') return cadastrar(env, req);
  if (rota === 'POST token') return url.searchParams.get('grant_type') === 'refresh_token' ? renovar(env, req) : entrar(env, req);
  if (rota === 'POST recover') {
    // Não existe envio de e-mail: o pedido aparece para a administração, que entrega uma senha provisória.
    // A resposta é sempre a mesma, para não revelar quem tem conta.
    if (await passou(env, await quem(env, req) + ':ajuda', 20, HORA)) return muitas();
    const { email } = await req.json();
    await cmd(env.DB, 'INSERT INTO pedidos_senha (user_id, criado_em) SELECT id, ?1 FROM usuarios WHERE email = ?2 ON CONFLICT (user_id) DO UPDATE SET criado_em = excluded.criado_em', agora(), String(email || '').trim().toLowerCase()).run();
    return responder({});
  }
  if (rota === 'POST convite') return convite(env, req);
  if (rota === 'POST migrar') {
    if (await passou(env, await quem(env, req) + ':migrar', 10, HORA)) return muitas();
    const b = await req.json(), dono = await donoAntigo(b.token), email = String(dono.email).toLowerCase();
    // Já está na lista (trazida com a conta da administração), com liberações e grupos: falta só o e-mail e a senha.
    // Sem senha (quem já estava dentro do site antigo), a conta continua aguardando a senha da próxima entrada.
    const senha = b.password === undefined ? AGUARDANDO : await guardarSenha(b.password);
    const espera = await linha(env.DB, 'UPDATE OR IGNORE usuarios SET email = ?, senha = ? WHERE id = ? AND senha = ? RETURNING *', email, senha, dono.id, AGUARDANDO);
    if (espera) return abrirSessao(env, espera);
    // Já tem conta completa: a chave antiga prova que é a mesma pessoa, mas não troca a senha.
    const tem = await linha(env.DB, 'SELECT * FROM usuarios WHERE email = ? OR id = ?', email, dono.id);
    if (tem) return b.password === undefined && tem.id === dono.id ? abrirSessao(env, tem) : falha(400, 'invalid_credentials', 'Invalid login credentials');
    const u = await criarConta(env.DB, { id: dono.id, email, senhaPronta: senha, dados: dono.perfil });
    await manterSituacao(env.DB, dono);
    // A conta antiga não informou a idade: a Comunidade começa desligada, como nas outras contas trazidas.
    await cmd(env.DB, "UPDATE student_controls SET blocked_features = json_insert(blocked_features, '$[#]', 'comunidade') WHERE user_id = ?1 AND NOT EXISTS (SELECT 1 FROM json_each(blocked_features) WHERE value = 'comunidade')", u.id).run();
    return abrirSessao(env, u);
  }
  const d = await identificar(env, req);
  if (!d) return falha(401, 'no_authorization', 'This endpoint requires a valid Bearer token');
  if (rota === 'POST logout') {
    const alcance = url.searchParams.get('scope') || 'global';
    await cmd(env.DB, `DELETE FROM sessoes WHERE user_id = ?1 AND ${alcance === 'local' ? 'id = ?2' : alcance === 'others' ? 'id <> ?2' : '?2 = ?2'}`, d.sub, d.session_id).run();
    return responder(null, 204);
  }
  const u = await linha(env.DB, 'SELECT * FROM usuarios WHERE id = ?', d.sub);
  if (!u) return falha(403, 'user_not_found', 'User from sub claim in JWT does not exist');
  if (rota === 'POST migrar-dados') return responder(await guardarCopia(env, d.sub, await req.json()) || {});
  if (rota === 'GET user') return responder(publico(u));
  if (rota === 'PUT user') {
    const b = await req.json();
    if (b.password) {
      if (!(await linha(env.DB, 'SELECT 1 FROM sessoes WHERE id = ? AND user_id = ?', d.session_id, d.sub))) return falha(403, 'session_not_found', 'session not found');
      if (await confere(b.password, u.senha)) return falha(422, 'same_password', 'New password should be different from the old password.');
      await cmd(env.DB, 'UPDATE usuarios SET senha = ?1, trocar_senha = 0 WHERE id = ?2', await guardarSenha(b.password), u.id).run();
    }
    return responder(publico(u));
  }
  return falha(404, 'not_found', 'Não encontrado.');
}
