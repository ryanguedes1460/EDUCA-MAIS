// Meu Vestibular: até 5 faculdades escolhidas, questões do dia, treino intensivo, simulado por faculdade
// e a ordem de liberação dos flashcards exclusivos. Sem dependências de tela: testado em tests/unidade.
//
// O sorteio é determinístico: com o mesmo dia, a mesma conta e as mesmas escolhas, todo aparelho
// monta a mesma lista. As respostas de hoje não entram na conta, para a lista não mudar no meio do dia.
import { UNIVERSIDADES } from '../data/instituicoes.js';
import { accuracy, weakTopics } from './stats.js';
import { dayKey } from '../core/util.js';

export const MAX_FACULDADES = 5;
export const QUESTOES_DIA = [10, 20, 30, 40];
export const CARTOES_DIA = 10;
const ENEM = ['INEP (ENEM)', 'Estilo ENEM'];

// Faculdades com vestibular próprio: o treino usa principalmente as questões no estilo delas.
const PROPRIO = {
  USP: ['Estilo FUVEST'], UNICAMP: ['Estilo UNICAMP'], UNESP: ['Estilo Unesp'], ITA: ['Estilo ITA'], IME: ['Estilo IME'], UERJ: ['Estilo UERJ'],
  UnB: ['Estilo PAS/UnB'], UFPR: ['Estilo UFPR'], UFRGS: ['Estilo UFRGS'], UFSC: ['Estilo UFSC'], UECE: ['Estilo UECE'], UEA: ['Estilo UEA'],
  UNITINS: ['Estilo UNITINS'], UEMA: ['Estilo PAES/UEMA', 'Estilo UEMA'], UEMASUL: ['Estilo vestibular UEMASUL'], UNEB: ['Estilo UFBA'],
  UPE: ['Estilo UFPE'], UEL: ['Estilo UFPR'], UEM: ['Estilo UFPR'], UESPI: ['Estilo UFPI']
};
// Faculdades que usam o ENEM e também têm questões autorais no estilo da região: o ENEM pesa mais.
const REGIONAL = {
  UFMG: 'Estilo UFMG', UFPE: 'Estilo UFPE', UFBA: 'Estilo UFBA', UFPA: 'Estilo UFPA', UFG: 'Estilo UFG', UFPI: 'Estilo UFPI', UFRN: 'Estilo UFRN',
  UFMT: 'Estilo UFMT', UFMS: 'Estilo UFMS', UFES: 'Estilo UFES', UFAL: 'Estilo UFAL', UFS: 'Estilo UFS', UFPB: 'Estilo UFPB', UNIR: 'Estilo UNIR',
  UFRR: 'Estilo UFRR', UNIFAP: 'Estilo UNIFAP', UFAC: 'Estilo UFAC'
};

const montar = (id, nome, uf) => ({
  id, nome, uf, proprio: !!PROPRIO[id],
  estilos: PROPRIO[id] || [...ENEM, ...(REGIONAL[id] ? [REGIONAL[id]] : [])],
  exatas: id === 'ITA' || id === 'IME'
});
export const FACULDADES = [
  ...Object.entries(UNIVERSIDADES).flatMap(([uf, l]) => l.map(([sigla, nome]) => montar(sigla, nome, uf))),
  montar('IME', 'Instituto Militar de Engenharia', 'RJ'),
  montar('PARTICULAR', 'Faculdade particular (ENEM, ProUni ou Fies)', null)
];
const porId = new Map(FACULDADES.map(f => [f.id, f]));

