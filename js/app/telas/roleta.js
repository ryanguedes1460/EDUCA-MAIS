// Roleta de matérias: gira, abre a matéria (roleta de dentro com os assuntos) e mostra as questões e a
// revisão do assunto, cada questão com a dificuldade e de onde veio. Endereço: #roleta/fisica/mecanica
import { html, useState, useEffect, useRef, useMemo, useData, go, PageHead, Tabs, Select, Field, Empty, Loading, Icon } from '../ui.js';
import * as store from '../../core/store.js';
import { catalog, bancoCarregando, DIFFICULTY, LEVELS } from '../../core/conteudo.js';
import { plainText } from '../../core/util.js';
import { materia, assuntos, montarLista, resumosDe } from '../../lib/roleta.js';
import { DISCIPLINAS, RESUMOS } from '../../data/resumos.js';
import { Roleta } from '../roleta.js';
import { referencia, oficial } from './questoes.js';

const POR_VEZ = 10, TREINO = 20;
const num = n => n.toLocaleString('pt-BR');
const nq = n => `${num(n)} ${n === 1 ? 'questão' : 'questões'}`;

function praticar(qs, titulo, rota) {
  sessionStorage.setItem('em:novaPratica', JSON.stringify({ ids: qs.map(q => q.id), title: titulo, volta: rota }));
  go('questoes', 'nova-pratica', Date.now());
}

function Questao({ q, cat, ultima, abrir }) {
  const t = plainText(q.statement), tp = cat.topic(q.topic_id), s = cat.subject(q.subject_id);
  return html`<button class="card qitem roleta-q" onClick=${abrir}><span class="grow">
    <span class="q-meta"><span class="chip accent">${DIFFICULTY[q.difficulty]}</span>${ultima === true ? html`<span class="chip ok">acertou</span>` : ultima === false ? html`<span class="chip danger">errou</span>` : null}</span>
    <span class="roleta-enun">${t.length > 190 ? t.slice(0, 190) + '…' : t}</span>
    <span class="tiny muted">De onde veio: <b>${referencia(q, cat)}</b></span>
    <span class="tiny faint">${[s?.name, tp?.name].filter(Boolean).join(' · ')}</span></span>
    <${Icon} name="chevronRight" size=${16} cls="faint" /></button>`;
}

function Painel({ mat, a, d }) {
  const { cat, ultimas } = d, m = materia(mat);
  const [aba, setAba] = useState('questoes');
  const [f, setF] = useState({ dificuldade: '', origem: '', nivel: '' });
  const [n, setN] = useState(POR_VEZ);
  const titulo = `${m.nome} · ${a.nome}`, rota = `roleta/${mat}/${a.id}`;
  const set = (k, v) => { setF(x => ({ ...x, [k]: v })); setN(POR_VEZ); };
  const lista = useMemo(() => montarLista(a.qs, { ...f, ultimas }), [a, f, ultimas]);
  const base = useMemo(() => montarLista(a.qs, { ...f, dificuldade: '' }), [a, f.origem, f.nivel]);
  const niveis = useMemo(() => Object.entries(LEVELS).filter(([k]) => a.qs.some(q => q.level === k)), [a]);
  const temOf = a.qs.some(oficial), soOf = a.qs.every(oficial);
  const erros = useMemo(() => a.qs.filter(q => ultimas.get(q.id) === false), [a, ultimas]);
  const resumos = useMemo(() => resumosDe(cat, mat, a, DISCIPLINAS, RESUMOS), [cat, mat, a]);
  const feitas = a.qs.filter(q => ultimas.has(q.id)).length;
  const comecar = k => praticar([...lista.slice(k), ...lista.slice(0, k)].slice(0, TREINO), titulo, rota);
  return html`<section class="roleta-painel fade-in" aria-label=${titulo}>
    <div class="row wrap between" style="gap:14px"><div><h2>${titulo}</h2><p class="small muted">${a.sub && m.tipo === 'materia' ? a.sub + '. ' : ''}${nq(a.qs.length)}, ${feitas ? `você já fez ${num(feitas)}` : 'nenhuma feita ainda'}.</p></div>
      ${aba === 'questoes' && html`<button class="btn primary" disabled=${!lista.length} onClick=${() => comecar(0)}><${Icon} name="pen" size=${16} />Treinar ${nq(Math.min(TREINO, lista.length))}</button>`}</div>
    <${Tabs} value=${aba} onChange=${setAba} items=${[['questoes', 'Questões'], ['revisao', `Revisão${erros.length ? ` (${num(erros.length)})` : ''}`]]} />
    ${aba === 'questoes' ? html`
      <div class="row wrap" role="group" aria-label="Dificuldade" style="gap:8px">${[['', 'Todas'], ...Object.entries(DIFFICULTY)].map(([k, l]) => { const c = k ? base.filter(q => q.difficulty === +k).length : base.length; return (c > 0 || !k) && html`<button class=${'chip' + (f.dificuldade === k ? ' on' : '')} aria-pressed=${f.dificuldade === k} onClick=${() => set('dificuldade', k)}>${l} <span class="num">${num(c)}</span></button>`; })}</div>
      ${((temOf && !soOf) || niveis.length > 1) && html`<div class="row wrap roleta-filtros">
        ${temOf && !soOf && html`<${Field} label="De onde veio"><${Select} value=${f.origem} onChange=${v => set('origem', v)} all="Todas" options=${[['oficial', 'Provas oficiais (ENEM)'], ['autoral', 'Autorais Educa Mais']]} /></${Field}>`}
        ${niveis.length > 1 && html`<${Field} label="Nível"><${Select} value=${f.nivel} onChange=${v => set('nivel', v)} options=${niveis} /></${Field}>`}</div>`}
      ${lista.length ? html`<div class="col" style="gap:10px">${lista.slice(0, n).map((q, i) => html`<${Questao} key=${q.id} q=${q} cat=${cat} ultima=${ultimas.get(q.id)} abrir=${() => comecar(i)} />`)}</div>
        ${n < lista.length && html`<button class="btn" style="align-self:center" onClick=${() => setN(n + POR_VEZ)}>Mostrar mais questões</button>`}`
        : html`<div class="card"><${Empty} icon="search" title="Nenhuma questão com esses filtros">Escolha outra dificuldade ou origem.</${Empty}></div>`}`
    : html`
      <div class="card pad col"><div class="row wrap between"><h3>O que você errou aqui</h3>${erros.length > 0 && html`<button class="btn primary sm" onClick=${() => praticar(erros.slice(0, TREINO), `Revisão · ${a.nome}`, rota)}><${Icon} name="bandage" size=${16} />Refazer ${nq(Math.min(TREINO, erros.length))}</button>`}</div>
        ${erros.length ? html`<div class="col" style="gap:10px">${erros.slice(0, 5).map(q => html`<${Questao} key=${q.id} q=${q} cat=${cat} ultima=${false} abrir=${() => praticar([q, ...erros.filter(x => x !== q)].slice(0, TREINO), `Revisão · ${a.nome}`, rota)} />`)}</div>` : html`<p class="small muted">Nenhum erro pendente. Quando você errar uma questão deste assunto, ela aparece aqui para refazer.</p>`}</div>
      ${resumos.length > 0 && html`<div class="col" style="gap:10px"><h3>Resumos e mapas mentais</h3><div class="grid g2">${resumos.slice(0, 8).map(r => html`<button class="card qitem resumo-card" onClick=${() => go('resumo', r.id)}><b>${r.titulo}</b><span class="small muted">${r.ideia}</span></button>`)}</div></div>`}
      <div class="row wrap"><button class="btn" onClick=${() => go('flashcards')}><${Icon} name="cards" size=${16} />Revisar flashcards</button><button class="btn ghost" onClick=${() => go('erros')}>Caderno de erros completo</button></div>`}
  </section>`;
}

