// Educa Mais — Formação de Condutores: preparação para a prova teórica do DETRAN (CNH).
// Usa a estrutura que já existe: banco de questões (nível "cnh", área 6), simulados e correção da tela
// Questões, flashcards com revisão espaçada, cronograma, histórico (exam_attempts/answers) e o painel.
// Resumos, aulas e regras por estado vêm da tabela driver_materials (editável pela administração).
import { html, useState, useData, go, PageHead, Empty, Bar, Seg, Field, Select, Stat, toast, Icon, subjectIcon, subjectColor } from '../ui.js';
import * as store from '../../core/store.js';
import * as auth from '../../core/auth.js';
import { catalog, bancoCarregando } from '../../core/conteudo.js';
import { richText, plainText, nowISO } from '../../core/util.js';
import PLACAS from '../../data/placas-cnh.js';
import { wrongNow } from '../jogo.js';
import { isDue } from '../../lib/srs.js';
import { AREA_CNH, NOME, REGRAS_PADRAO, UFS, embaralhar, md, escolher, montarProva, aprovado } from '../../lib/condutores.js';
export { AREA_CNH, NOME, REGRAS_PADRAO, md, montarProva };

const CAT_PLACA = { regulamentacao: 'Regulamentação', advertencia: 'Advertência', indicacao: 'Indicação, serviços e obras' };
const AULAS_FEITAS = 'cnh:aulas';
const lsGet = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const pctTxt = (a, b) => b ? Math.round(a / b * 100) + '%' : '–';

export const Texto = ({ src }) => html`<div class="md" dangerouslySetInnerHTML=${{ __html: md(src) }}></div>`;
const Placa = ({ p, size = 96 }) => html`<img class="placa-img" src=${`conteudo/placas/${p.file}.svg`} width=${size} height=${size} alt=${`Placa ${p.code}: ${p.name}`} loading="lazy" />`;

// ---------------- Dados ----------------

async function carregar() {
  if (bancoCarregando()) await bancoCarregando();
  const [cat, answers, attempts, materiais, decks, cards, settings, aulasFeitas] = await Promise.all([catalog(), store.all('answers'), store.all('exam_attempts'), store.allRaw('driver_materials').catch(() => []),
    store.all('decks'), store.all('flashcards'), store.meta.get('app_settings', {}), store.meta.get(AULAS_FEITAS, [])]);
  const subjects = cat.subjects.filter(s => s.area_id === AREA_CNH);
  const sids = new Set(subjects.map(s => s.id));
  const qs = cat.bank.filter(q => sids.has(q.subject_id));
  const qids = new Set(qs.map(q => q.id));
  const minhas = answers.filter(a => qids.has(a.question_id));
  const ultima = new Map();
  for (const a of minhas.slice().sort((x, y) => x.answered_at.localeCompare(y.answered_at))) ultima.set(a.question_id, a.is_correct);
  // acerto por assunto e por conteúdo
  const por = {}, porTopico = {};
  for (const a of minhas) {
    const q = cat.question(a.question_id); if (!q) continue;
    (por[q.subject_id] ||= { ok: 0, n: 0 }); por[q.subject_id].n++; if (a.is_correct) por[q.subject_id].ok++;
    if (q.topic_id) { (porTopico[q.topic_id] ||= { ok: 0, n: 0, subject_id: q.subject_id }); porTopico[q.topic_id].n++; if (a.is_correct) porTopico[q.topic_id].ok++; }
  }
  const sims = attempts.filter(t => t.filters?.cnh && t.filters?.ids).sort((a, b) => (b.started_at || '').localeCompare(a.started_at || ''));
  const regras = { ...REGRAS_PADRAO, ...(settings?.cnh_regras && typeof settings.cnh_regras === 'object' ? settings.cnh_regras : {}) };
  const deckIds = new Set(decks.filter(d => /^CNH ·/.test(d.name)).map(d => d.id));
  const cardsCnh = cards.filter(c => deckIds.has(c.deck_id) || qids.has(c.source_question_id));
  const mats = materiais.filter(m => m.status === 'published').sort((a, b) => a.position - b.position || a.title.localeCompare(b.title));
  return { cat, subjects, qs, qids, minhas, ultima, por, porTopico, sims, regras, mats, decks, cardsCnh, due: cardsCnh.filter(isDue).length, aulasFeitas: new Set(aulasFeitas || []), placas: PLACAS, erros: wrongNow(answers).filter(a => qids.has(a.question_id)) };
}

/** Assuntos com mais dificuldade: acerto < 70% (mín. 3 respostas) e assuntos ainda não estudados. */
function recomendacoes(d) {
  const fracos = Object.entries(d.porTopico).map(([id, v]) => ({ id: +id, ...v, taxa: v.ok / v.n })).filter(t => t.n >= 3 && t.taxa < 0.7).sort((a, b) => a.taxa - b.taxa || b.n - a.n);
  const naoVistos = d.subjects.filter(s => !d.por[s.id]);
  return { fracos, naoVistos };
}


