// Início: painel do dia (nível, sequência, missões, prova, cronograma e o que reforçar).
import { html, useState, useApp, useData, go, Bar, Modal, Field, toast, subjectIcon, Icon } from '../ui.js';
import * as store from '../../core/store.js';
import * as aparencia from '../../core/aparencia.js';
import { catalog } from '../../core/conteudo.js';
import { dayKey, weekdayIdx, fmtMin, pct, DAY } from '../../core/util.js';
import { accuracy, weakTopics, inWeek } from '../../lib/stats.js';
import { isDue } from '../../lib/srs.js';
import { xpTotal, level, streakOf, missions } from '../jogo.js';

const saudacao = () => { const h = new Date().getHours(); return h < 5 ? 'Boa madrugada' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; };
const FRASES = ['Um pouco todo dia vence muito de vez em quando.', 'Errar aqui é treino. Errar na prova é que não pode.', 'Quem revisa, lembra. Quem lembra, acerta.', 'Disciplina é lembrar do que você quer.', 'Hoje é um ótimo dia para subir de nível.', 'Pequenos passos, grandes aprovações.', 'Seu futuro agradece cada minuto de agora.'];

async function carregar() {
  const [cat, answers, reviews, sessions, lessons, attempts, cards, tasks, prova] = await Promise.all([
    catalog(), store.all('answers'), store.all('flashcard_reviews'), store.all('study_sessions'), store.all('lesson_progress'), store.all('exam_attempts'), store.all('flashcards'), store.all('plan_tasks'), store.meta.get('prova', null)
  ]);
  return { cat, answers, reviews, sessions, lessons, attempts, cards, tasks, prova };
}

function ProvaModal({ prova, onClose }) {
  const [nome, setNome] = useState(prova?.nome || 'ENEM');
  const [data, setData] = useState(prova?.data || '');
  return html`<${Modal} title="Contagem para a prova" icon="calendar" onClose=${onClose} foot=${html`${prova && html`<button class="btn ghost" onClick=${async () => { await store.meta.set('prova', null); onClose(true); }}>Remover</button>`}<button class="btn primary" disabled=${!data} onClick=${async () => { await store.meta.set('prova', { nome: nome.trim() || 'Prova', data }); toast('Contagem salva'); onClose(true); }}>Salvar</button>`}>
    <p class="muted small">Coloque a data oficial da sua prova quando ela for divulgada. A contagem aparece no seu Início.</p>
    <${Field} label="Nome da prova"><input class="input" value=${nome} maxlength="40" onInput=${e => setNome(e.target.value)} /></${Field}>
    <${Field} label="Data do primeiro dia"><input class="input" type="date" value=${data} onInput=${e => setData(e.target.value)} /></${Field}>
  </${Modal}>`;
}

const ABAS = [['hoje', 'flame', 'Hoje'], ['desempenho', 'chart', 'Meu desempenho', 'Desempenho'], ['explorar', 'sparkles', 'Explorar']];
const abaSalva = () => { try { const a = localStorage.getItem('em:inicio-aba'); return ABAS.some(([k]) => k === a) ? a : 'hoje'; } catch { return 'hoje'; } };

