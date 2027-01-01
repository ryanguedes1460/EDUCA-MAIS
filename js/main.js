// Educa Mais 2.0 · inicialização, navegação e estrutura da tela (estilo Nexus).
// A parte de dados (conta, sincronização, banco offline, liberação por aluno) continua
// em js/core; as telas novas ficam em js/app/telas.
import { html, render, useState, useEffect, useRef, AppCtx, Modal, Loading, ErrorBox, go, Icon, Brand, Mark } from './app/ui.js';
import { toast, confirmDialog, debounce } from './core/util.js';
import { configured } from './core/backend.js';
import * as auth from './core/auth.js';
import * as store from './core/store.js';
import * as sync from './core/sync.js';
import * as aparencia from './core/aparencia.js';
import { ensureSeed, catalog } from './core/conteudo.js';
import { migrateV02 } from './lib/migrar-v02.js';
import { on, emit } from './core/bus.js';
import * as controles from './core/controles.js';
import * as plano from './core/plano.js';
import * as protecao from './core/protecao.js';
import * as atividade from './core/atividade.js';
import * as uso from './core/uso.js';
import { iniciarVisual, aplicar as aplicarVisual, telaEscura, alternarLuz } from './app/visual.js';
import { Busca } from './app/busca.js';

export const VERSION = '3.1.0-dev';

// ---------------- Telas ----------------
// feature = parte que a professora pode liberar ou bloquear para cada aluno (js/core/controles.js)
const T = p => () => import(`./app/telas/${p}.js`);
const L = p => () => import(`./views/${p}.js`);
export const VIEWS = {
  inicio: { load: T('inicio'), title: 'Início' },
  estudar: { load: T('estudar'), title: 'Matérias' },
  aulas: { legacy: L('aulas'), title: 'Aulas', feature: 'aulas', needs: 'login' },
  praticar: { load: T('praticar'), title: 'Treinos' },
  questoes: { load: T('questoes'), title: 'Questões', feature: 'questoes' },
  desafio: { load: T('questoes'), title: 'Desafio do dia', feature: 'questoes', props: { modo: 'desafio' } },
  erros: { load: T('erros'), title: 'Caderno de erros', feature: 'questoes' },
  flashcards: { load: T('flashcards'), title: 'Flashcards', feature: 'flashcards' },
  foco: { load: T('foco'), title: 'Sala de foco', feature: 'foco', full: true },
  progresso: { load: T('progresso'), title: 'Progresso', feature: 'desempenho' },
  cronograma: { load: T('cronograma'), title: 'Cronograma e metas', feature: 'plano' },
  anotacoes: { load: T('anotacoes'), title: 'Anotações', feature: 'anotacoes' },
  redacao: { load: T('redacao'), title: 'Redação', feature: 'redacao' },
  perfil: { load: T('perfil'), title: 'Perfil' },
  planos: { load: T('planos'), title: 'Planos e assinatura' },
  // Telas da conta, da professora e da administração (dentro do visual novo)
  entrar: { legacy: L('entrar'), title: 'Entrar', bare: true },
  conta: { legacy: L('conta'), title: 'Minha conta' },
  materiais: { legacy: L('materiais'), title: 'Materiais', feature: 'materiais', needs: 'login' },
  duvidas: { legacy: L('duvidas'), title: 'Fale conosco', needs: 'login' },
  turmas: { legacy: L('turmas'), title: 'Minhas turmas', feature: 'turmas', needs: 'login' },
  professor: { legacy: L('professor'), title: 'Área do professor', needs: 'teacher.area' },
  ferramentas: { load: T('ferramentas'), title: 'Ferramentas do professor' },
  objetivo: { load: T('objetivo'), title: 'Meu objetivo' },
  trilhas: { load: T('trilhas'), title: 'Trilhas e resumos' },
  provas: { load: T('provas'), title: 'Provas e bancas', feature: 'questoes' },
  vestibular: { load: T('vestibular'), title: 'Meu Vestibular', feature: 'questoes' },
  roleta: { load: T('roleta'), title: 'Roleta de matérias', feature: 'questoes' },
  condutores: { load: T('condutores'), title: 'Formação de Condutores', feature: 'condutores' },
  resumo: { load: T('trilhas'), title: 'Resumo', props: { modo: 'resumo' } },
  admin: { legacy: L('admin'), title: 'Painel da professora', needs: 'admin.access' }
};
// Endereços da versão anterior continuam funcionando
const ALIAS = { 'meu-vestibular': 'vestibular', assinatura: 'planos', assinar: 'planos', plano: 'cronograma', cnh: 'condutores', detran: 'condutores', habilitacao: 'condutores', desempenho: 'progresso', resultados: 'progresso', aparencia: 'perfil', inicio: 'inicio' };

