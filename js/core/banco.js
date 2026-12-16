// Banco de questões grande, em dois arquivos compactos:
//   conteudo/banco.json   milhares de questões autorais (ids e1000000-…)
//   conteudo/provas.json  questões oficiais do ENEM 2009–2025, autorais de concursos, vestibulares e do ensino médio (ids e2000000-…)
//   conteudo/colecao.json coleção curada 2.4: fundamental (1º ao 9º ano), médio e ENEM, autorais (ids e3000000-…)
//   conteudo/condutores.json Formação de Condutores (CNH): questões autorais, placas e materiais (ids e4000000-…)
// Usado por quem estuda sem conta e como reserva offline.
// Aqui eles viram o mesmo formato das questões do banco de dados, com os mesmos ids.
const hex = (n, w) => n.toString(16).padStart(w, '0');
export const bid = n => `e1000000-0000-4000-a000-${hex(n, 12)}`;
export const boid = (n, p) => `e1000000-0000-4000-b000-${hex(n * 10 + p, 12)}`;
export const pid = n => `e2000000-0000-4000-a000-${hex(n, 12)}`;
export const poid = (n, p) => `e2000000-0000-4000-b000-${hex(n * 10 + p, 12)}`;
export const cid = n => `e3000000-0000-4000-a000-${hex(n, 12)}`;
export const coid = (n, p) => `e3000000-0000-4000-b000-${hex(n * 10 + p, 12)}`;
export const did = n => `e4000000-0000-4000-a000-${hex(n, 12)}`;
export const doid = (n, p) => `e4000000-0000-4000-b000-${hex(n * 10 + p, 12)}`;
export const VERSAO = 8; // 8: enunciados do ENEM completados pelo caderno do INEP
// As questões dos arquivos têm, no banco de dados, data até esta e ids nesta faixa:
// quem já tem os arquivos no aparelho só precisa baixar do servidor o que mudou depois.
export const DATA = '2026-11-28T00:00:00.000Z';
export const ID_MIN = 'e1000000-0000-4000-a000-000000000000', ID_MAX = 'e4000000-0000-4000-a000-ffffffffffff';

/** Converte um arquivo compacto no formato das tabelas. prefixo 'e2' usa os ids de provas.json; 'e3', os de colecao.json; 'e4', os de condutores.json. */
export function expandir(raw, prefixo = 'e1') {
  const now = prefixo === 'e1' ? '2026-11-26T00:00:00.000Z' : '2026-11-28T00:00:00.000Z';
  const qid = { e1: bid, e2: pid, e3: cid, e4: did }[prefixo], oid = { e1: boid, e2: poid, e3: coid, e4: doid }[prefixo];
  const nomes = Object.fromEntries((raw.boards || []).map(b => [b.id, b.name.replace('Estilo ', '')]));
  const questions = raw.q.map(([code, subject_id, topic_id, level, difficulty, theme, statement, explanation, hint, opts, correct, board, year, source], i) => {
    const n = i + 1, id = qid(n), board_id = board || 1;
    return {
      id, code, subject_id, topic_id, level, difficulty, board_id, year: year || 2026, qtype: 'multiple_choice', theme, statement,
      image_path: null, image_alt: null, explanation, hint,
      source: source || (board_id === 1 ? 'Questão autoral da Educa Mais (2026).' : `Questão autoral da Educa Mais no estilo da prova ${nomes[board_id]} (2026). Não é uma questão oficial.`),
      status: 'published', visibility: 'public', updated_at: now,
      options: opts.map((body, p) => ({ id: oid(n, p), question_id: id, position: p, body, is_correct: p === correct }))
    };
  });
  return { areas: raw.areas || [], subjects: raw.subjects, topics: raw.topics, boards: raw.boards || [], materiais: raw.materiais || [], questions };
}

async function json(nome) {
  const r = await fetch(new URL('../../conteudo/' + nome, import.meta.url));
  if (!r.ok) throw new Error('Banco de questões indisponível');
  return r.json();
}

export async function baixar() {
  const partes = (await Promise.all([json('banco.json'), json('provas.json'), json('colecao.json'), json('condutores.json')])).map((raw, i) => expandir(raw, ['e1', 'e2', 'e3', 'e4'][i]));
  const juntar = k => partes.flatMap(p => p[k]);
  return { areas: juntar('areas'), subjects: juntar('subjects'), topics: juntar('topics'), boards: juntar('boards'), materiais: juntar('materiais'), questions: juntar('questions') };
}
