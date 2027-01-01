// Porta de entrada: decide, antes de desenhar qualquer coisa, se a pessoa vê a página de
// apresentação (visitante) ou o app (quem já tem conta, app instalado ou link direto como #entrar).
// O js/main.js espera window.EDUCA_PORTA para ligar o app: visitante não baixa nem prepara o banco.
(function () {
  var raiz = document.documentElement, abrir;
  window.EDUCA_PORTA = new Promise(function (ok) { abrir = ok; });

  var cfg = window.EDUCA_CONFIG || {};
  var semServidor = !cfg.servidor;   // modo local: não há conta para criar
  var instalado = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  function temConta() { try { return !!(localStorage.getItem('educa-mais-auth') || localStorage.getItem('educa-mais-antiga')); } catch (e) { return false; } }
  function daPagina(hash) { return !hash || hash === '#' || hash.indexOf('#v-') === 0; }   // #v-... são as seções da apresentação

  function ligarApp() {
    if (raiz.dataset.porta === 'app') return;
    raiz.dataset.porta = 'app';
    window.scrollTo(0, 0);
    abrir();
  }

  if (semServidor || !daPagina(location.hash) || (!/[?&]apresentacao\b/.test(location.search) && (instalado || temConta()))) ligarApp();
  else {
    raiz.dataset.porta = 'vitrine';
    if (matchMedia('(prefers-color-scheme: light)').matches) raiz.dataset.world = 'aurora';
  }

  window.addEventListener('hashchange', function (e) {
    if (raiz.dataset.porta === 'vitrine') { if (!daPagina(location.hash)) ligarApp(); return; }
    // Botão "voltar" do navegador na tela de entrar: mostra a apresentação de novo
    if (!semServidor && !instalado && !temConta() && /#entrar(\/cadastro)?$/.test(e.oldURL) && daPagina(location.hash)) location.reload();
  });
})();
