// Sincronização entre o aparelho e o banco de dados.
// 1) Envia a fila de alterações feitas (inclusive offline).
// 2) Baixa o que mudou no servidor desde a última vez (outros aparelhos).
// 3) Atualiza a cópia local do conteúdo (questões, matérias) para uso offline.
import { sb, configured } from './backend.js';
import * as auth from './auth.js';
import * as store from './store.js';
import { USER_TABLES, PUSH_ORDER, toRemote, fromRemote, mergeRemote } from './tabelas.js';
import { emit, on } from './bus.js';
import { debounce } from './util.js';
import * as banco from './banco.js';

export const status = { state: configured ? 'idle' : 'local', pending: 0, rejected: 0, lastSync: null, error: '' };
let running = null, again = false, retryMs = 5000, retryTimer = null;

function publish(patch) { Object.assign(status, patch); emit('sync:status', { ...status }); }

const isNetworkError = e => !e || e instanceof TypeError || /Failed to fetch|NetworkError|Load failed|fetch/i.test(String(e?.message)) || e.status === 0 || e.status >= 500;

/** Quantas alterações ainda não foram enviadas. */
export const pendentes = async () => (await store.outboxAll()).length;

async function refreshCounts() {
  if (!store.currentScope()) return;
  const [pending, rej] = [await pendentes(), (await store.allRaw('rejected')).length];
  publish({ pending, rejected: rej });
}

async function sendBatch(table, rows) {
  const def = USER_TABLES[table];
  const uid = auth.state.user.id;
  const payload = rows.map(r => ({ ...toRemote(table, r), user_id: uid }));
  const q = def.kind === 'append'
    ? sb.from(table).upsert(payload, { onConflict: def.conflict, ignoreDuplicates: true })
    : sb.from(table).upsert(payload, { onConflict: def.conflict });
  const { error, status: st } = await q;
  if (error) { error.status = st; throw error; }
}

export async function push() {
  const entries = await store.outboxAll();
  if (!entries.length) return 0;
  let sent = 0;
  for (const table of PUSH_ORDER) {
    const mine = entries.filter(e => e.table === table);
    if (!mine.length) continue;
    const ids = [...new Set(mine.map(e => e.id))];
    const rows = (await Promise.all(ids.map(id => store.get(table, id)))).filter(Boolean);
    for (let i = 0; i < rows.length; i += 200) {
      const chunk = rows.slice(i, i + 200);
      try {
        await sendBatch(table, chunk);
      } catch (e) {
        if (isNetworkError(e)) throw e;
        // Erro de validação/permissão: isola a linha problemática para não travar a fila
        for (const r of chunk) {
          try { await sendBatch(table, [r]); }
          catch (e2) {
            if (isNetworkError(e2)) throw e2;
            await store.putRaw('rejected', { key: `${table}:${r.id}`, table, id: r.id, error: String(e2.message || e2).slice(0, 300), at: new Date().toISOString(), row: r });
          }
        }
      }
      const done = new Set(chunk.map(r => r.id));
      await store.deleteRaw('outbox', mine.filter(e => done.has(e.id)).map(e => e.seq));
      sent += chunk.length;
    }
    // Entradas cuja linha não existe mais no aparelho
    const missing = new Set(ids.filter(id => !rows.some(r => r.id === id)));
    if (missing.size) await store.deleteRaw('outbox', mine.filter(e => missing.has(e.id)).map(e => e.seq));
  }
  return sent;
}

export async function pull() {
  const outbox = await store.outboxAll();
  let got = 0, desde = {};
  for (const table of Object.keys(USER_TABLES)) desde[table] = await store.meta.get('cur:' + table, '1970-01-01T00:00:00Z');
  // Um pedido só para todas as tabelas; repete apenas as que vieram cheias (500 linhas).
  while (Object.keys(desde).length) {
    const { data, error } = await sb.rpc('sync_pull', { p_desde: desde });
    if (error) throw error;
    desde = {};
    for (const [table, linhas] of Object.entries(data || {})) {
      const pend = new Set(outbox.filter(e => e.table === table).map(e => e.id)), rows = [];
      for (const rr of linhas) {
        const remote = fromRemote(table, rr);
        rows.push(mergeRemote(await store.get(table, remote.id), remote, pend.has(remote.id)));
      }
      await store.putRaw(table, rows);
      got += rows.length;
      const cursor = linhas[linhas.length - 1].synced_at;
      await store.meta.set('cur:' + table, cursor);
      if (linhas.length >= 500) desde[table] = cursor;
    }
  }
  if (got) emit('store:change', { table: '*', source: 'remote' });
  return got;
}