function iniciarSimulado(d, { qs, min, titulo }) {
  if (!qs.length) return toast('Ainda não há questões desta categoria neste aparelho.');
  sessionStorage.setItem('em:novoSimulado', JSON.stringify({ ids: qs.map(q => q.id), min, title: titulo, cnh: { minimo: d.regras.acertos, total: d.regras.questoes, fonte: d.regras.fonte } }));
  go('questoes', 'novo-simulado', Date.now());
}
function iniciarPratica(qs, titulo) {
  if (!qs.length) return toast('Nenhuma questão encontrada para esta escolha.');
  sessionStorage.setItem('em:novaPratica', JSON.stringify({ ids: qs.map(q => q.id), title: titulo, cnh: { pratica: true } }));
  go('questoes', 'nova-pratica', Date.now());
}

// ---------------- Flashcards ----------------
const novoCard = () => ({ is_favorite: false, ease: 2.5, interval_days: 0, repetitions: 0, lapses: 0, due_at: nowISO(), last_reviewed_at: null, source_question_id: null });
async function baralho(nome, subject_id) {
  const ds = await store.all('decks');
  return ds.find(x => x.name === nome) || store.put('decks', { name: nome, kind: 'user', subject_id, color: null, is_favorite: false });
}
async function criarCards(nome, subject_id, itens) {
  const deck = await baralho(nome, subject_id);
  const ja = new Set((await store.all('flashcards')).filter(c => c.deck_id === deck.id).map(c => c.front));
  let n = 0;
  for (const [front, back, sid] of itens) { if (ja.has(front)) continue; await store.put('flashcards', { deck_id: deck.id, front: front.slice(0, 1000), back: back.slice(0, 3000), subject_id: sid ?? subject_id, ...novoCard() }); n++; }
  return { deck, n };
}
async function cardsPlacas(d) {
  const sid = d.subjects.find(s => /Placas/.test(s.name))?.id ?? null;
  const r = await criarCards('CNH · Placas de trânsito', sid, d.placas.map(p => [`![Placa de trânsito](conteudo/placas/${p.file}.svg)\nO que significa esta placa?`, `${/^[RA]-/.test(p.code) ? p.code + ' · ' : ''}${p.name}\n\n${p.desc}`, sid]));
  toast(r.n ? `${r.n} cartões de placas criados` : 'Seus cartões de placas já estão completos', 3000);
}
async function cardsAssunto(d, s) {
  const qs = d.qs.filter(q => q.subject_id === s.id && !/^Qual destas placas/.test(q.statement)).slice(0, 60);
  const r = await criarCards(`CNH · ${s.name}`.slice(0, 60), s.id, qs.map(q => { const c = q.options.find(o => o.is_correct); return [q.statement, `${c ? plainText(c.body) + '\n\n' : ''}${q.explanation}`, s.id]; }));
  toast(r.n ? `${r.n} cartões criados em "${r.deck.name}"` : 'Esse baralho já está completo', 3000);
}

// ---------------- Peças ----------------
function Aviso() {
  return html`<div class="card pad row top cnh-aviso" style="gap:12px"><${Icon} name="shield" size=${18} />
    <p class="small muted" style="margin:0">As questões desta área são <b>autorais da Educa Mais</b>, escritas para treino com base no CTB e nas resoluções do CONTRAN, e trazem o fundamento legal na referência. <b>Não são questões oficiais</b> do DETRAN nem do Banco Nacional de Questões da SENATRAN. Questões de provas anteriores só recebem o selo de origem quando a origem for comprovada. Procedimentos, taxas e agendamento variam por estado: confira no DETRAN do seu estado.</p></div>`;
}

