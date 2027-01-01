// Área particular: material de estudo que só uma conta lê (tabela private_area). O texto fica no banco,
// nunca neste repositório, que é público. Cópia no aparelho para abrir sem internet.
// Partes: geral, provas, videos, conteudos, cartoes (só leitura) e estado (o andamento da pessoa).
import { sb, configured } from './backend.js';
import * as auth from './auth.js';
import * as store from './store.js';
import { debounce, nowISO } from './util.js';
import { idDe } from './vestibular.js';

const PARTES = ['geral', 'provas', 'videos', 'conteudos', 'cartoes'];
const online = () => configured && sb && auth.isLogged() && navigator.onLine;
const completa = a => !!a && PARTES.every(p => a[p]);

/** Devolve { geral, provas, videos, conteudos, cartoes, estado } ou null para quem não tem área particular. */
export async function carregar() {
  if (!auth.can('admin.access')) return null;       // as outras contas nem perguntam ao servidor
  const salva = await store.meta.get('area', null);
  if (online()) {
    const { data, error } = await sb.from('private_area').select('part, body, updated_at');
    if (!error) {
      const nova = Object.fromEntries(data.map(x => [x.part, x.body]));
      if (!completa(nova)) { await store.meta.set('area', null); return null; }
      // andamento marcado sem internet: vale o mais novo
      const mudou = salva?.estado?.em && salva.estado.em > (nova.estado?.em || '');
      nova.estado = mudou ? salva.estado : nova.estado || {};
      await store.meta.set('area', nova);
      if (mudou) enviar(nova.estado);
      return nova;
    }
  }
  return completa(salva) ? { ...salva, estado: salva.estado || {} } : null;
}
async function enviar(estado) {
  if (!online()) return;
  const { error } = await sb.from('private_area').upsert({ owner_id: auth.state.user.id, part: 'estado', body: estado }, { onConflict: 'owner_id,part' });
  if (error) console.warn('andamento não enviado', error.message);
}
const enviarLogo = debounce(enviar, 1200);
export async function salvarEstado(area, estado) {
  const e = { ...estado, em: nowISO() };
  await store.meta.set('area', { ...area, estado: e }); enviarLogo(e);
  return e;
}

// ---------- flashcards: usam as tabelas normais, com revisão espaçada ----------
export async function colecao(cartoes) {
  const deck = await idDe('area'), ids = new Map();
  for (const c of cartoes) ids.set(await idDe('area:' + c.k), c);
  const cards = (await store.all('flashcards')).filter(c => ids.has(c.id)).map(c => ({ ...c, conteudo: ids.get(c.id).c }));
  const tem = new Set(cards.map(c => c.id));
  return { deck, cards, faltam: [...ids].filter(([id]) => !tem.has(id)).map(([id, c]) => ({ ...c, id })) };
}
export async function adicionar(area, novos, cat) {
  const deck = await idDe('area'), d = await store.get('decks', deck), materia = new Map(area.conteudos.map(c => [c.id, c.m]));
  if (!d || d.deleted_at) await store.put('decks', { ...(d || {}), id: deck, name: area.geral.sigla, kind: 'user', subject_id: null, color: null, is_favorite: true, deleted_at: null });
  for (const c of novos) await store.put('flashcards', {
    id: c.id, deck_id: deck, front: c.f, back: c.b, subject_id: cat.subjects.find(s => s.name === materia.get(c.c))?.id || null,
    is_favorite: false, source_question_id: null, ease: 2.5, interval_days: 0, repetitions: 0, lapses: 0, due_at: nowISO(), last_reviewed_at: null, deleted_at: null
  });
}