// As outras faculdades do Brasil (conteudo/faculdades.json, Censo do INEP) têm id "ies:<código>".
// Elas entram por pedido: até alguém preparar o treino, valem o ENEM e o estilo do estado.
const PEDIDO = /^ies:[1-9]\d{0,6}$/;
export const porPedido = id => PEDIDO.test(id);
const ESTILO_UF = {
  SP: 'Estilo Unesp', RJ: 'Estilo UERJ', PR: 'Estilo UFPR', RS: 'Estilo UFRGS', SC: 'Estilo UFSC', CE: 'Estilo UECE', MA: 'Estilo PAES/UEMA', AM: 'Estilo UEA', TO: 'Estilo UNITINS', DF: 'Estilo PAS/UnB',
  ...Object.fromEntries(Object.entries(UNIVERSIDADES).flatMap(([uf, l]) => l.filter(([s]) => REGIONAL[s]).map(([s]) => [uf, REGIONAL[s]])))
};
const daUf = uf => [...ENEM, ...(ESTILO_UF[uf] ? [ESTILO_UF[uf]] : [])];
const avulsas = new Map();
const nova = (id, x = {}) => ({ id, sigla: '', nome: 'Faculdade escolhida', uf: null, cidade: '', proprio: false, exatas: false, ...x, estilos: daUf(x.uf), pedido: true });
/** Recebe a lista do INEP: [[código, sigla, nome, uf, cidade, pública], ...]. Devolve as faculdades. */
export function registrarFaculdades(linhas) {
  return linhas.map(([cod, sigla, nome, uf, cidade, publica]) => {
    const id = `ies:${cod}`, f = Object.assign(avulsas.get(id) || {}, nova(id, { sigla, nome, uf, cidade, publica: !!publica }));
    avulsas.set(id, f); return f;
  });
}
/** O que a administração já preparou: [{ faculdade, situacao, estilos, recado }]. */
export function aplicarKits(kits) {
  for (const f of avulsas.values()) if (f.kit) Object.assign(f, { kit: null, proprio: false, estilos: daUf(f.uf) });
  for (const k of kits) {
    const f = faculdade(k.faculdade); if (!f?.pedido) continue;
    f.kit = k;
    if (k.situacao === 'pronta' && k.estilos?.length) { f.estilos = k.estilos; f.proprio = true; }
  }
}
export const faculdade = id => porId.get(id) || avulsas.get(id) || (porPedido(id) ? avulsas.set(id, nova(id)).get(id) : undefined);
export const siglaDe = f => (f.id === 'PARTICULAR' ? 'Particular' : f.pedido ? f.sigla || f.nome : f.id);
/**
 * Em que ponto está o treino de uma faculdade:
 * disponivel (já faz parte do app) · pronta · sem_material · preparando (dentro de um dia) · geral (o dia passou: valem ENEM e estilo do estado)
 */
export function situacao(f, pedido, agora = Date.now()) {
  if (!f.pedido) return 'disponivel';
  if (f.kit) return f.kit.situacao;
  return !pedido || Date.parse(pedido.due_at) > agora ? 'preparando' : 'geral';
}

/** Só faculdades conhecidas, sem repetir, no máximo 5; quantidade dentro das opções. */
export function normalizarPerfil(p = {}) {
  const facs = [...new Set(Array.isArray(p.faculdades) ? p.faculdades : [])].filter(id => porId.has(id) || porPedido(id)).slice(0, MAX_FACULDADES);
  const mats = (Array.isArray(p.dificuldades) ? p.dificuldades : []).filter(m => PESOS[m]).slice(0, 12);
  return { faculdades: facs, questoes_dia: QUESTOES_DIA.includes(+p.questoes_dia) ? +p.questoes_dia : 20, dificuldades: mats, updated_at: p.updated_at || new Date().toISOString() };
}

// Quanto cada matéria aparece no treino. É uma divisão de estudo da Educa Mais, não o peso oficial do edital.
export const PESOS = { Matemática: 3, Português: 3, Biologia: 2, Física: 2, Química: 2, História: 2, Geografia: 2, Literatura: 1, Inglês: 1, Filosofia: 1, Sociologia: 1 };
const PESOS_EXATAS = { Matemática: 1, Física: 1, Química: 1 };
export const MATERIAS = Object.keys(PESOS);
export const pesosDe = f => (f.exatas ? PESOS_EXATAS : PESOS);

/** Número estável (FNV-1a) para sortear sempre igual com a mesma semente. */
export function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0;
}

