// Comunidade: salas de estudo, amigos, conversas, videochamada e tela compartilhada.
// Endereços: #comunidade (salas), #comunidade/amigos, #comunidade/sala/<id>, #comunidade/denuncias (administração).
import { html, useState, useEffect, useRef, useApp, go, PageHead, Empty, Tabs, Field, Select, Modal, Loading, toast, confirmar, Icon } from '../ui.js';
import * as cm from '../../core/comunidade.js';
import * as auth from '../../core/auth.js';
import { friendlyError, fmtDateTime, debounce } from '../../core/util.js';
import { on } from '../../core/bus.js';

const TIPOS = [['public', 'Pública: qualquer pessoa encontra e entra'], ['friends', 'Só amigos: seus amigos encontram e entram'], ['private', 'Fechada: só entra quem tem o código']];
const TIPO_CURTO = { public: 'Pública', friends: 'Amigos', private: 'Fechada', direct: 'Conversa' };
const MATERIAS = ['ENEM', 'Matemática', 'Português', 'Redação', 'Física', 'Química', 'Biologia', 'História', 'Geografia', 'Filosofia', 'Sociologia', 'Inglês', 'Espanhol', 'Vestibular', 'Concursos', 'CNH', 'Fundamental'];
const erro = e => toast(friendlyError(e), 3500);
const inicial = n => (String(n || '?').trim()[0] || '?').toUpperCase();
const Avatar = ({ nome, online, sm }) => html`<span class="avatar" style=${(sm ? 'width:28px;height:28px;font-size:12px;' : '') + 'position:relative;overflow:visible'}>${inicial(nome)}${online && html`<i class="dot cm-online" title="Online agora"></i>`}</span>`;
const hora = ts => { const d = new Date(ts); return d.toDateString() === new Date().toDateString() ? d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : fmtDateTime(ts); };

export default function Comunidade({ params = [] }) {
  const app = useApp();
  if (!app.configured || !app.logged) return html`<div class="card"><${Empty} icon="users" title="Entre na sua conta">A Comunidade junta você com amigos e salas de estudo. Ela precisa de uma conta e de internet.</${Empty}></div>`;
  if (params[0] === 'sala' && params[1]) return html`<${Sala} key=${params[1]} id=${params[1]} />`;
  const aba = ['amigos', 'denuncias'].includes(params[0]) ? params[0] : 'salas';
  const abas = [['salas', 'Salas de estudo'], ['amigos', 'Amigos'], ...(app.can('admin.access') ? [['denuncias', 'Denúncias']] : [])];
  return html`<div class="col fade-in" style="gap:18px">
    <${PageHead} eyebrow="Estudar junto" title="Comunidade">Encontre amigos, crie salas de estudo e resolvam questões juntos.</${PageHead}>
    ${!navigator.onLine && html`<div class="banner-top" role="status"><${Icon} name="cloudOff" size=${16} /> Sem internet: a Comunidade volta quando a conexão voltar.</div>`}
    <${Tabs} value=${aba} onChange=${k => go('comunidade', k === 'salas' ? '' : k)} items=${abas} />
    ${aba === 'salas' ? html`<${Salas} />` : aba === 'amigos' ? html`<${Amigos} />` : html`<${Denuncias} />`}
  </div>`;
}

// ======================= Salas =======================
function Salas() {
  const app = useApp();
  const [minhas, setMinhas] = useState(null);
  const [lista, setLista] = useState(null);
  const [q, setQ] = useState('');
  const [err, setErr] = useState(null);
  const carregar = () => cm.minhasSalas().then(setMinhas).catch(e => { setErr(e); setMinhas([]); });
  const buscar = useRef(debounce(v => cm.buscarSalas(v).then(setLista).catch(() => setLista([])), 300)).current;
  useEffect(() => { carregar(); buscar(''); const off = on('comunidade:change', carregar); const t = setInterval(() => { if (document.visibilityState === 'visible') carregar(); }, 45e3); return () => { off(); clearInterval(t); }; }, []);
  if (err && /liberada|bloqueada/i.test(err.message || '')) return html`<div class="card"><${Empty} icon="lock" title="Comunidade indisponível">${friendlyError(err)}</${Empty}></div>`;

  const entrar = async s => { try { if (!s.is_member) await cm.entrarSala(s.id); go('comunidade', 'sala', s.id); } catch (e) { erro(e); } };
  const codigo = () => app.setModal(html`<${ModalCodigo} onClose=${() => app.setModal(null)} />`);
  const criar = () => app.setModal(html`<${ModalSala} onClose=${() => app.setModal(null)} />`);
  const salas = (minhas || []).filter(s => s.kind !== 'direct'), conversas = (minhas || []).filter(s => s.kind === 'direct');
  return html`<div class="col" style="gap:18px">
    <div class="row wrap"><button class="btn primary" onClick=${criar}><${Icon} name="plus" size=${16} />Criar sala</button><button class="btn" onClick=${codigo}><${Icon} name="lock" size=${16} />Entrar com código</button></div>
    <div class="grid g2" style="align-items:start">
      <section class="card pad col" style="gap:10px"><h2>Minhas salas</h2>
        ${minhas == null ? html`<${Loading} />` : !salas.length ? html`<p class="small muted">Você ainda não está em nenhuma sala. Crie uma ou entre numa das salas abertas.</p>`
          : salas.map(s => html`<${ItemSala} s=${s} onClick=${() => go('comunidade', 'sala', s.id)} />`)}
      </section>
      <section class="card pad col" style="gap:10px"><h2>Conversas</h2>
        ${minhas == null ? html`<${Loading} />` : !conversas.length ? html`<p class="small muted">Converse com um amigo pela aba Amigos.</p>`
          : conversas.map(s => html`<${ItemSala} s=${s} onClick=${() => go('comunidade', 'sala', s.id)} />`)}
      </section>
    </div>
    <section class="card pad col" style="gap:12px">
      <div class="row wrap between"><h2>Salas abertas</h2><input class="input" type="search" style="max-width:320px" placeholder="Buscar por nome ou matéria" value=${q} onInput=${e => { setQ(e.target.value); buscar(e.target.value); }} aria-label="Buscar salas" /></div>
      ${lista == null ? html`<${Loading} />` : !lista.length ? html`<${Empty} icon="users" title=${q ? 'Nenhuma sala encontrada' : 'Nenhuma sala aberta ainda'} action=${html`<button class="btn primary sm" onClick=${criar}>Criar a primeira</button>`}>Crie uma sala e convide seus amigos.</${Empty}>`
        : html`<div class="grid g3">${lista.map(s => html`<div class="card pad col cm-sala" style="gap:8px">
            <div class="row between"><span class="chip">${TIPO_CURTO[s.kind]}</span>${s.online > 0 && html`<span class="chip ok"><i class="dot"></i>${s.online} online</span>`}</div>
            <div class="bold">${s.name}</div>
            ${s.topic && html`<div class="tiny accent-txt">${s.topic}</div>`}
            ${s.description && html`<div class="small muted cm-clamp">${s.description}</div>`}
            <div class="row between mt"><span class="tiny faint">${s.members}/${s.max_members} pessoas · por ${s.owner_name || '—'}</span>
              <button class="btn sm ${s.is_member ? '' : 'primary'}" disabled=${!s.is_member && s.members >= s.max_members} onClick=${() => entrar(s)}>${s.is_member ? 'Abrir' : s.members >= s.max_members ? 'Cheia' : 'Entrar'}</button></div></div>`)}</div>`}
    </section>
  </div>`;
}

