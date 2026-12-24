// Contas do tempo de estudo (sem tela e sem banco: fácil de testar).
// Tudo é um "período" [início, fim] em milissegundos. Períodos que se cruzam (dois aparelhos
// ligados juntos, Pomodoro rodando enquanto a pessoa responde questões) contam uma vez só.
import { weekStart } from '../core/util.js';

export const PAUSA_VISITA = 5 * 60e3;   // sair por menos de 5 minutos não conta como fechar o app

/** Junta períodos que se cruzam ou que têm até "folga" ms entre eles. */
export function unir(periodos, folga = 0) {
  const out = [];
  for (const [a, b] of periodos.filter(p => p[1] > p[0]).sort((x, y) => x[0] - y[0])) {
    const u = out[out.length - 1];
    if (u && a <= u[1] + folga) u[1] = Math.max(u[1], b); else out.push([a, b]);
  }
  return out;
}

/** Quanto dos períodos (já unidos) cai entre de e ate, em ms. */
export const somar = (periodos, de, ate) => periodos.reduce((t, [a, b]) => t + Math.max(0, Math.min(b, ate) - Math.max(a, de)), 0);

/**
 * Prepara os dados da tela.
 * usos: linhas de app_usage; vivos: períodos ainda em andamento neste aparelho; sessoes: linhas de study_sessions.
 */
export function preparar({ usos = [], vivos = [], sessoes = [] }) {
  const linhas = [...usos, ...vivos].map(u => ({ kind: u.kind, p: [new Date(u.started_at).getTime(), new Date(u.ended_at).getTime()] }));
  const de = k => linhas.filter(l => l.kind === k).map(l => l.p);
  const inicio = linhas.reduce((m, l) => Math.min(m, l.p[0]), Infinity);
  const sess = sessoes.map(s => { const a = new Date(s.started_at).getTime(); return { kind: s.kind, p: [a, a + s.duration_sec * 1000] }; });
  // Antes de o app medir o uso, o tempo de questões só existe nas sessões de estudo.
  const antigas = sess.filter(s => s.kind === 'questoes' && s.p[0] < inicio).map(s => s.p);
  const questoes = unir([...de('questoes'), ...antigas]);
  const aberto = unir(de('aberto'));
  return {
    aberto, questoes,
    estudo: unir([...questoes, ...sess.filter(s => s.kind !== 'questoes').map(s => s.p)]),
    visitas: unir(aberto, PAUSA_VISITA).map(([a, b]) => ({ inicio: a, fim: b, aberto: somar(aberto, a, b), questoes: somar(questoes, a, b) })),
    inicio: Number.isFinite(inicio) ? inicio : null
  };
}

/** Totais entre de e ate. "vezes" conta as aberturas que começaram no período. */
export const resumo = (d, de, ate) => ({
  aberto: somar(d.aberto, de, ate), questoes: somar(d.questoes, de, ate), estudo: somar(d.estudo, de, ate),
  vezes: d.visitas.filter(v => v.inicio >= de && v.inicio < ate).length
});

// ---------- calendário (no fuso do aparelho) ----------
const inicioDo = {
  dia: t => { const x = new Date(t); x.setHours(0, 0, 0, 0); return x; },
  semana: t => weekStart(t),
  mes: t => { const x = new Date(t); return new Date(x.getFullYear(), x.getMonth(), 1); },
  ano: t => new Date(new Date(t).getFullYear(), 0, 1)
};
const avancar = {
  dia: x => new Date(x.getFullYear(), x.getMonth(), x.getDate() + 1),
  semana: x => new Date(x.getFullYear(), x.getMonth(), x.getDate() + 7),
  mes: x => new Date(x.getFullYear(), x.getMonth() + 1, 1),
  ano: x => new Date(x.getFullYear() + 1, 0, 1)
};
/** Início do dia, da semana (segunda), do mês ou do ano que contém t. */
export const comecoDe = (unidade, t = Date.now()) => inicioDo[unidade](t).getTime();
/** Fim (exclusivo) do dia, da semana, do mês ou do ano que contém t. */
export const fimDe = (unidade, t = Date.now()) => avancar[unidade](inicioDo[unidade](t)).getTime();

/** "Últimos n dias/semanas/meses/anos", contando hoje. */
export function ultimos(n, unidade, agora = Date.now()) {
  const x = inicioDo.dia(agora), y = x.getFullYear(), m = x.getMonth(), d = x.getDate();
  let de;
  if (unidade === 'dia') de = new Date(y, m, d - n + 1);
  else if (unidade === 'semana') de = new Date(y, m, d - 7 * n + 1);
  else {
    const meses = unidade === 'ano' ? 12 * n : n;
    const ultimoDia = new Date(y, m - meses + 1, 0).getDate();   // 31 de março menos um mês é 28 (ou 29) de fevereiro
    de = new Date(y, m - meses, Math.min(d, ultimoDia) + 1);
  }
  return { de: de.getTime(), ate: fimDe('dia', agora) };
}

/** Divide de..ate em dias, semanas, meses ou anos (as pontas podem ficar incompletas). */
export function faixas(de, ate, unidade) {
  const out = [];
  for (let x = inicioDo[unidade](de); x.getTime() < ate; x = avancar[unidade](x)) out.push({ de: Math.max(de, x.getTime()), ate: Math.min(ate, avancar[unidade](x).getTime()) });
  return out;
}

const DIAS = { dia: 1, semana: 7, mes: 30, ano: 365 };
/** Formas de agrupar que cabem no gráfico para esse período (no máximo 110 colunas). */
export const agrupamentos = (de, ate) => { const dias = Math.round((ate - de) / 864e5); return ['dia', 'semana', 'mes', 'ano'].filter(u => u === 'dia' ? dias <= 100 : dias / DIAS[u] <= 110 && dias >= DIAS[u]); };
export const agrupamentoPadrao = (de, ate) => { const dias = Math.round((ate - de) / 864e5); return dias <= 31 ? 'dia' : dias <= 120 ? 'semana' : dias <= 1100 ? 'mes' : 'ano'; };

/** Duração curta: "45 s", "12 min", "3 h 05". */
export function duracao(ms) {
  const s = Math.round(ms / 1000);
  if (s < 60) return s + ' s';
  const m = Math.round(s / 60);
  return m < 60 ? m + ' min' : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
}
