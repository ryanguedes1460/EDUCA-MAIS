// Resoluções comentadas ("explicação do professor"): passo a passo, explicação mais devagar
// de cada passo e por que cada alternativa está certa ou errada.
// Ficam em conteudo/resolucoes/<bloco>.json, em blocos de 200 questões pelo código
// (ex.: EM-MAT-00001..00200 → EM-MAT-0.json). Cada bloco é baixado só quando o aluno
// responde uma questão dele e depois fica guardado no aparelho (funciona offline).
export const TAM_BLOCO = 200;
/** Nome do bloco de um código: "EM-MAT-00257" → "EM-MAT-1"; "ENEM-2009-154" → "ENEM-2009-0". */
export function bloco(code) {
  const m = /^(.+)-(\d+)$/.exec(code || '');
  return m ? `${m[1]}-${Math.floor((+m[2] - 1) / TAM_BLOCO)}` : null;
}
const cache = new Map();
function carregar(nome) {
  if (!cache.has(nome)) {
    cache.set(nome, fetch(new URL(`../../conteudo/resolucoes/${nome}.json`, import.meta.url))
      .then(r => (r.ok ? r.json() : {}))
      .catch(() => { cache.delete(nome); return {}; }));
  }
  return cache.get(nome);
}
export async function resolucao(code) {
  const b = bloco(code);
  return b ? (await carregar(b))[code] || null : null;
}