export function parseHash() {
  const raw = location.hash.slice(1);
  if (/access_token=|error_description=|type=recovery/.test(raw)) return { view: 'inicio', params: [] };
  const [v, ...params] = raw.split('/').map(s => { try { return decodeURIComponent(s); } catch { return s; } });
  const view = ALIAS[v] || v;
  return { view: VIEWS[view] ? view : 'inicio', params };
}

// Navegação principal (barra de baixo no celular)
export const NAV = [['inicio', 'home', 'Início'], ['estudar', 'bookOpen', 'Estudar'], ['praticar', 'target', 'Praticar'], ['progresso', 'chart', 'Progresso']];
// Menu lateral, agrupado como nas plataformas de estudo
const MENU = [
  [null, [['inicio', 'home', 'Início'], ['roleta', 'roleta', 'Roleta de matérias'], ['vestibular', 'graduation', 'Meu Vestibular']]],
  ['Estudar', [['estudar', 'bookOpen', 'Matérias'], ['trilhas', 'route', 'Trilhas e resumos'], ['aulas', 'play', 'Aulas'], ['redacao', 'feather', 'Redação'], ['anotacoes', 'note', 'Anotações'], ['materiais', 'folder', 'Materiais']]],
  ['Praticar', [['praticar', 'target', 'Treinos'], ['questoes', 'list', 'Banco de questões'], ['provas', 'landmark', 'Provas e bancas'], ['erros', 'bandage', 'Caderno de erros'], ['flashcards', 'cards', 'Flashcards']]],
  ['Habilitação', [['condutores', 'car', 'Formação de Condutores']]],
  ['Organizar', [['cronograma', 'calendar', 'Cronograma'], ['progresso', 'chart', 'Progresso'], ['objetivo', 'trophy', 'Meu objetivo'], ['foco', 'timer', 'Sala de foco']]]
];
// Telas que acendem um item do menu
const PARENT = { desafio: 'praticar', resumo: 'trilhas', conta: 'perfil' };

// ---------------- Telas antigas dentro do visual novo ----------------
function Legacy({ load, params }) {
  const ref = useRef(null);
  const [err, setErr] = useState(null);
  useEffect(() => {
    let dead = false, cleanup = null;
    const el = ref.current; el.innerHTML = '';
    load().then(m => dead ? null : m.default.render(el, params, ctx)).then(c => { cleanup = c; if (dead && typeof c === 'function') c(); }).catch(e => { console.error(e); setErr(e); });
    return () => { dead = true; if (typeof cleanup === 'function') { try { cleanup(); } catch {} } };
  }, []);
  if (err) return html`<${ErrorBox} error=${err} />`;
  return html`<div class="legacy fade-in" ref=${ref}></div>`;
}