/** Copia o conteúdo publicado para o aparelho (para estudar offline). */
export async function pullContent() {
  // Primeira vez no aparelho: o banco grande vem do arquivo do site (um download só, comprimido),
  // em vez de milhares de linhas pelo servidor. Depois só vem do servidor o que foi editado.
  if ((await store.meta.get('banco_versao', 0)) < banco.VERSAO) {
    try {
      const b = await banco.baixar();
      for (let i = 0; i < b.questions.length; i += 1000) await store.putRaw('questions', b.questions.slice(i, i + 1000));
      await store.meta.set('banco_versao', banco.VERSAO);
      await store.meta.set('content_versao', null);   // conferir tudo de novo com o servidor
    } catch (e) { console.warn('banco de questões pelo arquivo', e); }
  }
  const temArquivo = (await store.meta.get('banco_versao', 0)) >= banco.VERSAO;
  let cursor = await store.meta.get('cur:questions', '1970-01-01T00:00:00Z');
  const base = { p_versao: await store.meta.get('content_versao', null), p_arquivo: temArquivo ? banco.DATA : null, p_desde: cursor };
  let primeira = null;
  for (let pular = 0; ;) {
    const { data, error } = await sb.rpc('content_pull', { ...base, p_pular: pular, ...(pular ? { p_versao: null } : {}) });
    if (error) throw error;
    if (data.igual) { await store.meta.set('content_synced_at', new Date().toISOString()); return; }
    primeira ||= data;
    if (data.questions.length) { await store.putRaw('questions', data.questions); cursor = data.questions[data.questions.length - 1].updated_at; }
    if (!data.mais) break;
    pular += data.questions.length;
  }
  for (const t of ['areas', 'subjects', 'topics', 'exam_boards', 'driver_materials']) { await store.clearRaw(t); await store.putRaw(t, primeira[t]); }
  await store.meta.set('cur:questions', cursor);
  // Remove do aparelho questões que deixaram de estar publicadas
  const fora = new Set(primeira.fora), retiradas = new Set(primeira.retiradas);
  const gone = (await store.allRaw('questions')).filter(q => temArquivo && q.id >= banco.ID_MIN && q.id <= banco.ID_MAX ? retiradas.has(q.id) : !fora.has(q.id)).map(q => q.id);
  if (gone.length) await store.deleteRaw('questions', gone);
  await store.meta.set('app_settings', primeira.app_settings);   // sem a foto de fundo, que é grande: ela só vem quando muda
  await store.meta.set('content_versao', primeira.versao);
  await store.meta.set('content_synced_at', new Date().toISOString());
  emit('content:change');
}

export function syncNow({ content = false } = {}) {
  if (running) { again = true; return running; }
  running = (async () => {
    if (!configured || !auth.state.user || !store.currentScope() || store.currentScope() === 'local') { publish({ state: configured ? 'guest' : 'local' }); await refreshCounts(); return; }
    if (!navigator.onLine) { publish({ state: 'offline' }); await refreshCounts(); return; }
    if (auth.isBlocked()) { publish({ state: 'blocked' }); return; }
    publish({ state: 'syncing', error: '' });
    try {
      await push();
      await pull();
      if (content || !(await store.meta.get('content_synced_at'))) await pullContent();
      auth.touchLoginSession().catch(() => {});
      retryMs = 5000;
      publish({ state: 'idle', lastSync: new Date().toISOString() });
    } catch (e) {
      console.warn('sincronização', e);
      const offline = isNetworkError(e);
      publish({ state: offline ? 'offline' : 'error', error: offline ? '' : String(e.message || e) });
      if (/JWT|expired/i.test(String(e.message))) auth.loadProfile().catch(() => {});
      clearTimeout(retryTimer); retryTimer = setTimeout(() => syncNow(), retryMs); retryMs = Math.min(retryMs * 2, 5 * 60e3);
    } finally {
      await refreshCounts();
    }
  })().finally(() => { running = null; if (again) { again = false; syncNow(); } });
  return running;
}

const soon = debounce(() => syncNow(), 1500);

export function start() {
  on('store:change', ({ source } = {}) => { if (source !== 'remote') { refreshCounts(); soon(); } });
  addEventListener('online', () => syncNow({ content: true }));
  addEventListener('offline', () => publish({ state: 'offline' }));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });
  setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, 120e3);
  setInterval(() => { if (document.visibilityState === 'visible') syncNow({ content: true }); }, 30 * 60e3);
}

export async function retryRejected() {
  const rej = await store.allRaw('rejected');
  for (const r of rej) await store.put(r.table, r.row);
  await store.clearRaw('rejected');
  return syncNow();
}
export async function discardRejected() { await store.clearRaw('rejected'); await refreshCounts(); }
export { refreshCounts };
