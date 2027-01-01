// Página de apresentação: questões para experimentar, preços mensal/anual e menu.
import { linkWhats, mensagemPlano } from './lib/venda.js';
const raiz = document.getElementById('vitrine');
const $$ = (s, el = raiz) => [...el.querySelectorAll(s)];
const reais = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replace(/,00$/, '');

function questoes() {
  const abas = $$('[data-aba]');
  const mostrar = id => {
    abas.forEach(a => a.setAttribute('aria-pressed', a.dataset.aba === id));
    $$('[data-questao]').forEach(q => { q.hidden = q.dataset.questao !== id; });
  };
  abas.forEach(a => a.addEventListener('click', () => mostrar(a.dataset.aba)));
  $$('[data-questao]').forEach(q => {
    const ops = $$('.v-op', q), fim = q.querySelector('.v-fim');
    ops.forEach(op => op.addEventListener('click', () => {
      if (!fim.hidden) return;
      const acertou = op.dataset.op === q.dataset.certa;
      ops.forEach(o => { o.disabled = true; if (o.dataset.op === q.dataset.certa) o.classList.add('certa'); });
      if (!acertou) op.classList.add('errada');
      fim.querySelector('b').textContent = acertou ? 'Você acertou.' : `Não foi dessa vez. A certa é a ${q.dataset.certa}.`;
      fim.hidden = false;
    }));
  });
}

function precos() {
  let periodo = 'longo', zap = '';
  const desenhar = () => {
    $$('[data-periodo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.periodo === periodo));
    $$('[data-plano]').forEach(p => {
      const cents = +p.dataset[periodo], dias = +p.dataset.dias, anual = periodo === 'longo' && dias >= 300;
      p.querySelector('.v-valor').textContent = reais(cents);
      p.querySelector('.v-tempo').textContent = periodo === 'curto' ? (dias >= 300 ? 'por mês' : 'por 30 dias') : (anual ? 'por ano' : `por ${dias} dias`);
      p.querySelector('.v-por-mes').textContent = anual ? `dá ${reais(Math.round(cents / 12))} por mês` : '';
      const link = linkWhats(zap, mensagemPlano({ plano: p.querySelector('h3').textContent, preco: reais(cents), tempo: p.querySelector('.v-tempo').textContent })), a = p.querySelector('.v-zap');
      a.hidden = !link; if (link) a.href = link;
    });
  };
  $$('[data-periodo]').forEach(b => b.addEventListener('click', () => { periodo = b.dataset.periodo; desenhar(); }));
  desenhar();
  // Os preços escritos na página são os do lançamento; se mudarem no banco, a página acompanha.
  const c = window.EDUCA_CONFIG || {};
  if (!c.servidor) return;
  fetch(`${c.servidor}/rest/v1/app_settings?select=value&key=eq.contato.whatsapp`).then(r => (r.ok ? r.json() : [])).then(l => { zap = l[0]?.value || ''; desenhar(); }).catch(() => {});
  fetch(`${c.servidor}/rest/v1/plans?select=id,short_cents,long_cents,long_days&active=eq.true&self_service=eq.true`)
    .then(r => (r.ok ? r.json() : []))
    .then(lista => {
      if (!lista.length) return;
      $$('[data-plano]').forEach(p => {
        const s = lista.find(x => x.id === p.dataset.plano);
        if (!s) { p.hidden = true; return; }
        Object.assign(p.dataset, { curto: s.short_cents, longo: s.long_cents, dias: s.long_days });
      });
      desenhar();
    }).catch(() => {});
}

// Roleta de matérias: só é baixada quando a pessoa chega perto dela.
function roleta() {
  const lugar = raiz.querySelector('.v-roleta');
  if (!lugar) return;
  const obs = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    obs.disconnect();
    try {
      const [{ html, render }, { RoletaVisitante }] = await Promise.all([import('./app/ui.js'), import('./app/roleta.js')]);
      render(html`<${RoletaVisitante} aoEscolher=${() => { location.hash = '#entrar/cadastro'; }} />`, lugar);
    } catch (erro) { console.warn(erro); document.getElementById('v-roleta').hidden = true; }
  }, { rootMargin: '300px' });
  obs.observe(lugar);
}

if (raiz && document.documentElement.dataset.porta === 'vitrine') { questoes(); precos(); roleta(); }
