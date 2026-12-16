// Plano da conta (grátis ou pago) e limites do plano grátis.
// O plano vem do servidor (função my_plan) e fica guardado no aparelho para funcionar offline.
// Recursos: questoes (questões sem limite), simulados (simulados sem limite), cnh (Formação de Condutores sem limite),
// vestibular (Meu Vestibular). Professores e administração têm tudo.
import { sb, configured } from './backend.js';
import * as auth from './auth.js';
import * as store from './store.js';
import { emit } from './bus.js';
import { confirmDialog, dayKey } from './util.js';
import { catalog } from './conteudo.js';

export const LIMITES_PADRAO = { questoes_dia: 20, simulados_mes: 1, cnh_questoes_dia: 20, cnh_simulados_semana: 1 };
const AREA_CNH = 6;
const GRATIS = { plan_id: 'gratis', name: 'Grátis', features: [], limits: LIMITES_PADRAO };

let atual = GRATIS;
export const plano = () => atual;
export const pago = () => atual.plan_id !== 'gratis';
/** Sem servidor (modo local) não há cobrança: tudo liberado. */
export const tem = recurso => !configured || !auth.isLogged() || auth.can('admin.access') || auth.can('teacher.area') || (atual.features || []).includes(recurso);
const lim = () => ({ ...LIMITES_PADRAO, ...(atual.limits || {}) });

export async function load() {
  if (!auth.isLogged()) { atual = GRATIS; return atual; }
  const salvo = await store.meta.get('plano', null);
  if (salvo) atual = salvo;
  if (!navigator.onLine || !sb) return atual;
  const { data, error } = await sb.rpc('my_plan');
  if (error || !data) return atual;          // servidor sem a função: continua como estava
  const mudou = JSON.stringify(data) !== JSON.stringify(atual);
  atual = data; await store.meta.set('plano', data);
  if (mudou) emit('plano:change', data);
  return atual;
}

const ehCnh = (cat, qid) => cat.subject(cat.question(qid)?.subject_id)?.area_id === AREA_CNH;

/** Quantas questões o plano grátis já usou hoje (gerais e da CNH). */
export async function usoHoje() {
  const [cat, answers] = await Promise.all([catalog(), store.all('answers')]);
  const hoje = dayKey();
  const r = { questoes: 0, cnh: 0 };
  for (const a of answers) if (a.mode !== 'simulado' && dayKey(a.answered_at) === hoje) ehCnh(cat, a.question_id) ? r.cnh++ : r.questoes++;
  return r;
}

/** Simulados começados no mês (gerais) e na semana (CNH), sem contar os das turmas. */
export async function simuladosFeitos() {
  const tentativas = (await store.all('exam_attempts')).filter(a => !a.assignment_id && !a.filters?.desafio);
  const agora = new Date(), mes = agora.toISOString().slice(0, 7), semana = Date.now() - 7 * 864e5;
  return {
    gerais: tentativas.filter(a => !a.filters?.cnh && String(a.started_at).slice(0, 7) === mes).length,
    cnh: tentativas.filter(a => a.filters?.cnh && Date.parse(a.started_at) > semana).length
  };
}

async function oferecer(texto) {
  if (await confirmDialog(texto, { ok: 'Ver planos' })) location.hash = '#planos';
}

/** Pode responder mais uma questão agora? Se não, oferece os planos. */
export async function podeResponder(cat, q) {
  const cnh = cat.subject(q.subject_id)?.area_id === AREA_CNH;
  if (tem(cnh ? 'cnh' : 'questoes')) return true;
  const uso = await usoHoje(), max = cnh ? lim().cnh_questoes_dia : lim().questoes_dia;
  if ((cnh ? uso.cnh : uso.questoes) < max) return true;
  await oferecer(`Você já resolveu as ${max} questões grátis de hoje${cnh ? ' da Formação de Condutores' : ''}. Amanhã tem mais, ou assine para resolver sem limite.`);
  return false;
}

/** Pode começar mais um simulado? Se não, oferece os planos. */
export async function podeSimulado(cnh = false) {
  if (tem(cnh ? 'cnh' : 'simulados')) return true;
  const feitos = await simuladosFeitos();
  if (cnh ? feitos.cnh < lim().cnh_simulados_semana : feitos.gerais < lim().simulados_mes) return true;
  await oferecer(cnh ? `O plano grátis inclui ${lim().cnh_simulados_semana} simulado da CNH por semana. Com o Passe CNH você faz quantos quiser até o dia da prova.`
    : `O plano grátis inclui ${lim().simulados_mes} simulado por mês. Assine para fazer simulados sem limite.`);
  return false;
}
