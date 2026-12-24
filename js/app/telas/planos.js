// Planos e assinatura: escolher um plano, pagar por Pix (QR Code e copia e cola), acompanhar os pedidos
// e, no Duo e no Família, adicionar as pessoas do plano. O preço vem sempre do servidor.
import { html, useState, useEffect, useApp, go, PageHead, Seg, Modal, Loading, Empty, Bar, toast, Icon } from '../ui.js';
import { sb, configured } from '../../core/backend.js';
import * as auth from '../../core/auth.js';
import * as plano from '../../core/plano.js';
import { on } from '../../core/bus.js';
import { friendlyError, fmtDate, fmtDateTime } from '../../core/util.js';
import { brCode, reais } from '../../lib/pix.js';
import qrcode from '../../../vendor/qrcode.js';

const STATUS = { waiting: ['Aguardando confirmação', 'warn'], paid: ['Pago', 'ok'], canceled: ['Cancelado', ''] };
const mensal = (p, periodo) => periodo === 'long' && p.long_days >= 300 ? Math.round(p.long_cents / 12) : null;

function qrSvg(texto) {
  const q = qrcode(0, 'M'); q.addData(texto); q.make();
  return q.createSvgTag({ cellSize: 5, margin: 3, scalable: true });
}

function PixModal({ pedido, onClose }) {
  const codigo = brCode({ chave: pedido.pix_chave, nome: pedido.pix_nome, cidade: pedido.pix_cidade, valorCentavos: pedido.amount_cents, txid: pedido.txid });
  const copiar = async () => { try { await navigator.clipboard.writeText(codigo); toast('Código Pix copiado'); } catch { toast('Selecione o código e copie.'); } };
  return html`<${Modal} title=${`Pagar ${pedido.plan} com Pix`} icon="sparkles" onClose=${onClose}
    foot=${html`<button class="btn ghost" onClick=${onClose}>Fechar</button><button class="btn primary" onClick=${copiar}><${Icon} name="clipboard" size=${16} />Copiar código Pix</button>`}>
    <div class="col" style="gap:12px;align-items:center;text-align:center">
      <div class="big-score num">${reais(pedido.amount_cents)}</div>
      <p class="small muted">${pedido.days} dias de acesso · pedido <span class="mono">${pedido.txid}</span></p>
      <div class="pix-qr" role="img" aria-label="QR Code do Pix" dangerouslySetInnerHTML=${{ __html: qrSvg(codigo) }}></div>
      <textarea class="input mono tiny" rows="3" readonly onFocus=${e => e.target.select()} aria-label="Pix copia e cola">${codigo}</textarea>
      <ol class="small" style="text-align:left;margin:0;padding-left:20px">
        <li>Abra o app do seu banco e escolha Pix com QR Code ou Pix copia e cola.</li>
        <li>Confira o valor e o recebedor (${pedido.pix_nome}) e pague.</li>
        <li>A equipe Educa Mais confere o Pix e libera o plano, normalmente no mesmo dia. O plano aparece aqui sozinho.</li>
      </ol>
      <p class="tiny faint">Você tem 7 dias para desistir e receber o dinheiro de volta. Menores de 18 anos: peça para o responsável pagar.</p>
    </div></${Modal}>`;
}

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
    <p class="small muted">${p.origin === 'cortesia' ? 'Plano de cortesia da Educa Mais.' : p.origin === 'escola' ? 'Plano liberado pela sua escola.' : 'Para continuar depois dessa data, pague um novo período: os dias são somados ao que ainda falta.'}</p>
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
  const [pix, setPix] = useState(null);
  const [busy, setBusy] = useState('');
  const [erro, setErro] = useState('');

  const carregar = async () => {
    if (!configured || !auth.isLogged()) return;
    setP(await plano.load());
    if (!navigator.onLine) { setErro('Sem internet. Os planos e o pagamento aparecem quando a conexão voltar.'); return; }
    const [pl, pg] = await Promise.all([sb.from('plans').select('*').eq('active', true).order('position'), sb.from('payments').select('id, plan_id, amount_cents, days, txid, status, created_at, paid_at').order('created_at', { ascending: false }).limit(20)]);
    if (pl.error) { setErro(friendlyError(pl.error)); return; }
    setErro(''); setLista(pl.data.slice().sort((a, b) => (b.id === params[0]) - (a.id === params[0]) || a.position - b.position)); setPedidos(pg.data || []);
  };
  useEffect(() => { carregar(); return on('plano:change', d => setP(d)); }, []);

  if (!configured) return html`<div class="card pad"><${Empty} icon="💾" title="Modo local">Sem servidor configurado, todos os recursos ficam liberados neste aparelho.</${Empty}></div>`;
  if (!auth.isLogged()) return html`<div class="card pad"><${Empty} icon="🔑" title="Entre na sua conta" action=${html`<button class="btn primary" onClick=${() => go('entrar')}>Entrar</button>`}>Para assinar um plano é preciso ter uma conta.</${Empty}></div>`;

  const assinar = async pl => {
    setBusy(pl.id);
    const { data, error } = await sb.rpc('request_payment', { p_plan: pl.id, p_period: periodo });
    setBusy('');
    if (error) return toast(friendlyError(error), 4000);
    setPix(data); carregar();
  };
  const reabrir = async pg => {
    const { data, error } = await sb.rpc('payment_pix', { p_id: pg.id });
    if (error || !data) return toast(error ? friendlyError(error) : 'Este pedido não está mais em aberto.', 4000);
    setPix(data);
  };
  const cancelar = async pg => { const { error } = await sb.rpc('cancel_my_payment', { p_id: pg.id }); if (error) toast(friendlyError(error)); else { toast('Pedido cancelado'); carregar(); } };

  const nomePlano = id => lista?.find(x => x.id === id)?.name || id;
  return html`<div class="col fade-in" style="gap:18px;max-width:1080px;margin:0 auto">
    <${PageHead} eyebrow="Planos e assinatura" title="Estude sem limite">Escolha o plano do seu objetivo. Pagamento por Pix, sem fidelidade e com 7 dias para desistir.</${PageHead}>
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
          ${!pl.self_service ? html`<button class="btn" onClick=${() => go('duvidas')}>Falar com a equipe</button>`
            : html`<button class=${'btn ' + (pl.highlight ? 'primary' : '')} disabled=${!!busy} onClick=${() => assinar(pl)}>${busy === pl.id ? 'Gerando Pix…' : atual ? 'Renovar' : 'Assinar com Pix'}</button>`}
        </article>`;
      })}</div>`}
    ${!lista && !erro && html`<${Loading} />`}
    ${pedidos.length > 0 && html`<section class="card pad col" style="gap:8px"><h3>Seus pedidos</h3>
      ${pedidos.map(pg => { const [t, c] = STATUS[pg.status] || [pg.status, '']; return html`<div class="row between wrap" style="border-bottom:1px solid var(--line);padding:6px 0">
        <span><b>${nomePlano(pg.plan_id)}</b> · ${reais(pg.amount_cents)} · ${pg.days} dias<br /><span class="tiny faint">${fmtDateTime(pg.created_at)} · <span class="mono">${pg.txid}</span></span></span>
        <span class="row"><span class=${'chip ' + c}>${t}</span>${pg.status === 'waiting' && html`<button class="btn ghost sm" onClick=${() => reabrir(pg)}>Ver Pix</button><button class="btn ghost sm" onClick=${() => cancelar(pg)}>Cancelar</button>`}</span></div>`; })}
      <p class="tiny faint">Já pagou e o plano ainda não apareceu? A confirmação é feita pela equipe; se passar de 1 dia, <a href="#duvidas">fale conosco</a> com o código do pedido.</p></section>`}
    <p class="tiny faint center">Escolas e cursinhos: licenças por aluno com painel do professor. Pagamentos processados pela equipe Educa Mais.</p>
    ${pix && html`<${PixModal} pedido=${pix} onClose=${() => { setPix(null); carregar(); }} />`}
  </div>`;
}
