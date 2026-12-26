// Imita o banco do Cloudflare (D1) com o SQLite que vem no Node, na memória, com os mesmos limites do serviço.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { comandos } from '../../scripts/gerar-banco-d1.mjs';

const ler = p => readFileSync(new URL('../../servidor/' + p, import.meta.url), 'utf8');

class Comando {
  constructor(d, sql, v = []) { this.d = d; this.sql = sql; this.v = v; }
  bind(...v) {
    if (v.length > 100) throw new Error('D1: mais de 100 parâmetros');
    if (v.some(x => x === undefined)) throw new Error('D1: parâmetro undefined em ' + this.sql.slice(0, 120));
    if (v.some(x => typeof x === 'string' && x.length > 2e6)) throw new Error('D1: valor com mais de 2 MB');
    return new Comando(this.d, this.sql, v);
  }
  rodar() {
    if (this.sql.length > 100000) throw new Error('D1: comando com mais de 100 KB');
    // "?" repetido e "?1" chegam ao SQLite do mesmo jeito que no D1
    const usados = /\?\d/.test(this.sql) ? Object.fromEntries(this.v.map((x, i) => [String(i + 1), x])) : null;
    const st = this.d.prepare(this.sql);
    const p = usados ? this.v.slice(0, Math.max(...[...this.sql.matchAll(/\?(\d+)/g)].map(m => +m[1]))) : this.v;
    this.d.contador.comandos++;
    return { results: st.all(...p).map(l => ({ ...l })), success: true, meta: {} };
  }
  async all() { return this.rodar(); }
  async run() { return this.rodar(); }
  async first() { return this.rodar().results[0] ?? null; }
}
export function abrirBanco({ grande = false } = {}) {
  const d = new DatabaseSync(':memory:'); d.contador = { comandos: 0 };
  d.exec('PRAGMA foreign_keys = ON'); d.exec(ler('esquema.sql')); d.exec(ler('semente.sql'));
  const cs = comandos(); d.exec('BEGIN'); for (const c of grande ? cs : cs.slice(0, 1)) d.exec(c); d.exec('COMMIT');
  return {
    direto: d,
    prepare: sql => new Comando(d, sql),
    async batch(cs) {
      d.exec('BEGIN');
      try { const r = cs.map(c => c.rodar()); d.exec('COMMIT'); return r; } catch (e) { d.exec('ROLLBACK'); throw e; }
    }
  };
}
/** Imita o Workers KV. */
export function abrirArquivos() {
  const m = new Map();
  return { get: async k => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); }, delete: async k => { m.delete(k); } };
}
