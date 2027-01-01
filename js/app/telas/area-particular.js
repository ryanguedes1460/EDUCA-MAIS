// Área particular dentro de Meu Vestibular: contagem de dias, conteúdos que já caíram, provas por ano e dia,
// videoaulas, flashcards e revisão total. O conteúdo vem do banco e só a própria conta lê (js/core/area-particular.js).
import { html, useState, useEffect, useMemo, useApp, go, PageHead, Field, Select, Bar, Tabs, Seg, Loading, Modal, toast, Icon } from '../ui.js';
import * as area_ from '../../core/area-particular.js';
import { catalog, bancoCarregando } from '../../core/conteudo.js';
import * as store from '../../core/store.js';
import { dayKey, norm } from '../../core/util.js';
import { isDue, stage } from '../../lib/srs.js';
import { indexar, hash, ultimas } from '../../lib/vestibular.js';
import { diasAte, NIVEIS, nivel, filaRevisao, ritmo } from '../../lib/area-particular.js';
import { Revisao } from './flashcards.js';

export const carregarArea = area_.carregar;
const PRIORIDADE = { 1: ['ok', 'Cai quase sempre'], 2: ['warn', 'Cai bastante'], 3: ['', 'Cai às vezes'] };
const porExtenso = s => new Date(s + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const caiu = c => [c.obj && `${c.obj} ${c.obj === 1 ? 'objetiva' : 'objetivas'}`, c.diss && `${c.diss} ${c.diss === 1 ? 'dissertativa' : 'dissertativas'}`].filter(Boolean).join(' e ');
const Fora = ({ href, children }) => html`<a class="btn sm" href=${href} target="_blank" rel="noopener noreferrer">${children}</a>`;

function Video({ v, onClose }) {
  return html`<${Modal} title=${v.t} icon="play" onClose=${onClose} wide foot=${html`<a class="btn ghost" href=${`https://www.youtube.com/watch?v=${v.y}`} target="_blank" rel="noopener noreferrer">Abrir no YouTube</a><button class="btn primary" onClick=${onClose}>Fechar</button>`}>
    <div class="ap-video"><iframe src=${`https://www.youtube-nocookie.com/embed/${v.y}?rel=0&playsinline=1`} title=${v.t} allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
    <p class="small muted">${v.c}. Se o vídeo não tocar aqui, use "Abrir no YouTube".</p></${Modal}>`;
}
function CartaoVideo({ v, visto, onVer, onMarcar }) {
  return html`<article class=${'ap-vid' + (visto ? ' visto' : '')}><button class="ap-capa" onClick=${onVer} aria-label=${`Assistir: ${v.t}`}><span class="modal-ic"><${Icon} name="play" size=${18} /></span><span class="grow"><b>${v.t}</b><span class="tiny faint" style="display:block">${[v.c, v.m, v.ano].filter(Boolean).join(' · ')}</span></span></button>
    <button class=${'btn ghost sm icon' + (visto ? ' on' : '')} aria-pressed=${!!visto} aria-label=${visto ? 'Desmarcar como assistida' : 'Marcar como assistida'} title=${visto ? 'Assistida' : 'Marcar como assistida'} onClick=${onMarcar}><${Icon} name="checkCircle" size=${18} /></button></article>`;
}

function Hoje({ area, estado, dias, prova, irPara, onData, cartoes }) {
  const { geral, conteudos, provas } = area, r = ritmo(conteudos, estado, dias), vistos = conteudos.length - r.faltam;
  const sabe = conteudos.filter(c => nivel(estado, c.id) === 3).length, feitas = provas.filter(p => estado.p?.[`${p.ano}-${p.dia}`]?.feita).length;
  const proximos = filaRevisao(conteudos, estado).slice(0, 3);
  return html`<div class="col" style="gap:16px">
    <section class="card pad ap-conta"><div class="ap-dias num" aria-label=${`Faltam ${dias} dias`}>${Math.max(0, dias)}</div>
      <div class="grow"><h2>${dias > 1 ? 'dias para a prova' : dias === 1 ? 'dia: a prova é amanhã' : dias === 0 ? 'A prova é hoje' : 'A prova já passou'}</h2><p>${porExtenso(prova.data)} <span class=${'chip ' + (prova.oficial ? 'ok' : 'warn')}>${prova.oficial ? 'data oficial' : 'previsão'}</span></p>
        ${!prova.oficial && html`<p class="small muted">${geral.prova.nota}</p>`}<div class="mt"><button class="btn sm" onClick=${onData}><${Icon} name="calendar" size=${16} />${prova.oficial ? 'Mudar a data' : 'Saiu a data oficial?'}</button></div></div></section>
    <div class="grid mv-tres">
      <section class="card pad col" style="gap:8px"><div class="row between"><b>Conteúdos revisados</b><span class="num">${vistos}/${conteudos.length}</span></div><${Bar} value=${vistos} max=${conteudos.length} /><p class="small muted">${r.faltam ? `${r.porSemana} por semana bastam para ver tudo e deixar o último mês para provas antigas.` : `Você já viu tudo uma vez e sabe bem ${sabe}.`}</p></section>
      <section class="card pad col" style="gap:8px"><div class="row between"><b>Provas feitas</b><span class="num">${feitas}/${provas.length}</span></div><${Bar} value=${feitas} max=${provas.length} /><p class="small muted">De 2015 a 2027, com o 1º e o 2º dia.</p></section>
      <section class="card pad col" style="gap:8px"><div class="row between"><b>Flashcards dominados</b><span class="num">${cartoes ? cartoes.cards.filter(c => stage(c) === 'dominado').length : 0}/${area.cartoes.length}</span></div><${Bar} value=${cartoes ? cartoes.cards.filter(c => stage(c) === 'dominado').length : 0} max=${area.cartoes.length} /><p class="small muted">${cartoes?.cards.some(c => isDue(c)) ? `${cartoes.cards.filter(c => isDue(c)).length} para revisar hoje.` : 'Nada vencido hoje.'}</p></section>
    </div>
    <section class="card pad col" style="gap:10px"><h3>Comece por aqui</h3>${proximos.map(c => html`<div class="row between wrap" style="gap:8px"><span><b>${c.n}</b> <span class="small muted">${c.m}, ${caiu(c)}</span></span><span class=${'chip ' + PRIORIDADE[c.p][0]}>${PRIORIDADE[c.p][1]}</span></div>`)}
      <div><button class="btn primary" onClick=${() => irPara('revisao')}>Abrir a revisão total</button></div></section>
    <div class="grid g2">
      <section class="card pad col" style="gap:8px"><h3>Como é a prova</h3>${geral.formato.map(([t, x]) => html`<p class="small"><b>${t}:</b> ${x}</p>`)}</section>
      <section class="card pad col" style="gap:8px"><h3>Para não perder ponto na dissertativa</h3><ul class="small ap-lista">${geral.regras.map(x => html`<li>${x}</li>`)}</ul></section></div>
    <section class="card pad col" style="gap:8px"><h3>Temas de redação</h3><ul class="small ap-lista">${geral.redacao.map(([a, t]) => html`<li><b class="num">${a}</b> ${t}</li>`)}</ul></section>
  </div>`;
}

function Ficha({ c, estado, onNivel, onVideo, onTreinar }) {
  const n = nivel(estado, c.id);
  return html`<details class="card pad ap-ficha"><summary><span class="grow"><b>${c.n}</b><span class="small muted" style="display:block">${c.m}. ${caiu(c)}, em ${c.anos.length} de 13 anos</span></span>${n ? html`<span class=${'chip ' + NIVEIS[n][0]}>${NIVEIS[n][1]}</span>` : html`<span class=${'chip ' + PRIORIDADE[c.p][0]}>${PRIORIDADE[c.p][1]}</span>`}</summary>
    <div class="col" style="gap:10px;margin-top:12px"><p class="small"><b>O que já perguntaram:</b> ${c.sub}.</p><p>${c.ess}</p><p class="tiny faint num">Anos: ${c.anos.join(', ')}</p>
      ${c.v.length > 0 && html`<div class="col" style="gap:6px">${c.v.map(v => html`<button class="ap-link" onClick=${() => onVideo(v)}><${Icon} name="play" size=${16} /><span>${v.t} <span class="faint">${v.c}</span></span></button>`)}</div>`}
      <div class="row wrap between" style="gap:8px"><${Nivel} n=${n} onChange=${x => onNivel(c.id, x)} /><button class="btn sm" onClick=${() => onTreinar(c.m)}>Treinar ${c.m}</button></div></div></details>`;
}
const Nivel = ({ n, onChange }) => html`<${Seg} value=${n} onChange=${onChange} items=${[1, 2, 3].map(i => [i, NIVEIS[i][1]])} />`;

function Conteudos({ area, estado, materias, ...acoes }) {
  const [m, setM] = useState(''), [q, setQ] = useState(''), [p, setP] = useState('');
  const t = norm(q).trim(), ls = area.conteudos.filter(c => (!m || c.m === m) && (!p || c.p === +p) && (!t || norm(`${c.n} ${c.sub} ${c.ess}`).includes(t))).sort((a, b) => a.p - b.p || b.anos.length - a.anos.length || (b.obj + b.diss) - (a.obj + a.diss));
  return html`<div class="col" style="gap:12px"><div class="grid ap-filtros"><${Field} label="Buscar"><input class="input" type="search" value=${q} placeholder="Ex.: pilha, rim, Vargas" onInput=${e => setQ(e.target.value)} /></${Field}>
      <${Field} label="Matéria"><${Select} value=${m} onChange=${setM} all="Todas" options=${materias.map(x => [x, x])} /></${Field}><${Field} label="Frequência"><${Select} value=${p} onChange=${setP} all="Todas" options=${Object.entries(PRIORIDADE).map(([k, v]) => [k, v[1]])} /></${Field}></div>
    <p class="small muted">${ls.length} ${ls.length === 1 ? 'conteúdo' : 'conteúdos'}, do que mais cai para o que menos cai. ${area.geral.aviso}</p>
    ${ls.map(c => html`<${Ficha} key=${c.id} c=${c} estado=${estado} ...${acoes} />`)}</div>`;
}

function Total({ area, estado, materias, dias, onNivel, onVideo }) {
  const [m, setM] = useState(''), [aberto, setAberto] = useState(false);
  const fila = filaRevisao(area.conteudos, estado, { materia: m }), c = fila[0], r = ritmo(area.conteudos, estado, dias);
  const conta = [0, 1, 2, 3].map(n => area.conteudos.filter(x => (!m || x.m === m) && nivel(estado, x.id) === n).length);
  useEffect(() => setAberto(false), [c?.id]);
  return html`<div class="col" style="gap:14px;max-width:820px;width:100%;margin:0 auto">
    <div class="row between wrap"><${Field} label="Matéria"><${Select} value=${m} onChange=${setM} all="Todas" options=${materias.map(x => [x, x])} /></${Field}><div class="row wrap" style="gap:6px">${NIVEIS.map(([k, t], i) => html`<span class=${'chip ' + k}>${t}: <b class="num">${conta[i]}</b></span>`)}</div></div>
    ${c ? html`<section class="card pad col ap-rev" style="gap:14px"><div class="row between wrap"><span class="eyebrow">${c.m}</span><span class=${'chip ' + PRIORIDADE[c.p][0]}>${PRIORIDADE[c.p][1]}</span></div><h2>${c.n}</h2>
        <p class="small muted">Já caiu: ${c.sub}.</p>
        ${!aberto ? html`<p>Antes de abrir, diga em voz alta ou escreva o que você lembra.</p><div><button class="btn primary lg" onClick=${() => setAberto(true)}>Conferir o resumo</button></div>`
          : html`<p class="ap-ess">${c.ess}</p>${c.v.map(v => html`<button class="ap-link" onClick=${() => onVideo(v)}><${Icon} name="play" size=${16} /><span>${v.t} <span class="faint">${v.c}</span></span></button>`)}
            <div class="field"><span>Quanto você lembrava?</span><div class="row wrap">${[1, 2, 3].map(i => html`<button class=${'btn' + (i === 3 ? ' primary' : '')} onClick=${() => onNivel(c.id, i)}>${NIVEIS[i][1]}</button>`)}</div></div>`}</section>
      <p class="small muted">${fila.length} na fila. O que você não sabe volta amanhã, o mais ou menos em 7 dias e o que você sabe em 30. ${r.faltam ? `Ritmo: ${r.porSemana} conteúdos novos por semana.` : ''}</p>`
      : html`<section class="card pad center col"><h2>Revisão em dia</h2><p class="muted">Os conteúdos voltam na hora certa. Aproveite para fazer uma prova antiga.</p></section>`}</div>`;
}

function Provas({ area, estado, onProva }) {
  const anos = [...new Set(area.provas.map(p => p.ano))];
  return html`<div class="col" style="gap:12px"><p class="small muted">Cada vestibular leva o número do ano seguinte: o de 2027 foi aplicado em dezembro de 2026. Os arquivos abrem nos sites que os publicam. As resoluções são do Curso Objetivo, porque a Vunesp não divulga a correção das dissertativas.</p>
    ${anos.map(a => html`<section class="card pad col" key=${a} style="gap:12px"><h3 class="num">${a}</h3><div class="grid g2">${area.provas.filter(p => p.ano === a).map(p => { const k = `${p.ano}-${p.dia}`, e = estado.p?.[k] || {}; return html`<div class="col ap-dia" style="gap:8px"><div class="row between"><b>${p.dia}º dia</b><span class="tiny faint">${p.data}</span></div><p class="small muted">${p.dia === 1 ? '80 objetivas' : '20 dissertativas e redação'}</p>
        <div class="row wrap" style="gap:6px">${p.prova ? html`<${Fora} href=${p.prova}>Prova</${Fora}>` : html`<span class="small faint">Caderno não publicado: os enunciados estão na resolução.</span>`}${p.gab && html`<${Fora} href=${p.gab}>Gabarito</${Fora}>`}<${Fora} href=${p.res}>Resolução</${Fora}></div>
        <div class="row wrap between"><label class="check small"><input type="checkbox" checked=${!!e.feita} onChange=${x => onProva(k, { ...e, feita: x.target.checked })} /> Já fiz</label>
          ${e.feita && html`<label class="row small">${p.dia === 1 ? 'Acertos' : 'Minha nota'} <input class="input num" style="width:76px" type="number" inputmode="decimal" min="0" max=${p.dia === 1 ? 80 : 100} value=${e.nota ?? ''} onChange=${x => onProva(k, { ...e, nota: x.target.value === '' ? null : Math.min(p.dia === 1 ? 80 : 100, Math.max(0, +x.target.value || 0)) })} /> de ${p.dia === 1 ? 80 : 100}</label>`}</div></div>`; })}</div></section>`)}</div>`;
}

function Videos({ area, estado, onVideo, onVisto }) {
  const [g, setG] = useState('1fase'), [m, setM] = useState('');
  const todos = useMemo(() => { const vistos = new Set(); return [...area.videos, ...area.conteudos.flatMap(c => c.v.map(v => ({ ...v, g: 'aulas', m: c.m, n: c.n })))].filter(v => { const k = v.g + v.y; return !vistos.has(k) && vistos.add(k); }); }, [area]);
  const doGrupo = todos.filter(v => v.g === g), mats = [...new Set(doGrupo.map(v => v.m))], ls = doGrupo.filter(v => !m || v.m === m);
  return html`<div class="col" style="gap:12px"><div><${Seg} value=${g} onChange=${x => { setG(x); setM(''); }} items=${[...area.geral.grupos, ['aulas', 'Aulas por conteúdo']]} /></div>
    ${mats.length > 1 && html`<div style="max-width:280px"><${Field} label="Matéria"><${Select} value=${m} onChange=${setM} all="Todas" options=${mats.map(x => [x, x])} /></${Field}></div>`}
    <p class="small muted">${ls.length} ${ls.length === 1 ? 'videoaula' : 'videoaulas'} de ${new Set(ls.map(v => v.c)).size} canais do YouTube.</p>
    <div class="grid g2">${ls.map(v => html`<${CartaoVideo} key=${v.g + v.y} v=${v} visto=${estado.v?.[v.y]} onVer=${() => onVideo(v)} onMarcar=${() => onVisto(v.y)} />`)}</div></div>`;
}

function Cartoes({ area, materias, col, onEstudar }) {
  const [m, setM] = useState(''), de = useMemo(() => new Map(area.conteudos.map(c => [c.id, c])), [area]);
  if (!col) return html`<${Loading} />`;
  const ok = c => !m || de.get(c)?.m === m, devidos = col.cards.filter(c => isDue(c) && ok(c.conteudo)), faltam = col.faltam.filter(c => ok(c.c)).sort((a, b) => de.get(a.c).p - de.get(b.c).p);
  const total = area.cartoes.filter(c => ok(c.c)).length, dom = col.cards.filter(c => ok(c.conteudo) && stage(c) === 'dominado').length;
  return html`<section class="card pad col" style="gap:14px;max-width:720px;width:100%;margin:0 auto"><div class="row between wrap"><h2>${total} flashcards</h2><${Select} value=${m} onChange=${setM} all="Todas as matérias" style="max-width:220px" options=${materias.filter(x => area.cartoes.some(c => de.get(c.c).m === x)).map(x => [x, x])} /></div>
    <${Bar} value=${total - faltam.length} max=${total} lg /><p class="small muted">${total - faltam.length} já estudados, ${dom} dominados, ${devidos.length} para revisar agora.</p>
    <div class="row wrap"><button class="btn primary lg" disabled=${!devidos.length && !faltam.length} onClick=${() => onEstudar(devidos, faltam.slice(0, 20))}>${faltam.length ? `Estudar ${devidos.length ? 'e revisar' : `${Math.min(20, faltam.length)} novos`}` : devidos.length ? 'Revisar' : 'Tudo em dia'}</button></div>
    <p class="tiny faint">Os novos entram de 20 em 20, começando pelo que mais cai. Os que você errar voltam antes.</p></section>`;
}

function DataProva({ prova, onSalvar, onClose }) {
  const [d, setD] = useState(prova.data), [o, setO] = useState(true);
  return html`<${Modal} title="Data da prova" icon="calendar" onClose=${onClose} foot=${html`<button class="btn ghost" onClick=${onClose}>Cancelar</button><button class="btn primary" disabled=${!/^20\d\d-\d\d-\d\d$/.test(d)} onClick=${() => onSalvar({ data: d, oficial: o })}>Salvar</button>`}>
    <div class="col" style="gap:12px"><${Field} label="1º dia de prova"><input class="input" type="date" value=${d} onInput=${e => setD(e.target.value)} /></${Field}><label class="check"><input type="checkbox" checked=${o} onChange=${e => setO(e.target.checked)} /> É a data do edital oficial</label></div></${Modal}>`;
}

const ABAS = [['hoje', 'Início'], ['revisao', 'Revisão total'], ['conteudos', 'O que já caiu'], ['provas', 'Provas'], ['videos', 'Videoaulas'], ['cartoes', 'Flashcards']];
export function Particular({ area }) {
  const app = useApp();
  const [aba, setAba] = useState(() => sessionStorage.getItem('em:area') || 'hoje');
  const [estado, setEstado] = useState(area.estado);
  const [col, setCol] = useState(null);
  const [rev, setRev] = useState(null);
  const irPara = a => { setAba(a); try { sessionStorage.setItem('em:area', a); } catch {} window.scrollTo(0, 0); };
  const mudar = f => setEstado(e => { const n = f(e); area.estado = n; area_.salvarEstado(area, n); return n; });
  const carregarCartoes = () => area_.colecao(area.cartoes).then(setCol);
  useEffect(() => { carregarCartoes(); }, []);
  const prova = estado.prova || area.geral.prova, dias = diasAte(prova.data, dayKey());
  const materias = [...new Set(area.conteudos.map(c => c.m))];
  const onNivel = (id, n) => mudar(e => ({ ...e, c: { ...e.c, [id]: { n, em: new Date().toISOString() } } }));
  const onVisto = y => mudar(e => { const v = { ...e.v }; if (v[y]) delete v[y]; else v[y] = 1; return { ...e, v }; });
  const onVideo = v => app.setModal(html`<${Video} v=${v} onClose=${() => app.setModal(null)} />`);
  const onData = () => app.setModal(html`<${DataProva} prova=${prova} onClose=${() => app.setModal(null)} onSalvar=${p => { mudar(e => ({ ...e, prova: p })); app.setModal(null); toast('Data salva'); }} />`);
  const onTreinar = async m => {
    if (bancoCarregando()) { toast('Preparando as questões…'); await bancoCarregando(); }
    const [cat, answers] = await Promise.all([catalog(), store.all('answers')]), idx = indexar(cat), u = ultimas(answers), s = String(Date.now());
    const qs = area.geral.estilos.flatMap(e => idx.grupos.get(e + '|' + m) || []).sort((a, b) => !!u.get(a.id)?.is_correct - !!u.get(b.id)?.is_correct || hash(s + a.id) - hash(s + b.id)).slice(0, 15);
    if (!qs.length) return toast('Ainda não há questões dessa matéria neste aparelho.');
    sessionStorage.setItem('em:novaPratica', JSON.stringify({ ids: qs.map(q => q.id), title: `Treino de ${m}`, volta: 'vestibular' })); go('questoes', 'nova-pratica', Date.now());
  };
  const onEstudar = async (devidos, novos) => {
    if (novos.length) await area_.adicionar(area, novos, await catalog());
    const c = await area_.colecao(area.cartoes), ids = new Set([...devidos, ...novos].map(x => x.id)), fila = c.cards.filter(x => ids.has(x.id));
    setCol(c); if (fila.length) setRev(fila);
  };
  if (rev) return html`<${Revisao} cards=${rev} title=${`Flashcards ${area.geral.sigla}`} voltar="Voltar" onDone=${() => { setRev(null); carregarCartoes(); }} />`;
  const comum = { area, estado, materias, dias, onNivel, onVideo, onVisto, onTreinar };
  return html`<div class="col fade-in" style="gap:16px"><${PageHead} eyebrow=${area.geral.titulo} title=${area.geral.saudacao} />
    <${Tabs} value=${aba} onChange=${irPara} items=${ABAS} />
    ${aba === 'revisao' ? html`<${Total} ...${comum} />` : aba === 'conteudos' ? html`<${Conteudos} ...${comum} />` : aba === 'provas' ? html`<${Provas} area=${area} estado=${estado} onProva=${(k, v) => mudar(e => ({ ...e, p: { ...e.p, [k]: v } }))} />`
      : aba === 'videos' ? html`<${Videos} ...${comum} />` : aba === 'cartoes' ? html`<${Cartoes} area=${area} materias=${materias} col=${col} onEstudar=${onEstudar} />`
        : html`<${Hoje} ...${comum} prova=${prova} irPara=${irPara} onData=${onData} cartoes=${col} />`}</div>`;
}
