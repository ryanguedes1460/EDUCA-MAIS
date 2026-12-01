// Lógica pura da Formação de Condutores (CNH), sem tela: usada pelo app, pela administração e pelos testes.
import { richText } from '../core/util.js';

export const AREA_CNH = 6;
export const NOME = 'Educa Mais — Formação de Condutores';
// Regra nacional (Resolução CONTRAN nº 1.020/2025, arts. 31 a 34). A administração pode atualizar em app_settings.cnh_regras.
export const REGRAS_PADRAO = { questoes: 30, acertos: 20, minutos: 60, alternativas: 4, fonte: 'Resolução CONTRAN nº 1.020/2025, arts. 31 a 34', conferido_em: '2026-12-01' };
// Distribuição de treino do simulado completo (30 questões). A regra nacional deixa a distribuição oficial a cargo da SENATRAN;
// esta é a da Educa Mais, para cobrir todos os assuntos do conteúdo programático.
export const DISTRIBUICAO = { 'Legislação de Trânsito': 4, 'Placas e Sinalização': 6, 'Circulação e Conduta': 4, 'Infrações e Penalidades': 3, 'Direção Defensiva': 5, 'Primeiros Socorros': 3, 'Meio Ambiente e Cidadania': 2, 'Mecânica Básica': 2, 'Situações Práticas': 1 };
/** Estados (para regras e avisos de cada DETRAN). */
export const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
export const embaralhar = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Texto dos materiais ("## título", "- item", "1. item", tabelas com "|", **negrito**) em HTML seguro. */
export function md(src) {
  const linhas = String(src || '').split('\n');
  const out = []; let lista = null, tabela = null;
  const fecha = () => { if (lista) { out.push(`</${lista}>`); lista = null; } if (tabela) { out.push(tabela.join('') + '</tbody></table></div>'); tabela = null; } };
  const inline = t => richText(t);
  for (const l of linhas) {
    const s = l.trim();
    if (!s) { fecha(); continue; }
    if (/^\|/.test(s)) {
      const cel = s.replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      if (cel.every(c => /^:?-{2,}:?$/.test(c))) continue;
      if (!tabela) { fecha(); tabela = [`<div class="table-wrap"><table class="t md-t"><thead><tr>${cel.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>`]; }
      else tabela.push(`<tr>${cel.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`);
      continue;
    }
    if (tabela) fecha();
    let m;
    if ((m = s.match(/^#{2,3}\s+(.*)/))) { fecha(); out.push(`<h3>${inline(m[1])}</h3>`); }
    else if ((m = s.match(/^[-•]\s+(.*)/))) { if (lista !== 'ul') { fecha(); out.push('<ul>'); lista = 'ul'; } out.push(`<li>${inline(m[1])}</li>`); }
    else if ((m = s.match(/^\d+[.)]\s+(.*)/))) { if (lista !== 'ol') { fecha(); out.push('<ol>'); lista = 'ol'; } out.push(`<li>${inline(m[1])}</li>`); }
    else { fecha(); out.push(`<p>${inline(s)}</p>`); }
  }
  fecha();
  return out.join('');
}

/** Escolhe n questões dos assuntos pedidos; com preferir, primeiro as não respondidas e as erradas. */
export function escolher(d, ids, n, preferir) {
  const pool = embaralhar(d.qs.filter(q => ids.has(q.subject_id)));
  // primeiro as não respondidas e as erradas; depois o resto
  const peso = q => (preferir && !d.ultima.has(q.id) ? 0 : d.ultima.get(q.id) === false ? 1 : 2);
  return pool.sort((a, b) => peso(a) - peso(b)).slice(0, n);
}

/** Monta o simulado completo, distribuindo as questões pelos assuntos. */
export function montarProva(d, total) {
  const soma = Object.values(DISTRIBUICAO).reduce((a, b) => a + b, 0);
  let out = [];
  for (const s of d.subjects) {
    const k = Math.round((DISTRIBUICAO[s.name] || 1) * total / soma);
    out.push(...escolher(d, new Set([s.id]), k, true));
  }
  if (out.length < total) { const usados = new Set(out.map(q => q.id)); out.push(...embaralhar(d.qs.filter(q => !usados.has(q.id))).slice(0, total - out.length)); }
  return embaralhar(out.slice(0, total));
}

/** Tipos de material da área. */
export const KINDS = { resumo: 'Resumo', aula: 'Aula explicativa', regra_estadual: 'Regra / aviso por estado', aviso: 'Aviso geral' };
const HTTPS = /^https:\/\/[^\s<>"]{4,490}$/;
/** Confere um material antes de gravar (as mesmas regras do banco); devolve a mensagem de erro ou null. */
export function validarMaterial(m) {
  if (!KINDS[m.kind]) return 'Escolha o tipo.';
  if (String(m.title || '').trim().length < 2) return 'Título muito curto.';
  if (m.uf && !UFS.includes(m.uf)) return 'Estado inválido.';
  if (m.video_url && !HTTPS.test(m.video_url)) return 'O link do vídeo precisa começar com https://';
  if (m.source_url && !HTTPS.test(m.source_url)) return 'O link da fonte oficial precisa começar com https://';
  if ((m.summary || '').length > 600) return 'Resumo curto com mais de 600 caracteres.';
  if ((m.body || '').length > 60000) return 'Texto muito longo (máximo de 60 mil caracteres).';
  if (m.duration_min != null && !(m.duration_min >= 1 && m.duration_min <= 600)) return 'Duração entre 1 e 600 minutos.';
  return null;
}
/** Aprovado? Usa o mínimo proporcional quando o simulado tem outro tamanho (ex.: 20 de 30 = 2/3). */
export function aprovado(acertos, feitas, regras) {
  if (!feitas) return false;
  return acertos >= Math.ceil(regras.acertos * feitas / regras.questoes);
}
