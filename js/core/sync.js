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

// Tabelas opcionais que o servidor ainda não tem (migração não aplicada): os dados esperam no aparelho.
// A lista vale até recarregar a página.
const semTabela = new Set();
function faltaTabela(table, e) {
  if (!USER_TABLES[table].opcional || !(e?.code === 'PGRST205' || e?.code === '42P01')) return false;
  semTabela.add(table); return true;
}

/** Alterações que ainda podem ser enviadas (sem contar as que esperam uma tabela que o servidor não tem). */
export const pendentes = async () => (await store.outboxAll()).filter(e => !semTabela.has(e.table)).length;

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
    if (!mine.length || semTabela.has(table)) continue;
    const ids = [...new Set(mine.map(e => e.id))];
    const rows = (await Promise.all(ids.map(id => store.get(table, id)))).filter(Boolean);
    for (let i = 0; i < rows.length; i += 200) {
      const chunk = rows.slice(i, i + 200);
      try {
        await sendBatch(table, chunk);
      } catch (e) {
        if (faltaTabela(table, e)) break;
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
    if (semTabela.has(table)) continue;
    // Entradas cuja linha não existe mais no aparelho
    const missing = new Set(ids.filter(id => !rows.some(r => r.id === id)));
    if (missing.size) await store.deleteRaw('outbox', mine.filter(e => missing.has(e.id)).map(e => e.seq));
  }
  return sent;
}

export async function pull() {
  const outbox = await store.outboxAll();
  let got = 0;
  for (const table of Object.keys(USER_TABLES)) {
    if (semTabela.has(table)) continue;
    const pend = new Set(outbox.filter(e => e.table === table).map(e => e.id));
    let cursor = await store.meta.get('cur:' + table, '1970-01-01T00:00:00Z');
    for (;;) {
      const { data, error } = await sb.from(table).select('*').gt('synced_at', cursor).order('synced_at').limit(500);
      if (error && faltaTabela(table, error)) break;
      if (error) throw error;
      if (!data.length) break;
      const rows = [];
      for (const rr of data) {
        const remote = fromRemote(table, rr);
        const local = await store.get(table, remote.id);
        rows.push(mergeRemote(local, remote, pend.has(remote.id)));
      }
      await store.putRaw(table, rows);
      got += rows.length;
      cursor = data[data.length - 1].synced_at;
      await store.meta.set('cur:' + table, cursor);
      if (data.length < 500) break;
    }
  }
  if (got) emit('store:change', { table: '*', source: 'remote' });
  return got;
}

/** Copia o conteúdo publicado para o aparelho (para estudar offline). */
export async function pullContent() {
  for (const t of ['areas', 'subjects', 'topics', 'exam_boards']) {
    const { data, error } = await sb.from(t).select('*').limit(5000);
    if (error) throw error;
    await store.clearRaw(t);
    await store.putRaw(t, data);
  }
  // Paginação por (updated_at, id): muitas questões podem ter o mesmo updated_at
  // (ex.: o banco de questões é inserido de uma vez), então não dá para usar só "maior que".
  // Primeira vez no aparelho: o banco grande vem do arquivo do site (um download só, comprimido),
  // em vez de milhares de linhas pela API. Depois só vem do servidor o que foi editado.
  if ((await store.meta.get('banco_versao', 0)) < banco.VERSAO) {
    try {
      const b = await banco.baixar();
      for (let i = 0; i < b.questions.length; i += 1000) await store.putRaw('questions', b.questions.slice(i, i + 1000));
      await store.meta.set('banco_versao', banco.VERSAO);
    } catch (e) { console.warn('banco de questões pelo arquivo', e); }
  }
  const temArquivo = (await store.meta.get('banco_versao', 0)) >= banco.VERSAO;
  const cursor = await store.meta.get('cur:questions', '1970-01-01T00:00:00Z');
  let maxSeen = cursor;
  for (let from = 0; ; from += 500) {
    let q = sb.from('questions')
      .select('id, code, subject_id, topic_id, level, difficulty, board_id, year, qtype, theme, statement, image_path, image_alt, explanation, hint, source, status, visibility, updated_at, question_options(id, question_id, position, body, is_correct)')
      .eq('status', 'published').gte('updated_at', cursor);
    if (temArquivo) q = q.or(`id.lt.${banco.ID_MIN},id.gt.${banco.ID_MAX},updated_at.gt.${banco.DATA}`);
    const { data, error } = await q.order('updated_at').order('id').range(from, from + 499);
    if (error) throw error;
    if (!data.length) break;
    await store.putRaw('questions', data.map(q => ({ ...q, options: (q.question_options || []).sort((a, b) => a.position - b.position), question_options: undefined })));
    maxSeen = data[data.length - 1].updated_at;
    if (data.length < 500) break;
  }
  await store.meta.set('cur:questions', maxSeen);
  // Remove do aparelho questões que deixaram de estar publicadas
  const ids = new Set();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from('questions').select('id').eq('status', 'published').range(from, from + 999);
    if (error) throw error;
    data.forEach(r => ids.add(r.id));
    if (data.length < 1000) break;
  }
  const local = await store.allRaw('questions');
  const gone = local.filter(q => !ids.has(q.id)).map(q => q.id);
  if (gone.length) await store.deleteRaw('questions', gone);
  // Resumos, aulas e regras da Formação de Condutores (servidor sem a migração 15: mantém o que veio no arquivo)
  try {
    const { data, error } = await sb.from('driver_materials').select('id, kind, subject_id, uf, title, summary, body, video_url, legal_basis, source_url, reviewed_at, duration_min, position, status, updated_at').eq('status', 'published').limit(3000);
    if (error) throw error;
    await store.clearRaw('driver_materials'); await store.putRaw('driver_materials', data);
  } catch (e) { console.warn('materiais da Formação de Condutores', e); }
  const { data: settings } = await sb.from('app_settings').select('key, value').neq('key', 'visual.foto');   // a foto é grande: só vem quando muda
  if (settings) await store.meta.set('app_settings', Object.fromEntries(settings.map(s => [s.key, s.value])));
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
  setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, 60e3);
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