export default function TelaRoleta({ params = [] }) {
  const [d] = useData(async () => {
    if (bancoCarregando()) await bancoCarregando();
    const [cat, answers] = await Promise.all([catalog(), store.all('answers')]);
    const ultimas = new Map();
    for (const x of answers.slice().sort((p, q) => p.answered_at.localeCompare(q.answered_at))) ultimas.set(x.question_id, x.is_correct);
    return { cat, ultimas };
  }, [], ['answers']);
  const [mat, setMat] = useState(materia(params[0]) ? params[0] : null);
  const [ass, setAss] = useState(mat ? params[1] || null : null);
  const painel = useRef(null), cache = useRef({ cat: null, m: new Map() });
  // muda o endereço sem remontar a tela; o botão voltar do aparelho funciona pelos endereços guardados
  const rota = (...p) => history.pushState(null, '', '#' + ['roleta', ...p.filter(Boolean)].join('/'));
  useEffect(() => { if (ass && d && painel.current) painel.current.scrollIntoView({ behavior: document.documentElement.dataset.motion === 'reduce' ? 'auto' : 'smooth', block: 'start' }); }, [mat, ass, !!d]);
  if (!d) return html`<${Loading} text="Preparando a roleta…" />`;
  if (cache.current.cat !== d.cat) cache.current = { cat: d.cat, m: new Map() };
  const lista = id => { const c = cache.current.m; if (!c.has(id)) c.set(id, assuntos(d.cat, id).map(a => ({ ...a, info: nq(a.qs.length) }))); return c.get(id); };
  const total = id => (lista(id).length ? nq(lista(id).reduce((s, a) => s + a.qs.length, 0)) : '');
  const a = mat && ass ? lista(mat).find(x => x.id === ass) : null;
  return html`<div class="col fade-in" style="gap:20px">
    <${PageHead} eyebrow="Praticar" title="Roleta de matérias">Gire e toque em uma matéria. Dentro dela abre outra roleta, com os assuntos.</${PageHead}>
    <${Roleta} mat=${mat} assunto=${ass} lista=${lista} infoMateria=${total}
      aoMateria=${id => { setMat(id); setAss(null); rota(id); }} aoAssunto=${id => { if (id === ass) painel.current?.scrollIntoView({ behavior: 'smooth' }); setAss(id); rota(mat, id); }} />
    <div ref=${painel} class="roleta-alvo">${a && html`<${Painel} key=${mat + a.id} mat=${mat} a=${a} d=${d} />`}</div>
  </div>`;
}
