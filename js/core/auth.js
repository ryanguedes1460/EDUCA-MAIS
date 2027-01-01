// Contas: cadastro, login, logout, ajuda e troca de senha, sessões.
// A senha digitada não sai do aparelho: vai para o servidor só um código calculado a partir dela (senha.js).
import { sb, configured, config } from './backend.js';
import { derivarSenha } from './senha.js';
import { emit } from './bus.js';
import { uuid } from './util.js';

export const state = { user: null, profile: null, recovery: false };   // recovery: entrou com senha provisória e precisa criar a sua

export const isLogged = () => !!state.user;
export const isBlocked = () => state.profile?.status === 'blocked';
export const can = perm => {
  const p = state.profile?.permissions || [];
  return state.profile?.status === 'active' && (p.includes('*') || p.includes(perm));
};

// ---- Proteção extra contra tentativas repetidas no aparelho (o servidor também limita) ----
const FAIL_KEY = 'em:loginFails';
function fails() { try { return JSON.parse(localStorage.getItem(FAIL_KEY)) || { n: 0, until: 0 }; } catch { return { n: 0, until: 0 }; } }
function setFails(v) { try { localStorage.setItem(FAIL_KEY, JSON.stringify(v)); } catch {} }
export function lockRemaining() { return Math.max(0, Math.ceil((fails().until - Date.now()) / 1000)); }
function registerFail() {
  const f = fails(); f.n++;
  if (f.n >= 5) f.until = Date.now() + Math.min(15 * 60, 30 * 2 ** (f.n - 5)) * 1000; // 30 s, 60 s, 120 s... até 15 min
  setFails(f);
}

export async function init() {
  if (!configured) return;
  sb.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT') { state.user = null; state.profile = null; state.recovery = false; emit('auth:change', { event }); }
    if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') state.user = session?.user || state.user;
    if (event === 'SIGNED_IN' && session?.user && state.user?.id !== session.user.id) {
      // Executa fora do callback (a biblioteca trava se ele fizer pedidos)
      setTimeout(async () => { state.user = session.user; await loadProfile(); emit('auth:change', { event }); }, 0);
    }
  });
  const { data } = await sb.auth.getSession();
  if (data.session?.user) { state.user = data.session.user; await loadProfile().catch(() => {}); }
}

export async function loadProfile() {
  if (!state.user) return null;
  const { data, error } = await sb.rpc('my_profile');
  if (error) throw error;
  state.profile = data;
  const antes = state.recovery; state.recovery = !!data?.trocar_senha;
  if (state.recovery && !antes) emit('auth:recovery');
  emit('auth:profile', data);
  return data;
}

export async function signUp({ email, password, name, studyProfile, accountType = 'aluno', idade, captchaToken }) {
  const { error } = await sb.auth.signUp({
    email, password: await derivarSenha(email, password),
    // account_type só registra o pedido: quem decide se a conta é de professor é a administração
    options: { data: { display_name: name, study_profile: studyProfile, account_type: accountType === 'professor' ? 'professor' : 'aluno', ...idade }, captchaToken }
  });
  if (error) throw error;
}

/** TEMPORÁRIO: primeira entrada de quem tinha conta no Supabase. Confirma a senha lá e cria a mesma conta aqui (servidor/migracao.js). */
async function trazerContaAntiga(email, password, codigo) {
  if (!config.antigo) return null;
  const mandar = (url, corpo, cab = {}) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...cab }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(30000) });
  const r = await mandar(config.antigo.url + '/auth/v1/token?grant_type=password', { email, password }, { apikey: config.antigo.chave });
  if (!r.ok) return null;
  const token = (await r.json()).access_token;
  const n = await mandar(config.url + '/auth/v1/migrar', { token, password: codigo });
  if (!n.ok) return null;
  const s = await n.json(), entrou = await sb.auth.setSession({ access_token: s.access_token, refresh_token: s.refresh_token });
  if (!entrou.error) await Promise.all([0, 1].map(parte => mandar(config.url + '/auth/v1/migrar-dados', { token, parte }, { authorization: 'Bearer ' + s.access_token }))).catch(e => console.warn('cópia dos dados antigos', e));
  return entrou;
}
/** TEMPORÁRIO: a administração traz também os e-mails dos alunos e os vídeos das aulas (uma vez só; o servidor confere). */
async function completarAdministracao(email, password) {
  const pedir = (url, corpo, cab) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...cab }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(60000) });
  const r = await pedir(config.antigo.url + '/auth/v1/token?grant_type=password', { email, password }, { apikey: config.antigo.chave });
  if (!r.ok) return;
  const chave = (await sb.auth.getSession()).data.session.access_token;
  await pedir(config.url + '/auth/v1/migrar-dados', { token: (await r.json()).access_token, parte: 2 }, { authorization: 'Bearer ' + chave });
}
export async function signIn({ email, password, captchaToken }) {
  const wait = lockRemaining();
  if (wait) throw new Error(`Muitas tentativas. Aguarde ${wait} s para tentar de novo.`);
  const codigo = await derivarSenha(email, password);
  let { data, error } = await sb.auth.signInWithPassword({ email, password: codigo, options: { captchaToken } });
  if (error && /Invalid login/i.test(error.message)) { const antiga = await trazerContaAntiga(email, password, codigo).catch(e => console.warn('conta antiga', e)); if (antiga) ({ data, error } = antiga); }
  if (error) { if (/Invalid login/i.test(error.message)) registerFail(); throw error; }
  setFails({ n: 0, until: 0 });
  state.user = data.user;
  await loadProfile();
  if (state.profile?.role === 'admin' && config.antigo) await completarAdministracao(email, password).catch(e => console.warn('lista de contas antigas', e));
  await startLoginSession();
  return data.user;
}