function Painel({ d }) {
  const { fracos, naoVistos } = recomendacoes(d);
  const ok = d.minhas.filter(a => a.is_correct).length;
  const feitos = d.sims.filter(s => s.finished_at);
  const melhor = feitos.reduce((m, s) => Math.max(m, s.total ? s.correct / s.total : 0), 0);
  const ultimo = feitos[0];
  const aberto = d.sims.find(s => !s.finished_at);
  const R = d.regras;
  return html`<div class="col" style="gap:22px">
    <section class="card hero cnh-hero">
      <span class="eyebrow">${NOME}</span>
      <h1>Prepare-se para a prova teórica do DETRAN</h1>
      <p>Estude por assunto, treine com placas, faça simulados no formato da prova (${R.questoes} questões, mínimo de ${R.acertos} acertos, ${R.minutos} minutos) e revise o que você mais erra.</p>
      <div class="row wrap mt"><button class="btn primary" onClick=${() => iniciarSimulado(d, { qs: montarProva(d, R.questoes), min: R.minutos, titulo: 'Simulado DETRAN completo · ' + new Date().toLocaleDateString('pt-BR') })}><${Icon} name="note" size=${16} />Fazer simulado completo</button>
        <button class="btn" onClick=${() => go('condutores', 'revisao')}><${Icon} name="refresh" size=${16} />Revisão inteligente</button>
        <button class="btn ghost" onClick=${() => go('condutores', 'assuntos')}><${Icon} name="bookOpen" size=${16} />Estudar por assunto</button></div>
      <div class="stat-row"><div><b>${d.qs.length.toLocaleString('pt-BR')}</b><span class="small muted">questões autorais</span></div><div><b>${d.minhas.length.toLocaleString('pt-BR')}</b><span class="small muted">respostas suas</span></div>
        <div><b>${pctTxt(ok, d.minhas.length)}</b><span class="small muted">de acerto</span></div><div><b>${feitos.length}</b><span class="small muted">simulados feitos</span></div><div><b>${feitos.length ? Math.round(melhor * 100) + '%' : '–'}</b><span class="small muted">melhor simulado</span></div></div>
    </section>
    ${aberto && html`<button class="card continue" onClick=${() => go('questoes', 'simulado', aberto.id)}><span class="ic"><${Icon} name="pause" /></span><span class="grow"><span class="tiny faint">Simulado em andamento</span><b style="display:block;font-size:15px">${aberto.title}</b></span><span class="btn primary sm">Continuar</span></button>`}
    ${!d.qs.length && html`<div class="card pad"><${Empty} icon="car" title="As questões desta área ainda não chegaram">${auth.can('admin.access') ? 'Instale a migração 20261202001500_formacao_condutores.sql e o arquivo banco-de-questoes/condutores-01.sql no Supabase (veja docs/FORMACAO_CONDUTORES.md).' : 'Abra o app com internet para baixar o banco de questões.'}</${Empty}></div>`}
    <div class="grid g2 cnh-cols">
      <section class="card pad col" style="gap:12px"><div class="row between"><h3>Seu desempenho por assunto</h3><button class="btn ghost sm" onClick=${() => go('condutores', 'assuntos')}>Ver assuntos</button></div>
        ${d.subjects.map(s => { const v = d.por[s.id]; return html`<button class="hbar cnh-hbar" onClick=${() => go('condutores', 'assunto', s.id)}><div class="row between small"><span>${subjectIcon(s.name)} ${s.name}</span><span class="num muted">${v ? `${v.ok}/${v.n} · ${pctTxt(v.ok, v.n)}` : 'não estudado'}</span></div><${Bar} value=${v ? v.ok : 0} max=${v ? v.n : 1} ok=${v && v.ok / v.n >= 0.8} /></button>`; })}</section>
      <section class="card pad col" style="gap:12px"><h3>Recomendado para você</h3>
        ${fracos.slice(0, 4).map(t => { const tp = d.cat.topic(t.id), s = d.cat.subject(t.subject_id); return html`<div class="row cnh-rec"><span class="chip danger num">${Math.round(t.taxa * 100)}%</span><div class="grow"><b class="small">${tp?.name}</b><div class="tiny faint">${s?.name} · ${t.ok} de ${t.n} certas</div></div>
          <button class="btn sm" onClick=${() => iniciarPratica(escolher(d, new Set([t.subject_id]), 40, false).filter(q => q.topic_id === t.id).slice(0, 10), 'Reforço: ' + tp?.name)}>Treinar</button></div>`; })}
        ${naoVistos.slice(0, fracos.length ? 2 : 4).map(s => html`<div class="row cnh-rec"><span class="chip accent">novo</span><div class="grow"><b class="small">${s.name}</b><div class="tiny faint">Você ainda não respondeu questões deste assunto</div></div><button class="btn sm" onClick=${() => go('condutores', 'assunto', s.id)}>Começar</button></div>`)}
        ${!fracos.length && !naoVistos.length && html`<p class="small muted">Você já passou por todos os assuntos e está acima de 70% em todos os conteúdos com 3 ou mais respostas. Faça um simulado completo para confirmar.</p>`}
        ${d.erros.length > 0 && html`<div class="row cnh-rec"><span class="chip warn num">${d.erros.length}</span><div class="grow"><b class="small">Questões que você errou</b><div class="tiny faint">Refaça até acertar</div></div><button class="btn sm" onClick=${() => go('condutores', 'revisao')}>Revisar</button></div>`}
        ${d.due > 0 && html`<div class="row cnh-rec"><span class="chip accent num">${d.due}</span><div class="grow"><b class="small">Flashcards para hoje</b><div class="tiny faint">Placas e legislação</div></div><button class="btn sm" onClick=${() => go('flashcards')}>Revisar</button></div>`}
        ${ultimo && html`<p class="tiny faint">Último simulado: ${ultimo.correct}/${ultimo.total} em ${new Date(ultimo.started_at).toLocaleDateString('pt-BR')}.</p>`}</section>
    </div>
    ${auth.can('teacher.area') && html`<div class="card pad row wrap" style="gap:12px"><${Icon} name="teacher" size=${18} /><div class="grow"><b>Para professores e instrutores</b><p class="small muted" style="margin:2px 0 0">As questões desta categoria aparecem no seu banco e nas listas: monte simulados de CNH para as suas turmas e crie questões próprias na Área do professor.</p></div><button class="btn" onClick=${() => go('professor')}>Área do professor</button></div>`}
    <${Aviso} />
  </div>`;
}

