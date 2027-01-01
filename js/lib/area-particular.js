// Contas da área particular: contagem de dias, ordem da revisão e ritmo. Sem telas: testado em tests/unidade.
const DIA = 864e5;
const meiaNoite = s => { const [a, m, d] = s.split('-').map(Number); return Date.UTC(a, m - 1, d); };
/** Dias inteiros entre hoje (AAAA-MM-DD, no horário da pessoa) e a prova. */
export const diasAte = (prova, hoje) => Math.round((meiaNoite(prova) - meiaNoite(hoje)) / DIA);

/** Nível de cada conteúdo: 0 não visto · 1 não sei · 2 mais ou menos · 3 sei. */
export const NIVEIS = [['', 'Não revisado'], ['bad', 'Não sei'], ['warn', 'Mais ou menos'], ['ok', 'Sei']];
export const nivel = (estado, id) => estado.c?.[id]?.n || 0;

/** Ordem da revisão total: o que não sabe primeiro, depois o que mais cai. "Sei" volta depois de 30 dias. */
export function filaRevisao(conteudos, estado, { materia = '', agora = Date.now() } = {}) {
  const grupo = c => { const x = estado.c?.[c.id]; if (!x?.n) return 1; return x.n === 1 ? 0 : x.n === 2 ? 2 : 3; };
  const espera = [0, 1 * DIA, 7 * DIA, 30 * DIA];
  return conteudos.filter(c => !materia || c.m === materia)
    .filter(c => { const x = estado.c?.[c.id]; return !x?.n || agora - Date.parse(x.em) >= espera[x.n]; })
    .sort((a, b) => grupo(a) - grupo(b) || a.p - b.p || (b.obj + b.diss * 2) - (a.obj + a.diss * 2));
}

/** Quantos conteúdos por semana para ver tudo uma vez e sobrar o último mês para provas antigas. */
export function ritmo(conteudos, estado, dias) {
  const faltam = conteudos.filter(c => !nivel(estado, c.id)).length, semanas = Math.max(1, Math.floor((dias - 30) / 7));
  return { faltam, semanas, porSemana: Math.ceil(faltam / semanas) };
}