function Screen({ def, params, view }) {
  const [Comp, setComp] = useState(null);
  const [err, setErr] = useState(null);
  useEffect(() => {
    let ok = true;
    def.load().then(m => { if (ok) setComp(() => m.default); }).catch(e => { console.error(e); if (ok) setErr(e); });
    return () => { ok = false; };
  }, [view]);
  if (err) return html`<${ErrorBox} error=${err} />`;
  if (!Comp) return html`<${Loading} />`;
  return html`<${Comp} params=${params} ...${def.props || {}} />`;
}

function Pending() {
  const [busy, setBusy] = useState(false);
  return html`<div class="card hero fade-in" style="max-width:760px;margin:20px auto">
    <div class="chip accent" style="margin-bottom:14px">Aguardando liberação</div>
    <h1>Sua conta está quase pronta</h1>
    <p>Recebemos o seu cadastro${controles.requestedRole() === 'teacher' ? ' como professor' : ''}. Agora a administração confere os dados e escolhe o que a sua conta pode usar. Assim que ela liberar, tudo aparece aqui sozinho.</p>
    <div class="row wrap mt"><button class="btn primary" disabled=${busy} onClick=${async () => { setBusy(true); await controles.load().catch(() => {}); setBusy(false); toast(controles.isPending() ? 'Ainda aguardando a liberação.' : 'Conta liberada!'); }}>Verificar de novo</button>
      <button class="btn ghost" onClick=${() => go('conta')}>Minha conta</button></div></div>`;
}

function Blocked({ reason }) {
  return html`<div class="card pad-lg fade-in" style="max-width:700px;margin:20px auto" role="alert"><h2>${reason === 'conta' ? 'Conta bloqueada' : 'Parte desativada'}</h2>
    <p class="muted mt">${reason === 'conta' ? html`Sua conta foi bloqueada pela administração${auth.state.profile?.blocked_reason ? html`: <b>${auth.state.profile.blocked_reason}</b>` : ''}. Se acha que é um engano, fale com a equipe da Educa Mais.` : 'Esta parte da plataforma não está liberada para a sua conta. Se precisar dela, fale com a professora.'}</p>
    <div class="row mt"><button class="btn" onClick=${() => go(reason === 'conta' ? 'conta' : 'inicio')}>${reason === 'conta' ? 'Minha conta' : 'Voltar ao início'}</button></div></div>`;
}

const SYNC = {
  local: ['💾', 'Modo local', 'Os dados ficam só neste aparelho.', 'warn'],
  guest: ['💾', 'Sem conta', 'Os dados ficam só neste aparelho.', 'warn'],
  idle: ['', 'Sincronizado', 'Tudo salvo na sua conta.', 'ok'],
  syncing: ['🔄', 'Sincronizando', 'Enviando e recebendo dados.', ''],
  offline: ['📴', 'Offline', 'Sem internet: tudo continua funcionando e é enviado quando a conexão voltar.', 'warn'],
  error: ['⚠️', 'Erro ao sincronizar', 'Tentaremos de novo automaticamente.', 'danger'],
  blocked: ['⛔', 'Conta bloqueada', '', 'danger']
};