function Assuntos({ d }) {
  return html`<div class="col" style="gap:18px">
    <p class="muted">Escolha o que quer estudar. Cada assunto tem resumo, aulas explicativas, questões separadas por conteúdo e flashcards.</p>
    <div class="subject-grid">${d.subjects.map(s => {
      const n = d.qs.filter(q => q.subject_id === s.id).length, v = d.por[s.id];
      const aulas = d.mats.filter(m => m.kind === 'aula' && m.subject_id === s.id);
      return html`<button class="card subject" onClick=${() => go('condutores', 'assunto', s.id)} style=${{ '--sc': subjectColor(s) }}>
        <div class="top"><span class="ic">${subjectIcon(s.name)}</span><div class="grow"><h3>${s.name}</h3><div class="tiny faint">${n} questões · ${aulas.length} ${aulas.length === 1 ? 'aula' : 'aulas'}</div></div><${Icon} name="chevronRight" size=${16} cls="faint" /></div>
        <${Bar} value=${v ? v.ok : 0} max=${v ? v.n : 1} /><div class="meta"><span>${v ? `${pctTxt(v.ok, v.n)} de acerto em ${v.n} respostas` : 'Ainda não estudado'}</span></div></button>`;
    })}</div></div>`;
}

function Assunto({ d, id }) {
  const s = d.subjects.find(x => x.id === +id);
  const [aba, setAba] = useState('resumo');
  if (!s) return html`<div class="card"><${Empty} icon="search" title="Assunto não encontrado" action=${html`<button class="btn" onClick=${() => go('condutores', 'assuntos')}>Ver assuntos</button>`} /></div>`;
  const qs = d.qs.filter(q => q.subject_id === s.id);
  const topicos = d.cat.topics.filter(t => t.subject_id === s.id);
  const resumos = d.mats.filter(m => m.kind === 'resumo' && m.subject_id === s.id);
  const aulas = d.mats.filter(m => m.kind === 'aula' && m.subject_id === s.id);
  const v = d.por[s.id];
  return html`<div class="col" style="gap:18px">
    <div class="row wrap small"><button class="btn ghost sm" onClick=${() => go('condutores', 'assuntos')}>← Assuntos</button></div>
    <${PageHead} eyebrow=${NOME} title=${s.name} actions=${html`<button class="btn primary" onClick=${() => iniciarPratica(escolher(d, new Set([s.id]), 10, true), s.name)}><${Icon} name="pen" size=${16} />Praticar 10 questões</button>
      <button class="btn" onClick=${() => iniciarSimulado(d, { qs: escolher(d, new Set([s.id]), 15, true), min: 30, titulo: 'Simulado: ' + s.name })}><${Icon} name="note" size=${16} />Simulado do assunto</button>`}>
      ${qs.length} questões autorais${v ? ` · você acertou ${pctTxt(v.ok, v.n)} das ${v.n} respostas` : ''}.</${PageHead}>
    <${Seg} value=${aba} onChange=${setAba} items=${[['resumo', 'Resumo'], ['aulas', `Aulas (${aulas.length})`], ['questoes', 'Questões por conteúdo']]} />
    ${aba === 'resumo' && (resumos.length ? resumos.map(m => html`<article class="card pad-lg"><${Texto} src=${m.body} /><${Fonte} m=${m} /></article>`)
      : html`<div class="card"><${Empty} icon="note" title="Resumo em preparação">A administração ainda não publicou o resumo deste assunto.</${Empty}></div>`)}
    ${aba === 'aulas' && (aulas.length ? html`<div class="col" style="gap:10px">${aulas.map(a => html`<button class="card qitem row" style="gap:14px" onClick=${() => go('condutores', 'aula', a.id)}><span class="chip ${d.aulasFeitas.has(a.id) ? 'ok' : 'accent'}"><${Icon} name=${d.aulasFeitas.has(a.id) ? 'check' : 'play'} size=${14} /></span><div class="grow" style="text-align:left"><b>${a.title}</b><div class="small muted">${a.summary || ''}${a.duration_min ? ` · ${a.duration_min} min` : ''}</div></div><${Icon} name="chevronRight" size=${16} cls="faint" /></button>`)}</div>`
      : html`<div class="card"><${Empty} icon="play" title="Sem aulas ainda">As aulas deste assunto aparecem aqui assim que forem publicadas.</${Empty}></div>`)}
    ${aba === 'questoes' && html`<div class="card pad col" style="gap:10px">${topicos.map(t => { const n = qs.filter(q => q.topic_id === t.id).length; const tv = d.porTopico[t.id]; return n ? html`<div class="row wrap cnh-rec"><div class="grow"><b class="small">${t.name}</b><div class="tiny faint">${n} questões${tv ? ` · ${pctTxt(tv.ok, tv.n)} de acerto` : ''}</div></div>
        <button class="btn sm" onClick=${() => iniciarPratica(embaralhar(qs.filter(q => q.topic_id === t.id)), s.name + ' · ' + t.name)}>Praticar</button><button class="btn ghost sm" onClick=${() => go('questoes', 'conteudo', t.id)}>Ver no banco</button></div>` : null; })}</div>`}
    <div class="card pad row wrap" style="gap:12px"><${Icon} name="cards" size=${18} /><div class="grow"><b>Flashcards de ${s.name}</b><p class="small muted" style="margin:2px 0 0">Cria um baralho com as questões deste assunto (pergunta na frente, resposta comentada no verso) para revisar com repetição espaçada.</p></div>
      <button class="btn" onClick=${() => cardsAssunto(d, s)}>Criar flashcards</button>${/Placas/.test(s.name) && html`<button class="btn" onClick=${() => cardsPlacas(d)}>Flashcards de placas</button>`}</div>
  </div>`;
}