function ItemSala({ s, onClick }) {
  return html`<button class="cm-item" onClick=${onClick}>
    ${s.kind === 'direct' ? html`<${Avatar} nome=${s.name} online=${s.online > 0} />` : html`<span class="avatar"><${Icon} name="users" size=${16} /></span>`}
    <span class="grow col" style="gap:2px;min-width:0;text-align:left"><span class="row" style="gap:6px"><b class="ellipsis">${s.name}</b>${s.kind !== 'direct' && html`<span class="tiny faint">${TIPO_CURTO[s.kind]} · ${s.members}</span>`}</span>
      <span class="tiny muted ellipsis">${s.last_body || (s.topic ? s.topic : 'Nenhuma mensagem ainda')}</span></span>
    ${s.unread > 0 ? html`<span class="cm-badge">${s.unread > 99 ? '99+' : s.unread}</span>` : s.online > 0 && s.kind !== 'direct' ? html`<span class="tiny ok-txt">${s.online} online</span>` : ''}
  </button>`;
}

function ModalSala({ onClose, sala }) {
  const [f, setF] = useState({ nome: sala?.name || '', tipo: sala?.kind || 'public', materia: sala?.topic || '', descricao: sala?.description || '', limite: sala?.max_members || 10 });
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const salvar = async () => {
    if (f.nome.trim().length < 2) return toast('Dê um nome para a sala.');
    setBusy(true);
    try {
      if (sala) { await cm.editarSala(sala.id, f); toast('Sala atualizada'); onClose(true); }
      else { const id = await cm.criarSala(f); onClose(); go('comunidade', 'sala', id); toast('Sala criada. Convide seus amigos!'); }
    } catch (e) { erro(e); setBusy(false); }
  };
  return html`<${Modal} title=${sala ? 'Editar sala' : 'Criar sala de estudo'} icon="users" onClose=${() => onClose()} foot=${html`<button class="btn ghost" onClick=${() => onClose()}>Cancelar</button><button class="btn primary" disabled=${busy} onClick=${salvar}>${sala ? 'Salvar' : 'Criar sala'}</button>`}>
    <div class="col" style="gap:12px">
      <${Field} label="Nome da sala"><input class="input" maxlength="60" value=${f.nome} onInput=${e => set('nome', e.target.value)} placeholder="Ex.: Revisão de Matemática para o ENEM" /></${Field}>
      <${Field} label="Matéria ou prova"><input class="input" list="cm-materias" maxlength="60" value=${f.materia} onInput=${e => set('materia', e.target.value)} placeholder="Ex.: Matemática" /><datalist id="cm-materias">${MATERIAS.map(m => html`<option value=${m} />`)}</datalist></${Field}>
      <${Field} label="Descrição (opcional)"><textarea class="input" maxlength="400" rows="3" value=${f.descricao} onInput=${e => set('descricao', e.target.value)} placeholder="O que vocês vão estudar, horários, combinados…"></textarea></${Field}>
      <${Field} label="Quem pode entrar"><${Select} value=${f.tipo} onChange=${v => set('tipo', v)} all=${null} options=${TIPOS} /></${Field}>
      <${Field} label="Máximo de pessoas"><${Select} value=${String(f.limite)} onChange=${v => set('limite', +v)} all=${null} options=${[2, 4, 6, 10, 20, 30, 50].map(n => [n, n + ' pessoas'])} /></${Field}>
    </div></${Modal}>`;
}

