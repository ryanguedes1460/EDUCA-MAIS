// TEMPORÁRIO: traz as contas que nasceram no Supabase (o outro lado está em servidor/migracao.js).
// Dois caminhos: a pessoa digita o e-mail e a senha de antes, ou já estava dentro do site antigo neste aparelho
// (a entrada guardada pelo site antigo serve de prova, e ninguém precisa digitar nada).
import { sb, config } from './backend.js';
import { ANTIGA } from './antiga-chave.js';

const mandar = (url, corpo, cab = {}) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...cab }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(90000) });
const noAntigo = (tipo, corpo) => mandar(`${config.antigo.url}/auth/v1/token?grant_type=${tipo}`, corpo, { apikey: config.antigo.chave });

/** Abre a mesma conta no servidor novo. "codigo" é o da senha; sem ele, a senha antiga continua valendo na próxima entrada. */
async function abrirAqui(token, codigo) {
  const r = await mandar(config.url + '/auth/v1/migrar', { token, password: codigo });
  if (!r.ok) return { status: r.status };
  const s = await r.json();
  return { status: 200, entrou: await sb.auth.setSession({ access_token: s.access_token, refresh_token: s.refresh_token }) };
}
/** Copia os dados: estudos da pessoa e, para a administração, também a lista de alunos e os vídeos (em pedaços). */
async function copiar(token, partes) {
  const chave = (await sb.auth.getSession()).data.session?.access_token, parte = n => mandar(config.url + '/auth/v1/migrar-dados', { token, parte: n }, { authorization: 'Bearer ' + chave });
  await Promise.all(partes.filter(n => n < 2).map(parte));
  if (partes.includes(2)) for (let i = 0; i < 40; i++) { const r = await parte(2); if (!r.ok || !(await r.json()).falta) break; }
}

/** Primeira entrada com o e-mail e a senha de antes. */
export async function entrarComSenhaAntiga(email, password, codigo) {
  if (!config.antigo) return null;
  const r = await noAntigo('password', { email, password });
  if (!r.ok) return null;
  const token = (await r.json()).access_token, { entrou } = await abrirAqui(token, codigo);
  if (entrou && !entrou.error) await copiar(token, [0, 1]).catch(e => console.warn('cópia dos dados antigos', e));
  if (entrou && !entrou.error) copiar(token, [2]).catch(e => console.warn('lista e vídeos antigos', e));   // só a administração; não precisa esperar
  return entrou || null;
}
/** A administração entrou com a senha no servidor novo: busca o que ainda falta do antigo (e-mails dos alunos e vídeos). */
export async function completarAdministracao(email, password) {
  if (!config.antigo) return;
  const r = await noAntigo('password', { email, password });
  if (r.ok) await copiar((await r.json()).access_token, [2]);
}
/** Quem já estava dentro do site antigo entra sozinho. Devolve { copia } com a cópia dos dados ainda em andamento, ou null. */
export async function continuarEntrada() {
  let g; try { g = JSON.parse(localStorage.getItem(ANTIGA)); } catch { g = null; }
  if (!g || !config.antigo) return null;
  const esquecer = () => localStorage.removeItem(ANTIGA);
  if ((await sb.auth.getSession()).data.session) { esquecer(); return null; }
  const r = await noAntigo('refresh_token', { refresh_token: g.refresh_token });
  if (!r.ok) { if (r.status >= 400 && r.status < 429) esquecer(); return null; }
  const nova = await r.json();
  localStorage.setItem(ANTIGA, JSON.stringify({ refresh_token: nova.refresh_token }));   // se algo falhar daqui em diante, tenta de novo na próxima vez
  const { status, entrou } = await abrirAqui(nova.access_token);
  if (!entrou || entrou.error) { if (status >= 400 && status < 429) esquecer(); return null; }
  return { copia: copiar(nova.access_token, [0, 1, 2]).then(esquecer, e => { console.warn('cópia dos dados antigos', e); esquecer(); }) };
}