const Fonte = ({ m }) => html`<p class="tiny faint mt">${m.legal_basis ? html`Fundamento: ${m.legal_basis}. ` : ''}${m.reviewed_at ? `Conferido com a legislação em ${new Date(m.reviewed_at + 'T12:00:00').toLocaleDateString('pt-BR')}. ` : ''}${m.source_url ? html`<a href=${m.source_url} target="_blank" rel="noopener">Fonte oficial</a>` : ''}</p>`;

function Aula({ d, id }) {
  const a = d.mats.find(m => m.id === id);
  const [feita, setFeita] = useState(d.aulasFeitas.has(id));
  if (!a) return html`<div class="card"><${Empty} icon="search" title="Aula não encontrada" action=${html`<button class="btn" onClick=${() => go('condutores', 'assuntos')}>Ver assuntos</button>`} /></div>`;
  const s = d.cat.subject(a.subject_id);
  const lista = d.mats.filter(m => m.kind === 'aula');
  const i = lista.indexOf(a);
  const marcar = async () => { const set = new Set(await store.meta.get(AULAS_FEITAS, []) || []); feita ? set.delete(id) : set.add(id); await store.meta.set(AULAS_FEITAS, [...set]); setFeita(!feita); if (!feita) toast('Aula concluída ✓'); };
  return html`<div class="col" style="gap:18px;max-width:860px">
    <div class="row wrap small"><button class="btn ghost sm" onClick=${() => go('condutores', 'assunto', a.subject_id)}>← ${s?.name || 'Assunto'}</button></div>
    <${PageHead} eyebrow=${'Aula explicativa' + (a.duration_min ? ` · ${a.duration_min} min` : '')} title=${a.title} actions=${html`<button class=${'btn ' + (feita ? 'ok' : '')} onClick=${marcar}>${feita ? '✓ Concluída' : 'Marcar como concluída'}</button>`}>${a.summary}</${PageHead}>
    ${a.video_url && html`<a class="card pad row" href=${a.video_url} target="_blank" rel="noopener" style="gap:12px"><${Icon} name="play" size=${18} /><b class="grow">Assistir ao vídeo desta aula</b><${Icon} name="chevronRight" size=${16} /></a>`}
    <article class="card pad-lg"><${Texto} src=${a.body} /><${Fonte} m=${a} /></article>
    <div class="row wrap between">
      ${i > 0 ? html`<button class="btn ghost" onClick=${() => go('condutores', 'aula', lista[i - 1].id)}>← ${lista[i - 1].title}</button>` : html`<span></span>`}
      ${s && html`<button class="btn primary" onClick=${() => iniciarPratica(escolher(d, new Set([s.id]), 10, true), 'Depois da aula: ' + s.name)}>Fazer 10 questões de ${s.name}</button>`}
      ${i < lista.length - 1 && html`<button class="btn ghost" onClick=${() => go('condutores', 'aula', lista[i + 1].id)}>${lista[i + 1].title} →</button>`}
    </div></div>`;
}

