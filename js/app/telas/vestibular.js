// Meu Vestibular (plano pago): a pessoa escolhe até 5 faculdades e recebe todo dia questões no estilo
// delas, treino intensivo nos pontos fracos, simulado por faculdade e flashcards exclusivos.
import { html, useState, useEffect, useMemo, useApp, go, PageHead, Field, Select, Bar, Seg, Loading, Modal, toast, Icon } from '../ui.js';
import * as store from '../../core/store.js';
import * as auth from '../../core/auth.js';
import * as plano from '../../core/plano.js';
import * as aparencia from '../../core/aparencia.js';
import * as mv from '../../core/vestibular.js';
import { sb, configured } from '../../core/backend.js';
import { on } from '../../core/bus.js';
import { catalog, bancoCarregando } from '../../core/conteudo.js';
import { dayKey, norm } from '../../core/util.js';
import { registrar } from '../../core/atividade.js';
import { reais } from '../../lib/pix.js';
import { isDue, stage } from '../../lib/srs.js';
import { UFS } from '../../data/instituicoes.js';
import { FACULDADES, MAX_FACULDADES, QUESTOES_DIA, CARTOES_DIA, MATERIAS, faculdade, siglaDe, situacao, montarDia, montarIntensivo, montarSimulado, fracos, porFaculdade } from '../../lib/vestibular.js';
import { Revisao } from './flashcards.js';
import { Particular, carregarArea } from './area-particular.js';

const praticar = (qs, title) => {
  sessionStorage.setItem('em:novaPratica', JSON.stringify({ ids: qs.map(q => q.id), title, volta: 'vestibular' }));
  go('questoes', 'nova-pratica', Date.now());
};

// ---------------- Quem ainda não assina ----------------
const BENEFICIOS = [
  ['landmark', 'Até 5 faculdades, de todo o Brasil', 'A lista tem todas as faculdades do país. Se a sua ainda não tiver treino aqui, você pede e as questões aparecem em até um dia.'],
  ['calendar', 'Questões novas todo dia', 'De 10 a 40 por dia, já escolhidas e divididas entre as suas faculdades.'],
  ['flame', 'Treino intensivo', 'Os conteúdos em que você mais erra voltam com mais força até você acertar.'],
  ['cards', 'Flashcards exclusivos', 'Uma coleção separada, só para quem assina, com 10 cartões novos por dia.'],
  ['note', 'Simulado por faculdade', 'Escolha uma das suas faculdades e faça uma prova de treino cronometrada.'],
  ['chart', 'Acerto em cada faculdade', 'Veja em qual delas você está mais perto e onde precisa insistir.']
];
function Vitrine() {
  const [preco, setPreco] = useState(undefined);
  useEffect(() => { (async () => {
    if (!sb || !navigator.onLine) return setPreco(null);
    const { data } = await sb.from('plans').select('short_cents, long_cents').eq('id', 'vestibular').eq('active', true).maybeSingle();
    setPreco(data || null);
  })().catch(() => setPreco(null)); }, []);
  return html`<div class="col fade-in" style="gap:20px;max-width:1080px;margin:0 auto">
    <${PageHead} eyebrow="Plano Meu Vestibular" title="Estude só para as provas que você vai fazer">Escolha até 5 faculdades e receba todo dia as questões, os flashcards e o reforço que faltam para chegar nelas.</${PageHead}>
    <section class="card pad row wrap between" style="gap:16px">
      <div>${preco === undefined ? html`<span class="muted">Consultando o preço…</span>` : preco ? html`<span class="big-score num" style="font-size:32px">${reais(preco.short_cents)}</span> <span class="muted">por mês</span>
        <p class="small muted">ou ${reais(preco.long_cents)} por ano, o que dá ${reais(Math.round(preco.long_cents / 12))} por mês. Pix, sem fidelidade.</p>`
        : html`<b>${navigator.onLine ? 'As assinaturas abrem em breve' : 'Sem internet'}</b><p class="small muted">${navigator.onLine ? 'O preço e o pagamento por Pix aparecem aqui quando estiverem liberados.' : 'O preço aparece quando a conexão voltar.'}</p>`}</div>
      ${preco && html`<button class="btn primary lg" onClick=${() => go('planos', 'vestibular')}>Assinar o Meu Vestibular</button>`}
    </section>
    <div class="grid feature-grid mv-beneficios">${BENEFICIOS.map(([ic, t, d]) => html`<div class="card pad col" style="gap:6px"><span class="modal-ic"><${Icon} name=${ic} size=${18} /></span><b>${t}</b><p class="small muted">${d}</p></div>`)}</div>
    <p class="tiny faint">As questões no estilo de cada vestibular são autorais da Educa Mais. Oficiais são as do ENEM, com a referência do INEP. A Educa Mais não tem vínculo com as faculdades.</p>
  </div>`;
}

