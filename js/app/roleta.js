// Roleta de matérias (parte de tela): a roleta 3D, o texto do centro, o teclado e a lista em texto.
// Dentro do app: js/app/telas/roleta.js. Para a página aberta, sem conta e sem banco de questões:
//   html`<${RoletaVisitante} aoEscolher=${(materia, assunto) => go('entrar')} />`
import { html, useState, useEffect, useRef, Icon } from './ui.js';
import { criarRoleta, temWebGL } from './roleta3d.js';
import { MATERIAS, materia, assuntosBase } from '../lib/roleta.js';
import { settings } from '../core/aparencia.js';
import { on } from '../core/bus.js';

const semMovimento = () => !!settings().reduce_motion || matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * lista(idMateria) devolve os cartões da roleta de dentro: [{ id, nome, icone, info }].
 * tocarEscolhe = tocar no assunto já escolhe (senão, só o botão do centro).
 * mat/assunto = o que está aberto; aoMateria(id|null) e aoAssunto(id) avisam as escolhas.
 */
export function Roleta({ lista, mat = null, assunto = null, aoMateria, aoAssunto, infoMateria, botao = 'Abrir', tocarEscolhe = true }) {
  const ref = useRef(null), motor = useRef(null), fn = useRef({});
  const [topo, setTopo] = useState({ fora: materia(mat) || MATERIAS[0], dentro: null });
  const [parado, setParado] = useState('');
  const [semGL, setSemGL] = useState(() => !temWebGL());
  const [emLista, setEmLista] = useState(false);
  const texto = semGL || emLista;
  const dentro = mat ? lista(mat) : [];
  fn.current = { mat, aoMateria, aoAssunto, tocarEscolhe };

  useEffect(() => {
    if (texto) return;
    let m;
    try {
      m = criarRoleta(ref.current, {
        reduzir: semMovimento,
        aoMudar: (anel, it) => setTopo(t => ({ ...t, [anel]: it })),
        aoParar: (anel, it) => {
          setParado(it.nome);
          // com a roleta de dentro aberta, girar a de fora troca a matéria
          if (anel === 'fora' && fn.current.mat && fn.current.mat !== it.id) fn.current.aoMateria(it.id);
        },
        aoTocar: (anel, it) => (anel === 'fora' ? !fn.current.mat && fn.current.aoMateria(it.id) : fn.current.tocarEscolhe && fn.current.aoAssunto(it.id))
      });
    } catch (e) { console.warn(e); setSemGL(true); return; }
    motor.current = m; ref.current.roleta = m;
    m.fora(MATERIAS, mat, !mat);
    const off = on('visual:change', () => setTimeout(() => m.cores(), 60));
    document.fonts?.ready.then(() => motor.current === m && m.cores());
    return () => { off(); m.destruir(); motor.current = null; };
  }, [texto]);
  useEffect(() => {
    const m = motor.current; if (!m) return;
    if (mat) { m.abrir(dentro, assunto); } else m.fechar();
  }, [mat, texto]);

  if (texto) return html`<div class="roleta-lista">
    ${!semGL && html`<button class="btn ghost sm" onClick=${() => setEmLista(false)}><${Icon} name="roleta" size=${16} />Ver a roleta</button>`}
    <h2>Matérias</h2><div class="subject-chips">${MATERIAS.map(x => html`<button class=${x.id === mat ? 'on' : ''} aria-pressed=${x.id === mat} onClick=${() => aoMateria(x.id)}><${Icon} name=${x.icone} size=${16} />${x.nome}</button>`)}</div>
    ${mat && html`<h2>${materia(mat).nome}</h2><div class="subject-chips">${dentro.map(x => html`<button class=${x.id === assunto ? 'on' : ''} aria-pressed=${x.id === assunto} onClick=${() => aoAssunto(x.id)}><${Icon} name=${x.icone} size=${16} />${x.nome}</button>`)}</div>`}
  </div>`;

  const anel = mat ? 'dentro' : 'fora', atual = topo[anel] || dentro[0];
  const escolher = () => atual && (mat ? aoAssunto(atual.id) : aoMateria(atual.id));
  const tecla = e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); motor.current?.girar(anel, e.key === 'ArrowRight' ? 1 : -1); }
    else if (e.key === 'Escape' && mat) { e.preventDefault(); aoMateria(null); }
    else if (e.key === 'Enter' && e.target === e.currentTarget) { e.preventDefault(); escolher(); }
  };
  return html`<div class=${'roleta' + (mat ? ' aberta' : '')} role="group" tabindex="0" aria-label="Roleta de matérias. Use as setas para girar e Enter para abrir." onKeyDown=${tecla}>
    <canvas ref=${ref} aria-hidden="true"></canvas>
    <div class="roleta-centro">
      ${mat && html`<button class="roleta-volta" onClick=${() => aoMateria(null)} aria-label="Fechar e voltar às matérias"><${Icon} name="x" size=${13} />${materia(mat).nome}</button>`}
      <b>${atual?.nome}</b>
      <span>${mat ? atual?.info || atual?.sub || '' : infoMateria?.(atual.id) || atual.sub || ''}</span>
      <button class="btn primary" onClick=${escolher}>${mat ? botao : 'Abrir'}</button>
    </div>
    <div class="roleta-acoes">
      <button class="btn ghost sm" onClick=${() => motor.current?.sortear(anel)}><${Icon} name="shuffle" size=${16} />Sortear</button>
      <button class="btn ghost sm" onClick=${() => setEmLista(true)}><${Icon} name="list" size=${16} />Ver em lista</button>
    </div>
    <span class="sr-only" aria-live="polite">${parado}</span>
  </div>`;
}

/** Versão para quem não tem conta: gira e mostra os assuntos; só o botão do centro entrega a escolha à página. */
export function RoletaVisitante({ aoEscolher, botao = 'Treinar grátis' }) {
  const [mat, setMat] = useState(null);
  return html`<${Roleta} mat=${mat} lista=${assuntosBase} aoMateria=${setMat} aoAssunto=${id => aoEscolher?.(materia(mat), assuntosBase(mat).find(a => a.id === id))} botao=${botao} tocarEscolhe=${false} />`;
}