function App() {
  const [route, setRoute] = useState(parseHash());
  const [modal, setModal] = useState(null);
  const [busca, setBusca] = useState(false);
  const [sst, setSst] = useState({ ...sync.status });
  const [aviso, setAviso] = useState('');
  const [, force] = useState(0);
  const [upd, setUpd] = useState(!!updateReady);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    const onHash = () => { setRoute(parseHash()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', onHash);
    const offs = [
      on('sync:status', s => setSst({ ...s })),
      on('auth:profile', () => force(x => x + 1)),
      on('controles:change', () => force(x => x + 1)),
      on('plano:change', () => force(x => x + 1)),
      on('shell:refresh', () => { force(x => x + 1); setRoute(parseHash()); }),
      on('app:update', () => setUpd(true)),
      on('content:change', () => loadAviso()),
      on('aparencia:change', () => force(x => x + 1)),
      on('visual:change', () => force(x => x + 1))
    ];
    const loadAviso = () => store.meta.get('app_settings', {}).then(s => setAviso(s?.aviso_geral || '')).catch(() => {});
    loadAviso();
    const key = e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setBusca(b => !b); } if (e.key === '/' && !e.target.closest?.('input, textarea, select, [contenteditable]')) { e.preventDefault(); setBusca(true); } };
    document.addEventListener('keydown', key);
    return () => { window.removeEventListener('hashchange', onHash); offs.forEach(f => f()); document.removeEventListener('keydown', key); };
  }, []);

  let { view, params } = route;
  if (configured && !auth.isLogged() && view !== 'entrar') view = 'entrar';
  if (auth.state.recovery && view !== 'entrar') { view = 'entrar'; params = ['nova-senha']; }
  if (view === 'professor' && configured && auth.isLogged() && !auth.can('teacher.area')) { view = 'conta'; params = []; history.replaceState(null, '', '#conta'); toast('A área do professor é liberada depois que a administração aprova o seu pedido (em Minha conta).'); }
  if (view === 'admin' && configured && auth.isLogged() && !auth.can('admin.access')) { view = 'inicio'; params = []; history.replaceState(null, '', '#inicio'); toast('Área restrita à administração.'); }
  // Primeiro acesso: pergunta o objetivo (uma vez; "responder depois" adia por 3 dias)
  const redirObjetivo = view === 'inicio' && precisaObjetivo(sst.state);
  if (redirObjetivo) { view = 'objetivo'; params = []; }
  useEffect(() => { if (redirObjetivo) { history.replaceState(null, '', '#objetivo'); setRoute({ view: 'objetivo', params: [] }); } }, [redirObjetivo]);
  const def = VIEWS[view];
  let gate = null;
  if (auth.isBlocked() && view !== 'conta') gate = html`<${Blocked} reason="conta" />`;
  else if (def.needs === 'login' && !auth.isLogged() && configured) gate = null;
  else if (def.needs && def.needs !== 'login' && !auth.can(def.needs)) gate = html`<${Blocked} />`;
  else if (def.feature && controles.isBlocked(def.feature)) gate = controles.isPending() ? html`<${Pending} />` : html`<${Blocked} />`;
  document.documentElement.dataset.view = view;
  useEffect(() => { document.title = `${def.title} · Educa Mais`; if (!['entrar', 'conta', 'perfil', 'admin'].includes(view)) saveLastView(view); }, [view]);
  useEffect(() => { emit('view:change', { view, params: gate ? ['bloqueada'] : params }); }, [view, params.join('/')]);

  const app = {
    route: { view, params }, setModal, openBusca: () => setBusca(true),
    user: auth.state.user, profile: auth.state.profile, logged: auth.isLogged(), configured,
    can: p => auth.can(p), pending: controles.isPending(), blocked: f => controles.isBlocked(f)
  };
  const key = view + '/' + params.join('/');
  const content = gate || (def.legacy ? html`<${Legacy} key=${key} load=${def.legacy} params=${params} />` : html`<${Screen} key=${key} def=${def} params=${params} view=${key} />`);

  if (def.bare) {
    return html`<${AppCtx.Provider} value=${app}><div class="auth-wrap">
      <section class="auth-art"><${Brand} />
        <div class="auth-pitch"><span class="eyebrow">ENEM · vestibulares · fundamental e médio</span><h1>Estude com <span class="hl">tudo num só lugar</span>.</h1>
          <p class="lead hide-sm">Questões oficiais do ENEM, simulados com nota estilo TRI, trilhas com resumos e mapas mentais, flashcards e o seu progresso salvo em qualquer aparelho. Funciona até sem internet.</p>
          <ul class="auth-list hide-sm">${[['list', 'Mais de 23 mil questões com gabarito'], ['route', 'Trilhas do ensino médio com o que mais cai'], ['chart', 'Progresso, metas e cronograma automático']].map(([ic, t]) => html`<li><${Icon} name=${ic} size=${16} />${t}</li>`)}</ul></div>
        <span class="tiny faint">© Educa Mais · <a href="./">conheça a plataforma e os preços</a></span></section>
      <section class="auth-side">${content}</section></div>${modal}</${AppCtx.Provider}>`;
  }
  const [sIc, sLabel, sTitle, sCls] = SYNC[sst.state] || SYNC.idle;
  const nome = auth.state.profile?.display_name || auth.state.user?.email || '';
  const escura = telaEscura();
  const toggleLuz = () => alternarLuz().then(e => toast(e ? 'Visual escuro' : 'Visual claro'));
  const atual = PARENT[view] || view;
  const active = k => atual === k;
  const activeBottom = k => k === atual || (k === 'estudar' && ['trilhas', 'aulas', 'anotacoes', 'materiais', 'redacao'].includes(atual)) || (k === 'praticar' && ['questoes', 'provas', 'erros', 'flashcards', 'roleta'].includes(atual)) || (k === 'progresso' && ['cronograma', 'objetivo'].includes(atual));
  const extra = [auth.can('teacher.area') && ['professor', 'teacher', 'Área do professor'], auth.can('teacher.area') && ['ferramentas', 'tools', 'Ferramentas'], auth.can('admin.access') && ['admin', 'shield', 'Painel']].filter(Boolean);
  const grupos = extra.length ? [...MENU, ['Gestão', extra]] : MENU;
  const link = ([k, ic, l]) => html`<a href=${'#' + k} data-v=${k} class=${active(k) ? 'active' : ''} aria-current=${active(k) ? 'page' : null} onClick=${() => setMenu(false)}><${Icon} name=${ic} />${l}</a>`;
  const syncChip = (configured || sst.state !== 'local') && html`<button class=${'sync ' + sCls} title=${sTitle} disabled=${!auth.isLogged()} onClick=${() => sync.syncNow({ content: true }).then(() => toast('Sincronizado'))}><span class=${'dot ' + (sCls === 'ok' ? '' : sCls === 'danger' ? 'bad' : 'warn')}></span><span id="syncLabel">${sLabel}${sst.pending ? ` · ${sst.pending} pendente${sst.pending > 1 ? 's' : ''}` : ''}</span></button>`;
  const full = def.full && !gate;
  return html`<${AppCtx.Provider} value=${app}>
    <div class=${'app' + (menu ? ' menu-open' : '')}>
      <aside class="sidebar" aria-label="Menu">
        <div class="side-top"><${Brand} /><button class="btn ghost icon only-sm" onClick=${() => setMenu(false)} aria-label="Fechar menu"><${Icon} name="x" /></button></div>
        <nav class="side-nav" id="nav" aria-label="Seções">${grupos.map(([g, items]) => html`<div class="side-group">${g && html`<div class="side-label">${g}</div>`}${items.map(link)}</div>`)}</nav>
        <div class="side-foot">
          ${configured && auth.isLogged() && !auth.can('admin.access') && html`<a href="#planos" data-v="planos" class=${'side-link plano-link' + (active('planos') ? ' active' : '')} onClick=${() => setMenu(false)}><${Icon} name="star" />${plano.pago() ? `Plano ${plano.plano().name}` : 'Assinar um plano'}</a>`}
          <a href="#duvidas" data-v="duvidas" class=${'side-link' + (active('duvidas') ? ' active' : '')} onClick=${() => setMenu(false)}><${Icon} name="message" />Fale conosco</a>
          <button class="side-user" id="who" onClick=${() => { setMenu(false); go('perfil'); }} aria-label="Perfil"><span class="avatar">${(nome[0] || '★').toUpperCase()}</span><span class="grow ellipsis"><b>${nome.split(/[ @]/)[0] || 'Meu perfil'}</b><span class="tiny faint">Perfil e aparência</span></span><${Icon} name="settings" size=${16} /></button>
        </div>
      </aside>
      <div class="scrim" onClick=${() => setMenu(false)}></div>
      <div class="workspace">
        <header class="topbar">
          <button class="btn ghost icon only-sm" onClick=${() => setMenu(true)} aria-label="Abrir menu"><${Icon} name="menu" /></button>
          <span class="only-sm"><${Brand} /></span>
          <div class="crumb hide-sm">${def.title}</div>
          <span class="spacer"></span>
          <button class="searchbtn" onClick=${() => setBusca(true)} aria-label="Buscar (Ctrl+K)"><${Icon} name="search" size=${16} /><span class="txt">Buscar questões, matérias, telas…</span><span class="kbd">Ctrl K</span></button>
          ${syncChip}
          <button class="btn ghost icon" onClick=${toggleLuz} title=${escura ? 'Usar visual claro' : 'Usar visual escuro'} aria-label="Trocar entre visual claro e escuro"><${Icon} name=${escura ? 'sun' : 'moon'} /></button>
          <button class="btn primary sm hide-sm" onClick=${() => go('foco')}><${Icon} name="timer" size=${16} />Estudar agora</button>
        </header>
        ${aviso && html`<div class="banner-top" role="status"><${Icon} name="sparkles" size=${16} /> ${aviso}</div>`}
        ${upd && html`<div class="banner-top">Uma nova versão da Educa Mais está pronta. <button class="btn sm primary" onClick=${() => updateReady?.postMessage('SKIP_WAITING')}>Atualizar agora</button></div>`}
        <main class=${'main' + (full ? ' full' : '')} id="view" tabindex="-1">${content}</main>
      </div>
      ${!full && html`<nav class="bottom-nav" aria-label="Seções">${NAV.slice(0, 2).map(([k, ic, l]) => html`<button class=${activeBottom(k) ? 'active' : ''} onClick=${() => go(k)}><${Icon} name=${ic} size=${20} />${l}</button>`)}
        <button class="fab" onClick=${() => go('foco')}><span class="i"><${Icon} name="timer" size=${20} /></span>Foco</button>
        ${NAV.slice(2).map(([k, ic, l]) => html`<button class=${activeBottom(k) ? 'active' : ''} onClick=${() => go(k)}><${Icon} name=${ic} size=${20} />${l}</button>`)}</nav>`}
      ${busca && html`<${Busca} onClose=${() => setBusca(false)} />`}
      ${modal}
    </div>
  </${AppCtx.Provider}>`;
}