export default function Inicio() {
  const app = useApp();
  const [aba, setAbaState] = useState(abaSalva);
  const setAba = a => { setAbaState(a); try { localStorage.setItem('em:inicio-aba', a); } catch {} };
  const [d, loading, , reload] = useData(carregar, [], ['answers', 'flashcard_reviews', 'study_sessions', 'lesson_progress', 'exam_attempts', 'flashcards', 'plan_tasks']);
  if (loading || !d) return html`<div class="home"><div class="skeleton" style="height:64px;width:50%"></div><div class="skeleton" style="height:96px"></div><div class="skeleton" style="height:260px"></div></div>`;
  const s = aparencia.settings();
  const nome = (app.profile?.display_name || '').split(' ')[0];
  const xp = xpTotal({ answers: d.answers, reviews: d.reviews, sessions: d.sessions, lessons: d.lessons, attempts: d.attempts });
  const lv = level(xp);
  const st = streakOf(d);
  const ms = missions({ ...d }, s.daily_goal_min || 60);
  const feitas = ms.filter(m => m.done).length;
  const semana = d.sessions.filter(x => inWeek(x.started_at)).reduce((t, x) => t + x.duration_sec, 0) / 60;
  const okAll = d.answers.filter(a => a.is_correct).length;
  const due = d.cards.filter(c => isDue(c)).length;
  const hoje = d.tasks.filter(t => t.weekday === weekdayIdx()).sort((a, b) => a.start_time.localeCompare(b.start_time));
  const aberto = d.attempts.filter(a => !a.finished_at && a.filters?.ids && !a.assignment_id && !a.filters?.desafio).sort((a, b) => b.started_at.localeCompare(a.started_at))[0];
  const fracos = weakTopics(accuracy(d.answers, d.cat.questions, d.cat.subjects, d.cat.topics).byTopic).slice(0, 4);
  const dias = d.prova?.data ? Math.ceil((new Date(d.prova.data + 'T08:00:00') - new Date()) / DAY) : null;
  const frase = FRASES[new Date().getDate() % FRASES.length];
  const ult = s.last_view && !['inicio', 'perfil', 'conta'].includes(s.last_view) ? s.last_view : null;

  const MIS_IC = { desafio: 'flame', questoes: 'pen', revisar: 'cards', foco: 'timer' };
  const VIEW_NOME = { questoes: 'Banco de questões', trilhas: 'Trilhas e resumos', estudar: 'Matérias', flashcards: 'Flashcards', provas: 'Provas e bancas', redacao: 'Redação', anotacoes: 'Anotações', cronograma: 'Cronograma', progresso: 'Progresso', aulas: 'Aulas', erros: 'Caderno de erros', praticar: 'Treinos', foco: 'Sala de foco', resumo: 'Resumo', objetivo: 'Meu objetivo', materiais: 'Materiais' };
  const hojeTxt = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const meta = s.study_goal?.meta ? `${String(s.study_goal.meta).replace('.', ',')}${s.study_goal.tipo === 'concurso' || s.study_goal.tipo === 'vestibular' ? '%' : ''}` : null;
  const abrirProva = () => app.setModal(html`<${ProvaModal} prova=${d.prova} onClose=${ch => { app.setModal(null); if (ch) reload(); }} />`);
  const continuar = aberto ? { t: aberto.title, s: 'Simulado em andamento', ic: 'pause', fn: () => go('questoes', 'simulado', aberto.id) }
    : ult && VIEW_NOME[ult] ? { t: VIEW_NOME[ult], s: 'Continue de onde parou', ic: 'arrowRight', fn: () => go(ult) } : null;

  const abaHoje = html`<div class="home-cols">
      <div class="col" style="gap:20px">
        ${continuar && html`<button class="card continue" onClick=${continuar.fn}><span class="ic"><${Icon} name=${continuar.ic} /></span><span class="grow"><span class="tiny faint">${continuar.s}</span><b style="display:block;font-size:15px">${continuar.t}</b></span><${Icon} name="chevronRight" /></button>`}
        <button class="card continue" onClick=${() => go('roleta')}><span class="ic"><${Icon} name="roleta" /></span><span class="grow"><b style="display:block;font-size:15px">Roleta de matérias</b><span class="small muted">Gire, escolha o assunto e comece a responder.</span></span><span class="btn primary sm">Girar</span></button>
        <section class="card panel">
          <div class="section-head"><h2>Plano de hoje</h2><span class="chip accent num">${feitas} de ${ms.length}</span></div>
          ${ms.map(m => html`<div class=${'task-row' + (m.done ? ' done' : '')}><span class="ic"><${Icon} name=${m.done ? 'check' : MIS_IC[m.id] || 'sparkles'} size=${17} /></span><span class="t grow">${m.t}</span><span class="xp">+${m.xp} XP</span>${m.done ? html`<span style="width:32px"></span>` : html`<button class="btn ghost icon sm" style="width:32px;height:32px" aria-label=${'Ir: ' + m.t} onClick=${() => go(...m.go)}><${Icon} name="chevronRight" /></button>`}</div>`)}
        </section>
      </div>
      <div class="col" style="gap:20px">
        <section class="card panel">
          <div class="level-mini"><div class="level-badge">${lv.L}</div><div class="grow"><div class="tiny faint">Nível ${lv.L}</div><div class="bold" style="font-size:16px">${lv.title}</div></div>
            <div class="center"><div class="row" style="gap:4px;justify-content:center;color:${st ? 'var(--accent)' : 'var(--faint)'}"><${Icon} name=${st ? 'flame' : 'leaf'} size=${18} /><b class="num" style="color:var(--text);font-size:18px">${st}</b></div><div class="tiny faint">${st === 1 ? 'dia seguido' : 'dias seguidos'}</div></div></div>
          <div class="mt"><${Bar} value=${lv.into} max=${lv.need} /></div>
          <div class="row between tiny faint" style="margin-top:8px"><span class="num">${lv.into} / ${lv.need} XP</span><span>faltam ${lv.need - lv.into} para o nível ${lv.L + 1}</span></div>
        </section>
        <section class="card panel" style="cursor:pointer" onClick=${abrirProva}>
          ${dias != null && dias >= 0 ? html`<div class="section-head" style="margin-bottom:4px"><h2>${d.prova.nome}</h2><span class="tiny faint">alterar</span></div><div class="row" style="align-items:baseline;gap:8px"><span class="num" style="font-size:40px;font-weight:700;letter-spacing:-.02em;line-height:1">${dias}</span><span class="muted">${dias === 1 ? 'dia restante' : 'dias restantes'}</span></div><div class="tiny faint mt" style="margin-top:6px">${new Date(d.prova.data + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}</div>`
            : html`<div class="row top" style="gap:14px"><span class="modal-ic"><${Icon} name="calendar" /></span><div><b>Quando é a sua prova?</b><div class="small muted" style="margin-top:2px">Adicione a data do ENEM, do vestibular ou da prova da escola para acompanhar a contagem.</div></div></div>`}
        </section>
        <section class="card panel">
          <div class="section-head"><h2>Hoje no cronograma</h2><button class="more" onClick=${() => go('cronograma')}>Semana <${Icon} name="chevronRight" size=${14} /></button></div>
          ${hoje.length ? hoje.slice(0, 5).map(t => html`<div class="row small" style="padding:8px 0;border-top:1px solid var(--line)"><span class="num faint" style="width:44px">${t.start_time}</span><span class="grow">${t.title}</span><span class="faint">${t.duration_min} min</span></div>`)
            : html`<p class="small muted">Nada marcado para hoje. <button class="linkbtn" onClick=${() => go('cronograma')}>Monte um cronograma automático</button> em 1 minuto.</p>`}
        </section>
      </div>
    </div>`;

  const abaDesempenho = html`<div class="col" style="gap:20px">
    <section class="card kpis" aria-label="Resumo da semana">
      ${[['clock', 'Estudo na semana', fmtMin(semana), 'meta diária de ' + (s.daily_goal_min || 60) + ' min'], ['list', 'Questões respondidas', d.answers.length.toLocaleString('pt-BR'), okAll + ' acertos'], ['target', 'Taxa de acerto', d.answers.length ? pct(okAll, d.answers.length) + '%' : '–', d.answers.length ? 'em todas as questões' : 'responda para medir'], ['cards', 'Flashcards para hoje', due, due ? 'revisão espaçada' : 'em dia']]
        .map(([ic, k, v, sub]) => html`<div class="kpi"><span class="k"><${Icon} name=${ic} size=${14} />${k}</span><span class="v">${v}</span><span class="s">${sub}</span></div>`)}
    </section>
    ${fracos.length > 0 ? html`<section class="card panel">
          <div class="section-head"><h2>Vale reforçar</h2><button class="more" onClick=${() => go('erros')}>Caderno de erros <${Icon} name="chevronRight" size=${14} /></button></div>
          ${fracos.map(t => html`<button class="weak-row" onClick=${() => go('questoes', 'conteudo', t.id)}><span class="grow"><b class="bold">${t.name}</b><div class="small faint">${t.subject} · ${t.n} respostas</div></span><${Bar} value=${t.rate * 100} /><span class="small num muted">${Math.round(t.rate * 100)}%</span></button>`)}
        </section>` : html`<section class="card panel home-vazio"><span class="ic"><${Icon} name="target" /></span><div><b>Seus pontos fracos aparecem aqui</b><p class="small muted">Responda algumas questões e a Educa Mais mostra os conteúdos que valem reforçar.</p></div><button class="btn primary sm" onClick=${() => go('desafio')}>Fazer o desafio do dia</button></section>`}
    <button class="btn" style="align-self:flex-start" onClick=${() => go('progresso')}><${Icon} name="chart" size=${16} />Ver o progresso completo</button>
  </div>`;

  const abaExplorar = html`<div class="col" style="gap:28px">
    <section>
      <div class="section-head"><h2>Por onde estudar</h2></div>
      <div class="journeys">
        ${[
          ['graduation', 'ENEM e ensino médio', 'Trilhas das 10 matérias, resumos, mapas mentais e questões oficiais do ENEM.', () => go('trilhas')],
          ['landmark', 'Vestibulares', 'FUVEST, Unicamp, UERJ, UnB, PAES/UEMA, UEMASUL e mais, no estilo de cada prova.', () => go('provas', 'vestibulares')],
          ['building', 'Concursos', 'Imperatriz e região, Maranhão, estados vizinhos, saúde, educação e segurança.', () => go('provas', 'concursos')],
          ['brain', 'Revisão rápida', 'Os conteúdos que mais caem, em resumos e mapas mentais.', () => go('trilhas')]
        ].map(([ic, t, desc, fn]) => html`<button class="card journey" onClick=${fn}><span class="ic"><${Icon} name=${ic} /></span><b>${t}</b><span class="small">${desc}</span><span class="go">Abrir <${Icon} name="arrowRight" size=${14} /></span></button>`)}
      </div>
    </section>
    <section>
      <div class="section-head"><h2>Ferramentas</h2></div>
      <div class="tools">
        ${[
          ['list', 'Banco de questões', `${d.cat.bank.length.toLocaleString('pt-BR')} questões em ${d.cat.boards.length} estilos`, 'questoes'],
          ['note', 'Simulados com nota TRI', 'Cronometrados, como no ENEM', 'praticar'],
          ['cards', 'Flashcards', 'Cada erro vira cartão de revisão', 'flashcards'],
          ['play', 'Aulas', 'Videoaulas liberadas pela professora', 'aulas'],
          ['feather', 'Redação', 'Temas no estilo ENEM, com cronômetro', 'redacao'],
          ['calendar', 'Cronograma', 'A plataforma monta a sua semana', 'cronograma'],
          ['chart', 'Progresso', 'Horas, acerto por matéria e medalhas', 'progresso'],
          ['message', 'Fale conosco', 'Dúvidas e relatos de erro', 'duvidas']
        ].map(([ic, a, b, v]) => html`<button class="card tool-link" onClick=${() => go(v)}><span class="ic"><${Icon} name=${ic} size=${17} /></span><span class="grow"><b>${a}</b><span class="small">${b}</span></span></button>`)}
      </div>
    </section>
  </div>`;

  return html`<div class="home fade-in">
    <header class="welcome">
      <div><div class="date">${hojeTxt}</div><h1>${saudacao()}${nome ? ', ' + nome : ''}</h1>
        <p class="lead">${feitas === ms.length ? 'Plano de hoje concluído. Excelente trabalho.' : `${frase} Faltam ${ms.length - feitas} ${ms.length - feitas === 1 ? 'tarefa' : 'tarefas'} no plano de hoje.`}</p></div>
      <div class="row wrap">
        <button class="btn" onClick=${() => go('objetivo')}><${Icon} name="trophy" size=${16} />${meta ? 'Meta: ' + meta : 'Definir objetivo'}</button>
        <button class="btn primary" onClick=${() => go('desafio')}><${Icon} name="flame" size=${16} />Desafio do dia</button>
      </div>
    </header>

    <nav class="home-abas" role="tablist" aria-label="Partes do Início">
      ${ABAS.map(([k, ic, t, curto]) => html`<button role="tab" aria-selected=${aba === k} class=${aba === k ? 'on' : ''} onClick=${() => setAba(k)}><${Icon} name=${ic} size=${16} />${curto ? html`<span class="hide-sm">${t}</span><span class="only-sm">${curto}</span>` : t}${k === 'hoje' && feitas < ms.length ? html`<span class="n">${ms.length - feitas}</span>` : ''}</button>`)}
    </nav>
    <div class="home-aba fade-in" key=${aba} role="tabpanel">${aba === 'desempenho' ? abaDesempenho : aba === 'explorar' ? abaExplorar : abaHoje}</div>
  </div>`;
}
