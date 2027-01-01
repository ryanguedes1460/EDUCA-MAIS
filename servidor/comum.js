// Peças pequenas usadas por todo o servidor.

/** Erro com a mesma forma que o site já entende: código do Postgres, mensagem e situação HTTP. */
export class Erro extends Error {
  constructor(message, code = 'P0001', status) {
    super(message);
    this.code = code;
    this.status = status || { 42501: 403, 23505: 409, 23503: 409, PGRST116: 406, PGRST205: 404, PGRST202: 404 }[code] || 400;
  }
}
export const negar = (m = 'Acesso negado.') => { throw new Erro(m, '42501'); };

/** Hora atual com 6 casas. "n" separa linhas gravadas juntas, para a leitura por data nunca pular nenhuma. */
let ultimo = 0, passo = 0;
export function agora(n) {
  const t = Date.now();
  if (n === undefined) { if (t === ultimo) passo++; else { ultimo = t; passo = 0; } n = passo; }
  return new Date(t).toISOString().slice(0, 23) + String(n % 1000).padStart(3, '0') + 'Z';
}
export const daqui = ms => data(Date.now() + ms);
export const DIA = 864e5;

/** Qualquer data aceita pelo JavaScript → texto padrão do banco. */
export function data(v) {
  if (v == null) return null;
  const s = String(v);
  const m = /^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)(?:\.(\d{1,6}))?\d*(?:Z|\+00:00)$/.exec(s);
  if (m) return `${m[1]}.${(m[2] || '').padEnd(6, '0')}Z`;
  const t = typeof v === 'number' ? v : Date.parse(s === 'infinity' ? '9999-12-31' : s);
  if (Number.isNaN(t)) throw new Erro(`Data inválida: ${s.slice(0, 40)}`, '22007');
  return new Date(t).toISOString().slice(0, 23) + '000Z';
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const uuid = () => crypto.randomUUID();
/** Texto entre aspas simples para o SQL. Só para valores nossos (ids já conferidos, nomes fixos e datas). */
export const lit = s => `'${String(s).replace(/'/g, "''")}'`;
export const semAcento = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const paraBusca = (...t) => semAcento(t.filter(Boolean).join(' ')).toLowerCase();
export const cortar = (s, n) => s == null ? null : [...String(s)].slice(0, n).join('');

export const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, apikey, content-type, prefer, accept, accept-profile, content-profile, range, range-unit, x-client-info, x-supabase-api-version, x-upsert, cache-control, x-retry-count',
  'access-control-allow-methods': 'GET, HEAD, POST, PATCH, PUT, DELETE, OPTIONS',
  'access-control-expose-headers': 'content-range, content-length',
  'access-control-max-age': '86400'
};
export function responder(corpo, status = 200, cab = {}) {
  const texto = corpo == null ? null : typeof corpo === 'string' ? corpo : JSON.stringify(corpo);
  return new Response(texto, { status, headers: { ...CORS, 'cache-control': 'no-store', ...(texto == null ? {} : { 'content-type': 'application/json; charset=utf-8' }), ...cab } });
}

// ---------- banco ----------
export const linhas = async (db, sql, ...p) => (await db.prepare(sql).bind(...p).all()).results;
export const linha = async (db, sql, ...p) => (await linhas(db, sql, ...p))[0] || null;
export const cmd = (db, sql, ...p) => db.prepare(sql).bind(...p);

/** Erro do SQLite → código que o site conhece. */
export function traduzErro(e) {
  if (e instanceof Erro) return e;
  const m = String(e?.message || e) + ' ' + String(e?.cause?.message || '');
  if (/FOREIGN KEY constraint failed/i.test(m)) return new Erro('violates foreign key constraint', '23503');
  if (/UNIQUE constraint failed/i.test(m)) return new Erro('duplicate key value violates unique constraint', '23505');
  if (/NOT NULL constraint failed/i.test(m)) return new Erro('null value violates not-null constraint', '23502');
  if (/CHECK constraint failed|cannot store|constraint failed|datatype mismatch/i.test(m)) return new Erro('violates check constraint', '23514');
  if (/daily|limit exceeded|exceeded.*(limit|quota)/i.test(m)) return new Erro('O servidor atingiu o limite de uso de hoje. Seus estudos ficam guardados no aparelho e sobem amanhã.', 'LIMITE', 503);
  console.error('erro interno', m.slice(0, 500), e?.stack);
  return new Erro('Erro interno do servidor.', 'XX000', 500);
}

/**
 * Conta um uso e devolve quantos já foram na janela atual.
 * Uma linha por chave: a janela nova recomeça a contagem.
 */
export function contarUso(db, chave, janelaSeg, n = 1) {
  const janela = Math.floor(Date.now() / 1000 / janelaSeg);
  return cmd(db, `INSERT INTO limites (chave, janela, usos) VALUES (?1, ?2, ?3)
    ON CONFLICT (chave) DO UPDATE SET usos = CASE WHEN janela = excluded.janela THEN usos ELSE 0 END + excluded.usos, janela = excluded.janela RETURNING usos`, chave, janela, n);
}
export async function limitar(c, balde, max, janelaSeg, n = 1) {
  const r = await contarUso(c.db, `${c.uid}:${balde}`, janelaSeg, n).all();
  if (r.results[0].usos > max) throw new Erro(`Limite de uso atingido (${balde}). Aguarde alguns minutos.`, 'P0429');
}

/** Guarda por alguns minutos o resultado de uma conta pesada (cada linha lida conta no limite diário). */
export async function guardado(db, chave, minutos, calcular) {
  const g = await linha(db, 'SELECT valor, em FROM guardados WHERE chave = ?', chave);
  if (g && g.em > daqui(-minutos * 6e4)) return JSON.parse(g.valor);
  const v = await calcular();
  await cmd(db, 'INSERT INTO guardados VALUES (?1, ?2, ?3) ON CONFLICT (chave) DO UPDATE SET valor = excluded.valor, em = excluded.em', chave, JSON.stringify(v), agora()).run();
  return v;
}
export const novaVersao = db => cmd(db, "UPDATE guardados SET valor = CAST(valor AS INTEGER) + 1 WHERE chave = 'versao'");
