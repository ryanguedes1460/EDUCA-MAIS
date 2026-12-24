// Perfil: cores, plano de fundo, letra e atalhos da conta.
import { html, useState, useEffect, useApp, useData, go, PageHead, Field, Select, Bar, toast, Icon } from '../ui.js';
import * as aparencia from '../../core/aparencia.js';
import * as store from '../../core/store.js';
import * as auth from '../../core/auth.js';
import { on } from '../../core/bus.js';
import { confirmDialog, friendlyError } from '../../core/util.js';
import * as visual from '../visual.js';
import { xpTotal, level, streakOf } from '../jogo.js';
import { VERSION } from '../../main.js';

/** Cor livre (seletor do aparelho) com atalhos. Enquanto a pessoa arrasta, a tela já muda; ao soltar, salva. */
function Cor({ nome, dica, valor, atalhos, campo, atual }) {
  return html`<div class="cor-campo"><label class="cor-livre"><input type="color" value=${valor} aria-label=${nome} onInput=${e => visual.aplicar({ ...atual, [campo]: e.target.value })} onChange=${e => visual.mudar({ [campo]: e.target.value })} />
      <span><b>${nome}</b><span class="tiny muted">${dica}</span></span></label>
    <div class="swatches">${atalhos.map(c => html`<button class="swatch" aria-pressed=${valor === c} style=${{ background: c }} aria-label=${`${nome}: ${c}`} onClick=${() => visual.mudar({ [campo]: c })}></button>`)}</div></div>`;
}

function Cores() {
  const [, force] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => { const f = () => force(x => x + 1), a = on('aparencia:change', f), b = on('visual:change', f); return () => { a(); b(); visual.aplicar(); }; }, []);
  const v = visual.visualAtual(), contraste = visual.altoContraste(), origem = visual.origem();
  const foto = async e => {
    const arq = e.target.files?.[0]; e.target.value = '';
    if (!arq) return;
    setBusy(true);
    try { await visual.usarFoto(arq); toast('Foto aplicada ao fundo'); } catch (err) { toast(err.message || 'Não consegui usar essa foto.', 4000); }
    setBusy(false);
  };
  const temFoto = visual.fotoDisponivel(v);
  return html`<section class="card pad col" id="visual"><h2>Cores e plano de fundo</h2>
    <p class="small muted">Escolha qualquer cor. A tela muda na hora, os textos se ajustam sozinhos para continuar fáceis de ler e fica tudo salvo na sua conta.</p>
    ${contraste ? html`<p class="banner">O alto contraste está ligado. Desligue abaixo para usar as suas cores.</p>` : html`
    <div class="grid g2">
      <${Cor} nome="Cor de fundo" dica="Clara ou escura, como preferir" campo="bg" valor=${v.bg} atual=${v} atalhos=${visual.CORES_FUNDO} />
      <${Cor} nome="Cor de destaque" dica="Botões, links e ícones" campo="accent" valor=${v.accent} atual=${v} atalhos=${visual.CORES_DESTAQUE} />
    </div>
    <h3 style="margin-top:6px">Plano de fundo</h3>
    <div class="fundo-grid">${visual.FUNDOS.map(([id, nome]) => id === 'foto'
      ? html`<label class=${'fundo-op' + (v.fundo === id ? ' on' : '')}><input type="file" class="sr-only" accept="image/*" disabled=${busy} onChange=${foto} /><span class="amostra foto"><${Icon} name="plus" size=${20} /></span><span class="nm">${busy ? 'Preparando…' : v.fundo === 'foto' && temFoto ? 'Trocar foto' : nome}</span></label>`
      : html`<button class=${'fundo-op' + (v.fundo === id ? ' on' : '')} aria-pressed=${v.fundo === id} onClick=${() => visual.mudar({ fundo: id })}><span class="amostra" data-amostra=${id}></span><span class="nm">${nome}</span></button>`)}</div>
    ${v.fundo === 'degrade' && html`<label class="cor-livre"><input type="color" value=${v.cor2 || v.accent} aria-label="Segunda cor do degradê" onInput=${e => visual.aplicar({ ...v, cor2: e.target.value })} onChange=${e => visual.mudar({ cor2: e.target.value })} /><span><b>Segunda cor do degradê</b><span class="tiny muted">Ela é escurecida ou clareada se atrapalhar a leitura</span></span></label>`}
    ${v.fundo === 'foto' && html`<label class="f" style="max-width:420px">Quanto a cor de fundo cobre a foto<input type="range" min="50" max="95" step="5" value=${Math.round(v.veu * 100)} onInput=${e => visual.aplicar({ ...v, veu: e.target.value / 100 })} onChange=${e => visual.mudar({ veu: e.target.value / 100 })} /></label>
      <p class="tiny faint">${temFoto ? 'A sua foto fica só neste aparelho e sai dele quando você sai da conta. As cores vão com a sua conta para qualquer aparelho.' : 'A foto não está neste aparelho. Escolha de novo em "Minha foto" para ela aparecer aqui.'}</p>`}`}
    <div class="row wrap" style="gap:16px;margin-top:4px">
      <button class="btn" disabled=${origem === 'plataforma' || (origem === 'padrao' && !contraste)} onClick=${() => visual.restaurar().then(() => toast('Visual da plataforma de volta'))}>Voltar ao visual da plataforma</button>
      <label class="check"><input type="checkbox" checked=${contraste} onChange=${e => visual.usarAltoContraste(e.target.checked)} /> Alto contraste (acessibilidade)</label></div></section>`;
}