function precisaObjetivo(syncState) {
  if (!aparencia.foiCarregado() || aparencia.settings().study_goal) return false;
  if (configured && (!auth.isLogged() || controles.isPending() || auth.isBlocked() || syncState === 'syncing')) return false;
  if (auth.can('admin.access') || (auth.can('teacher.area') && controles.requestedRole() === 'teacher')) return false;
  try { const t = +localStorage.getItem('em:objetivo-depois'); if (t && Date.now() - t < 3 * 864e5) return false; } catch {}
  return true;
}

const saveLastView = debounce(v => { if (aparencia.settings().last_view !== v) aparencia.save({ last_view: v }).catch(() => {}); }, 4000);
export const guestChosen = () => { try { return localStorage.getItem('em:guest') === '1'; } catch { return false; } };
export const chooseGuest = v => { try { v ? localStorage.setItem('em:guest', '1') : localStorage.removeItem('em:guest'); } catch {} };

// Contexto usado pelas telas da conta e da administração
export const ctx = {
  refreshShell: () => emit('shell:refresh'),
  go: h => { if (location.hash === '#' + h) emit('shell:refresh'); else location.hash = '#' + h; },
  rerender: () => emit('shell:refresh'),
  chooseGuest: v => chooseGuest(v),
  enterAccount: () => enterAccount(),
  leaveAccount: () => leaveAccount()
};

