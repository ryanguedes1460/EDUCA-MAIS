// Arte animada da tela de entrada: céu estrelado, planeta com matérias em órbita,
// fórmulas flutuando, palavra que troca no título e "Você sabia?" que muda sozinho.
// Tudo em CSS (css/educa.css, bloco "Entrada 4.0"); quem prefere menos movimento vê a arte parada.
import { html, useState, useEffect, Icon, Brand } from './ui.js';

const PALAVRAS = ['ENEM', 'vestibular', 'concurso', 'boletim nota 10', 'futuro'];
const CURIOSIDADES = [
  'Revisar um conteúdo no dia seguinte faz você lembrar muito mais dele do que reler tudo na véspera.',
  'Fazer questões é uma das formas mais eficientes de estudar: o cérebro aprende ao tentar lembrar.',
  'Estudar em blocos de 25 a 50 minutos, com pausas curtas, ajuda a manter o foco por mais tempo.',
  'Dormir bem depois de estudar ajuda o cérebro a guardar o que você aprendeu.',
  'Explicar a matéria em voz alta, como se fosse para um colega, mostra o que você ainda não entendeu.',
  'Errar uma questão e entender o porquê ensina mais do que acertar no chute.'
];
const FORMULAS = ['E = mc²', 'a² + b² = c²', 'H₂O', 'π ≈ 3,14', 'Δ = b² − 4ac', 'F = m·a', '√16 = 4', 'CO₂'];
const ORBITA = ['atom', 'globe', 'calc', 'feather', 'flask', 'scroll'];

const parado = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function useCiclo(n, ms) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (parado()) return;
    const t = setInterval(() => setI(x => (x + 1) % n), ms);
    return () => clearInterval(t);
  }, [n, ms]);
  return i;
}

export function EntradaArte() {
  const p = useCiclo(PALAVRAS.length, 2600);
  const c = useCiclo(CURIOSIDADES.length, 7000);
  return html`<section class="ent-arte" aria-label="Educa Mais">
    <div class="ent-ceu" aria-hidden="true"><i class="s1"></i><i class="s2"></i><i class="s3"></i></div>
    <div class="ent-topo"><${Brand} href="#entrar" /></div>

    <div class="ent-cena" aria-hidden="true">
      <div class="ent-planeta"><span class="cr c1"></span><span class="cr c2"></span><span class="cr c3"></span></div>
      <div class="ent-orbita">${ORBITA.map((ic, k) => html`<span class="ent-sat" style=${`--k:${k};--n:${ORBITA.length}`}><span class="in"><${Icon} name=${ic} size=${18} /></span></span>`)}</div>
      ${FORMULAS.map((f, k) => html`<span class=${'ent-formula f' + k}>${f}</span>`)}
      <span class="ent-cometa"></span>
    </div>

    <div class="ent-texto">
      <span class="ent-selo"><${Icon} name="rocket" size=${14} />ENEM · vestibulares<span class="longo"> · escola · concursos</span></span>
      <h1>Sua jornada rumo ao<br /><span class="ent-palavra" key=${p}>${PALAVRAS[p]}</span><br />começa aqui.</h1>
      <p class="ent-lead">Questões oficiais com explicação de professor, trilhas, flashcards e simulados com nota estilo TRI. Até sem internet.</p>
      <div class="ent-numeros">
        <span><b>21 mil+</b>questões</span><span><b>10</b>matérias do ENEM</span><span><b>100%</b>offline também</span>
      </div>
      <div class="ent-sabia" role="note"><span class="ic"><${Icon} name="lightbulb" size=${18} /></span>
        <span><b>Você sabia?</b><span class="txt" key=${c}>${CURIOSIDADES[c]}</span></span></div>
    </div>
  </section>`;
}