function ModalCodigo({ onClose }) {
  const [c, setC] = useState('');
  const ok = async () => { try { const id = await cm.entrarComCodigo(c.trim()); onClose(); go('comunidade', 'sala', id); } catch (e) { erro(e); } };
  return html`<${Modal} title="Entrar com código" icon="lock" onClose=${onClose} foot=${html`<button class="btn ghost" onClick=${onClose}>Cancelar</button><button class="btn primary" disabled=${c.trim().length < 6} onClick=${ok}>Entrar</button>`}>
    <${Field} label="Código da sala" hint="Peça o código de 8 letras e números para quem criou a sala."><input class="input" style="text-transform:uppercase;letter-spacing:.15em;font-weight:700" maxlength="8" value=${c} onInput=${e => setC(e.target.value)} onKeyDown=${e => e.key === 'Enter' && ok()} autofocus /></${Field}></${Modal}>`;
}

// ======================= Amigos =======================
function Amigos() {
  const app = useApp();
  const [me, setMe] = useState(null);
  const [d, setD] = useState(null);
  const [q, setQ] = useState('');
  const [res, setRes] = useState(null);
  const [err, setErr] = useState(null);
  const carregar = () => Promise.all([cm.eu(), cm.amigos()]).then(([a, b]) => { setMe(a); setD(b); }).catch(e => { setErr(e); setD({ friends: [], received: [], sent: [], blocked: [] }); });
  const buscar = useRef(debounce(v => v.trim().replace(/^@/, '').length < 2 ? setRes(null) : cm.buscarPessoas(v).then(setRes).catch(erro), 350)).current;
  useEffect(() => { carregar(); const off = on('comunidade:change', () => { carregar(); if (q) buscar(q); }); const t = setInterval(() => { if (document.visibilityState === 'visible') carregar(); }, 60e3); return () => { off(); clearInterval(t); }; }, []);
  if (err && /liberada|bloqueada/i.test(err.message || '')) return html`<div class="card"><${Empty} icon="lock" title="Comunidade indisponível">${friendlyError(err)}</${Empty}></div>`;
  if (!d) return html`<${Loading} />`;

  const acao = async (fn, msg) => { try { await fn(); if (msg) toast(msg); if (q) buscar(q); } catch (e) { erro(e); } };
  const conversar = async id => { try { const sala = await cm.conversaDireta(id); go('comunidade', 'sala', sala); } catch (e) { erro(e); } };
  const menu = p => app.setModal(html`<${ModalPessoa} p=${p} onClose=${() => app.setModal(null)} />`);
  const editar = () => app.setModal(html`<${ModalPerfil} me=${me} onClose=${ok => { app.setModal(null); if (ok) carregar(); }} />`);
  const botao = p => p.relation === 'friend' ? html`<button class="btn sm" onClick=${() => conversar(p.id)}><${Icon} name="message" size=${14} />Conversar</button>`
    : p.relation === 'sent' ? html`<button class="btn sm ghost" onClick=${() => acao(() => cm.removerAmigo(p.id), 'Pedido cancelado')}>Pedido enviado · cancelar</button>`
    : p.relation === 'received' ? html`<button class="btn sm primary" onClick=${() => acao(() => cm.responderPedido(p.id, true), 'Agora vocês são amigos!')}>Aceitar pedido</button>`
    : html`<button class="btn sm primary" onClick=${() => acao(() => cm.pedirAmizade(p.id).then(r => toast(r === 'friend' ? 'Agora vocês são amigos!' : 'Pedido de amizade enviado')))}><${Icon} name="plus" size=${14} />Adicionar</button>`;

  return html`<div class="col" style="gap:18px">
    <section class="card pad row wrap between" style="gap:12px">
      <div class="row" style="gap:12px"><${Avatar} nome=${app.profile?.display_name} online /><div><div class="bold">${app.profile?.display_name}</div><div class="small muted">Seu usuário: <b class="accent-txt">@${me?.handle}</b>${me && !me.searchable ? ' · escondido da busca' : ''}</div></div></div>
      <div class="row"><button class="btn sm" onClick=${() => { navigator.clipboard?.writeText('@' + me?.handle).then(() => toast('Usuário copiado. Mande para seus amigos!'), () => {}); }}>Copiar @usuário</button><button class="btn sm ghost" onClick=${editar}><${Icon} name="settings" size=${14} />Editar</button></div>
    </section>

    <section class="card pad col" style="gap:10px"><h2>Encontrar pessoas</h2>
      <input class="input" type="search" placeholder="Nome ou @usuário do seu amigo" value=${q} onInput=${e => { setQ(e.target.value); buscar(e.target.value); }} aria-label="Buscar pessoas" />
      ${res && (!res.length ? html`<p class="small muted">Ninguém encontrado. Confira o @usuário com seu amigo.</p>`
        : res.map(p => html`<div class="cm-row"><${Avatar} nome=${p.display_name} online=${p.online} /><span class="grow"><b>${p.display_name}</b><br /><span class="tiny muted">@${p.handle}</span></span>${botao(p)}</div>`))}
    </section>

    ${d.received.length > 0 && html`<section class="card pad col" style="gap:10px"><h2>Pedidos de amizade <span class="cm-badge">${d.received.length}</span></h2>
      ${d.received.map(p => html`<div class="cm-row"><${Avatar} nome=${p.display_name} /><span class="grow"><b>${p.display_name}</b><br /><span class="tiny muted">@${p.handle}</span></span>
        <button class="btn sm primary" onClick=${() => acao(() => cm.responderPedido(p.id, true), 'Agora vocês são amigos!')}>Aceitar</button><button class="btn sm ghost" onClick=${() => acao(() => cm.responderPedido(p.id, false), 'Pedido recusado')}>Recusar</button></div>`)}</section>`}

    <section class="card pad col" style="gap:10px"><h2>Meus amigos (${d.friends.length})</h2>
      ${!d.friends.length ? html`<p class="small muted">Busque seus amigos pelo nome ou pelo @usuário. Quando aceitarem, eles aparecem aqui.</p>`
        : d.friends.map(p => html`<div class="cm-row"><${Avatar} nome=${p.display_name} online=${p.online} /><span class="grow"><b>${p.display_name}</b><br /><span class="tiny muted">@${p.handle} · ${p.online ? html`<span class="ok-txt">online agora</span>` : p.last_active_at ? 'visto ' + fmtDateTime(p.last_active_at) : 'offline'}</span></span>
          <button class="btn sm" onClick=${() => conversar(p.id)}><${Icon} name="message" size=${14} />Conversar</button><button class="btn sm ghost icon" aria-label="Mais opções" onClick=${() => menu(p)}>⋯</button></div>`)}
    </section>

    ${d.sent.length > 0 && html`<section class="card pad col" style="gap:10px"><h2>Pedidos enviados</h2>
      ${d.sent.map(p => html`<div class="cm-row"><${Avatar} nome=${p.display_name} /><span class="grow"><b>${p.display_name}</b><br /><span class="tiny muted">@${p.handle} · aguardando</span></span><button class="btn sm ghost" onClick=${() => acao(() => cm.removerAmigo(p.id), 'Pedido cancelado')}>Cancelar</button></div>`)}</section>`}
    ${d.blocked.length > 0 && html`<section class="card pad col" style="gap:10px"><h2>Bloqueados</h2>
      ${d.blocked.map(p => html`<div class="cm-row"><${Avatar} nome=${p.display_name} /><span class="grow"><b>${p.display_name}</b><br /><span class="tiny muted">@${p.handle}</span></span><button class="btn sm ghost" onClick=${() => acao(() => cm.bloquear(p.id, false), 'Desbloqueado')}>Desbloquear</button></div>`)}</section>`}
  </div>`;
}