function Placas({ d }) {
  const [cat, setCat] = useState('regulamentacao');
  const [abertas, setAbertas] = useState(new Set());
  const [modo, setModo] = useState('estudar');
  const lista = d.placas.filter(p => p.cat === cat);
  const sid = d.subjects.find(s => /Placas/.test(s.name))?.id;
  const toggle = c => { const n = new Set(abertas); n.has(c) ? n.delete(c) : n.add(c); setAbertas(n); };
  if (!d.placas.length) return html`<div class="card"><${Empty} icon="signpost" title="Placas indisponíveis">Abra o app uma vez com internet para baixar as placas.</${Empty}></div>`;
  return html`<div class="col" style="gap:16px">
    <div class="row wrap between"><${Seg} value=${cat} onChange=${setCat} items=${Object.entries(CAT_PLACA)} /><${Seg} value=${modo} onChange=${setModo} items=${[['estudar', 'Ver significado'], ['testar', 'Testar memória']]} /></div>
    <p class="small muted">${modo === 'testar' ? 'Tente lembrar o significado e toque na placa para conferir.' : 'Formas e cores ajudam: círculo com borda vermelha = regra; losango amarelo = perigo à frente; verde, azul e marrom = indicação.'}</p>
    <div class="placas-grid">${lista.map(p => { const show = modo === 'estudar' || abertas.has(p.code); return html`<button class=${'card placa-card' + (show ? ' aberta' : '')} onClick=${() => toggle(p.code)} aria-expanded=${show}>
      <${Placa} p=${p} />${show ? html`<b class="small">${p.name}</b><span class="tiny faint">${/^[RA]-/.test(p.code) ? p.code + ' · ' : ''}${p.desc}</span>` : html`<span class="tiny faint">Toque para ver</span>`}</button>`; })}</div>
    <div class="card pad row wrap" style="gap:10px"><div class="grow"><b>Treinar placas</b><p class="small muted" style="margin:2px 0 0">Questões com a placa no enunciado ou nas alternativas, com correção na hora.</p></div>
      <button class="btn primary" onClick=${() => iniciarPratica(escolher(d, new Set([sid]), 80, true).filter(q => /conteudo\/placas/.test(q.statement + q.options.map(o => o.body).join(''))).slice(0, 20), 'Treino de placas')}>20 questões de placas</button>
      <button class="btn" onClick=${() => cardsPlacas(d)}><${Icon} name="cards" size=${16} />Criar flashcards de placas</button></div>
    <p class="tiny faint">Desenhos feitos pela Educa Mais seguindo formas, cores e significados do Manual Brasileiro de Sinalização de Trânsito (CONTRAN). Algumas placas variam o valor (ex.: velocidade, altura).</p>
  </div>`;
}

function Simulados({ d }) {
  const R = d.regras;
  const [modo, setModo] = useState('completa');
  const [n, setN] = useState(String(R.questoes));
  const [min, setMin] = useState(String(R.minutos));
  const [sel, setSel] = useState(new Set());
  const feitos = d.sims.filter(s => s.finished_at);
  const aberto = d.sims.find(s => !s.finished_at);
  const comecar = () => {
    const qtd = +n;
    if (modo === 'completa') return iniciarSimulado(d, { qs: montarProva(d, qtd), min: +min, titulo: `Simulado DETRAN ${qtd === R.questoes ? 'completo' : qtd + ' questões'} · ${new Date().toLocaleDateString('pt-BR')}` });
    if (!sel.size) return toast('Escolha pelo menos um assunto.');
    iniciarSimulado(d, { qs: escolher(d, sel, qtd, true), min: +min, titulo: `Simulado por assunto · ${new Date().toLocaleDateString('pt-BR')}` });
  };
  const ultimos = feitos.slice(0, 12).reverse();
  const minimo = s => Math.ceil(R.acertos * s.total / R.questoes);
  return html`<div class="col" style="gap:18px">
    <div class="grid g2 cnh-cols">
      <section class="card pad col" style="gap:12px"><h3>Montar simulado</h3>
        <${Seg} value=${modo} onChange=${setModo} items=${[['completa', 'Prova completa (misturada)'], ['assunto', 'Por assunto']]} />
        ${modo === 'assunto' && html`<div class="row wrap" style="gap:6px">${d.subjects.map(s => html`<button class=${'chip' + (sel.has(s.id) ? ' on' : '')} onClick=${() => { const x = new Set(sel); x.has(s.id) ? x.delete(s.id) : x.add(s.id); setSel(x); }}>${s.name}</button>`)}</div>`}
        <div class="grid g2"><${Field} label="Questões"><${Select} value=${n} onChange=${setN} all=${null} options=${[[10, '10'], [20, '20'], [R.questoes, `${R.questoes} (como a prova)`], [40, '40']].filter((x, i, a) => a.findIndex(y => +y[0] === +x[0]) === i)} /></${Field}>
          <${Field} label="Tempo" hint="A regra nacional prevê no mínimo 1 hora; confira o tempo no seu DETRAN."><${Select} value=${min} onChange=${setMin} all=${null} options=${[['0', 'Sem limite'], ['20', '20 min'], ['40', '40 min'], [String(R.minutos), `${R.minutos} min (padrão)`], ['90', '90 min'], ['120', '120 min (tempo dobrado)']].filter((x, i, a) => a.findIndex(y => y[0] === x[0]) === i)} /></${Field}></div>
        <button class="btn primary" onClick=${comecar}><${Icon} name="note" size=${16} />Começar simulado</button>
        <p class="tiny faint">Como na prova: você marca, pode voltar e trocar, e vê a correção comentada só no final. Aprovação no treino: ${R.acertos} acertos em ${R.questoes} (proporcional em outros tamanhos). Fonte: ${R.fonte}${R.conferido_em ? `, conferida em ${new Date(R.conferido_em + 'T12:00:00').toLocaleDateString('pt-BR')}` : ''}.</p>
        ${aberto && html`<button class="btn" onClick=${() => go('questoes', 'simulado', aberto.id)}><${Icon} name="pause" size=${16} />Continuar "${aberto.title}"</button>`}</section>
      <section class="card pad col" style="gap:12px"><h3>Evolução</h3>
        ${ultimos.length ? html`<div class="cnh-evol" role="img" aria-label="Acerto nos últimos simulados">${ultimos.map(s => { const p = s.total ? s.correct / s.total : 0; const ap = s.correct >= minimo(s); return html`<div class="col" title=${`${s.title}: ${s.correct}/${s.total}`}><span class="tiny num">${Math.round(p * 100)}%</span><i class=${ap ? 'ok' : ''} style=${{ height: Math.max(4, p * 120) + 'px' }}></i></div>`; })}<span class="linha" style=${{ bottom: (R.acertos / R.questoes * 120 + 22) + 'px' }} title="Mínimo para aprovação"></span></div>
          <p class="tiny faint">A linha marca o mínimo para aprovação (${Math.round(R.acertos / R.questoes * 100)}%). Barras verdes: aprovado no treino.</p>` : html`<p class="small muted">Faça o primeiro simulado para ver a sua evolução aqui.</p>`}</section>
    </div>
    <section class="card pad col" style="gap:8px"><h3>Histórico de simulados</h3>
      ${feitos.length ? html`<div class="table-wrap"><table class="t"><thead><tr><th>Data</th><th>Simulado</th><th>Acertos</th><th>%</th><th>Resultado</th></tr></thead><tbody>${feitos.map(s => html`<tr><td class="small num">${new Date(s.started_at).toLocaleDateString('pt-BR')}</td><td>${s.title}</td><td class="num">${s.correct}/${s.total}</td><td class="num">${pctTxt(s.correct, s.total)}</td>
        <td><span class=${'chip ' + (aprovado(s.correct, s.total, R) ? 'ok' : 'danger')}>${aprovado(s.correct, s.total, R) ? 'Aprovado' : 'Abaixo do mínimo'}</span></td></tr>`)}</tbody></table></div>` : html`<p class="small muted">Nenhum simulado concluído ainda.</p>`}</section>
  </div>`;
}