/** Organiza o banco por estilo de prova e matéria. Fundamental, concursos e CNH ficam fora. */
export function indexar(cat) {
  const banca = new Map(cat.boards.map(b => [b.id, b.name])), materia = new Map(cat.subjects.map(s => [s.id, s.name]));
  const grupos = new Map();
  for (const q of cat.bank) {
    if (q.level !== 'enem' && q.level !== 'medio') continue;
    const m = materia.get(q.subject_id), b = banca.get(q.board_id);
    if (!PESOS[m] || !b) continue;
    const k = b + '|' + m;
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(q);
  }
  return { grupos, banca, materia };
}
const lista = (idx, estilos, m) => estilos.flatMap(e => idx.grupos.get(e + '|' + m) || []);

/** Última resposta de cada questão. */
export function ultimas(answers) {
  const u = new Map();
  for (const a of answers) { const x = u.get(a.question_id); if (!x || x.answered_at < a.answered_at) u.set(a.question_id, a); }
  return u;
}

/** Escolhe uma questão da lista: nunca vista primeiro, sem repetir o tema do dia. */
function sortear(cands, semente, usados, temas, vistas) {
  let melhor = null, nota = Infinity;
  for (const q of cands) {
    if (usados.has(q.id)) continue;
    const u = vistas.get(q.id);
    // 0 nova · 1 errada antes · 2 já acertada; repetir um tema do dia pesa menos que repetir questão
    const n = (u ? (u.is_correct ? 4 : 2) : 0) + (temas.has(q.topic_id + '|' + q.theme) ? 1 : 0) + hash(semente + q.id) / 4294967296;
    if (n < nota) { nota = n; melhor = q; }
  }
  return melhor;
}

function novas(idx, facs, n, semente, usados, temas, vistas, tipo = 'nova') {
  const out = [], cont = {};
  // sem questão para uma faculdade, a vez passa para a próxima
  for (let i = 0, falhas = 0; out.length < n && falhas < facs.length; i++) {
    const f = facs[i % facs.length], pesos = pesosDe(f), c = (cont[f.exatas ? 'x' : 'g'] ||= {});
    const ordem = Object.keys(pesos).sort((a, b) => ((c[a] || 0) + 1) / pesos[a] - ((c[b] || 0) + 1) / pesos[b] || hash(semente + a) - hash(semente + b));
    let achou = null;
    for (const m of ordem) {
      // na faculdade com vestibular próprio, a matéria que ainda não tem questão no estilo dela vem do ENEM
      achou = sortear(lista(idx, f.estilos, m), semente, usados, temas, vistas) || (f.proprio && !f.exatas ? sortear(lista(idx, ENEM, m), semente, usados, temas, vistas) : null);
      if (achou) { c[m] = (c[m] || 0) + 1; break; }
    }
    if (!achou) { falhas++; continue; }
    falhas = 0;
    usados.add(achou.id); temas.add(achou.topic_id + '|' + achou.theme);
    out.push({ q: achou, tipo, fac: f.id });
  }
  return out;
}

const escopo = facs => {
  const mats = new Set(facs.flatMap(f => Object.keys(pesosDe(f))));
  const estilos = [...new Set([...facs.flatMap(f => f.estilos), ...(facs.some(f => !f.exatas) ? ENEM : [])])];
  return { mats, estilos };
};

/** Conteúdos em que a pessoa mais erra, dentro das matérias das faculdades dela. */
export function fracos(cat, facs, answers) {
  const { mats } = escopo(facs);
  return weakTopics(accuracy(answers, cat.questions, cat.subjects, cat.topics).byTopic, 3).filter(t => mats.has(t.subject));
}

function reforco(cat, idx, facs, n, semente, usados, temas, vistas, answers, dificuldades) {
  if (n <= 0) return [];
  const { mats, estilos } = escopo(facs), out = [];
  const alvos = fracos(cat, facs, answers).slice(0, 4).map(t => {
    const l = lista(idx, estilos, t.subject);
    return l.filter(q => q.topic_id === t.id);
  }).filter(l => l.length);
  // sem histórico suficiente, reforça as matérias que a pessoa marcou como difíceis
  if (!alvos.length) for (const m of dificuldades) if (mats.has(m)) alvos.push(lista(idx, estilos, m));
  for (let i = 0; out.length < n && i < n * 3 && alvos.length; i++) {
    const q = sortear(alvos[i % alvos.length], semente, usados, new Set(), vistas);
    if (!q) continue;
    usados.add(q.id); temas.add(q.topic_id + '|' + q.theme);
    out.push({ q, tipo: 'reforco', fac: null });
  }
  return out;
}

