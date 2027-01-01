// Planos e assinatura: escolher um plano, combinar o pagamento pelo WhatsApp, acompanhar os pedidos
// e, no Duo e no Família, adicionar as pessoas do plano. O preço vem sempre do servidor.
import { html, useState, useEffect, useApp, go, PageHead, Seg, Loading, Empty, Bar, toast, Icon } from '../ui.js';
import { sb, configured } from '../../core/backend.js';
import * as auth from '../../core/auth.js';
import * as plano from '../../core/plano.js';
import { on } from '../../core/bus.js';
import { friendlyError, fmtDate, fmtDateTime } from '../../core/util.js';
import { reais, linkWhats, mensagemPlano } from '../../lib/venda.js';

const STATUS = { waiting: ['Aguardando confirmação', 'warn'], paid: ['Pago', 'ok'], canceled: ['Cancelado', ''] };
const mensal = (p, periodo) => periodo === 'long' && p.long_days >= 300 ? Math.round(p.long_cents / 12) : null;

function Membros({ p, onChange }) {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const vagas = (p.seats || 1) - 1 - (p.members || []).length;
  const add = async e => {
    e.preventDefault(); if (!email.trim()) return; setBusy(true);
    const { error } = await sb.rpc('add_plan_member', { p_email: email.trim() });
    setBusy(false); if (error) return toast(friendlyError(error));
    setEmail(''); toast('Pessoa adicionada ao plano'); onChange();
  };
  const tirar = async (id, nome) => { const { error } = await sb.rpc('remove_plan_member', { p_user: id }); if (error) toast(friendlyError(error)); else { toast(`${nome} saiu do plano`); onChange(); } };
  return html`<div class="col" style="gap:8px"><h3>Pessoas do plano</h3>
    <p class="small muted">Cada pessoa usa a própria conta, com o próprio progresso. ${vagas > 0 ? `Ainda ${vagas === 1 ? 'cabe 1 pessoa' : `cabem ${vagas} pessoas`}.` : 'Todas as vagas estão ocupadas.'}</p>
    ${(p.members || []).map(m => html`<div class="row between"><span><${Icon} name="user" size=${16} /> ${m.name}</span>${p.owner && html`<button class="btn ghost sm" onClick=${() => tirar(m.user_id, m.name)}>Remover</button>`}</div>`)}
    ${p.owner && vagas > 0 && html`<form class="row wrap" onSubmit=${add}><input class="input" type="email" required placeholder="E-mail da conta da pessoa" value=${email} onInput=${e => setEmail(e.target.value)} style="max-width:320px" /><button class="btn" disabled=${busy}>Adicionar</button></form>
      <p class="tiny faint">A pessoa precisa ter uma conta na Educa Mais com esse e-mail.</p>`}
    ${!p.owner && html`<button class="btn ghost sm" onClick=${() => tirar(auth.state.user.id, 'Você')}>Sair deste plano</button>`}</div>`;
}

