// Sala de foco > Tempo de estudo: tempo com o app aberto, tempo fazendo questões, horários de
// abertura e fechamento, totais e gráfico do período que a pessoa escolher. Funciona sem internet.
import { html, useState, useMemo, useData, useNow, useMedia, go, Seg, Stat, Empty, Icon } from '../ui.js';
import * as store from '../../core/store.js';
import * as uso from '../../core/uso.js';
import { preparar, resumo, comecoDe, fimDe, ultimos, faixas, agrupamentos, agrupamentoPadrao, duracao } from '../../lib/tempo.js';
import { dayKey, fmtDate, plural } from '../../core/util.js';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MIN = 60e3, HORA = 3600e3;
const dd = t => { const x = new Date(t); return `${String(x.getDate()).padStart(2, '0')}/${String(x.getMonth() + 1).padStart(2, '0')}`; };
const hora = t => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

const PERIODOS = [['hoje', 'Hoje'], ['5d', '5 dias'], ['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano'], ['2a', '2 anos'], ['outro', 'Outro']];
const UNIDADES = [['dia', 'dias', 1100], ['semana', 'semanas', 260], ['mes', 'meses', 120], ['ano', 'anos', 10]];
const AGRUPAR = { dia: 'Dia', semana: 'Semana', mes: 'Mês', ano: 'Ano' };
function intervalo(p, n, un) {
  if (p === 'hoje') return ultimos(1, 'dia');
  if (p === '5d') return ultimos(5, 'dia');
  if (p === '2a') return ultimos(2, 'ano');
  if (p === 'outro') return ultimos(n, un);
  return { de: comecoDe(p), ate: fimDe('dia') };
}
const rotulo = (f, por, poucos) => { const x = new Date(f.de); return por === 'ano' ? String(x.getFullYear()) : por === 'mes' ? `${MESES[x.getMonth()]}/${String(x.getFullYear()).slice(2)}` : por === 'dia' && poucos ? `${SEMANA[x.getDay()]} ${dd(x)}` : dd(x); };
const nomeFaixa = (f, por) => por === 'dia' ? `${SEMANA[new Date(f.de).getDay()]}, ${fmtDate(f.de)}` : por === 'semana' ? `${dd(f.de)} a ${fmtDate(f.ate - 1)}` : rotulo(f, por);

/** Marcas redondas do eixo, em minutos ou horas. */
function eixo(max) {
  const passos = [1, 2, 5, 10, 15, 20, 30].map(m => m * MIN).concat([1, 2, 3, 4, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].map(h => h * HORA));
  const p = passos.find(x => max / x <= 4) || max / 4;
  const topo = Math.max(p, Math.ceil(max / p) * p);
  const marcas = []; for (let v = 0; v <= topo + 1; v += p) marcas.push(v);
  return { topo, marcas, nome: v => v === 0 ? '0' : p < HORA ? (v % HORA ? Math.round(v / MIN) + ' min' : v / HORA + ' h') : Math.round(v / HORA) + ' h' };
}

function Grafico({ dados, por, medida }) {
  const [sel, setSel] = useState(null);
  const estreito = useMedia('(max-width: 720px)');
  const outros = medida === 'aberto' ? 'Outras partes do app' : 'Foco, flashcards e leitura';
  const { topo, marcas, nome } = eixo(Math.max(...dados.map(d => d[medida])));
  const n = dados.length, cada = Math.ceil(n / (estreito ? 5 : 12));
  const d = sel != null ? dados[sel] : null;
  return html`<div>
    <div class="row wrap small muted" style="gap:16px;margin-bottom:12px"><span class="tg-leg"><i class="q"></i>Fazendo questões</span><span class="tg-leg"><i></i>${outros}</span></div>
    <div class="tg" onMouseLeave=${() => setSel(null)}>
      ${marcas.map(v => html`<div class="tg-y" style=${{ bottom: v / topo * 100 + '%' }}><span class="num">${nome(v)}</span></div>`)}
      <div class="tg-cols" style=${{ gap: n > 40 ? '1px' : '4px' }}>${dados.map((x, i) => {
        const q = Math.min(x.questoes, x[medida]), r = x[medida] - q;
        return html`<button class=${'tg-col' + (sel === i ? ' on' : '')} aria-label=${`${nomeFaixa(x, por)}: app aberto ${duracao(x.aberto)}, fazendo questões ${duracao(x.questoes)}, estudo ${duracao(x.estudo)}`}
          onMouseEnter=${() => setSel(i)} onFocus=${() => setSel(i)} onClick=${() => setSel(i)} onBlur=${() => setSel(null)}>
          ${r > 0 && html`<i style=${{ height: `max(2px, ${r / topo * 100}%)` }}></i>`}${q > 0 && html`<i class="q" style=${{ height: `max(2px, ${q / topo * 100}%)` }}></i>`}</button>`;
      })}</div>
      ${d && html`<div class="tg-tip" style=${{ left: `clamp(100px, ${(sel + .5) / n * 100}%, calc(100% - 100px))` }}><b>${nomeFaixa(d, por)}</b>
        <span>App aberto <b>${duracao(d.aberto)}</b></span><span>Questões <b>${duracao(d.questoes)}</b></span><span>Estudo <b>${duracao(d.estudo)}</b></span><span>Abriu <b>${plural(d.vezes, 'vez', 'vezes')}</b></span></div>`}
    </div>
    <div class="tg-x">${dados.map((x, i) => html`<span>${i % cada === 0 ? html`<em>${rotulo(x, por, n <= 7 && !estreito)}</em>` : ''}</span>`)}</div>
  </div>`;
}