function ModalPerfil({ me, onClose }) {
  const [h, setH] = useState(me?.handle || '');
  const [s, setS] = useState(me?.searchable !== false);
  const [b, setB] = useState(me?.bio || '');
  const salvar = async () => { try { await cm.salvarPerfil(h.trim().replace(/^@/, '').toLowerCase(), s, b); toast('Perfil salvo'); onClose(true); } catch (e) { erro(e); } };
  return html`<${Modal} title="Meu perfil na Comunidade" icon="user" onClose=${() => onClose()} foot=${html`<button class="btn ghost" onClick=${() => onClose()}>Cancelar</button><button class="btn primary" onClick=${salvar}>Salvar</button>`}>
    <div class="col" style="gap:12px">
      <${Field} label="Nome de usuário" hint="De 3 a 20 letras minúsculas, números, ponto ou _. Seu e-mail nunca aparece."><input class="input" maxlength="21" value=${h} onInput=${e => setH(e.target.value)} /></${Field}>
      <${Field} label="Sobre você (opcional)"><input class="input" maxlength="160" value=${b} onInput=${e => setB(e.target.value)} placeholder="Ex.: ENEM 2027, quero Medicina" /></${Field}>
      <label class="check"><input type="checkbox" checked=${s} onChange=${() => setS(!s)} /> Aparecer na busca de pessoas</label>
      <p class="tiny faint">Desligado, só encontra você quem já é seu amigo.</p></div></${Modal}>`;
}

function ModalPessoa({ p, onClose }) {
  const app = useApp();
  const remover = async () => { onClose(); if (await confirmar(app.setModal, { title: 'Desfazer amizade', text: `Remover ${p.display_name} dos seus amigos?`, ok: 'Remover', danger: true })) cm.removerAmigo(p.id).then(() => toast('Amizade desfeita'), erro); };
  const bloquear = async () => { onClose(); if (await confirmar(app.setModal, { title: 'Bloquear', text: `Bloquear ${p.display_name}? A amizade é desfeita e essa pessoa não consegue mais te adicionar nem mandar mensagem direta.`, ok: 'Bloquear', danger: true })) cm.bloquear(p.id).then(() => toast('Pessoa bloqueada'), erro); };
  const denunciar = () => { onClose(); app.setModal(html`<${ModalDenuncia} pessoa=${p} onClose=${() => app.setModal(null)} />`); };
  return html`<${Modal} title=${p.display_name} icon="user" onClose=${onClose}>
    <div class="col" style="gap:8px">${p.handle && html`<p class="small muted">@${p.handle}</p>`}
      <button class="btn" onClick=${remover}>Desfazer amizade</button><button class="btn" onClick=${bloquear}>Bloquear</button><button class="btn danger" onClick=${denunciar}>Denunciar</button></div></${Modal}>`;
}