// ---------------- Escolha das faculdades ----------------
const MOSTRAR = 60;   // linhas na tela; a busca olha a lista inteira
function Escolha({ inicial, onSalvar, onCancelar }) {
  const obj = aparencia.settings().study_goal;
  const [facs, setFacs] = useState(inicial?.faculdades || []);
  const [n, setN] = useState(inicial?.questoes_dia || 20);
  const [difs, setDifs] = useState(inicial?.dificuldades || (obj?.dificuldades || []).filter(m => MATERIAS.includes(m)));
  const [uf, setUf] = useState('');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [todas, setTodas] = useState(null);   // null: baixando · []: sem internet na primeira vez
  useEffect(() => { mv.faculdades().then(setTodas).catch(() => setTodas([])); }, []);
  const indice = useMemo(() => [...FACULDADES, ...(todas || [])].map(f => ({ f, t: norm(`${f.pedido ? f.sigla : f.id} ${f.nome} ${f.cidade || ''} ${UFS[f.uf] || ''}`), s: norm(f.pedido ? f.sigla : f.id) })), [todas]);
  const achadas = useMemo(() => {
    const ps = norm(q).trim().split(/\s+/).filter(Boolean), t = ps.join(' ');
    return indice.filter(({ f, t: x }) => (!uf || f.uf === uf) && ps.every(p => x.includes(p)))
      .sort((a, b) => (t ? (b.s === t) - (a.s === t) : 0) || !!a.f.pedido - !!b.f.pedido || b.f.proprio - a.f.proprio).map(x => x.f);
  }, [q, uf, indice]);
  const pedidos = facs.map(faculdade).filter(f => f?.pedido && !f.kit);
  const alternar = id => {
    if (facs.includes(id)) setFacs(facs.filter(x => x !== id));
    else if (facs.length >= MAX_FACULDADES) toast('Você já escolheu 5. Tire uma para trocar.');
    else setFacs([...facs, id]);
  };
  const salvar = async () => {
    if (!facs.length) return toast('Escolha pelo menos uma faculdade.');
    setBusy(true);
    try { await onSalvar({ faculdades: facs, questoes_dia: n, dificuldades: difs }); } finally { setBusy(false); }
  };
  return html`<div class="col fade-in" style="gap:16px;max-width:900px;margin:0 auto">
    <${PageHead} eyebrow="Meu Vestibular" title="Quais faculdades você vai tentar?">Escolha até 5. As questões de cada dia são divididas entre elas. Você pode trocar quando quiser.</${PageHead}>
    <section class="card pad col" style="gap:12px">
      <div class="row between"><h3>Suas faculdades</h3><span class="chip num" aria-live="polite">${facs.length} de ${MAX_FACULDADES}</span></div>
      <div class="mv-vagas">${Array.from({ length: MAX_FACULDADES }, (_, i) => { const f = faculdade(facs[i]);
        return f ? html`<button class="mv-vaga on" onClick=${() => alternar(f.id)} aria-label=${`Tirar ${f.nome}`}><b>${siglaDe(f)}</b><${Icon} name="x" size=${14} /></button>` : html`<span class="mv-vaga">Vaga ${i + 1}</span>`; })}</div>
      <div class="grid g2"><${Field} label="Buscar"><input class="input" type="search" value=${q} placeholder="Sigla, nome ou estado" onInput=${e => setQ(e.target.value)} /></${Field}>
        <${Field} label="Estado"><${Select} value=${uf} onChange=${setUf} all="Todos" options=${Object.entries(UFS)} /></${Field}></div>
      <p class="tiny faint" aria-live="polite">${todas === null ? 'Carregando todas as faculdades do Brasil…' : !todas.length ? 'Sem internet: a lista completa aparece quando a conexão voltar.' : `${achadas.length.toLocaleString('pt-BR')} ${achadas.length === 1 ? 'faculdade' : 'faculdades'}${achadas.length > MOSTRAR ? `, mostrando ${MOSTRAR}. Busque pelo nome, pela sigla ou pela cidade.` : ''}`}</p>
      <div class="mv-lista" role="group" aria-label="Faculdades">${achadas.slice(0, MOSTRAR).map(f => html`<button key=${f.id} class=${'mv-fac' + (facs.includes(f.id) ? ' on' : '')} aria-pressed=${facs.includes(f.id)} onClick=${() => alternar(f.id)}>
        <span class="grow"><b>${siglaDe(f)}</b>${f.uf ? html` <span class="tiny faint">${f.cidade ? `${f.cidade}, ` : ''}${f.uf}</span>` : ''}${siglaDe(f) !== f.nome && html`<span class="small muted" style="display:block">${f.nome}</span>`}</span>
        <span class="tiny faint">${f.proprio ? f.pedido ? 'treino pronto' : 'vestibular próprio' : f.pedido ? 'por pedido, em até 1 dia' : 'treino pelo ENEM'}</span>${facs.includes(f.id) && html`<${Icon} name="checkCircle" size=${18} />`}</button>`)}
        ${!achadas.length && html`<p class="muted small">Nenhuma com esse nome. Tente só uma parte do nome. A cidade é a da sede, que pode ser diferente da sua. Se não achar, escolha "Faculdade particular", que treina pelo ENEM.</p>`}</div>
      ${pedidos.length > 0 && html`<div class="mv-pedido" role="status"><${Icon} name="clock" size=${18} /><p class="small"><b>${pedidos.map(siglaDe).join(', ')}:</b> ao salvar, o pedido é feito e as questões escolhidas para ${pedidos.length === 1 ? 'ela' : 'elas'} aparecem em até um dia. Enquanto isso, você já treina com questões do ENEM e no estilo do estado dela. Se não existir prova pública da faculdade, o treino continua assim, e a gente avisa aqui.</p></div>`}
    </section>
    <section class="card pad col" style="gap:14px">
      <div class="field"><span>Questões por dia</span><div><${Seg} value=${n} onChange=${setN} items=${QUESTOES_DIA.map(x => [x, String(x)])} /></div></div>
      <div class="field"><span>Matérias em que você quer mais reforço (opcional)</span><div class="row wrap" style="gap:6px">${MATERIAS.map(m => html`<button type="button" class=${'chip' + (difs.includes(m) ? ' on' : '')} aria-pressed=${difs.includes(m)} onClick=${() => setDifs(difs.includes(m) ? difs.filter(x => x !== m) : [...difs, m])}>${m}</button>`)}</div></div>
    </section>
    <div class="row between">${onCancelar ? html`<button class="btn ghost" onClick=${onCancelar}>Cancelar</button>` : html`<span></span>`}
      <button class="btn primary lg" disabled=${busy || !facs.length} onClick=${salvar}>${inicial ? 'Salvar' : 'Montar meu treino'}</button></div>
    <p class="tiny faint">A forma de ingresso muda de um ano para outro. Confira sempre o edital da faculdade. Lista: INEP, Censo da Educação Superior 2024.</p>
  </div>`;
}