function MeuPlano({ p, onChange }) {
  const [uso, setUso] = useState(null);
  useEffect(() => { if (!plano.pago()) Promise.all([plano.usoHoje(), plano.simuladosFeitos()]).then(([u, s]) => setUso({ ...u, sim: s })); }, [p.plan_id]);
  const L = { ...plano.LIMITES_PADRAO, ...(p.limits || {}) };
  if (plano.pago()) return html`<section class="card pad col" style="gap:10px">
    <div class="row between wrap"><div><span class="eyebrow">Seu plano</span><h2>${p.name}</h2></div><span class="chip ok"><${Icon} name="checkCircle" size=${16} />Ativo até ${fmtDate(p.ends_at)}</span></div>
    <p class="small muted">${p.origin === 'cortesia' ? 'Plano de cortesia da Educa Mais.' : p.origin === 'escola' ? 'Plano liberado pela sua escola.' : 'Para continuar depois dessa data, renove pelo WhatsApp: os dias são somados ao que ainda falta.'}</p>
    ${(p.features || []).includes('vestibular') && html`<div><button class="btn primary" onClick=${() => go('vestibular')}><${Icon} name="graduation" size=${16} />Abrir Meu Vestibular</button></div>`}
    ${p.seats > 1 && html`<${Membros} p=${p} onChange=${onChange} />`}</section>`;
  return html`<section class="card pad col" style="gap:10px">
    <div class="row between wrap"><div><span class="eyebrow">Seu plano</span><h2>Grátis</h2></div><span class="chip">Sem limite de tempo</span></div>
    ${uso ? html`<div class="grid g2">
      <div><div class="row between small"><span>Questões hoje</span><span class="num">${Math.min(uso.questoes, L.questoes_dia)}/${L.questoes_dia}</span></div><${Bar} value=${uso.questoes} max=${L.questoes_dia} /></div>
      <div><div class="row between small"><span>Simulados neste mês</span><span class="num">${Math.min(uso.sim.gerais, L.simulados_mes)}/${L.simulados_mes}</span></div><${Bar} value=${uso.sim.gerais} max=${L.simulados_mes} /></div>
      <div><div class="row between small"><span>Questões da CNH hoje</span><span class="num">${Math.min(uso.cnh, L.cnh_questoes_dia)}/${L.cnh_questoes_dia}</span></div><${Bar} value=${uso.cnh} max=${L.cnh_questoes_dia} /></div>
      <div><div class="row between small"><span>Simulados da CNH nesta semana</span><span class="num">${Math.min(uso.sim.cnh, L.cnh_simulados_semana)}/${L.cnh_simulados_semana}</span></div><${Bar} value=${uso.sim.cnh} max=${L.cnh_simulados_semana} /></div></div>` : html`<${Loading} />`}
    <p class="small muted">Flashcards, sala de foco, cronograma, trilhas e resumos continuam livres no plano grátis.</p></section>`;
}

