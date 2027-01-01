// Administração: vendas e assinaturas. Confirma os Pix que caíram na conta, lista os assinantes,
// dá planos de cortesia (bolsas, parceiros, escolas) e guarda a chave Pix e a liberação das contas novas.
import { html, setHTML, $, toast, formDialog, confirmDialog, friendlyError, fmtDateTime, fmtDate } from '../core/util.js';
import { sb } from '../core/backend.js';
import * as auth from '../core/auth.js';
import { reais } from '../lib/pix.js';

async function q(promise) { const { data, error } = await promise; if (error) throw error; return data; }
const CFG = [['pagamento.pix_chave', 'Chave Pix que recebe (CPF, CNPJ, e-mail, telefone com +55 ou chave aleatória)'], ['pagamento.pix_nome', 'Nome do recebedor (até 25 letras, sem acento)'], ['pagamento.pix_cidade', 'Cidade do recebedor (até 15 letras, sem acento)']];

const CONTATO = [['contato.nome', 'Nome ou razão social de quem vende', 120], ['contato.documento', 'CNPJ (ou CPF)', 20], ['contato.endereco', 'Endereço', 200], ['contato.email', 'E-mail de atendimento', 120], ['contato.whatsapp', 'WhatsApp com DDD', 20]];
/** A chave Pix parece um CPF? (11 números com os dois dígitos finais certos) */
export function pareceCpf(v) {
  const n = String(v ?? '').replace(/[.\-\s]/g, '');
  if (!/^\d{11}$/.test(n) || /^(\d)\1+$/.test(n)) return false;
  const dig = q => { let s = 0; for (let i = 0; i < q; i++) s += n[i] * (q + 1 - i); return s * 10 % 11 % 10; };
  return dig(9) === +n[9] && dig(10) === +n[10];
}