// ---------------- Simulado ----------------
function SimuladoFac({ cat, facs, answers, onClose }) {
  const [fac, setFac] = useState(facs[0].id);
  const [n, setN] = useState(30);
  const comecar = () => {
    const qs = montarSimulado({ cat, fac, answers, n: +n, semente: String(Date.now()) });
    if (!qs.length) return toast('Ainda não há questões para esse simulado.');
    sessionStorage.setItem('em:novoSimulado', JSON.stringify({ ids: qs.map(q => q.id), min: qs.length * 3, title: `Simulado de treino ${siglaDe(faculdade(fac))} · ${new Date().toLocaleDateString('pt-BR')}`, volta: 'vestibular' }));
    registrar('vestibular.simulado', fac, { total: qs.length });
    onClose(); go('questoes', 'novo-simulado', Date.now());
  };
  return html`<${Modal} title="Simulado por faculdade" icon="note" onClose=${onClose} foot=${html`<button class="btn ghost" onClick=${onClose}>Cancelar</button><button class="btn primary" onClick=${comecar}>Começar</button>`}>
    <div class="grid g2"><${Field} label="Faculdade"><${Select} value=${fac} onChange=${setFac} all=${null} options=${facs.map(f => [f.id, siglaDe(f)])} /></${Field}>
      <${Field} label="Tamanho"><${Select} value=${n} onChange=${setN} all=${null} options=${[15, 30, 45, 60].map(x => [x, `${x} questões, ${x * 3} min`])} /></${Field}></div>
    <p class="small muted">Você só vê a correção no fim. É um treino da Educa Mais: a prova oficial pode ter outro número de questões, outro tempo e fase escrita.</p>
  </${Modal}>`;
}

