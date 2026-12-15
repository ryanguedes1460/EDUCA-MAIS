// Resoluções comentadas ("explicação do professor"): passo a passo, explicação mais devagar
// de cada passo e por que cada alternativa está certa ou errada. Ficam num arquivo à parte,
// por código de questão, carregado só quando o aluno responde (funciona offline depois de baixado).
let cache = null;
export function resolucoes() {
  return cache ||= fetch(new URL('../../conteudo/resolucoes.json', import.meta.url))
    .then(r => (r.ok ? r.json() : { r: {} })).then(d => d.r || {})
    .catch(() => { cache = null; return {}; });
}
export async function resolucao(code) { return code ? (await resolucoes())[code] || null : null; }