export const Abas = ({ atual }) => html`<${Seg} value=${atual} onChange=${k => go('foco', k === 'tempo' ? 'tempo' : '')} items=${[['timer', 'Pomodoro'], ['tempo', 'Tempo de estudo']]} />`;

export default function Tempo() {
  const agora = useNow(30000);
  const [per, setPer] = useState('semana');
  const [n, setN] = useState(30);
  const [un, setUn] = useState('dia');
  const [porEscolhido, setPor] = useState(null);
  const [medida, setMedida] = useState('aberto');
  const [dias, setDias] = useState(7);
  const [linhas] = useData(async () => { const [usos, sessoes] = await Promise.all([store.all('app_usage'), store.all('study_sessions')]); return { usos, sessoes }; }, [], ['app_usage', 'study_sessions']);
  const d = useMemo(() => linhas && preparar({ ...linhas, vivos: uso.emAndamento() }), [linhas, agora]);
  if (!d) return html`<div class="main"><div class="skeleton" style="height:300px"></div></div>`;

  const { de, ate } = intervalo(per, n, un);
  const opcoes = agrupamentos(de, ate);
  const por = opcoes.includes(porEscolhido) ? porEscolhido : agrupamentoPadrao(de, ate);
  const dados = faixas(de, ate, por).map(f => ({ ...f, ...resumo(d, f.de, f.ate) }));
  const t = resumo(d, de, ate);
  const comEstudo = faixas(de, ate, 'dia').filter(f => resumo(d, f.de, f.ate).estudo >= MIN).length;
  const porDia = new Map();
  for (const v of d.visitas.filter(v => v.inicio >= de && v.inicio < ate).reverse()) { const k = dayKey(v.inicio); if (!porDia.has(k)) porDia.set(k, []); porDia.get(k).push(v); }
  const listaDias = [...porDia.values()];
  const ultima = d.visitas[d.visitas.length - 1];
  const fechou = v => v === ultima && agora - v.fim < MIN ? 'aberto agora' : (dayKey(v.fim) === dayKey(v.inicio) ? '' : dd(v.fim) + ' ') + hora(v.fim);
  const maxN = UNIDADES.find(u => u[0] === un)[2];
  const vazio = !t.aberto && !t.estudo;

  return html`<div class="main fade-in col tempo" style="gap:18px">
    <div class="row wrap between"><button class="btn ghost sm" onClick=${() => go('inicio')}>← Sair da sala</button><${Abas} atual="tempo" /></div>
    <div class="col" style="gap:6px"><h1>Tempo de estudo</h1><p class="lead">Quanto tempo o app ficou aberto, quanto tempo você passou fazendo questões e a soma das suas horas de estudo.</p></div>

    <section class="card pad col"><h3>Seus totais</h3>
      <div class="table-wrap"><table class="t" id="tempoTotais"><thead><tr><th></th><th>App aberto</th><th>Questões</th><th>Estudo</th><th>Vezes</th></tr></thead>
        <tbody>${[['dia', 'Hoje'], ['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano']].map(([u, nome]) => { const r = resumo(d, comecoDe(u), fimDe(u)); return html`<tr><td><b>${nome}</b></td><td class="num">${duracao(r.aberto)}</td><td class="num">${duracao(r.questoes)}</td><td class="num"><b>${duracao(r.estudo)}</b></td><td class="num">${r.vezes}</td></tr>`; })}</tbody></table></div>
    </section>

    <div class="col" style="gap:10px"><div class="row wrap"><b class="small">Período</b><${Seg} value=${per} onChange=${k => { setPer(k); setPor(null); setDias(7); }} items=${PERIODOS} /></div>
      ${per === 'outro' && html`<div class="row wrap small"><span>Últimos</span>
        <input class="input sm num" style="width:84px" type="number" min="1" max=${maxN} value=${n} aria-label="Quantidade" onInput=${e => { const v = Math.floor(+e.target.value); if (v >= 1) { setN(Math.min(v, maxN)); setPor(null); } }} />
        <select class="input sm" style="width:auto" value=${un} aria-label="Unidade" onChange=${e => { const u = e.target.value; setUn(u); setN(Math.min(n, UNIDADES.find(x => x[0] === u)[2])); setPor(null); }}>${UNIDADES.map(([k, nome]) => html`<option value=${k} selected=${k === un}>${nome}</option>`)}</select></div>`}
      <span class="small muted">${dayKey(de) === dayKey(ate - 1) ? fmtDate(de) : `De ${fmtDate(de)} a ${fmtDate(ate - 1)}`}</span></div>

    <div class="stats" id="tempoResumo"><${Stat} v=${duracao(t.estudo)} k="de estudo no total" /><${Stat} v=${duracao(t.aberto)} k="com o app aberto" /><${Stat} v=${duracao(t.questoes)} k="fazendo questões" /><${Stat} v=${t.vezes} k=${t.vezes === 1 ? 'vez que abriu o app' : 'vezes que abriu o app'} /><${Stat} v=${comEstudo ? duracao(t.estudo / comEstudo) : '–'} k=${`por dia de estudo (${plural(comEstudo, 'dia', 'dias')})`} /></div>

    <section class="card pad col">
      <div class="row wrap between"><h3>Gráfico</h3><div class="row wrap"><${Seg} value=${medida} onChange=${setMedida} items=${[['aberto', 'App aberto'], ['estudo', 'Horas de estudo']]} />${opcoes.length > 1 && html`<${Seg} value=${por} onChange=${setPor} items=${opcoes.map(u => [u, AGRUPAR[u]])} />`}</div></div>
      ${vazio ? html`<${Empty} icon="timer" title="Nada neste período">Escolha outro período ou comece a estudar: a contagem é automática.</${Empty}>`
        : html`<${Grafico} dados=${dados} por=${por} medida=${medida} />
        <details><summary class="small">Ver em tabela</summary><div class="table-wrap"><table class="t"><thead><tr><th>${AGRUPAR[por]}</th><th>App aberto</th><th>Questões</th><th>Estudo</th><th>Vezes</th></tr></thead><tbody>${dados.filter(x => x.aberto || x.estudo).reverse().map(x => html`<tr><td class="num">${nomeFaixa(x, por)}</td><td class="num">${duracao(x.aberto)}</td><td class="num">${duracao(x.questoes)}</td><td class="num">${duracao(x.estudo)}</td><td class="num">${x.vezes}</td></tr>`)}</tbody></table></div></details>`}
    </section>

    <section class="card pad col" id="tempoHorarios"><h3>Quando abriu e fechou</h3>
      ${listaDias.length ? listaDias.slice(0, dias).map(vs => html`<div class="tempo-dia"><div class="row wrap between small"><b>${nomeFaixa({ de: vs[0].inicio }, 'dia')}</b><span class="muted">${plural(vs.length, 'vez', 'vezes')} · ${duracao(vs.reduce((a, v) => a + v.aberto, 0))} aberto</span></div>
        ${vs.map(v => html`<div class="tempo-visita small"><span class="num">${hora(v.inicio)} → ${fechou(v)}</span><span class="num muted">${duracao(v.aberto)}${v.questoes >= 1000 ? ` · ${duracao(v.questoes)} em questões` : ''}</span></div>`)}</div>`) : html`<p class="small muted">Nenhuma abertura registrada neste período.</p>`}
      ${listaDias.length > dias && html`<div><button class="btn sm" onClick=${() => setDias(dias + 14)}>Ver mais dias</button></div>`}
    </section>

    <section class="card pad col small muted" style="gap:6px"><b style="color:var(--text)"><${Icon} name="lightbulb" size=${16} /> Como a conta é feita</b>
      <span>${d.inicio ? `O app registra os horários desde ${fmtDate(d.inicio)}. Antes disso, só existem as horas das sessões de estudo.` : 'O registro dos horários começa agora.'}</span>
      <span><b>App aberto:</b> só conta com o app na tela. Se você sair e voltar em menos de 5 minutos, vale como a mesma abertura.</span>
      <span><b>Questões:</b> conta com uma questão na tela e para depois de 5 minutos sem mexer no aparelho.</span>
      <span><b>Estudo:</b> soma questões, blocos concluídos no Pomodoro, flashcards e treino de redação. O que acontece ao mesmo tempo conta uma vez só.</span></section>
  </div>`;
}
