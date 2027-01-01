// Tela de entrada: login, cadastro, ajuda com a senha e nova senha.
import { html, raw, setHTML, $, toast, friendlyError } from '../core/util.js';
import { iconSvg } from '../app/icones.js';
import { sb, configured, config } from '../core/backend.js';
import * as auth from '../core/auth.js';
import { registrar } from '../core/atividade.js';
import * as store from '../core/store.js';

const PERFIL_IC = { enem: 'graduation', medio: 'bookOpen', fundamental: 'book', concurso: 'building' };
const PERFIS = { enem: 'ENEM e vestibular', medio: 'Ensino médio', fundamental: 'Ensino fundamental', concurso: 'Concursos' };
const validEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const ic = (n, size = 18) => raw(iconSvg(n, size));
// Campo com ícone à esquerda (e botão de mostrar senha quando for senha)
const campo = (rotulo, icone, attrs, senha = false) => html`<label class="f">${rotulo}<span class="ifield">${ic(icone)}<input class="input" ${raw(attrs)}>${senha ? html`<button type="button" class="olho" data-olho aria-label="Mostrar senha" title="Mostrar senha">${ic('eye')}</button>` : ''}</span></label>`;
const chips = (nome, itens, marcar = true) => html`<div class="ent-chips" role="radiogroup">${itens.map(([v, t, icone], k) => html`<label class="ent-chip"><input type="radio" name="${nome}" value="${v}" ${marcar && k === 0 ? raw('checked') : ''}><span>${ic(icone, 16)}${t}</span></label>`)}</div>`;
const CABECALHO = {
  entrar: ['Bem-vindo de volta', 'Entrar', 'Continue de onde parou. Seu progresso está te esperando.'],
  cadastro: ['Comece agora, é grátis', 'Criar conta', 'Leva menos de um minuto. Depois, a equipe libera o seu acesso.'],
  recuperar: ['Acontece com todo mundo', 'Recuperar acesso', 'A nossa equipe ajuda você a entrar de novo.']
};
const strong = p => p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);

/** Data do aviso em privacidade.html (o servidor confere: servidor/contas.js). */
const AVISO = '2027-01-01';

// Anti-robô opcional (Cloudflare Turnstile)
let turnstileReady = null;
function loadTurnstile() {
  if (!config.turnstile) return Promise.resolve(false);
  if (turnstileReady) return turnstileReady;
  turnstileReady = new Promise(res => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.onload = () => res(true); s.onerror = () => res(false);
    document.head.appendChild(s);
  });
  return turnstileReady;
}
async function captchaWidget(el) {
  if (!(await loadTurnstile()) || !window.turnstile) return () => undefined;
  let token;
  const id = window.turnstile.render(el, { sitekey: config.turnstile, language: 'pt-br', callback: t => { token = t; } });
  return () => { const t = token; window.turnstile.reset(id); token = undefined; return t; };
}