function Revisao({ d }) {
  const { fracos } = recomendacoes(d);
  const erradas = d.erros.map(a => d.cat.question(a.question_id)).filter(Boolean);
  const topFracos = new Set(fracos.map(t => t.id));
  const deFracos = d.qs.filter(q => topFracos.has(q.topic_id) && d.ultima.get(q.id) !== true);
  const naoVistas = d.qs.filter(q => !d.ultima.has(q.id));
  const montar = () => {
    const ids = new Set(), out = [];
    for (const q of [...embaralhar(erradas).slice(0, 10), ...embaralhar(deFracos).slice(0, 6), ...embaralhar(naoVistas)]) { if (out.length >= 20) break; if (!ids.has(q.id)) { ids.add(q.id); out.push(q); } }
    return out;
  };
  const piores = d.subjects.map(s => ({ s, v: d.por[s.id] })).sort((a, b) => (a.v ? a.v.ok / a.v.n : -1) - (b.v ? b.v.ok / b.v.n : -1));
  return html`<div class="col" style="gap:18px">
    <section class="card pad col" style="gap:12px"><h3>Revisão inteligente</h3>
      <p class="small muted">A plataforma junta, nesta ordem: as questões que você errou da última vez, questões dos conteúdos em que seu acerto está abaixo de 70% e questões que você ainda não viu.</p>
      <div class="grid g3"><${Stat} v=${erradas.length} k="erradas para refazer" icon="bandage" /><${Stat} v=${fracos.length} k="conteúdos com dificuldade" icon="alert" /><${Stat} v=${naoVistas.length} k="questões ainda não vistas" icon="list" /></div>
      <div class="row wrap"><button class="btn primary" onClick=${() => iniciarPratica(montar(), 'Revisão inteligente · CNH')}><${Icon} name="refresh" size=${16} />Começar revisão (até 20 questões)</button>
        ${d.due > 0 ? html`<button class="btn" onClick=${() => go('flashcards')}><${Icon} name="cards" size=${16} />${d.due} flashcards para hoje</button>` : html`<button class="btn" onClick=${() => cardsPlacas(d)}><${Icon} name="cards" size=${16} />Criar flashcards de placas</button>`}</div></section>
    <section class="card pad col" style="gap:12px"><h3>Plano de estudos personalizado</h3>
      <p class="small muted">Ordem sugerida a partir do seu desempenho (assuntos não estudados e com menor acerto primeiro). Para cada um: leia o resumo, faça a aula e pratique 10 questões.</p>
      <ol class="cnh-plano">${piores.map(({ s, v }) => html`<li><button class="linkbtn" onClick=${() => go('condutores', 'assunto', s.id)}>${s.name}</button> <span class="tiny faint">${v ? `${pctTxt(v.ok, v.n)} de acerto` : 'ainda não estudado'}</span></li>`)}</ol>
      <div class="row wrap"><button class="btn" onClick=${() => go('cronograma', 'gerar', 'cnh')}><${Icon} name="calendar" size=${16} />Montar meu cronograma da CNH</button><span class="tiny faint">O cronograma dá mais tempo aos assuntos em que você erra mais.</span></div></section>
  </div>`;
}

