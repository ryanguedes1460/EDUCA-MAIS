// Mede o tempo com o app aberto na tela e o tempo fazendo questões.
// Funciona sem internet: cada período fica no aparelho (tabela app_usage) e sobe quando houver conexão.
//  * "aberto": o app está visível. Trocar de aba, minimizar ou bloquear a tela encerra o período.
//  * "questoes": há uma questão na tela e a pessoa mexeu no aparelho nos últimos 5 minutos.
// O período em andamento também vai para o localStorage a cada 15 s, para não se perder se o aparelho desligar.
import { configured } from './backend.js';
import * as auth from './auth.js';
import * as store from './store.js';
import * as sync from './sync.js';
import { on } from './bus.js';
import { uuid } from './util.js';

const PASSO = 15e3;
const FOLGA = 45e3;            // interrupção menor que isso continua o mesmo período; maior (tela bloqueada, computador suspenso) começa outro
const PARADO = 5 * 60e3;
const GRAVAR = 5 * 60e3;
const MAXIMO = 12 * 3600e3;    // o banco aceita períodos de até 24 h
const MINIMO = 5e3;
const PREFIXO = 'em:uso:';

const vivo = { aberto: null, questoes: null };   // { id, scope, kind, a, b, gravadoEm }
let telasDeQuestao = 0, ultimaAcao = Date.now(), ligado = false;

const chave = s => `${PREFIXO}${s.scope}:${s.kind}:${s.id}`;
const visivel = () => document.visibilityState === 'visible';
const podeContar = () => { const s = store.currentScope(); return !!s && (!configured || (auth.isLogged() && s === auth.state.user.id)); };
const linha = s => ({ id: s.id, kind: s.kind, started_at: new Date(s.a).toISOString(), ended_at: new Date(s.b).toISOString(), created_at: new Date(s.a).toISOString(), deleted_at: null });

async function gravar(s) {
  if (!s || s.scope !== store.currentScope()) return;   // de outra conta: fica no localStorage até ela voltar
  s.gravadoEm = Date.now();
  try {
    if (s.b - s.a >= MINIMO) await store.put('app_usage', linha(s));
    if (vivo[s.kind] !== s) localStorage.removeItem(chave(s));
  } catch (e) { console.warn('tempo de uso', e); }
}

function encerrar(kind) { const s = vivo[kind]; vivo[kind] = null; return gravar(s); }

function estender(kind, t) {
  let s = vivo[kind];
  if (s && (t < s.b || t - s.b > FOLGA || t - s.a > MAXIMO || s.scope !== store.currentScope())) { encerrar(kind); s = null; }
  if (!s) s = vivo[kind] = { id: uuid(), scope: store.currentScope(), kind, a: t, b: t, gravadoEm: Date.now() };
  s.b = t;
  try { localStorage.setItem(chave(s), JSON.stringify([s.a, s.b])); } catch {}
}

function medir() {
  if (!podeContar()) { encerrar('aberto'); encerrar('questoes'); return; }
  const agora = Date.now();
  estender('aberto', agora);
  if (telasDeQuestao > 0 && agora - ultimaAcao <= PARADO) estender('questoes', agora);
}

/** Recupera períodos que ficaram só no localStorage (app fechado à força, aparelho desligado). */
async function recuperar() {
  if (!podeContar()) return;
  const scope = store.currentScope(), pre = `${PREFIXO}${scope}:`;
  for (const k of Object.keys(localStorage).filter(k => k.startsWith(pre))) {
    try {
      const [kind, id] = k.slice(pre.length).split(':');
      if (vivo[kind]?.id === id) continue;
      const [a, b] = JSON.parse(localStorage.getItem(k));
      if (Math.abs(Date.now() - b) < 2 * 60e3) continue;   // pode ser de outra aba ainda aberta
      const cur = await store.get('app_usage', id);
      if (store.currentScope() !== scope) return;
      if (b - a >= MINIMO && !(cur && new Date(cur.ended_at).getTime() >= b)) await store.put('app_usage', linha({ id, kind, a, b }));
      localStorage.removeItem(k);
    } catch { localStorage.removeItem(k); }
  }
}

function passo() {
  if (!visivel()) return;
  medir();
  for (const s of Object.values(vivo)) if (s && Date.now() - s.gravadoEm >= GRAVAR) gravar(s);
}

/** A tela de questões avisa quando abre e quando fecha. */
export function emQuestao(sim) {
  if (sim) { telasDeQuestao++; ultimaAcao = Date.now(); if (ligado && visivel()) medir(); return; }
  if (ligado && visivel()) medir();
  telasDeQuestao = Math.max(0, telasDeQuestao - 1);
  if (!telasDeQuestao) encerrar('questoes');
}

/** Períodos em andamento, no formato das linhas de app_usage. */
export function emAndamento() {
  if (ligado && visivel()) medir();
  return Object.values(vivo).filter(s => s && s.scope === store.currentScope()).map(linha);
}

/** Esquece o que está sendo medido (usado ao apagar o histórico). */
export function zerar() {
  vivo.aberto = vivo.questoes = null;
  const pre = `${PREFIXO}${store.currentScope()}:`;
  for (const k of Object.keys(localStorage)) if (k.startsWith(pre)) localStorage.removeItem(k);
}

export function iniciar() {
  if (ligado) return;
  ligado = true;
  setInterval(passo, PASSO);
  for (const ev of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll', 'touchstart']) {
    window.addEventListener(ev, () => { ultimaAcao = Date.now(); }, { passive: true, capture: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (visivel()) { ultimaAcao = Date.now(); medir(); recuperar(); }
    else { medir(); gravar(vivo.aberto); gravar(vivo.questoes); }
  });
  window.addEventListener('pagehide', () => { if (visivel()) { medir(); gravar(vivo.aberto); gravar(vivo.questoes); } });
  on('store:scope', () => { if (visivel()) medir(); recuperar(); });
  auth.antesDeSair.push(async () => {
    if (visivel()) medir();
    await Promise.all([encerrar('aberto'), encerrar('questoes')]);
    if (navigator.onLine) await sync.push();   // sem pendências, os dados da conta são apagados deste aparelho ao sair
  });
  if (visivel()) medir();
}