/** Funções chamadas antes de sair da conta (ex.: enviar o registro de atividade). */
export const antesDeSair = [];
export async function signOut(scope = 'local') {
  for (const fn of antesDeSair) await Promise.resolve(fn()).catch(() => {});
  await endLoginSession().catch(() => {});
  const { error } = await sb.auth.signOut({ scope });
  state.user = null; state.profile = null;
  if (error && !/session/i.test(error.message)) throw error;
}

/** Avisa a administração que a pessoa esqueceu a senha (não há envio de e-mail). */
export async function requestPasswordReset(email, captchaToken) {
  const { error } = await sb.auth.resetPasswordForEmail(email, { captchaToken });
  if (error) throw error;
}

/** Troca de senha. Quem entrou com senha provisória não precisa informar a atual. */
export async function changePassword(newPassword, currentPassword) {
  if (!state.recovery) {
    const { error: e1 } = await sb.auth.signInWithPassword({ email: state.user.email, password: await derivarSenha(state.user.email, currentPassword || '') });
    if (e1) { registerFail(); throw new Error('A senha atual está incorreta.'); }
  }
  const { error } = await sb.auth.updateUser({ password: await derivarSenha(state.user.email, newPassword) });
  if (error) throw error;
  await loadProfile();
  // Por segurança, desconecta os outros aparelhos depois de trocar a senha
  await sb.auth.signOut({ scope: 'others' }).catch(() => {});
}

export async function verifyPassword(password) {
  const { error } = await sb.auth.signInWithPassword({ email: state.user.email, password: await derivarSenha(state.user.email, password) });
  if (error) throw new Error('Senha incorreta.');
}

// ---- Histórico de sessões (aparelhos) ----
const lsKey = () => `em:ls:${state.user?.id}`;
export const currentLoginSessionId = () => { try { return localStorage.getItem(lsKey()); } catch { return null; } };

/** Identificador aleatório deste navegador (não identifica a pessoa, só o aparelho). */
export function deviceId() {
  try {
    let id = localStorage.getItem('em:device');
    if (!/^[A-Za-z0-9-]{8,64}$/.test(id || '')) { id = 'd-' + uuid(); localStorage.setItem('em:device', id); }
    return id;
  } catch { return null; }
}
export function platform() {
  const ua = navigator.userAgent;
  return /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) ? 'iPhone/iPad' : /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'Mac' : /CrOS/i.test(ua) ? 'Chromebook' : /Linux/i.test(ua) ? 'Linux' : 'Outro';
}

function deviceName() {
  const ua = navigator.userAgent;
  const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) ? 'iPhone/iPad' : /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'Mac' : /Linux/i.test(ua) ? 'Linux' : 'Aparelho';
  const br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Navegador';
  return `${br} · ${os}`;
}

export async function startLoginSession() {
  if (!state.user) return;
  const id = uuid();
  const row = { id, device: deviceName(), user_agent: navigator.userAgent.slice(0, 300), device_id: deviceId(), platform: platform() };
  const { error } = await sb.from('login_sessions').insert(row);
  if (!error) try { localStorage.setItem(lsKey(), id); } catch {}
}

let vistoEm = 0;
/** "Visto por último" deste aparelho: no máximo uma vez a cada 10 minutos. */
export async function touchLoginSession() {
  const id = currentLoginSessionId();
  if (!id) return startLoginSession();
  if (Date.now() - vistoEm < 6e5) return;
  vistoEm = Date.now();
  await sb.from('login_sessions').update({ last_seen_at: new Date().toISOString() }).eq('id', id);
}

async function endLoginSession() {
  const id = currentLoginSessionId();
  if (id) await sb.from('login_sessions').update({ ended_at: new Date().toISOString() }).eq('id', id);
  try { localStorage.removeItem(lsKey()); } catch {}
}

export async function listLoginSessions() {
  const { data, error } = await sb.from('login_sessions').select('*').order('started_at', { ascending: false }).limit(30);
  if (error) throw error;
  return data;
}

/** Encerra todas as outras sessões (outros aparelhos) mantendo esta. */
export async function signOutOthers() {
  const { error } = await sb.auth.signOut({ scope: 'others' });
  if (error) throw error;
  const id = currentLoginSessionId();
  let q = sb.from('login_sessions').update({ ended_at: new Date().toISOString() }).is('ended_at', null);
  if (id) q = q.neq('id', id);
  await q;
}