// ---------------- Faculdades pedidas ----------------
const QUANDO = iso => new Date(iso).toLocaleString('pt-BR', { weekday: 'long', hour: '2-digit', minute: '2-digit' });
function Pedidos({ facs, pedidos }) {
  const ls = facs.filter(f => f.pedido); if (!ls.length) return null;
  const texto = (f, s) => f.kit?.recado || {
    preparando: pedidos[f.id] ? `As questões aparecem até ${QUANDO(pedidos[f.id].due_at)}. Até lá, seu treino usa o ENEM e o estilo do estado dela.` : 'O pedido é enviado assim que houver internet. Até lá, seu treino usa o ENEM e o estilo do estado dela.',
    pronta: 'As questões escolhidas para ela já estão no seu treino.',
    sem_material: 'Não encontramos prova pública desta faculdade. O treino dela usa o ENEM e o estilo do estado. Se preferir, troque por outra.',
    geral: 'O treino dela está montado com questões do ENEM e do estilo do estado. Ainda não há questões no estilo próprio da prova.'
  }[s];
  const ROTULO = { preparando: ['Em preparação', 'warn'], pronta: ['Pronta', 'ok'], sem_material: ['Sem prova pública', ''], geral: ['Treino geral', ''] };
  return html`<section class="card pad col" style="gap:12px"><h3>Faculdades que você pediu</h3>
    ${ls.map(f => { const s = situacao(f, pedidos[f.id]), [r, c] = ROTULO[s]; return html`<div class="row between wrap" style="gap:8px"><div class="grow" style="min-width:220px"><b>${siglaDe(f)}</b><p class="small muted">${texto(f, s)}</p></div><span class=${'chip ' + c}>${r}</span></div>`; })}</section>`;
}