function ModalDenuncia({ pessoa, mensagem, onClose }) {
  const [m, setM] = useState('');
  const enviar = async () => { try { await cm.denunciar({ pessoa: pessoa?.id || null, mensagem: mensagem?.id || null, motivo: m }); toast('Denúncia enviada. A equipe vai analisar.'); onClose(); } catch (e) { erro(e); } };
  return html`<${Modal} title="Denunciar" icon="alert" onClose=${onClose} foot=${html`<button class="btn ghost" onClick=${onClose}>Cancelar</button><button class="btn danger" disabled=${m.trim().length < 3} onClick=${enviar}>Enviar denúncia</button>`}>
    <div class="col" style="gap:10px">${mensagem && html`<blockquote class="cm-quote">${mensagem.body}</blockquote>`}
      <${Field} label="O que aconteceu?" hint="Só a administração do Educa Mais vê a denúncia."><textarea class="input" rows="3" maxlength="500" value=${m} onInput=${e => setM(e.target.value)} placeholder="Ex.: mensagem ofensiva, assédio, spam…"></textarea></${Field}></div></${Modal}>`;
}

// ======================= Sala (chat + vídeo) =======================
function Sala({ id }) {
  const app = useApp();
  const me = auth.state.user?.id;
  const [sala, setSala] = useState(null);
  const [msgs, setMsgs] = useState(null);
  const [err, setErr] = useState(null);
  const [aqui, setAqui] = useState([]);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [mais, setMais] = useState(true);
  const [video, setVideo] = useState(false);
  const [painel, setPainel] = useState(false);
  const lista = useRef(null);
  const rt = useRef(null);
  const colado = useRef(true);
  const salaRef = useRef(null);

  const carregarSala = () => cm.detalheSala(id).then(s => { salaRef.current = s; setSala(s); });
  useEffect(() => {
    let vivo = true;
    Promise.all([cm.detalheSala(id), cm.mensagens(id)]).then(([s, m]) => {
      if (!vivo) return; salaRef.current = s; setSala(s); setMsgs(m); setMais(m.length >= 80);
      rt.current = cm.conectarSala(id, {
        desde: m.at(-1)?.id || 0,
        onMensagens: ns => { setMsgs(l => [...l, ...ns.filter(n => !l.some(x => x.id === n.id))]); if (ns.some(n => !salaRef.current.members.some(x => x.id === n.user_id))) carregarSala().catch(() => {}); },
        onApagadas: ids => setMsgs(l => l.some(x => !x.deleted && ids.includes(x.id)) ? l.map(x => ids.includes(x.id) ? { ...x, deleted: true, body: '[apagada]' } : x) : l),
        onPresenca: setAqui,
        onFim: e => { setVideo(false); setErr(e); }
      });
    }).catch(e => vivo && setErr(e));
    const t = setInterval(() => { if (document.visibilityState === 'visible') carregarSala().catch(() => {}); }, 120e3);
    return () => { vivo = false; clearInterval(t); rt.current?.sair(); rt.current = null; };
  }, [id]);
  useEffect(() => { const el = lista.current; if (el && colado.current) el.scrollTop = el.scrollHeight; }, [msgs?.length]);

  if (err) return html`<div class="card"><${Empty} icon="lock" title="Não foi possível abrir a sala" action=${html`<button class="btn" onClick=${() => go('comunidade')}>Voltar às salas</button>`}>${friendlyError(err)}</${Empty}></div>`;
  if (!sala || !msgs) return html`<${Loading} text="Abrindo a sala…" />`;

  const membros = Object.fromEntries((sala.members || []).map(m => [m.id, m]));
  const presentes = new Set(aqui.map(p => p.id));
  const emChamada = aqui.filter(p => p.chamada && p.id !== me);
  const direta = sala.kind === 'direct';
  const outro = direta ? sala.members.find(m => m.id !== me) : null;
  const titulo = direta ? (outro?.display_name || 'Conversa') : sala.name;

  const mandar = async () => {
    const t = texto.trim(); if (!t || enviando) return;
    setEnviando(true);
    try { const m = await cm.enviar(id, t); setTexto(''); colado.current = true; if (m) { setMsgs(l => l.some(x => x.id === m.id) ? l : [...l, m]); rt.current?.agora(); } }
    catch (e) { erro(e); }
    setEnviando(false);
  };
  const antigas = async () => { try { const m = await cm.mensagens(id, msgs[0]?.id); colado.current = false; setMsgs(l => [...m, ...l]); setMais(m.length >= 80); } catch (e) { erro(e); } };
  const sair = async () => { if (await confirmar(app.setModal, { title: direta ? 'Fechar conversa' : 'Sair da sala', text: direta ? 'A conversa some da sua lista. Se o seu amigo escrever de novo, ela volta.' : 'Você deixa de receber as mensagens desta sala. Pode entrar de novo depois, se ela for aberta.', ok: 'Sair' })) { try { await cm.sairSala(id); go('comunidade'); } catch (e) { erro(e); } } };
  const encerrar = async () => { if (await confirmar(app.setModal, { title: 'Encerrar sala', text: 'A sala fecha para todos e some da lista. As mensagens deixam de aparecer.', ok: 'Encerrar', danger: true })) { try { await cm.encerrarSala(id); go('comunidade'); toast('Sala encerrada'); } catch (e) { erro(e); } } };
  const opcoesMsg = m => {
    const minha = m.user_id === me;
    app.setModal(html`<${Modal} title="Mensagem" onClose=${() => app.setModal(null)}><div class="col" style="gap:8px"><blockquote class="cm-quote">${m.body}</blockquote>
      <button class="btn" onClick=${() => { navigator.clipboard?.writeText(m.body); toast('Copiada'); app.setModal(null); }}>Copiar</button>
      ${(minha || sala.is_owner || app.can('admin.access')) && html`<button class="btn" onClick=${() => { app.setModal(null); cm.apagarMensagem(m.id).then(() => setMsgs(l => l.map(x => x.id === m.id ? { ...x, deleted: true, body: '[apagada]' } : x)), erro); }}>Apagar mensagem</button>`}
      ${!minha && html`<button class="btn danger" onClick=${() => app.setModal(html`<${ModalDenuncia} mensagem=${m} onClose=${() => app.setModal(null)} />`)}>Denunciar</button>`}</div></${Modal}>`);
  };

  let ultimoAutor = null, ultimoT = 0;
  return html`<div class="cm-sala-wrap fade-in">
    <header class="card pad row wrap between cm-sala-head" style="gap:10px">
      <div class="row" style="gap:10px;min-width:0"><button class="btn ghost icon" onClick=${() => go('comunidade')} aria-label="Voltar"><span style="display:inline-block;transform:rotate(180deg)"><${Icon} name="arrowRight" /></span></button>
        ${direta ? html`<${Avatar} nome=${titulo} online=${presentes.has(outro?.id) || outro?.online} />` : html`<span class="avatar"><${Icon} name="users" size=${16} /></span>`}
        <div style="min-width:0"><h2 class="ellipsis" style="font-size:18px">${titulo}</h2>
          <div class="tiny muted">${direta ? (presentes.has(outro?.id) ? 'nesta conversa agora' : outro?.online ? 'online' : '@' + (outro?.handle || '')) : html`${TIPO_CURTO[sala.kind]}${sala.topic ? ' · ' + sala.topic : ''} · ${sala.members.length}/${sala.max_members} pessoas · <span class="ok-txt">${aqui.length} aqui agora</span>`}</div></div></div>
      <div class="row wrap">
        ${sala.video && html`<button class=${'btn sm ' + (video ? '' : 'primary')} onClick=${() => setVideo(!video)}><${Icon} name=${video ? 'x' : 'monitor'} size=${16} />${video ? 'Fechar chamada' : emChamada.length ? `Entrar na chamada (${emChamada.length})` : 'Videochamada'}</button>`}
        ${!direta && html`<button class="btn sm" onClick=${() => setPainel(!painel)}><${Icon} name="users" size=${16} />Pessoas</button>`}
        <button class="btn sm ghost" onClick=${sair}>${direta ? 'Fechar' : 'Sair'}</button>
        ${!direta && (sala.is_owner || app.can('admin.access')) && html`<button class="btn sm ghost" onClick=${() => app.setModal(html`<${ModalSala} sala=${sala} onClose=${ok => { app.setModal(null); if (ok) carregarSala(); }} />`)}><${Icon} name="settings" size=${16} /></button>`}
      </div>
    </header>
    ${emChamada.length > 0 && !video && html`<div class="banner-top" role="status"><${Icon} name="monitor" size=${16} /> ${emChamada.map(p => p.nome.split(' ')[0]).join(', ')} ${emChamada.length > 1 ? 'estão' : 'está'} na chamada. <button class="btn sm primary" onClick=${() => setVideo(true)}>Entrar</button></div>`}
    ${video && html`<${Chamada} sala=${id} onSair=${() => setVideo(false)} avisar=${v => rt.current?.avisarChamada(v)} />`}

    <div class=${'cm-sala-body' + (painel ? ' com-painel' : '')}>
      <section class="card cm-chat">
        <div class="cm-msgs" ref=${lista} onScroll=${e => { const el = e.currentTarget; colado.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }}>
          ${mais && msgs.length > 0 && html`<button class="btn sm ghost" style="align-self:center" onClick=${antigas}>Ver mensagens anteriores</button>`}
          ${!msgs.length && html`<${Empty} icon="message" title="Comece a conversa">${direta ? 'Mande um oi para o seu amigo.' : 'Diga oi, combine o que estudar ou cole uma questão para resolverem juntos.'}</${Empty}>`}
          ${msgs.map(m => {
            const minha = m.user_id === me, t = new Date(m.created_at).getTime();
            const agrupa = ultimoAutor === m.user_id && t - ultimoT < 5 * 60e3;
            ultimoAutor = m.user_id; ultimoT = t;
            const autor = membros[m.user_id];
            return html`<div class=${'cm-msg' + (minha ? ' minha' : '') + (agrupa ? ' agrupa' : '')} key=${m.id}>
              ${!minha && !agrupa && !direta && html`<div class="tiny cm-autor">${autor?.display_name || 'Ex-participante'}</div>`}
              <div class=${'cm-bolha' + (m.deleted ? ' apagada' : '')} onClick=${() => !m.deleted && opcoesMsg(m)} title="Toque para opções">${m.deleted ? 'Mensagem apagada' : m.body}<span class="cm-hora">${hora(m.created_at)}</span></div></div>`;
          })}
        </div>
        <form class="cm-envio" onSubmit=${e => { e.preventDefault(); mandar(); }}>
          <textarea class="input" rows="1" maxlength="2000" placeholder=${navigator.onLine ? 'Escreva uma mensagem' : 'Sem internet'} value=${texto} disabled=${!navigator.onLine}
            onInput=${e => setTexto(e.target.value)} onKeyDown=${e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); mandar(); } }} aria-label="Mensagem"></textarea>
          <button class="btn primary" type="submit" disabled=${!texto.trim() || enviando} aria-label="Enviar"><${Icon} name="arrowRight" /></button>
        </form>
      </section>
      ${painel && !direta && html`<${Pessoas} sala=${sala} presentes=${presentes} onMudou=${carregarSala} />`}
    </div>
  </div>`;
}