export default function Planos({ params = [] }) {
  const app = useApp();
  const [p, setP] = useState(plano.plano());
  const [lista, setLista] = useState(null);
  const [pedidos, setPedidos] = useState([]);
  const [periodo, setPeriodo] = useState('long');
  const [contato, setContato] = useState('');
  const [erro, setErro] = useState('');

  const carregar = async () => {
    if (!configured || !auth.isLogged()) return;
    setP(await plano.load());
    if (!navigator.onLine) { setErro('Sem internet. Os planos aparecem quando a conexão voltar.'); return; }
    const [pl, pg, ct] = await Promise.all([sb.from('plans').select('*').eq('active', true).order('position'), sb.from('payments').select('id, plan_id, amount_cents, days, txid, status, created_at, paid_at').order('created_at', { ascending: false }).limit(20), sb.from('app_settings').select('value').eq('key', 'contato.whatsapp').maybeSingle()]);
    setContato(ct.data?.value || '');
    if (pl.error) { setErro(friendlyError(pl.error)); return; }
    setErro(''); setLista(pl.data.slice().sort((a, b) => (b.id === params[0]) - (a.id === params[0]) || a.position - b.position)); setPedidos(pg.data || []);
  };
  useEffect(() => { carregar(); return on('plano:change', d => setP(d)); }, []);

  if (!configured) return html`<div class="card pad"><${Empty} icon="💾" title="Modo local">Sem servidor configurado, todos os recursos ficam liberados neste aparelho.</${Empty}></div>`;
  if (!auth.isLogged()) return html`<div class="card pad"><${Empty} icon="🔑" title="Entre na sua conta" action=${html`<button class="btn primary" onClick=${() => go('entrar')}>Entrar</button>`}>Para assinar um plano é preciso ter uma conta.</${Empty}></div>`;

  const zap = (texto) => linkWhats(contato, texto);
  const pedir = async pl => {   // o link abre o WhatsApp; aqui só fica registrado o pedido, para a administração liberar
    const { error } = await sb.rpc('request_payment', { p_plan: pl.id, p_period: periodo });
    if (error) toast(friendlyError(error), 4000); else carregar();
  };
  const conta = `${auth.state.profile?.display_name || ''} (${auth.state.user.email})`.trim();
  const cancelar = async pg => { const { error } = await sb.rpc('cancel_my_payment', { p_id: pg.id }); if (error) toast(friendlyError(error)); else { toast('Pedido cancelado'); carregar(); } };

  const nomePlano = id => lista?.find(x => x.id === id)?.name || id;
  return html`<div class="col fade-in" style="gap:18px;max-width:1080px;margin:0 auto">
    <${PageHead} eyebrow="Planos e assinatura" title="Estude sem limite">Escolha o plano do seu objetivo. O pagamento é combinado pelo WhatsApp, sem fidelidade e com 7 dias para desistir.</${PageHead}>
    <${MeuPlano} p=${p} onChange=${carregar} />
    ${erro && html`<div class="card pad"><p class="muted">${erro}</p></div>`}
    ${lista && html`<div class="row between wrap"><h2>Planos</h2><${Seg} value=${periodo} onChange=${setPeriodo} items=${[['short', 'Mensal ou curto'], ['long', 'Anual ou longo · mais barato']]} /></div>
      <div class="grid g3 planos">${lista.map(pl => {
        const cents = periodo === 'short' ? pl.short_cents : pl.long_cents, rot = periodo === 'short' ? pl.short_label : pl.long_label;
        const pm = mensal(pl, periodo), atual = p.plan_id === pl.id;
        return html`<article class=${'card pad col plano' + ((params[0] ? pl.id === params[0] : pl.highlight) ? ' destaque' : '')} style="gap:8px">
          ${pl.highlight && html`<span class="chip accent" style="align-self:flex-start">Mais escolhido</span>`}
          <h3>${pl.name}</h3><p class="tiny faint">${pl.audience}${pl.seats > 1 ? ` · ${pl.seats} contas` : ''}</p>
          ${pl.self_service ? html`<div><span class="big-score num" style="font-size:30px">${reais(cents)}</span> <span class="small muted">${rot}</span></div>
            ${pm && html`<p class="tiny muted">equivale a ${reais(pm)} por mês</p>`}` : html`<p class="small"><b>Preço por aluno</b>, sob consulta</p>`}
          <p class="small grow">${pl.description}</p>
          ${!pl.self_service ? zap() ? html`<a class="btn" href=${zap(mensagemPlano({ plano: pl.name }))} target="_blank" rel="noopener">Falar no WhatsApp</a>` : html`<button class="btn" onClick=${() => go('duvidas')}>Falar com a equipe</button>`
            : zap() ? html`<a class=${'btn ' + (pl.highlight ? 'primary' : '')} href=${zap(mensagemPlano({ plano: pl.name, preco: reais(cents), tempo: rot.toLowerCase(), conta }))} target="_blank" rel="noopener" onClick=${() => pedir(pl)}><${Icon} name="message" size=${16} />${atual ? 'Renovar' : 'Assinar'} pelo WhatsApp</a>`
              : html`<button class="btn" disabled>Assinaturas em breve</button>`}
        </article>`;
      })}</div>`}
    ${!lista && !erro && html`<${Loading} />`}
    ${pedidos.length > 0 && html`<section class="card pad col" style="gap:8px"><h3>Seus pedidos</h3>
      ${pedidos.map(pg => { const [t, c] = STATUS[pg.status] || [pg.status, '']; return html`<div class="row between wrap" style="border-bottom:1px solid var(--line);padding:6px 0">
        <span><b>${nomePlano(pg.plan_id)}</b> · ${reais(pg.amount_cents)} · ${pg.days} dias<br /><span class="tiny faint">${fmtDateTime(pg.created_at)} </span></span>
        <span class="row"><span class=${'chip ' + c}>${t}</span>${pg.status === 'waiting' && html`<button class="btn ghost sm" onClick=${() => cancelar(pg)}>Cancelar</button>`}</span></div>`; })}
      <p class="tiny faint">O plano é liberado pela equipe depois do pagamento e aparece aqui sozinho. Se passar de 1 dia, chame no WhatsApp ou <a href="#duvidas">fale conosco</a>. Menores de 18 anos: peça para o responsável pagar.</p></section>`}
    <p class="tiny faint center">Escolas e cursinhos: licenças por aluno com painel do professor. Pagamentos processados pela equipe Educa Mais.</p>
  </div>`;
}