// ---------------- Painel ----------------
function Painel({ perfil, onEditar }) {
  const app = useApp();
  const [d, setD] = useState(null);
  const [rev, setRev] = useState(null);
  const [erro, setErro] = useState('');
  const facs = perfil.faculdades.map(faculdade).filter(Boolean);
  const carregar = async () => {
    if (bancoCarregando()) await bancoCarregando();
    const [cat, answers, todos, pedidos, refazer] = await Promise.all([catalog(), store.all('answers'), mv.cartoes(), mv.prepararFaculdades(perfil).catch(() => ({})), store.meta.get('mv:refazer', false)]);
    const dia = dayKey();
    // A lista de hoje fica guardada e não muda no meio do dia. Só é refeita se ainda não foi começada
    // e o banco cresceu bastante (primeiro acesso, com as questões ainda chegando do servidor).
    const salvo = await store.meta.get('mv:dia', null);
    let itens = salvo?.dia === dia ? salvo.itens.map(x => ({ ...x, q: cat.question(x.id) })) : [];
    const facs = perfil.faculdades.map(faculdade).filter(Boolean);
    const comecou = answers.some(a => dayKey(a.answered_at) === dia && itens.some(x => x.id === a.question_id));
    if (!itens.length || itens.some(x => !x.q) || (!comecou && (refazer || await store.meta.get('mv:refazer', false) || cat.bank.length > salvo.banco * 1.1))) {
      await store.meta.set('mv:refazer', false);
      itens = montarDia({ cat, perfil, answers, dia, semente: mv.semente() });
      if (itens.length) await store.meta.set('mv:dia', { dia, banco: cat.bank.length, itens: itens.map(x => ({ id: x.q.id, tipo: x.tipo, fac: x.fac })) });
    }
    const hoje = new Map(answers.filter(a => dayKey(a.answered_at) === dia).map(a => [a.question_id, a.is_correct]));
    setD({ cat, answers, todos, pedidos, itens, hoje, col: await mv.colecao(todos), fracos: fracos(cat, facs, answers), acertos: porFaculdade(cat, facs, answers) });
  };
  useEffect(() => { carregar().catch(e => { console.error(e); setErro('Não consegui montar o treino agora. Recarregue a página.'); }); return on('content:change', () => carregar().catch(() => {})); }, []);
  if (erro) return html`<div class="card pad"><p>${erro}</p></div>`;
  if (!d) return html`<${Loading} text="Montando o seu treino de hoje…" />`;
  if (rev) return html`<${Revisao} cards=${rev} title="Flashcards do Meu Vestibular" voltar="Voltar ao Meu Vestibular" onDone=${() => { setRev(null); carregar(); }} />`;

  const { itens, hoje, col } = d;
  const feitas = itens.filter(x => hoje.has(x.q.id)).length, certas = itens.filter(x => hoje.get(x.q.id)).length, pronto = itens.length > 0 && feitas === itens.length;
  const conta = t => itens.filter(x => x.tipo === t).length;
  const resumo = [[conta('nova'), 'das suas faculdades'], [conta('reforco'), 'de reforço'], [conta('revisao'), 'para rever o que errou']].filter(([n]) => n).map(([n, t]) => `${n} ${t}`).join(', ');
  const devidos = col.cards.filter(c => isDue(c)), podeLiberar = Math.min(col.faltam.length, Math.max(0, CARTOES_DIA - col.hoje));
  const estudarCartoes = async () => {
    const novos = await mv.liberarCartoes(perfil, d.todos, d.cat);
    if (novos) registrar('vestibular.cartoes', null, { novos });
    const c = await mv.colecao(d.todos), fila = c.cards.filter(x => isDue(x));
    if (fila.length) setRev(fila); else toast('Tudo revisado por hoje.');
  };
  const intensivo = () => {
    const qs = montarIntensivo({ cat: d.cat, perfil, answers: d.answers, semente: String(Date.now()) });
    if (!qs.length) return toast('Responda as questões de hoje primeiro. Com elas a gente descobre onde reforçar.', 3500);
    registrar('vestibular.intensivo', null, { total: qs.length }); praticar(qs, 'Treino intensivo');
  };
  return html`<div class="col fade-in" style="gap:18px">
    <${PageHead} eyebrow="Meu Vestibular" title="Seu treino de hoje" actions=${html`<button class="btn" onClick=${onEditar}><${Icon} name="pen" size=${16} />Mudar faculdades</button>`}>${facs.map(siglaDe).join(', ')}</${PageHead}>

    <section class="card pad col mv-hoje" style="gap:12px">
      <div class="row between wrap"><div><h2>${pronto ? 'Questões de hoje concluídas' : 'Questões de hoje'}</h2><p class="small muted">${pronto ? `Você acertou ${certas} de ${itens.length}. Amanhã chegam outras.` : resumo}</p></div><span class="big-score num" style="font-size:30px">${feitas}/${itens.length}</span></div>
      <${Bar} value=${feitas} max=${itens.length || 1} ok=${pronto} lg />
      ${!itens.length ? html`<p class="muted small">O banco de questões ainda está sendo baixado neste aparelho. Volte em alguns minutos.</p>`
        : html`<div class="row wrap">${pronto ? html`<button class="btn" onClick=${() => praticar(itens.map(x => x.q), 'Questões de hoje, de novo')}>Refazer as de hoje</button>`
          : html`<button class="btn primary lg" onClick=${() => praticar(itens.filter(x => !hoje.has(x.q.id)).map(x => x.q), 'Questões de hoje')}>${feitas ? 'Continuar' : 'Começar'}</button>`}</div>`}
    </section>

    <${Pedidos} facs=${facs} pedidos=${d.pedidos} />

    <div class="grid mv-tres">
      <section class="card pad col" style="gap:10px"><div class="row"><span class="modal-ic"><${Icon} name="flame" size=${18} /></span><h3>Treino intensivo</h3></div>
        ${d.fracos.length ? html`<p class="small muted">15 questões só do que você mais erra:</p><div class="col" style="gap:8px">${d.fracos.slice(0, 3).map(t => html`<div><div class="row between small"><span>${t.name} <span class="faint">${t.subject}</span></span><span class="num">${Math.round(t.rate * 100)}%</span></div><${Bar} value=${t.rate * 100} /></div>`)}</div>`
          : html`<p class="small muted">${perfil.dificuldades.length ? `Começa pelas matérias que você marcou: ${perfil.dificuldades.join(', ')}. Depois se ajusta aos seus erros.` : 'Aparece quando você errar mais de uma questão do mesmo conteúdo.'}</p>`}
        <span class="grow"></span><button class="btn" disabled=${!d.fracos.length && !perfil.dificuldades.length} onClick=${intensivo}>Treinar pontos fracos</button></section>

      <section class="card pad col" style="gap:10px"><div class="row"><span class="modal-ic"><${Icon} name="cards" size=${18} /></span><h3>Flashcards exclusivos</h3></div>
        ${d.todos.length ? html`<p class="small muted">${podeLiberar ? `${podeLiberar} novos hoje` : col.faltam.length ? 'Os novos de hoje já entraram' : 'Você já recebeu a coleção inteira'}${devidos.length ? `, ${devidos.length} para revisar` : ''}.</p>
            <div><div class="row between small"><span>Coleção</span><span class="num">${col.cards.length} recebidos, ${col.cards.filter(c => stage(c) === 'dominado').length} dominados</span></div><${Bar} value=${col.cards.length} max=${col.cards.length + col.faltam.length} /></div>
            <span class="grow"></span><button class="btn" disabled=${!podeLiberar && !devidos.length} onClick=${estudarCartoes}>${podeLiberar || devidos.length ? 'Estudar cartões' : 'Tudo revisado por hoje'}</button>`
          : html`<p class="small muted">${!configured || !auth.isLogged() ? 'Entre na sua conta para receber os cartões.' : navigator.onLine ? 'A coleção está sendo preparada e aparece aqui assim que for liberada.' : 'Conecte à internet uma vez para baixar os cartões.'}</p>`}</section>

      <section class="card pad col" style="gap:10px"><div class="row"><span class="modal-ic"><${Icon} name="note" size=${18} /></span><h3>Simulado por faculdade</h3></div>
        <p class="small muted">Prova de treino cronometrada, com correção no final e nota estimada.</p>
        <span class="grow"></span><button class="btn" onClick=${() => app.setModal(html`<${SimuladoFac} cat=${d.cat} facs=${facs} answers=${d.answers} onClose=${() => app.setModal(null)} />`)}>Montar simulado</button></section>
    </div>

    <section class="card pad col" style="gap:12px"><h3>Seu acerto em cada faculdade</h3>
      ${d.acertos.map(({ fac: f, n, ok }) => html`<div><div class="row between small wrap"><span><b>${siglaDe(f)}</b> <span class="faint">${f.proprio && !f.pedido ? 'questões no estilo da prova' : f.proprio ? 'questões escolhidas para ela' : 'questões do ENEM e no estilo dele'}</span></span><span class="num">${n ? `${Math.round(ok / n * 100)}% em ${n} ${n === 1 ? 'questão' : 'questões'}` : 'ainda sem respostas'}</span></div><${Bar} value=${ok} max=${n || 1} /></div>`)}
      <p class="tiny faint">Conta tudo o que você já respondeu na plataforma nesses estilos. Não é previsão de aprovação. Faltam questões de humanas e linguagens em alguns estilos; nesses casos, o treino usa as do ENEM.</p></section>
  </div>`;
}