// ---------------- Troca de conta ----------------
async function enterAccount() {
  const uid = auth.state.user.id;
  const guestRows = store.currentScope() === 'local' ? await store.countUserRows('local') : 0;
  await store.useScope(uid);
  await ensureSeed();
  if (guestRows > 0 && (await store.meta.get('local_rows_asked')) !== guestRows) {
    const ok = await confirmDialog(`Encontramos ${guestRows} registros de estudo feitos neste aparelho sem conta (inclusive da versão anterior do app). Quer levar esses dados para a sua conta?`, { ok: 'Sim, levar para a conta' });
    if (ok) {
      const n = await store.importFrom('local'); toast(`${n} registros adicionados à sua conta`);
      await store.deleteScope('local');
      await store.useScope(uid);
      await sync.refreshCounts();
    } else await store.meta.set('local_rows_asked', guestRows);
  }
  await aparencia.load(); aplicarVisual();
  await controles.load().catch(() => {});
  await plano.load().catch(() => {});
  chooseGuest(false);
  emit('shell:refresh');
  await sync.syncNow({ content: true });
  await aparencia.load(); aplicarVisual();
  if (parseHash().view === 'entrar' || !location.hash) location.hash = '#inicio'; else emit('shell:refresh');
}

async function leaveAccount() {
  const uid = store.currentScope();
  const pending = uid && uid !== 'local' ? await store.pendingCount().catch(() => 0) : 0;
  await store.useScope('local');
  if (uid && uid !== 'local' && !pending) await store.deleteScope(uid);
  await store.useScope('local');
  await ensureSeed();
  await aparencia.load(); aplicarVisual();
  await controles.load();
  await plano.load().catch(() => {});
  location.hash = '#entrar';
  emit('shell:refresh');
}