export default {
  title: 'Entrar',
  async render(el, params, ctx) {
    if (!configured) {
      setHTML(el, html`<div class="auth"><div class="card stack ent-card"><h1>Modo local</h1>
        <p>O servidor da Educa Mais ainda não foi configurado, então não há login. Você pode estudar normalmente: os dados ficam guardados neste aparelho.</p>
        <a class="btn ent-btn" href="#inicio">Começar a estudar</a></div></div>`);
      return;
    }
    let tab = params[0] || (auth.state.recovery ? 'nova-senha' : 'entrar');
    if (auth.isLogged() && tab !== 'nova-senha') { ctx.go('inicio'); return; }
    const settings = await store.meta.get('app_settings', {});
    const signupOpen = settings?.cadastro_aberto !== false;

    const draw = () => {
      const [kicker, titulo, sub] = CABECALHO[tab] || [];
      setHTML(el, html`<div class="auth">
        <div class="card stack ent-card">
          ${tab !== 'nova-senha' ? html`<div class="auth-head"><span class="ent-kicker">${kicker}</span><h2>${titulo}</h2><p class="muted small">${sub}</p></div>
            ${tab === 'recuperar' ? html`<button type="button" class="ent-voltar" data-tab="entrar">${ic('arrowRight', 16)}Voltar para Entrar</button>`
              : html`<div class="ent-seg" role="tablist">
              <button type="button" role="tab" aria-selected="${tab === 'entrar'}" data-tab="entrar">Entrar</button>
              ${signupOpen ? html`<button type="button" role="tab" aria-selected="${tab === 'cadastro'}" data-tab="cadastro">Criar conta</button>` : ''}</div>`}` : ''}
          <div id="authBody"></div>
        </div>
        <p class="ent-rodape">${ic('cloud', 16)}Seu progresso fica salvo em qualquer aparelho.</p>
      </div>`);
      el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; draw(); });
      forms[tab]($('#authBody', el)); // a parte que desenha o formulário roda antes do primeiro "await"
      el.querySelectorAll('[data-olho]').forEach(b => b.onclick = () => {
        const inp = b.parentElement.querySelector('input'); const ver = inp.type === 'password';
        inp.type = ver ? 'text' : 'password'; b.setAttribute('aria-label', ver ? 'Esconder senha' : 'Mostrar senha'); b.innerHTML = iconSvg(ver ? 'eyeOff' : 'eye', 18);
      });
      el.querySelectorAll('#authBody [data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; draw(); });
    };

    const msg = (box, text, ok = false) => { const p = box.querySelector('[data-msg]'); p.className = ok ? 'ok' : 'err'; p.textContent = text; p.hidden = !text; };
    const busy = (form, on) => form.querySelectorAll('button, input, select').forEach(x => x.disabled = on);

    const forms = {
      async entrar(box) {
        setHTML(box, html`<form class="stack" novalidate>
          ${campo('E-mail', 'mail', 'name="email" type="email" autocomplete="username" required maxlength="254" placeholder="voce@email.com"')}
          ${campo('Senha', 'lock', 'name="password" type="password" autocomplete="current-password" required maxlength="72" placeholder="Sua senha"', true)}
          <div class="ent-linha"><button type="button" class="linkbtn" data-tab="recuperar">Esqueci a senha</button></div>
          <div data-captcha></div><p data-msg hidden role="alert"></p>
          <button class="btn ent-btn" type="submit">Entrar ${ic('arrowRight', 18)}</button></form>`);
        const form = box.querySelector('form'); const token = await captchaWidget(box.querySelector('[data-captcha]'));
        form.onsubmit = async e => {
          e.preventDefault();
          const email = form.email.value.trim(), password = form.password.value;
          if (!validEmail(email) || !password) return msg(box, 'Informe e-mail e senha.');
          busy(form, true); msg(box, '');
          try { await auth.signIn({ email, password, captchaToken: token() }); registrar('conta.entrar', null, { aparelho: auth.platform() }); toast('Bem-vindo de volta!'); await ctx.enterAccount(); }
          catch (err) { msg(box, friendlyError(err)); busy(form, false); }
        };
      },
      async cadastro(box) {
        setHTML(box, html`<form class="stack" novalidate>
          ${campo('Seu nome', 'user', 'name="name" required maxlength="60" autocomplete="name" placeholder="Como quer ser chamado"')}
          ${campo('E-mail', 'mail', 'name="email" type="email" autocomplete="email" required maxlength="254" placeholder="voce@email.com"')}
          <div class="ent-dupla">
            ${campo('Senha', 'lock', 'name="password" type="password" autocomplete="new-password" required minlength="8" maxlength="72" placeholder="Letras e números"', true)}
            ${campo('Repita a senha', 'lock', 'name="password2" type="password" autocomplete="new-password" required maxlength="72" placeholder="De novo"', true)}
          </div>
          <div class="f">Vou usar como${chips('tipo', [['aluno', 'Aluno', 'graduation'], ['professor', 'Professor', 'teacher']])}</div>
          <div class="f">Estudo (ou ensino) para${chips('perfil', Object.entries(PERFIS).map(([k, v]) => [k, v, PERFIL_IC[k]]))}</div>
          <div class="f">Minha idade${chips('idade', [['maior', '18 anos ou mais', 'user'], ['menor', 'Menos de 18', 'users']], false)}</div>
          <div class="stack" data-responsavel hidden>
            <p class="small muted">Peça ao seu responsável para preencher com você. A equipe pode falar com ele antes de liberar a conta.</p>
            ${campo('Nome do responsável', 'users', 'name="resp" maxlength="60" autocomplete="off" placeholder="Nome completo"')}
            ${campo('Telefone ou e-mail do responsável', 'message', 'name="respContato" maxlength="120" autocomplete="off" placeholder="(99) 99999-9999"')}
          </div>
          <label class="check ent-termos"><input type="checkbox" name="terms" required> <span>Li o <a href="privacidade.html" target="_blank" rel="noopener">aviso de privacidade</a> e aceito que meus dados fiquem guardados na minha conta.<span data-responsavel hidden> Meu responsável leu o aviso e autoriza o meu cadastro.</span></span></label>
          <div data-captcha></div><p data-msg hidden role="alert"></p>
          <button class="btn ent-btn" type="submit">Criar minha conta ${ic('rocket', 18)}</button></form>`);
        box.querySelectorAll('[name=idade]').forEach(r => r.onchange = () => box.querySelectorAll('[data-responsavel]').forEach(x => { x.hidden = r.value !== 'menor'; }));
        const form = box.querySelector('form'); const token = await captchaWidget(box.querySelector('[data-captcha]'));
        form.onsubmit = async e => {
          e.preventDefault();
          const name = form.name.value.trim(), email = form.email.value.trim(), password = form.password.value;
          if (!name) return msg(box, 'Informe seu nome.');
          if (!validEmail(email)) return msg(box, 'E-mail inválido.');
          if (!strong(password)) return msg(box, 'A senha precisa de pelo menos 8 caracteres, com letras e números.');
          if (password !== form.password2.value) return msg(box, 'As senhas não são iguais.');
          const idade = form.idade.value, responsavel = form.resp.value.trim(), contato = form.respContato.value.trim();
          if (!idade) return msg(box, 'Marque se você tem 18 anos ou mais.');
          if (idade === 'menor' && (responsavel.length < 3 || !(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contato) || contato.replace(/\D/g, '').length >= 10))) return msg(box, 'Informe o nome e o telefone (com DDD) ou e-mail do seu responsável.');
          if (!form.terms.checked) return msg(box, 'É preciso aceitar o aviso de privacidade para criar a conta.');
          busy(form, true); msg(box, '');
          try {
            await auth.signUp({ email, password, name, studyProfile: form.perfil.value, accountType: form.tipo.value, idade: { idade, aviso: AVISO, ...(idade === 'menor' ? { responsavel, responsavel_contato: contato } : {}) }, captchaToken: token() });
            auth.state.user = (await sb.auth.getSession()).data.session.user; await auth.loadProfile(); await auth.startLoginSession(); await ctx.enterAccount();
          } catch (err) { msg(box, friendlyError(err)); busy(form, false); }
        };
      },
      async recuperar(box) {
        setHTML(box, html`<form class="stack" novalidate>
          <p class="muted small">A administração recebe o seu pedido, confirma que é você e entrega uma senha provisória. Ao entrar com ela, você cria a sua senha nova.</p>
          ${campo('E-mail da sua conta', 'mail', 'name="email" type="email" autocomplete="email" required maxlength="254" placeholder="voce@email.com"')}
          <div data-captcha></div><p data-msg hidden role="alert"></p>
          <button class="btn ent-btn" type="submit">Pedir ajuda ${ic('mail', 18)}</button></form>`);
        const form = box.querySelector('form'); const token = await captchaWidget(box.querySelector('[data-captcha]'));
        form.onsubmit = async e => {
          e.preventDefault();
          const email = form.email.value.trim();
          if (!validEmail(email)) return msg(box, 'E-mail inválido.');
          busy(form, true);
          try { await auth.requestPasswordReset(email, token()); msg(box, 'Pedido enviado. Se existir uma conta com este e-mail, a administração vai entrar em contato com você.', true); }
          catch (err) { msg(box, friendlyError(err)); }
          busy(form, false);
        };
      },
      'nova-senha'(box) {
        if (!auth.isLogged()) {
          setHTML(box, html`<div class="stack"><h2>Entre primeiro</h2><p>Para criar uma senha nova, entre com a senha provisória que a administração entregou.</p><button class="btn ent-btn" type="button" data-t="entrar">Ir para Entrar</button></div>`);
          box.querySelector('[data-t]').onclick = () => { tab = 'entrar'; draw(); };
          return;
        }
        setHTML(box, html`<form class="stack" novalidate><h2>Crie uma nova senha</h2><p class="muted small">Você entrou com uma senha provisória. Escolha agora a sua.</p>
          ${campo('Nova senha', 'lock', 'name="password" type="password" autocomplete="new-password" required minlength="8" maxlength="72" placeholder="8+ letras e números"', true)}
          ${campo('Repita a nova senha', 'lock', 'name="password2" type="password" autocomplete="new-password" required maxlength="72"', true)}
          <p data-msg hidden role="alert"></p><button class="btn ent-btn" type="submit">Salvar nova senha</button></form>`);
        const form = box.querySelector('form');
        form.onsubmit = async e => {
          e.preventDefault();
          const p = form.password.value;
          if (!strong(p)) return msg(box, 'A senha precisa de pelo menos 8 caracteres, com letras e números.');
          if (p !== form.password2.value) return msg(box, 'As senhas não são iguais.');
          busy(form, true);
          try { await auth.changePassword(p); toast('Senha alterada!'); await ctx.enterAccount(); location.hash = '#inicio'; }
          catch (err) { msg(box, friendlyError(err)); busy(form, false); }
        };
      }
    };
    draw();
  }
};
