// Comunidade: amigos, salas de estudo, chat em tempo real e videochamada (LiveKit).
// Tudo aqui precisa de conta e internet. As regras (quem vê o quê, quem pode entrar)
// ficam no servidor (supabase/migrations/20261215001600_comunidade.sql).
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
export const marcarLida = id => rpc('room_mark_read', { p_room: id }).catch(() => {});
export const apagarMensagem = id => rpc('message_delete', { p_id: id });

export async function mensagens(sala, antesDe = null, limite = 80) {
  let q = sb.from('room_messages').select('id, user_id, body, deleted, created_at').eq('room_id', sala).order('id', { ascending: false }).limit(limite);
  if (antesDe) q = q.lt('id', antesDe);
  const { data, error } = await q;
  if (error) throw error;
  return (data || []).reverse();
}

export async function enviar(sala, texto) {
  const body = String(texto || '').trim().slice(0, 2000);
  if (!body) return null;
  const { data, error } = await sb.from('room_messages').insert({ room_id: sala, user_id: auth.state.user.id, body }).select('id, user_id, body, deleted, created_at').single();
  if (error) throw error;
  return data;
}

/**
 * Liga a sala em tempo real: mensagens novas/apagadas e quem está na sala agora (presença).
 * onPresenca recebe a lista [{ id, nome, chamada }]. Devolve { sair, avisarChamada }.
 */
export function conectarSala(sala, { onMensagem, onApagada, onPresenca }) {
  const me = auth.state.user.id;
  const nome = auth.state.profile?.display_name || 'Estudante';
  const ch = sb.channel(`sala:${sala}`, { config: { presence: { key: me } } });
  let naChamada = false;
  ch.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'room_messages', filter: `room_id=eq.${sala}` }, p => onMensagem?.(p.new))
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'room_messages', filter: `room_id=eq.${sala}` }, p => { if (p.new?.deleted) onApagada?.(p.new.id); })
    .on('presence', { event: 'sync' }, () => {
      const st = ch.presenceState();
      onPresenca?.(Object.entries(st).map(([id, metas]) => ({ id, nome: metas[0]?.nome || '', chamada: metas.some(m => m.chamada) })));
    })
    .subscribe(status => { if (status === 'SUBSCRIBED') ch.track({ nome, chamada: naChamada }).catch(() => {}); });
  return {
    sair: () => { try { ch.untrack(); } catch {} sb.removeChannel(ch); },
    avisarChamada: v => { naChamada = !!v; ch.track({ nome, chamada: naChamada }).catch(() => {}); }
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

export async function tokenVideo(sala) {
  const { data, error } = await sb.functions.invoke('sala-video', { body: { room: sala } });
  if (error) {
    let msg = '';
    try { msg = (await error.context?.json())?.error || ''; } catch {}
    if (!msg && /Failed to send|FunctionsFetchError|404/i.test(String(error.message))) msg = 'A videochamada ainda não foi ativada pela administração.';
    throw new Error(msg || 'Não foi possível abrir a videochamada.');
  }
  if (!data?.url || !data?.token) throw new Error('A videochamada ainda não foi ativada pela administração.');
  return data;
}

export const compartilharTelaSuportado = () => !!navigator.mediaDevices?.getDisplayMedia;

// ---------- "online agora" ----------
let timer = null;
export function iniciar() {
  if (timer) return;
  const ping = () => { if (disponivel() && navigator.onLine && document.visibilityState === 'visible') sb.rpc('social_ping').then(() => {}, () => {}); };
  timer = setInterval(ping, 60e3);
  document.addEventListener('visibilitychange', ping);
  setTimeout(ping, 5000);
}
