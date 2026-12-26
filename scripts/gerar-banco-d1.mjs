// Transforma as questões dos arquivos do site (conteudo/*.json) em SQL para o banco do Cloudflare (D1).
//   node scripts/gerar-banco-d1.mjs [pasta]      → grava questoes-01.sql, questoes-02.sql... (padrão: dist-banco/)
// Os ids são os mesmos que o site calcula em js/core/banco.js.
// Plano grátis: até 100 mil gravações por dia, e cada questão custa umas 4 (a linha e os índices). Por isso os
// arquivos podem ser aplicados em dias diferentes; "INSERT OR IGNORE" deixa repetir sem duplicar.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expandir } from '../js/core/banco.js';
import iniciais from '../js/data/conteudo-inicial.js';
import { paraBusca, data } from '../servidor/comum.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const COLS = ['id', 'code', 'subject_id', 'topic_id', 'level', 'difficulty', 'board_id', 'year', 'qtype', 'theme', 'statement', 'image_path', 'image_alt', 'explanation', 'hint', 'source', 'status', 'created_at', 'updated_at', 'visibility', 'opcoes', 'busca'];
const valor = v => v == null || v === '' ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;

export function questoes() {
  const arquivos = [['banco', 'e1'], ['provas', 'e2'], ['colecao', 'e3'], ['condutores', 'e4']];
  return [...iniciais.questions, ...arquivos.flatMap(([f, p]) => expandir(JSON.parse(readFileSync(join(ROOT, 'conteudo', f + '.json'), 'utf8')), p).questions)].map(q => ({
    ...q, year: q.year ?? null, created_at: data(q.updated_at), updated_at: data(q.updated_at), visibility: 'public', status: 'published',
    opcoes: JSON.stringify(q.options.map(o => ({ id: o.id, question_id: q.id, position: o.position, body: o.body, is_correct: !!o.is_correct }))), busca: paraBusca(q.statement, q.theme, q.explanation)
  }));
}
/** Comandos de no máximo ~90 KB cada (o limite do D1 é 100 KB). */
export function comandos(qs = questoes()) {
  const cab = `INSERT OR IGNORE INTO questions (${COLS.join(', ')}) VALUES\n`, r = []; let b = [], n = 0;
  for (const q of qs) {
    const s = `(${COLS.map(k => valor(q[k])).join(', ')})`, t = Buffer.byteLength(s);
    if (n + t > 90000) { r.push(cab + b.join(',\n') + ';'); b = []; n = 0; }
    b.push(s); n += t;
  }
  r.push(cab + b.join(',\n') + ';');
  return r;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const pasta = process.argv[2] || join(ROOT, 'dist-banco'); mkdirSync(pasta, { recursive: true });
  const cs = comandos(), porArquivo = 60;
  for (let i = 0; i < cs.length; i += porArquivo) writeFileSync(join(pasta, `questoes-${String(i / porArquivo + 1).padStart(2, '0')}.sql`), cs.slice(i, i + porArquivo).join('\n') + '\n');
  console.log(`${cs.length} comandos em ${Math.ceil(cs.length / porArquivo)} arquivos, pasta ${pasta}`);
}