function Pessoas({ sala, presentes, onMudou }) {
  const app = useApp();
  const me = auth.state.user?.id;
  const add = id => cm.pedirAmizade(id).then(r => { toast(r === 'friend' ? 'Agora vocês são amigos!' : 'Pedido de amizade enviado'); onMudou(); }, erro);
  const remover = async m => { if (await confirmar(app.setModal, { title: 'Remover da sala', text: `Remover ${m.display_name} desta sala?`, ok: 'Remover', danger: true })) cm.removerDaSala(sala.id, m.id).then(() => { toast('Removido da sala'); onMudou(); }, erro); };
  return html`<aside class="card pad col cm-pessoas" style="gap:10px">
    ${sala.invite_code && html`<div class="col" style="gap:4px"><span class="tiny muted">Código de convite</span><div class="row between"><b class="cm-codigo">${sala.invite_code}</b><button class="btn sm" onClick=${() => navigator.clipboard?.writeText(sala.invite_code).then(() => toast('Código copiado'), () => {})}>Copiar</button></div>
      <span class="tiny faint">Quem tiver o código entra, mesmo numa sala fechada.</span></div>`}
    <h3>Participantes (${sala.members.length})</h3>
    ${sala.members.map(m => html`<div class="cm-row"><${Avatar} sm nome=${m.display_name} online=${presentes.has(m.id) || m.online} />
      <span class="grow" style="min-width:0"><span class="ellipsis bold small">${m.display_name}${m.id === me ? ' (você)' : ''}</span><br /><span class="tiny muted">${m.role === 'owner' ? 'criou a sala' : presentes.has(m.id) ? 'aqui agora' : '@' + (m.handle || '')}</span></span>
      ${m.id !== me && !m.friend && html`<button class="btn sm ghost icon" title="Adicionar amigo" aria-label="Adicionar amigo" onClick=${() => add(m.id)}><${Icon} name="plus" size=${14} /></button>`}
      ${m.id !== me && (sala.is_owner || app.can('admin.access')) && html`<button class="btn sm ghost icon" title="Remover da sala" aria-label="Remover da sala" onClick=${() => remover(m)}><${Icon} name="x" size=${14} /></button>`}</div>`)}
  </aside>`;
}