export function views() {
  return {
    async vendas(box) {
      let aba = box._aba || 'pedidos';
      const draw = async () => {
        box._aba = aba;
        setHTML(box, html`<div class="stack"><div class="tabs" role="tablist">${[['pedidos', 'Pix para confirmar'], ['assinantes', 'Assinantes'], ['historico', 'Histórico de pagamentos'], ['config', 'Pix e cadastro'], ['contato', 'Contato e videochamada']].map(([k, n]) => html`<button type="button" role="tab" aria-selected="${aba === k}" data-action="aba" data-t="${k}">${n}</button>`)}</div><div id="vd"></div></div>`);
        const el = $('#vd', box);
        try { await secoes[aba](el); } catch (e) { console.error(e); setHTML(el, html`<p class="err">${friendlyError(e)}</p>`); }
      };
      const tabela = (rows, acoes) => html`<div class="table-wrap card" style="padding:0"><table class="t"><thead><tr><th>Pessoa</th><th>Plano</th><th>Valor</th><th>Código do Pix</th><th>Pedido em</th><th>Situação</th>${acoes ? html`<th>Ações</th>` : ''}</tr></thead><tbody>
        ${rows.map(r => html`<tr><td><b>${r.display_name}</b><br><span class="muted small">${r.email}</span></td><td>${r.plan_name}<br><span class="muted small">${r.days} dias</span></td><td class="num"><b>${reais(r.amount_cents)}</b></td><td class="mono small">${r.txid}</td><td>${fmtDateTime(r.created_at)}</td>
          <td>${r.status === 'paid' ? html`<span class="chip good">Pago ${r.paid_at ? fmtDate(r.paid_at) : ''}</span>` : r.status === 'waiting' ? html`<span class="chip warn">Aguardando</span>` : html`<span class="chip">Cancelado</span>`}</td>
          ${acoes ? html`<td>${r.status === 'waiting' ? html`<button class="btn sm" type="button" data-action="confirmar" data-id="${r.id}" data-n="${r.display_name}" data-v="${reais(r.amount_cents)}">Confirmar Pix</button> <button class="btn ghost sm" type="button" data-action="cancelar" data-id="${r.id}">Cancelar</button>` : ''}</td>` : ''}</tr>`)}</tbody></table></div>`;
      const secoes = {
        async pedidos(el) {
          const rows = await q(sb.rpc('admin_payments', { p_status: 'waiting', p_limit: 200 }));
          setHTML(el, html`<div class="stack"><div class="card"><p class="small">Abra o extrato da conta que recebe o Pix. Para cada Pix recebido, procure aqui o <b>mesmo valor</b> e, se aparecer no extrato, o <b>código do pedido</b> (fica na identificação do Pix). Só confirme depois de ver o dinheiro na conta: a confirmação libera o plano na hora.</p></div>
            ${rows.length ? tabela(rows, true) : html`<div class="card"><p class="muted">Nenhum Pix esperando confirmação.</p></div>`}</div>`);
        },
        async historico(el) { const rows = await q(sb.rpc('admin_payments', { p_status: '', p_limit: 300 })); setHTML(el, rows.length ? tabela(rows, false) : html`<div class="card"><p class="muted">Nenhum pagamento ainda.</p></div>`); },
        async assinantes(el) {
          const [rows, planos] = await Promise.all([q(sb.rpc('admin_subscriptions', { p_only_active: true })), q(sb.from('plans').select('id, name').order('position'))]);
          box._planos = planos;
          const porPlano = {}; rows.forEach(r => porPlano[r.plan_name] = (porPlano[r.plan_name] || 0) + 1);
          setHTML(el, html`<div class="stack"><div class="row between wrap"><div class="row wrap">${Object.entries(porPlano).map(([k, v]) => html`<span class="chip">${k}: <b>${v}</b></span>`)}<span class="muted small">${rows.length} assinatura(s) ativa(s)</span></div><button class="btn" type="button" data-action="cortesia">Dar plano de cortesia</button></div>
            ${rows.length ? html`<div class="table-wrap card" style="padding:0"><table class="t"><thead><tr><th>Pessoa</th><th>Plano</th><th>Válido até</th><th>Origem</th><th>Pessoas</th><th>Ações</th></tr></thead><tbody>
              ${rows.map(r => html`<tr><td><b>${r.display_name}</b><br><span class="muted small">${r.email}</span></td><td>${r.plan_name}</td><td>${fmtDate(r.ends_at)}</td><td>${{ pix: 'Pix', pix_inter: 'Pix (Inter)', cortesia: 'Cortesia', escola: 'Escola' }[r.origin] || r.origin}${r.note ? html`<br><span class="muted small">${r.note}</span>` : ''}</td><td class="num">${r.members + 1}</td>
                <td><button class="btn ghost sm" type="button" data-action="encerrar" data-id="${r.id}" data-n="${r.display_name}">Encerrar</button></td></tr>`)}</tbody></table></div>` : html`<div class="card"><p class="muted">Nenhuma assinatura ativa ainda.</p></div>`}</div>`);
        },
        async config(el) {
          const rows = await q(sb.from('app_settings').select('key, value').in('key', [...CFG.map(c => c[0]), 'liberacao_manual']));
          const v = k => rows.find(r => r.key === k)?.value;
          setHTML(el, html`<div class="stack"><form class="card stack" id="pixcfg"><h3>Pix que recebe as assinaturas</h3>
              <p class="small muted">Enquanto a conta PJ com a API do banco não estiver ligada, o aluno paga um Pix com o valor e o código do pedido, e você confirma na aba "Pix para confirmar".</p>
              ${CFG.map(([k, n]) => html`<label class="f">${n}<input class="input" name="${k}" value="${v(k) ?? ''}" maxlength="${k.endsWith('chave') ? 77 : k.endsWith('nome') ? 25 : 15}"></label>`)}
              ${pareceCpf(v('pagamento.pix_chave')) ? html`<div class="banner bad" role="alert">A sua chave Pix é um CPF, e quem pede para pagar consegue ver esse número. No aplicativo do seu banco, crie uma <b>chave aleatória</b>, cole aqui no lugar do CPF e salve.</div>` : ''}
              <div><button class="btn primary" type="submit">Salvar Pix</button></div></form>
            <form class="card stack" id="cadcfg"><h3>Contas novas</h3>
              <label class="check"><input type="checkbox" name="manual" ${v('liberacao_manual') === true ? 'checked' : ''}> Contas novas de alunos esperam a minha liberação</label>
              <p class="small muted">Para vender, o recomendado é desligar: a pessoa se cadastra e já começa no plano grátis. Professores continuam sendo aprovados por você.</p>
              <div><button class="btn" type="submit">Salvar</button></div></form></div>`);
          $('#pixcfg', el).onsubmit = async e => {
            e.preventDefault();
            for (const [k] of CFG) { const { error } = await sb.from('app_settings').update({ value: String(e.target[k].value).trim() }).eq('key', k); if (error) return toast(friendlyError(error)); }
            toast('Pix salvo'); draw();
          };
          $('#cadcfg', el).onsubmit = async e => { e.preventDefault(); const { error } = await sb.from('app_settings').update({ value: e.target.manual.checked }).eq('key', 'liberacao_manual'); toast(error ? friendlyError(error) : 'Configuração salva'); };
        },
        async contato(el) {
          const [rows, vid] = await Promise.all([q(sb.from('app_settings').select('key, value').in('key', CONTATO.map(c => c[0]))), q(sb.rpc('admin_video_status'))]);
          const v = k => rows.find(r => r.key === k)?.value;
          setHTML(el, html`<div class="stack"><form class="card stack" id="contcfg"><h3>Contato e dados de quem vende</h3>
              <p class="small muted">Aparecem para todos no rodapé da página inicial e no <a href="privacidade.html" target="_blank" rel="noopener">aviso de privacidade</a>. Quem vende pela internet precisa mostrar nome, CNPJ ou CPF, endereço e contato. O que ficar vazio não aparece.</p>
              ${CONTATO.map(([k, n, max]) => html`<label class="f">${n}<input class="input" name="${k}" value="${v(k) ?? ''}" maxlength="${max}" ${k.endsWith('email') ? 'type=email' : ''}></label>`)}
              <div><button class="btn primary" type="submit">Salvar contato</button></div></form>
            <form class="card stack" id="vidcfg" autocomplete="off"><h3>Videochamada das salas ${vid.ativo ? html`<span class="chip good">ligada</span>` : html`<span class="chip">desligada</span>`}</h3>
              <p class="small muted">Crie uma conta grátis em <a href="https://cloud.livekit.io" target="_blank" rel="noopener">cloud.livekit.io</a>, abra <b>Settings &gt; API keys</b>, crie uma chave e copie os três dados para cá. A chave fica guardada só no servidor.</p>
              <label class="f">Endereço (começa com wss://)<input class="input" name="url" value="${vid.url || ''}" maxlength="120" placeholder="wss://seu-projeto.livekit.cloud"></label>
              <label class="f">API Key<input class="input" name="key" maxlength="64"></label>
              <label class="f">API Secret<input class="input" name="secret" type="password" autocomplete="new-password" maxlength="128"></label>
              <p class="err" data-erro hidden role="alert"></p>
              <div class="row"><button class="btn primary" type="submit">Conferir e ligar</button>${vid.ativo ? html`<button class="btn ghost" type="button" data-action="desligarVideo">Desligar</button>` : ''}</div></form></div>`);
          $('#contcfg', el).onsubmit = async e => {
            e.preventDefault();
            for (const [k] of CONTATO) { const { error } = await sb.from('app_settings').update({ value: String(e.target[k].value).trim() }).eq('key', k); if (error) return toast(friendlyError(error)); }
            toast('Contato salvo');
          };
          $('#vidcfg', el).onsubmit = async e => {
            e.preventDefault(); const f = e.target, b = f.querySelector('[type=submit]'), er = f.querySelector('[data-erro]'); er.hidden = true;
            if (![f.url, f.key, f.secret].every(i => i.value.trim())) { er.textContent = 'Preencha os três campos.'; er.hidden = false; return; }
            b.disabled = true;
            try { await q(sb.rpc('admin_set_video', { p_url: f.url.value, p_key: f.key.value, p_secret: f.secret.value })); toast('Videochamada ligada'); draw(); }
            catch (x) { er.textContent = friendlyError(x); er.hidden = false; b.disabled = false; }
          };
        }
      };
      box._h = {
        aba(b) { aba = b.dataset.t; draw(); },
        async desligarVideo() {
          if (!(await confirmDialog('Desligar a videochamada? Para ligar de novo, será preciso colar as chaves outra vez.', { ok: 'Desligar', danger: true }))) return;
          try { await q(sb.rpc('admin_set_video', {})); toast('Videochamada desligada'); } catch (e) { toast(friendlyError(e)); }
          draw();
        },
        async confirmar(b) {
          if (!(await confirmDialog(`Confirmar o Pix de ${b.dataset.v} de ${b.dataset.n}? O plano é liberado na hora. Só confirme se o dinheiro já está na conta.`, { ok: 'Confirmar e liberar' }))) return;
          try { await q(sb.rpc('admin_confirm_payment', { p_id: b.dataset.id })); toast('Pagamento confirmado e plano liberado'); } catch (e) { toast(friendlyError(e)); }
          draw();
        },
        async cancelar(b) {
          const fd = await formDialog('Cancelar pedido', html`<label class="f">Motivo (opcional)<input class="input" name="m" maxlength="300"></label>`, { ok: 'Cancelar pedido' });
          if (!fd) return;
          try { await q(sb.rpc('admin_cancel_payment', { p_id: b.dataset.id, p_note: String(fd.get('m') || '') })); toast('Pedido cancelado'); } catch (e) { toast(friendlyError(e)); }
          draw();
        },
        async encerrar(b) {
          if (!(await confirmDialog(`Encerrar agora a assinatura de ${b.dataset.n}? A pessoa volta para o plano grátis.`, { ok: 'Encerrar', danger: true }))) return;
          try { await q(sb.rpc('admin_end_subscription', { p_id: b.dataset.id })); toast('Assinatura encerrada'); } catch (e) { toast(friendlyError(e)); }
          draw();
        },
        async cortesia() {
          const planos = box._planos || [];
          const fd = await formDialog('Plano de cortesia', html`<p class="small muted">Para bolsas, parceiros, professores convidados ou alunos de escola parceira.</p>
            <label class="f">E-mail da conta<input class="input" name="e" type="email" required></label>
            <label class="f">Plano<select class="input" name="p">${planos.map(p => html`<option value="${p.id}">${p.name}</option>`)}</select></label>
            <label class="f">Dias de acesso<input class="input" name="d" type="number" min="1" max="800" value="30" required></label>
            <label class="f">Observação (só você vê)<input class="input" name="n" maxlength="300" placeholder="Ex.: Bolsa do Simulado Nacional de dezembro"></label>`, { ok: 'Liberar plano' });
          if (!fd) return;
          try { await q(sb.rpc('admin_grant_plan', { p_email: String(fd.get('e')), p_plan: String(fd.get('p')), p_days: Number(fd.get('d')), p_note: String(fd.get('n') || '') })); toast('Plano liberado'); } catch (e) { toast(friendlyError(e)); }
          draw();
        }
      };
      await draw();
    }
  };
}

export const podeVer = () => auth.can('users.manage');
