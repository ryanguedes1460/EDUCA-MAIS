// Comunidade: amigos, salas de estudo, conversas e videochamada (LiveKit).
// Tudo aqui precisa de conta e internet. As regras (quem vê o quê, quem pode entrar)
// ficam no servidor (servidor/comunidade.js).
import { sb, configured } from './backend.js';
import * as auth from './auth.js';
import * as controles from './controles.js';
import { emit } from './bus.js';

export const disponivel = () => configured && !!sb && auth.isLogged() && !controles.isBlocked('comunidade');

async function rpc(fn, args = {}) {
  const { data, error } = await sb.rpc(fn, args);
  if (error) throw error;
  return data;
}

// ---------- perfil e amigos ----------
export const eu = () => rpc('social_me');
export const salvarPerfil = (handle, searchable, bio) => rpc('social_update', { p_handle: handle, p_searchable: searchable, p_bio: bio || '' });
export const buscarPessoas = q => rpc('social_search', { p_q: q });
export const amigos = () => rpc('social_friends');
export const pedirAmizade = id => rpc('friend_request', { p_user: id }).then(r => { emit('comunidade:change'); return r; });
export const responderPedido = (id, aceitar) => rpc('friend_respond', { p_user: id, p_accept: aceitar }).then(r => { emit('comunidade:change'); return r; });
export const removerAmigo = id => rpc('friend_remove', { p_user: id }).then(() => emit('comunidade:change'));
export const bloquear = (id, sim = true) => rpc('user_block', { p_user: id, p_block: sim }).then(() => emit('comunidade:change'));
export const denunciar = ({ pessoa = null, mensagem = null, motivo }) => rpc('social_report', { p_target: pessoa, p_message: mensagem, p_reason: motivo });

// ---------- salas ----------
export const minhasSalas = () => rpc('my_rooms');
export const buscarSalas = q => rpc('room_search', { p_q: q || '' });
export const criarSala = ({ nome, tipo, materia, descricao, limite }) => rpc('room_create', { p_name: nome, p_kind: tipo, p_topic: materia || null, p_description: descricao || null, p_max: limite || 20 });
export const editarSala = (id, { nome, tipo, materia, descricao, limite }) => rpc('room_update', { p_room: id, p_name: nome, p_kind: tipo, p_topic: materia || '', p_description: descricao || '', p_max: limite || 20 });
export const entrarSala = id => rpc('room_join', { p_room: id, p_code: null });
export const entrarComCodigo = codigo => rpc('room_join', { p_room: null, p_code: codigo });
export const sairSala = id => rpc('room_leave', { p_room: id });
export const encerrarSala = id => rpc('room_close', { p_room: id });
export const removerDaSala = (sala, pessoa) => rpc('room_remove_member', { p_room: sala, p_user: pessoa });
export const conversaDireta = id => rpc('direct_open', { p_user: id });
export const detalheSala = id => rpc('room_detail', { p_room: id });
export const apagarMensagem = id => rpc('message_delete', { p_id: id });

export const mensagens = (sala, antesDe = null) => rpc('room_messages', { p_room: sala, p_before: antesDe });
export async function enviar(sala, texto) {
  const body = String(texto || '').trim().slice(0, 2000);
  return body ? rpc('room_send', { p_room: sala, p_body: body }) : null;
}

/** De quanto em quanto tempo perguntar: conversa animada, 3 s; parada, até 20 s (cada pergunta conta no limite diário do servidor). */
export const intervalo = parado => parado < 6e4 ? 3000 : parado < 3e5 ? 8000 : 20000;
/**
 * Acompanha a sala: mensagens novas, apagadas e quem está nela agora.
 * onPresenca recebe a lista [{ id, nome, chamada }]. Com o app escondido, para de perguntar (menos durante uma chamada).
 */
export function conectarSala(sala, { desde = 0, onMensagens, onApagadas, onPresenca, onFim }) {
  let ultima = desde, naChamada = false, fim = false, timer = null, rodando = false, denovo = false, ativo = Date.now();
  const marcar = () => { clearTimeout(timer); if (!fim) timer = setTimeout(perguntar, intervalo(Date.now() - ativo)); };
  async function perguntar() {
    if (fim) return;
    if (rodando) { denovo = true; return; }
    if (!navigator.onLine || (document.visibilityState !== 'visible' && !naChamada)) return marcar();
    rodando = true;
    try {
      const r = await rpc('room_sync', { p_room: sala, p_after: ultima, p_call: naChamada });
      if (fim) return;
      if (r.messages.length) { ultima = r.messages.at(-1).id; ativo = Date.now(); onMensagens?.(r.messages); }
      if (r.deleted.length) onApagadas?.(r.deleted);
      onPresenca?.(r.here);
    } catch (e) { if (!fim && /encerrada|participa|liberada|bloqueada/i.test(e?.message || '')) { fim = true; onFim?.(e); } }
    finally { rodando = false; if (denovo) { denovo = false; perguntar(); } else marcar(); }
  }
  const agora = () => { ativo = Date.now(); perguntar(); };
  const voltou = () => { if (document.visibilityState === 'visible') agora(); };
  document.addEventListener('visibilitychange', voltou);
  perguntar();
  return {
    agora,
    sair() { const saiu = fim; fim = true; clearTimeout(timer); document.removeEventListener('visibilitychange', voltou); if (!saiu) sb.rpc('room_sync', { p_room: sala, p_leave: true }).then(() => {}, () => {}); },
    avisarChamada(v) { if (naChamada !== !!v) { naChamada = !!v; agora(); } }
  };
}

// ---------- videochamada (LiveKit) ----------
let lkCarregando = null;
/** Carrega a biblioteca de vídeo só quando alguém entra numa chamada (não pesa no resto do app). */
export function carregarLiveKit() {
  if (window.LivekitClient) return Promise.resolve(window.LivekitClient);
  if (!lkCarregando) {
    lkCarregando = new Promise((ok, falha) => {
      const s = document.createElement('script');
      s.src = 'vendor-extra/livekit-client.umd.js';
      s.onload = () => window.LivekitClient ? ok(window.LivekitClient) : falha(new Error('Não foi possível carregar a videochamada.'));
      s.onerror = () => { lkCarregando = null; falha(new Error('Não foi possível carregar a videochamada. Confira a internet.')); };
      document.head.appendChild(s);
    });
  }
  return lkCarregando;
}

export const tokenVideo = sala => rpc('room_video_token', { p_room: sala });

export const compartilharTelaSuportado = () => !!navigator.mediaDevices?.getDisplayMedia;

// ---------- "online agora" ----------
let timer = null;
export function iniciar() {
  if (timer) return;
  const ping = () => { if (disponivel() && navigator.onLine && document.visibilityState === 'visible') sb.rpc('social_ping').then(() => {}, () => {}); };
  timer = setInterval(ping, 180e3);
  document.addEventListener('visibilitychange', ping);
  setTimeout(ping, 5000);
}