/** Só para quem administra: define o visual de quem ainda não escolheu o seu. */
function Plataforma() {
  const [busy, setBusy] = useState(false);
  const tem = !!visual.visualDaPlataforma();
  const rodar = async (pergunta, ok, fn, feito) => {
    if (!await confirmDialog(pergunta, { ok })) return;
    setBusy(true);
    try { await fn(); toast(feito); } catch (e) { toast(friendlyError(e), 4000); }
    setBusy(false);
  };
  return html`<section class="card pad col"><h2>Visual da plataforma</h2>
    <p class="small muted">Só você, que administra, vê esta parte. Monte o visual acima e publique para todos. Quem já escolheu as próprias cores continua com elas.</p>
    <div class="row wrap"><button class="btn primary" disabled=${busy || visual.altoContraste()} onClick=${() => rodar('Usar as cores e o plano de fundo que você está vendo agora como visual da plataforma para todos? Se houver foto, ela aparece para os alunos.', 'Publicar para todos', visual.publicarVisual, 'Visual publicado para todos')}>${busy ? 'Publicando…' : 'Publicar meu visual para todos'}</button>
      ${tem && html`<button class="btn" disabled=${busy} onClick=${() => rodar('Voltar a plataforma ao visual original do Educa Mais?', 'Voltar ao original', visual.restaurarPlataforma, 'Visual original de volta')}>Voltar ao original</button>`}</div></section>`;
}

export default function Perfil() {
  const app = useApp();
  const [, force] = useState(0);
  const s = aparencia.settings();
  const save = async p => { await aparencia.save(p); force(x => x + 1); };
  const [d] = useData(async () => { const [answers, reviews, sessions, lessons, attempts] = await Promise.all(['answers', 'flashcard_reviews', 'study_sessions', 'lesson_progress', 'exam_attempts'].map(t => store.all(t))); return { answers, reviews, sessions, lessons, attempts }; }, []);
  const lv = d ? level(xpTotal(d)) : null;
  const nome = app.profile?.display_name || app.user?.email || 'Estudante';
  const links = [
    ['🎯', 'Meu objetivo', 'Prova, meta de nota e o plano para chegar lá', 'objetivo', true],
    ['👤', 'Minha conta', 'Nome, senha, aparelhos conectados e seus dados', 'conta', auth.isLogged() || !app.configured],
    ['💬', 'Fale conosco', 'Dúvidas para o professor, erros para o desenvolvedor', 'duvidas', auth.isLogged()],
    ['🐞', 'Relatar um erro', 'Algo não funcionou? Avise o desenvolvedor', 'duvidas/erro/perfil', auth.isLogged()],
    ['🏫', 'Minhas turmas', 'Listas e simulados do professor', 'turmas', auth.isLogged()],
    ['📄', 'Materiais', 'PDFs liberados para você', 'materiais', auth.isLogged()],
    ['🧑‍🏫', 'Área do professor', 'Banco próprio, turmas e listas', 'professor', auth.can('teacher.area')],
    ['🛡️', 'Painel da professora', 'Liberar alunos, aulas, questões e configurações', 'admin', auth.can('admin.access')]
  ].filter(x => x[4]);
  return html`<div class="col fade-in" style="gap:20px">
    <section class="card hero"><div class="row wrap" style="gap:18px"><span class="avatar lg">${(nome[0] || '★').toUpperCase()}</span>
      <div class="grow"><h1 style="font-size:32px">${nome}</h1>${lv && html`<div class="small muted">Nível ${lv.L} · ${lv.title} · 🔥 ${streakOf(d)} dias seguidos</div><div class="mt" style="max-width:360px;margin-top:8px"><${Bar} value=${lv.into} max=${lv.need} /></div>`}</div>
      ${app.profile?.role === 'admin' && html`<span class="chip accent">Administração</span>`}</div></section>

    <div class="grid feature-grid">${links.map(([ic, a, b, v]) => html`<button class="card feature" onClick=${() => go(...v.split('/'))}><div class="ic"><${Icon} name=${ic} /></div><div><div class="bold">${a}</div><div class="small muted">${b}</div></div></button>`)}</div>

    <${Cores} />
    ${app.logged && app.can('settings.manage') && html`<${Plataforma} />`}

    <section class="card pad col"><h2>Leitura e conforto</h2>
      <div class="grid g3">
        <${Field} label="Letra"><${Select} value=${s.font_family} onChange=${v => save({ font_family: v })} all=${null} options=${aparencia.FONTS} /></${Field}>
        <${Field} label="Tamanho da letra"><${Select} value=${String(s.font_scale)} onChange=${v => save({ font_scale: +v })} all=${null} options=${[['0.9', 'Pequena'], ['1', 'Normal'], ['1.1', 'Grande'], ['1.25', 'Muito grande']]} /></${Field}>
        <${Field} label="Cantos"><${Select} value=${s.radius} onChange=${v => save({ radius: v })} all=${null} options=${aparencia.RADII} /></${Field}>
        <${Field} label="Meta diária de estudo"><${Select} value=${String(s.daily_goal_min)} onChange=${v => save({ daily_goal_min: +v })} all=${null} options=${[30, 45, 60, 90, 120, 180, 240].map(m => [m, m + ' min'])} /></${Field}>
      </div>
      <label class="check"><input type="checkbox" checked=${!!s.reduce_motion} onChange=${() => save({ reduce_motion: !s.reduce_motion })} /> Reduzir animações</label></section>
    <p class="tiny faint center">Educa Mais ${VERSION} · Atalhos: <span class="kbd">Ctrl K</span> busca · <span class="kbd">A–E</span> responder · <span class="kbd">Enter</span> confirmar · <span class="kbd">Espaço</span> virar flashcard</p>
  </div>`;
}