export default function Vestibular() {
  const [area, setArea] = useState(undefined);
  const [modo, setModo] = useState('area');
  useEffect(() => { carregarArea().then(a => setArea(a || null)).catch(() => setArea(null)); }, []);
  if (area === undefined) return html`<${Loading} />`;
  if (!area) return html`<${Assinante} />`;
  return html`<div class="col" style="gap:16px"><div class="center"><${Seg} value=${modo} onChange=${setModo} items=${[['area', area.geral.sigla], ['faculdades', 'Outras faculdades']]} /></div>
    ${modo === 'area' ? html`<${Particular} area=${area} />` : html`<${Assinante} />`}</div>`;
}

function Assinante() {
  const [liberado, setLiberado] = useState(plano.tem('vestibular'));
  const [p, setP] = useState(undefined);
  const [editar, setEditar] = useState(false);
  useEffect(() => {
    if (!liberado) plano.load().then(() => setLiberado(plano.tem('vestibular'))).catch(() => {});
    return on('plano:change', () => setLiberado(plano.tem('vestibular')));
  }, []);
  useEffect(() => { if (liberado) mv.perfil().then(x => setP(x || null)).catch(() => setP(null)); }, [liberado]);
  if (!liberado) return html`<${Vitrine} />`;
  if (p === undefined) return html`<${Loading} />`;
  if (!p?.faculdades.length || editar) return html`<${Escolha} inicial=${p?.faculdades.length ? p : null} onCancelar=${editar ? () => setEditar(false) : null}
    onSalvar=${async x => { const n = await mv.salvarPerfil(x); registrar('vestibular.faculdades', n.faculdades.join(', '), { por_dia: n.questoes_dia }); setP(n); setEditar(false); window.scrollTo(0, 0); }} />`;
  return html`<${Painel} key=${p.updated_at} perfil=${p} onEditar=${() => setEditar(true)} />`;
}