// ======================= Videochamada =======================
function Chamada({ sala, onSair, avisar }) {
  const [estado, setEstado] = useState('conectando');
  const [msg, setMsg] = useState('');
  const [, setV] = useState(0);
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(true);
  const [tela, setTela] = useState(false);
  const [foco, setFoco] = useState(null);
  const room = useRef(null);

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const LK = await cm.carregarLiveKit();
        const { url, token } = await cm.tokenVideo(sala);
        if (!vivo) return;
        const r = new LK.Room({ adaptiveStream: true, dynacast: true });
        room.current = r;
        const atualiza = () => vivo && setV(x => x + 1);
        const E = LK.RoomEvent;
        [E.ParticipantConnected, E.ParticipantDisconnected, E.TrackSubscribed, E.TrackUnsubscribed, E.TrackMuted, E.TrackUnmuted, E.LocalTrackPublished, E.LocalTrackUnpublished, E.ActiveSpeakersChanged].forEach(ev => r.on(ev, atualiza));
        r.on(E.Disconnected, () => { if (vivo) { avisar(false); onSair(); } });
        await r.connect(url, token);
        avisar(true);
        setEstado('ok');
        try { await r.localParticipant.setMicrophoneEnabled(true); } catch { setMic(false); toast('Microfone não liberado no navegador.'); }
        try { await r.localParticipant.setCameraEnabled(true); } catch { setCam(false); }
        atualiza();
      } catch (e) { if (vivo) { setEstado('erro'); setMsg(e?.message || 'Não foi possível entrar na chamada.'); } }
    })();
    return () => { vivo = false; avisar(false); room.current?.disconnect(); };
  }, [sala]);

  if (estado === 'erro') return html`<div class="card pad row wrap between" role="alert"><span><b>Videochamada indisponível.</b> <span class="muted small">${msg}</span></span><button class="btn sm" onClick=${onSair}>Fechar</button></div>`;
  if (estado === 'conectando') return html`<div class="card pad"><${Loading} text="Entrando na chamada…" /></div>`;

  const r = room.current;
  const pessoas = [r.localParticipant, ...r.remoteParticipants.values()];
  // Cada pessoa vira um quadro com a câmera; quem compartilha a tela ganha um quadro grande
  const quadros = [];
  for (const p of pessoas) {
    const pubs = [...p.trackPublications.values()];
    const camPub = pubs.find(t => t.source === 'camera' && t.track && !t.isMuted);
    const telaPub = pubs.find(t => t.source === 'screen_share' && t.track);
    const audioPub = pubs.find(t => t.source === 'microphone');
    if (telaPub) quadros.push({ k: p.identity + ':tela', p, track: telaPub.track, tela: true });
    quadros.push({ k: p.identity + ':cam', p, track: camPub?.track, mudo: !audioPub || audioPub.isMuted, local: p === r.localParticipant, falando: p.isSpeaking });
  }
  const destaque = quadros.find(q => q.k === foco) || quadros.find(q => q.tela);
  const audios = pessoas.filter(p => p !== r.localParticipant).flatMap(p => [...p.trackPublications.values()].filter(t => t.kind === 'audio' && t.track).map(t => ({ k: p.identity + t.trackSid, track: t.track })));

  const alterna = async (tipo) => {
    try {
      if (tipo === 'mic') { await r.localParticipant.setMicrophoneEnabled(!mic); setMic(!mic); }
      if (tipo === 'cam') { await r.localParticipant.setCameraEnabled(!cam); setCam(!cam); }
      if (tipo === 'tela') { await r.localParticipant.setScreenShareEnabled(!tela, { audio: false }); setTela(!tela); }
    } catch (e) { if (!/Permission|NotAllowed|cancel/i.test(String(e?.message || e?.name))) toast('Não foi possível: ' + (e?.message || ''), 3500); }
  };
  return html`<section class="card pad col cm-video" style="gap:10px">
    ${destaque && html`<div class="cm-destaque"><${Quadro} q=${destaque} grande onClick=${() => setFoco(null)} /></div>`}
    <div class="cm-grade">${quadros.filter(q => q !== destaque).map(q => html`<${Quadro} key=${q.k} q=${q} onClick=${() => setFoco(q.k)} />`)}</div>
    ${audios.map(a => html`<${Audio} key=${a.k} track=${a.track} />`)}
    <div class="row wrap center cm-controles">
      <button class=${'btn ' + (mic ? '' : 'danger')} onClick=${() => alterna('mic')} aria-pressed=${mic}>${mic ? '🎙️ Microfone' : '🔇 Mudo'}</button>
      <button class=${'btn ' + (cam ? '' : 'danger')} onClick=${() => alterna('cam')} aria-pressed=${cam}>${cam ? '📷 Câmera' : '🚫 Câmera'}</button>
      ${cm.compartilharTelaSuportado() && html`<button class=${'btn ' + (tela ? 'primary' : '')} onClick=${() => alterna('tela')} aria-pressed=${tela}><${Icon} name="monitor" size=${16} />${tela ? 'Parar de mostrar a tela' : 'Mostrar minha tela'}</button>`}
      <button class="btn danger" onClick=${() => { r.disconnect(); onSair(); }}>Sair da chamada</button>
    </div>
    ${!cm.compartilharTelaSuportado() && html`<p class="tiny faint center">Para mostrar a tela, use o Educa Mais num computador (Chrome, Edge ou Firefox).</p>`}
  </section>`;
}