function Regras({ d }) {
  const [uf, setUf] = useState(lsGet('em:cnh-uf', ''));
  const nacional = d.mats.filter(m => m.kind === 'regra_estadual' && !m.uf);
  const doEstado = d.mats.filter(m => m.kind === 'regra_estadual' && m.uf === uf);
  const avisos = d.mats.filter(m => m.kind === 'aviso');
  const R = d.regras;
  return html`<div class="col" style="gap:18px;max-width:920px">
    <div class="grid g3"><${Stat} v=${R.questoes} k="questões na prova" icon="list" /><${Stat} v=${R.acertos} k="acertos mínimos" icon="checkCircle" /><${Stat} v=${R.minutos + ' min'} k="tempo mínimo de prova" icon="timer" /></div>
    ${avisos.map(m => html`<div class="card pad"><b>${m.title}</b><${Texto} src=${m.body} /></div>`)}
    ${nacional.map(m => html`<article class="card pad-lg"><h2>${m.title}</h2><${Texto} src=${m.body} /><${Fonte} m=${m} /></article>`)}
    <section class="card pad col" style="gap:10px"><h3>Regras do seu estado</h3>
      <${Field} label="Seu estado"><${Select} value=${uf} onChange=${v => { setUf(v); lsSet('em:cnh-uf', v); }} all="Escolha" options=${UFS.map(u => [u, u])} /></${Field}>
      ${uf && (doEstado.length ? doEstado.map(m => html`<div><b>${m.title}</b><${Texto} src=${m.body} /><${Fonte} m=${m} /></div>`)
        : html`<p class="small muted">Ainda não há orientações específicas do DETRAN-${uf} cadastradas pela equipe. Agendamento, taxas, formato e tempo da prova podem variar: confira no site oficial do DETRAN-${uf} (endereço terminado em .gov.br).</p>`)}
    </section>
  </div>`;
}

// ---------------- Tela ----------------
const ABAS = [['painel', 'Painel'], ['assuntos', 'Assuntos'], ['placas', 'Placas'], ['simulados', 'Simulados'], ['revisao', 'Revisão e plano'], ['regras', 'Regras da prova']];
export default function Condutores({ params = [] }) {
  const [d] = useData(carregar, [], ['answers', 'exam_attempts', 'flashcards', 'decks']);
  const [p0, p1] = params;
  const aba = p0 === 'assunto' || p0 === 'aula' ? 'assuntos' : ABAS.some(([k]) => k === p0) ? p0 : 'painel';
  if (!d) return html`<div class="col" style="gap:16px"><div class="skeleton" style="height:180px"></div><div class="skeleton" style="height:240px"></div></div>`;
  const corpo = p0 === 'assunto' ? html`<${Assunto} key=${p1} d=${d} id=${p1} />` : p0 === 'aula' ? html`<${Aula} key=${p1} d=${d} id=${p1} />`
    : html`<${{ painel: Painel, assuntos: Assuntos, placas: Placas, simulados: Simulados, revisao: Revisao, regras: Regras }[aba]} key=${aba} d=${d} />`;
  return html`<div class="col fade-in cnh" style="gap:18px">
    ${aba === 'painel' || p0 === 'assunto' || p0 === 'aula' ? null : html`<${PageHead} eyebrow=${NOME} title=${{ assuntos: 'Estudar por assunto', placas: 'Placas de trânsito', simulados: 'Simulados da prova teórica', revisao: 'Revisão e plano de estudos', regras: 'Regras da prova e do seu estado' }[aba] || 'Formação de Condutores'} />`}
    ${!(p0 === 'assunto' || p0 === 'aula') && html`<div class="tabs" role="tablist">${ABAS.map(([k, l]) => html`<button role="tab" aria-selected=${aba === k} class=${aba === k ? 'active' : ''} onClick=${() => go('condutores', k === 'painel' ? null : k)}>${l}</button>`)}</div>`}
    ${corpo}
  </div>`;
}
