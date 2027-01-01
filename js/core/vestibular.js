// Dados do Meu Vestibular: escolhas da pessoa (tabela vestibular_profiles) e flashcards exclusivos
// (tabela vestibular_cards, que o servidor só entrega a quem tem o plano). Ficam guardados no aparelho
// para funcionar offline. O estudo dos cartões usa as tabelas normais de flashcards.
import { sb, configured } from './backend.js';
import * as auth from './auth.js';
import * as store from './store.js';
import { dayKey, nowISO } from './util.js';
import { normalizarPerfil, ordenarCartoes, registrarFaculdades, aplicarKits, porPedido, CARTOES_DIA } from '../lib/vestibular.js';

const online = () => configured && sb && auth.isLogged() && navigator.onLine;
export const semente = () => auth.state.user?.id || 'local';

/** Escolhas da pessoa. A versão mais nova (aparelho ou servidor) vale. */
export async function perfil() {
  let p = await store.meta.get('mv:perfil', null);
  if (online()) {
    const { data, error } = await sb.from('vestibular_profiles').select('faculdades, questoes_dia, dificuldades, updated_at').maybeSingle();
    if (!error) {
      if (data && (!p || new Date(data.updated_at) >= new Date(p.updated_at))) { p = normalizarPerfil(data); await store.meta.set('mv:perfil', p); }
      else if (p) await enviarPerfil(p);
    }
  }
  return p;
}
async function enviarPerfil(p) {
  if (!online()) return;
  await sb.from('vestibular_profiles').upsert({ user_id: auth.state.user.id, ...p }, { onConflict: 'user_id' });
}
export async function salvarPerfil(dados) {
  const p = normalizarPerfil({ ...dados, updated_at: nowISO() });
  await store.meta.set('mv:perfil', p); await store.meta.set('mv:dia', null);
  await enviarPerfil(p);
  await sincronizarPedidos(p);
  return p;
}

// ---------- faculdades por pedido ----------
let lista = null;
/** Todas as faculdades do Brasil (Censo do INEP). O arquivo fica guardado no aparelho depois da primeira vez. */
export async function faculdades() {
  lista ||= fetch(new URL('../../conteudo/faculdades.json', import.meta.url)).then(r => { if (!r.ok) throw new Error('lista indisponível'); return r.json(); })
    .then(x => registrarFaculdades(x.faculdades)).catch(e => { lista = null; throw e; });
  return lista;
}
/** Faz os pedidos novos e retira os das faculdades que saíram da escolha. Devolve { "ies:1": { due_at } }. */
async function sincronizarPedidos(p) {
  let meus = await store.meta.get('mv:pedidos', {});
  if (online()) {
    const { data, error } = await sb.from('faculty_requests').select('faculdade, due_at').eq('user_id', auth.state.user.id);
    if (!error) {
      const querem = p.faculdades.filter(porPedido), tem = new Set(data.map(x => x.faculdade));
      const novos = querem.filter(id => !tem.has(id)), sobram = data.map(x => x.faculdade).filter(id => !querem.includes(id));
      const r = novos.length ? await sb.from('faculty_requests').insert(novos.map(faculdade => ({ faculdade }))).select('faculdade, due_at') : { data: [] };
      if (sobram.length) await sb.from('faculty_requests').delete().eq('user_id', auth.state.user.id).in('faculdade', sobram);
      meus = Object.fromEntries([...data.filter(x => querem.includes(x.faculdade)), ...(r.data || [])].map(x => [x.faculdade, { due_at: x.due_at }]));
      await store.meta.set('mv:pedidos', meus);
    }
  }
  return meus;
}
/** Antes de montar o treino: nomes das faculdades, o que a administração preparou e os prazos. */
export async function prepararFaculdades(p) {
  if (!p?.faculdades.some(porPedido)) return {};
  await faculdades().catch(() => {});
  let kits = await store.meta.get('mv:kits', []);
  if (online()) {
    const { data, error } = await sb.from('faculty_kits').select('faculdade, situacao, estilos, recado, updated_at').in('faculdade', p.faculdades.filter(porPedido));
    if (!error) {
      // treino novo para uma faculdade escolhida: a lista de hoje é refeita, se ainda não foi começada
      if (JSON.stringify(data) !== JSON.stringify(kits)) await store.meta.set('mv:refazer', true);
      kits = data; await store.meta.set('mv:kits', kits);
    }
  }
  aplicarKits(kits);
  return sincronizarPedidos(p);
}

/** Flashcards exclusivos. Sem plano, o servidor devolve uma lista vazia. */
export async function cartoes() {
  const guardados = await store.meta.get('mv:cartoes', []);
  if (!online()) return guardados;
  const { data, error } = await sb.from('vestibular_cards').select('code, subject, front, back').order('code').limit(1000);
  if (error) return guardados;
  if (data.length) await store.meta.set('mv:cartoes', data);
  return data.length ? data : guardados;
}

/** Id estável por conta: o mesmo cartão liberado em dois aparelhos não duplica. */
export async function idDe(chave) {
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`mv:${semente()}:${chave}`))).slice(0, 16);
  b[6] = (b[6] & 0x0f) | 0x80; b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
export const idColecao = () => idDe('colecao');

/** Situação da coleção: cartões já liberados, quantos entraram hoje e quantos faltam. */
export async function colecao(todos) {
  const deck = await idColecao();
  const linhas = await store.all('flashcards', { withDeleted: true });
  const meus = linhas.filter(c => c.deck_id === deck);
  const ids = new Set(meus.map(c => c.id));
  const faltam = [];
  for (const c of todos) if (!ids.has(await idDe(c.code))) faltam.push(c);
  return { deck, cards: meus.filter(c => !c.deleted_at), faltam, hoje: meus.filter(c => dayKey(c.created_at) === dayKey()).length };
}

/** Libera os cartões novos de hoje (até 10 por dia). Devolve quantos entraram. */
export async function liberarCartoes(p, todos, cat) {
  const { deck, faltam, hoje } = await colecao(todos);
  const novos = ordenarCartoes(faltam, p, semente()).slice(0, Math.max(0, CARTOES_DIA - hoje));
  if (!novos.length) return 0;
  const d = await store.get('decks', deck);
  if (!d || d.deleted_at) await store.put('decks', { ...(d || {}), id: deck, name: 'Meu Vestibular (exclusivos)', kind: 'user', subject_id: null, color: null, is_favorite: true, deleted_at: null });
  for (const c of novos) {
    await store.put('flashcards', {
      id: await idDe(c.code), deck_id: deck, front: c.front, back: c.back, subject_id: cat.subjects.find(s => s.name === c.subject)?.id || null,
      is_favorite: false, source_question_id: null, ease: 2.5, interval_days: 0, repetitions: 0, lapses: 0, due_at: nowISO(), last_reviewed_at: null
    });
  }
  return novos.length;
}