/**
 * Questões do dia: cerca de 15% de revisão do que errou, 35% de reforço nos pontos fracos
 * e o resto dividido entre as faculdades. Devolve [{ q, tipo: 'nova'|'reforco'|'revisao', fac }].
 */
export function montarDia({ cat, perfil, answers = [], dia = dayKey(), semente = '' }) {
  const facs = perfil.faculdades.map(faculdade).filter(Boolean);
  if (!facs.length) return [];
  const antes = answers.filter(a => dayKey(a.answered_at) < dia);
  const idx = indexar(cat), vistas = ultimas(antes), usados = new Set(), temas = new Set(), s = `${dia}:${semente}:`;
  const n = perfil.questoes_dia, { mats, estilos } = escopo(facs), doEstilo = new Set(estilos);
  const erradas = [...vistas.values()].filter(a => !a.is_correct).map(a => cat.question(a.question_id))
    .filter(q => q && (q.level === 'enem' || q.level === 'medio') && mats.has(idx.materia.get(q.subject_id)) && doEstilo.has(idx.banca.get(q.board_id)))
    .sort((a, b) => hash(s + a.id) - hash(s + b.id)).slice(0, Math.round(n * 0.15));
  const rev = erradas.map(q => { usados.add(q.id); return { q, tipo: 'revisao', fac: null }; });
  const ref = reforco(cat, idx, facs, Math.round(n * 0.35), s, usados, temas, vistas, antes, perfil.dificuldades);
  const nov = novas(idx, facs, n - rev.length - ref.length, s, usados, temas, vistas);
  return [...nov, ...ref, ...rev].sort((a, b) => a.q.difficulty - b.q.difficulty || hash(s + a.q.id) - hash(s + b.q.id));
}

/** Treino intensivo: só os pontos fracos. Muda a cada rodada. */
export function montarIntensivo({ cat, perfil, answers = [], n = 15, semente = '' }) {
  const facs = perfil.faculdades.map(faculdade).filter(Boolean);
  if (!facs.length) return [];
  return reforco(cat, indexar(cat), facs, n, semente, new Set(), new Set(), ultimas(answers), answers, perfil.dificuldades).map(x => x.q);
}

/** Simulado de treino para uma faculdade, com as matérias na proporção do treino. */
export function montarSimulado({ cat, fac, answers = [], n = 30, semente = '' }) {
  const f = faculdade(fac); if (!f) return [];
  const { materia, ...idx } = indexar(cat);
  return novas({ ...idx, materia }, [f], n, semente, new Set(), new Set(), ultimas(answers)).map(x => x.q)
    .sort((a, b) => a.subject_id - b.subject_id || a.difficulty - b.difficulty);
}

/** Acerto por faculdade, só com questões dos estilos dela. */
export function porFaculdade(cat, facs, answers) {
  const banca = new Map(cat.boards.map(b => [b.id, b.name]));
  return facs.map(f => {
    const e = new Set(f.estilos); let n = 0, ok = 0;
    for (const a of answers) { const q = cat.question(a.question_id); if (q && e.has(banca.get(q.board_id))) { n++; if (a.is_correct) ok++; } }
    return { fac: f, n, ok };
  });
}

/** Ordem dos flashcards exclusivos: matérias difíceis e de maior peso primeiro, intercaladas. */
export function ordenarCartoes(cartoes, perfil, semente = '') {
  const facs = perfil.faculdades.map(faculdade).filter(Boolean);
  const mats = new Set(facs.flatMap(f => Object.keys(pesosDe(f))));
  const peso = m => (PESOS[m] || 1) * (perfil.dificuldades.includes(m) ? 2 : 1);
  const grupos = {};
  for (const c of cartoes) if (mats.has(c.subject)) (grupos[c.subject] ||= []).push(c);
  const out = [];
  for (const m in grupos) grupos[m].sort((a, b) => hash(semente + a.code) - hash(semente + b.code)).forEach((c, i) => out.push([(i + 1) / peso(m), hash(semente + m), c]));
  return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
}