// ---------------- Atualização controlada do app ----------------
let updateReady = null;
async function registerSW() {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  try {
    const hadController = !!navigator.serviceWorker.controller;
    const reg = await navigator.serviceWorker.register('sw.js');
    const ready = w => { updateReady = w; emit('app:update'); };
    const watch = w => w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ready(w); });
    if (reg.waiting && navigator.serviceWorker.controller) ready(reg.waiting);
    reg.addEventListener('updatefound', () => watch(reg.installing));
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloaded) { reloaded = true; location.reload(); } });
    setInterval(() => reg.update().catch(() => {}), 60 * 60e3);
  } catch (e) { console.warn('service worker', e); }
}

// ---------------- Início ----------------
async function boot() {
  await window.EDUCA_PORTA;   // js/porta.js: enquanto o visitante lê a apresentação, o app espera
  try { await auth.init(); } catch (e) { console.warn(e); }
  await store.useScope('local');
  await migrateV02().catch(e => console.warn('migração v0.2', e));
  await ensureSeed();
  await aparencia.load();
  aparencia.startWatchers();
  await iniciarVisual();
  protecao.start();
  atividade.iniciar();
  uso.iniciar();
  on('auth:change', async ({ event }) => {
    if (event === 'SIGNED_IN' && auth.state.user && store.currentScope() !== auth.state.user.id) await enterAccount();
    if (event === 'SIGNED_OUT') await leaveAccount();
  });
  on('conta:trazida', () => sync.syncNow({ content: true }));   // TEMPORÁRIO: os dados antigos acabaram de chegar ao servidor
  on('auth:recovery', () => { location.hash = '#entrar/nova-senha'; });
  sync.start();
  if (auth.isLogged()) await enterAccount();
  else sync.refreshCounts();
  const root = document.getElementById('app');
  root.innerHTML = '';
  render(html`<${App} />`, root);
  registerSW();
  emit('app:ready');
  document.documentElement.dataset.ready = '1';
  const aquecer = () => setTimeout(() => (window.requestIdleCallback || setTimeout)(() => catalog().catch(() => {})), 1500);
  aquecer(); on('content:change', aquecer);
}

boot();