function Quadro({ q, grande, onClick }) {
  const ref = useRef(null);
  useEffect(() => { const el = ref.current; if (q.track && el) { q.track.attach(el); return () => q.track.detach(el); } }, [q.track]);
  const nome = q.p.name || q.p.identity;
  return html`<div class=${'cm-quadro' + (grande ? ' grande' : '') + (q.falando ? ' falando' : '')} onClick=${onClick}>
    ${q.track ? html`<video ref=${ref} autoplay playsinline muted=${!!q.local || q.tela} style=${q.local && !q.tela ? 'transform:scaleX(-1)' : ''}></video>` : html`<div class="cm-sem-video"><span class="avatar lg">${inicial(nome)}</span></div>`}
    <span class="cm-nome">${q.tela ? '🖥️ Tela de ' + nome.split(' ')[0] : nome + (q.local ? ' (você)' : '')}${q.mudo && !q.tela ? ' 🔇' : ''}</span></div>`;
}

function Audio({ track }) {
  const ref = useRef(null);
  useEffect(() => { const el = ref.current; if (el) { track.attach(el); return () => track.detach(el); } }, [track]);
  return html`<audio ref=${ref} autoplay></audio>`;
}

// ======================= Denúncias (administração) =======================
function Denuncias() {
  const app = useApp();
  const [l, setL] = useState(null);
  const carregar = () => import('../../core/backend.js').then(({ sb }) => sb.rpc('admin_social_reports')).then(({ data, error }) => { if (error) throw error; setL(data || []); }).catch(e => { erro(e); setL([]); });
  useEffect(() => { carregar(); }, []);
  if (!app.can('admin.access')) return html`<div class="card"><${Empty} icon="lock" title="Área restrita" /></div>`;
  if (!l) return html`<${Loading} />`;
  const resolver = id => import('../../core/backend.js').then(({ sb }) => sb.rpc('admin_resolve_report', { p_id: id })).then(({ error }) => { if (error) throw error; toast('Marcada como resolvida'); carregar(); }).catch(erro);
  const bloquear = () => go('admin', 'usuarios');
  return html`<section class="card pad col" style="gap:10px"><h2>Denúncias da Comunidade</h2>
    <p class="small muted">Para suspender uma conta, abra o aluno no painel e use "Bloquear".</p>
    ${!l.length ? html`<${Empty} icon="checkCircle" title="Nenhuma denúncia">Tudo tranquilo por aqui.</${Empty}>`
      : l.map(x => html`<div class="card pad col" style="gap:6px;opacity:${x.status === 'resolved' ? .6 : 1}">
        <div class="row wrap between"><span class="small"><b>${x.reporter || 'Conta apagada'}</b> denunciou <b>${x.target || '—'}</b>${x.room ? html` na sala <i>${x.room}</i>` : ''}</span><span class="tiny faint">${fmtDateTime(x.created_at)}</span></div>
        <div class="small">Motivo: ${x.reason}</div>
        ${x.message && html`<blockquote class="cm-quote">${x.message}</blockquote>`}
        <div class="row">${x.status === 'open' ? html`<button class="btn sm" onClick=${() => resolver(x.id)}>Marcar como resolvida</button>` : html`<span class="chip ok">Resolvida</span>`}
          ${x.target_id && html`<button class="btn sm ghost" onClick=${() => bloquear(x.target_id)}>Ver conta no painel</button>`}</div></div>`)}
  </section>`;
}
