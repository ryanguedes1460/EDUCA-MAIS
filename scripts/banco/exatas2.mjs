// Famílias novas (versão 1.3) de Matemática, Física e Química, incluindo questões mais
// difíceis no estilo de ITA, IME, FUVEST e UNICAMP. Todas são autorais: cada família é
// uma ideia de questão que gera versões com números e contextos diferentes.
import { num, brl, pct, NOMES, CIDADES, opcoes, vizinhos } from './util.mjs';

const M = 'Matemática', F = 'Física', Q = 'Química';
const fam = (subject, topic, level, difficulty, n, make) => ({ subject, topic, level, difficulty, n, make });
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const frac = (a, b) => { if (b < 0) { a = -a; b = -b; } const g = gcd(a, b); a /= g; b /= g; return b === 1 ? num(a) : `${a < 0 ? '−' : ''}${Math.abs(a)}/${b}`; };
const sinal = (v, primeiro = false) => v < 0 ? (primeiro ? '−' : ' − ') + Math.abs(v) : (primeiro ? '' : ' + ') + v;
const termo = (c, x, primeiro = false) => c === 0 ? '' : (c < 0 ? (primeiro ? '−' : ' − ') : (primeiro ? '' : ' + ')) + (Math.abs(c) === 1 && x ? '' : Math.abs(c)) + x;
const nz = (r, a, b) => { let v; do v = r.int(a, b); while (v === 0); return v; };
const fat = n => n <= 1 ? 1 : n * fat(n - 1);
const C = (n, k) => Math.round(fat(n) / (fat(k) * fat(n - k)));
const sup = n => String(n).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'['0123456789'.indexOf(c)] ?? (c === '-' ? '⁻' : c)).join('');
const r2 = x => Math.round(x * 100) / 100;
const pp = x => x < 0 ? `(${num(x)})` : num(x);

export default [
  // ================= MATEMÁTICA =================
  fam(M, ['Álgebra', 'Equações do 2º grau'], 'medio', 3, 120, r => {
    const a = nz(r, -9, 9), b = nz(r, -9, 9); if (a === b) return null;
    const S = a + b, P = a * b;
    const eq = `x²${termo(-S, 'x')}${P ? sinal(P) : ''} = 0`;
    const par = (x, y) => { const [m, n] = [x, y].sort((p, q) => p - q); return `S = {${num(m)}, ${num(n)}}`; };
    const o = opcoes(r, par(a, b), [par(-a, -b), par(a, -b), par(-a, b), par(1, P || 2), par(a + 1, b - 1), par(S, P || 3)]);
    return o && { ...o, statement: `Qual é o conjunto solução da equação ${eq}, no conjunto dos números reais?`,
      explanation: `Soma das raízes = ${num(S)} e produto = ${num(P)}. Os números com essa soma e esse produto são ${num(a)} e ${num(b)}. Conferindo: (${num(a)})²${sinal(-S)}·(${num(a)})${sinal(P)} = 0.`,
      res: {
        pede: 'Os dois valores de x que tornam a equação verdadeira (as raízes).',
        saber: 'Numa equação x² − Sx + P = 0, as duas raízes **somam S** e **multiplicam P** (relações de soma e produto). Também dá para usar Bhaskara, mas soma e produto costuma ser mais rápido.',
        passos: [
          ['Leia a soma e o produto.', `Na equação ${eq}: soma S = ${num(S)} e produto P = ${num(P)}.`, `Compare com x² − Sx + P = 0: o número que acompanha x, com o sinal trocado, é a soma; o número sozinho é o produto.`],
          ['Procure dois números com essa soma e esse produto.', `${num(a)} + (${num(b)}) = ${num(S)} e ${num(a)} · (${num(b)}) = ${num(P)}.`, `Liste pares de números cujo produto é ${num(P)} (lembre dos negativos) e veja qual par soma ${num(S)}.`],
          ['Escreva o conjunto solução.', `**${par(a, b)}**.`]
        ],
        alts: { [par(-a, -b)]: 'Os sinais das raízes estão trocados. Confira: a soma é o coeficiente de x **com o sinal trocado**.' },
        certa: `As raízes ${num(a)} e ${num(b)} somam ${num(S)} e multiplicam ${num(P)}.`,
        resumo: 'x² − Sx + P = 0: raízes somam S e multiplicam P. Sempre confira substituindo na equação.'
      },
      hint: 'Use soma e produto: em x² − Sx + P = 0, as raízes somam S e multiplicam P.' };
  }),
  fam(M, ['Funções', 'Função quadrática'], 'enem', 3, 120, r => {
    const h = r.int(2, 30), k = r.int(5, 80) * 10, a = r.pick([1, 2, 5]);
    const b = 2 * a * h, c = k - a * h * h;
    const prod = r.pick(['camisetas', 'bolos', 'passagens', 'ingressos', 'cestas básicas', 'marmitas']);
    const pedeX = r.chance(0.5);
    const certo = pedeX ? `${h} ${prod}` : brl(k);
    const ds = pedeX ? [`${b} ${prod}`, `${2 * h} ${prod}`, `${h + 2} ${prod}`, `${Math.max(1, h - 2)} ${prod}`, `${Math.round(h / 2) || 1} ${prod}`] : [brl(k + a * 4), brl(Math.abs(c)), brl(b * h), brl(k / 2), brl(k * 2)];
    const o = opcoes(r, certo, ds);
    return o && { ...o, statement: `O lucro diário, em reais, de uma pequena empresa que vende x ${prod} é L(x) = ${termo(-a, 'x²', true)}${termo(b, 'x')}${c ? sinal(c) : ''}. ${pedeX ? 'Quantas unidades devem ser vendidas para o lucro ser máximo?' : 'Qual é o lucro máximo possível?'}`,
      explanation: `O máximo está no vértice: x = −b/(2a) = −${b}/(2·(−${a})) = ${h}. L(${h}) = −${a}·${h}² + ${b}·${h}${sinal(c)} = ${num(k)}. Então o lucro máximo é ${brl(k)}, com ${h} ${prod}.`,
      res: {
        pede: pedeX ? 'Quantas unidades vender para o lucro ser o **maior possível**.' : 'O **maior lucro** possível.',
        saber: 'O gráfico de uma função do 2º grau é uma **parábola**. Quando o número que acompanha x² é negativo, ela é "de boca para baixo" e tem um **ponto mais alto**, o vértice. O x do vértice é −b/(2a).',
        passos: [
          ['Identifique a, b e c.', `a = −${a}, b = ${b}, c = ${num(c)}.`],
          ['Ache o x do vértice.', `x = −b/(2a) = −${b}/(2·(−${a})) = **${h}**.`, `A parábola é simétrica: o ponto mais alto fica bem no meio, e a conta −b/(2a) dá exatamente essa posição. Para mais ou para menos de ${h} unidades, o lucro cai.`],
          ['Calcule o lucro nesse ponto.', `L(${h}) = −${a}·${h}² + ${b}·${h}${sinal(c)} = **${brl(k)}**.`]
        ],
        alts: pedeX ? { [`${b} ${prod}`]: `Esse é o valor de b, e não o x do vértice. Faltou dividir por 2a.`, [`${2 * h} ${prod}`]: 'Esqueceu o 2 do denominador em −b/(2a).' } : { [brl(Math.abs(c))]: 'Esse é o valor de c, o lucro quando x = 0.', [brl(k / 2)]: 'Metade do certo: confira a conta de L no vértice.' },
        certa: pedeX ? `O vértice está em x = ${h}.` : `L(${h}) = ${brl(k)}.`,
        resumo: 'Máximo ou mínimo de função do 2º grau: está no vértice. xᵥ = −b/(2a); depois troque esse x na função para achar o valor.'
      },
      hint: 'Numa parábola com a < 0, o ponto mais alto é o vértice: x = −b/(2a).' };
  }),
  fam(M, ['Logaritmos', 'Propriedades dos logaritmos'], 'medio', 4, 120, r => {
    const i = r.int(0, 4), j = r.int(0, 3), m = r.int(-2, 3); if (!i && !j) return null;
    const N = 2 ** i * 3 ** j * 10 ** m;
    const v = i * 0.301 + j * 0.477 + m;
    const f = x => num(Math.round(x * 1000) / 1000, 3);
    const Ns = m >= 0 ? num(N) : num(N, -m);
    const o = opcoes(r, f(v), [f(i * 0.477 + j * 0.301 + m), f(v + 1), f(v - 1), f(i * 0.301 * j * 0.477 + m), f(0.301 + 0.477 + m), f(v * 2)]);
    return o && { ...o, statement: `Considerando log 2 = 0,301 e log 3 = 0,477, o valor de log ${Ns} é aproximadamente:`,
      explanation: `${Ns} = ${[i && `2${i > 1 ? sup(i) : ''}`, j && `3${j > 1 ? sup(j) : ''}`, m && `10${sup(m)}`].filter(Boolean).join(' · ')}. Pelas propriedades, log ${Ns} = ${[i && `${i}·0,301`, j && `${j}·0,477`, m && `${num(m)}`].filter(Boolean).join(' + ')} = ${f(v)}.`,
      res: {
        pede: `O valor aproximado de log ${Ns}, usando log 2 e log 3.`,
        saber: 'Propriedades do logaritmo (base 10): log(a·b) = log a + log b; log(aⁿ) = n·log a; log 10ⁿ = n. Ou seja, **multiplicação vira soma** e **potência vira multiplicação**.',
        passos: [
          ['Fatore o número.', `${Ns} = ${[i && `2${i > 1 ? sup(i) : ''}`, j && `3${j > 1 ? sup(j) : ''}`, m && `10${sup(m)}`].filter(Boolean).join(' · ')}.`, 'Divida o número por 2, por 3 e por 10 até não dar mais. Números decimais (como 0,6) viram algo vezes 10 elevado a um expoente negativo.'],
          ['Transforme em soma.', `log ${Ns} = ${[i && `${i}·log 2`, j && `${j}·log 3`, m && `${num(m)}`].filter(Boolean).join(' + ')}.`],
          ['Substitua os valores.', `${[i && `${i}·0,301`, j && `${j}·0,477`, m && `${num(m)}`].filter(Boolean).join(' + ')} = **${f(v)}**.`]
        ],
        alts: { [f(i * 0.477 + j * 0.301 + m)]: 'Trocou os valores de log 2 e log 3.', [f(v + 1)]: 'Errou a potência de 10 por uma unidade.', [f(v - 1)]: 'Errou a potência de 10 por uma unidade.', [f(v * 2)]: 'Dobrou o resultado sem motivo.' },
        certa: `log ${Ns} = ${f(v)}.`,
        resumo: 'log(a·b) = log a + log b; log aⁿ = n·log a; log 10 = 1. Fatore o número em 2, 3 e 10.'
      },
      hint: 'Fatore o número em potências de 2, 3 e 10: o log do produto é a soma dos logs.' };
  }),
  fam(M, ['Funções', 'Função exponencial'], 'enem', 3, 100, r => {
    const N0 = r.pick([100, 200, 250, 500, 1000, 1500, 3000]), t = r.pick([2, 3, 4, 5, 6, 20, 30]), k = r.int(2, 6);
    const und = t >= 20 ? 'minutos' : 'horas', T = t * k, N = N0 * 2 ** k;
    const o = opcoes(r, num(N), [num(N0 * 2 * k), num(N0 * k), num(N / 2), num(N * 2), num(N0 + 2 ** k)]);
    return o && { ...o, statement: `Em um laboratório, uma cultura começou com ${num(N0)} bactérias, e a população dobra a cada ${t} ${und}. Quantas bactérias haverá após ${T} ${und}?`,
      explanation: `Em ${T} ${und} cabem ${T}/${t} = ${k} duplicações. N = ${num(N0)} · 2${sup(k)} = ${num(N0)} · ${2 ** k} = ${num(N)}.`,
      res: {
        pede: `A quantidade de bactérias depois de ${T} ${und}.`,
        saber: 'Crescimento **exponencial**: a população é multiplicada pelo mesmo número a cada período. Se dobra a cada período, depois de k períodos a população é N₀ · 2ᵏ.',
        passos: [
          ['Conte as duplicações.', `${T} ÷ ${t} = ${k} duplicações.`],
          ['Dobre a quantidade a cada período.', Array.from({ length: k }, (_, x) => num(N0 * 2 ** (x + 1))).join(' → ') + '.', 'Dobrar várias vezes cresce muito rápido: não é somar a mesma quantidade, é multiplicar por 2 de novo e de novo.'],
          ['Responda.', `N = ${num(N0)} · 2${sup(k)} = **${num(N)}**.`]
        ],
        alts: { [num(N0 * 2 * k)]: `Multiplicou por 2 × ${k}. O certo é multiplicar por 2 **${k} vezes** (2${sup(k)}).`, [num(N0 * k)]: 'Multiplicou pelo número de períodos. A população dobra, não cresce em linha reta.', [num(N / 2)]: 'Contou uma duplicação a menos.', [num(N * 2)]: 'Contou uma duplicação a mais.' },
        certa: `${num(N0)} · 2${sup(k)} = ${num(N)}.`,
        resumo: 'Dobra a cada período: N = N₀ · 2ᵏ, com k = tempo ÷ período.'
      },
      hint: 'Conte quantas vezes a população dobra no período e multiplique por 2 esse número de vezes.' };
  }),
  fam(M, ['Sequências', 'Progressão geométrica'], 'medio', 3, 100, r => {
    const a1 = r.int(1, 9), q = r.pick([2, 3, 2, 3, 4, 5]), n = r.int(4, q > 3 ? 5 : 7);
    const pedeSoma = r.chance(0.5);
    const an = a1 * q ** (n - 1), Sn = a1 * (q ** n - 1) / (q - 1);
    const certo = pedeSoma ? Sn : an;
    const o = opcoes(r, num(certo), [num(a1 * q ** n), num(a1 * q * (n - 1)), num(pedeSoma ? an : Sn), num(certo + a1), num(a1 + (n - 1) * q), num(certo * q)]);
    return o && { ...o, statement: `Uma progressão geométrica tem primeiro termo ${a1} e razão ${q}. ${pedeSoma ? `Qual é a soma dos ${n} primeiros termos?` : `Qual é o ${n}º termo?`}`,
      explanation: pedeSoma ? `Sₙ = a₁(qⁿ − 1)/(q − 1) = ${a1}·(${q}${sup(n)} − 1)/(${q} − 1) = ${num(Sn)}.` : `aₙ = a₁·qⁿ⁻¹ = ${a1}·${q}${sup(n - 1)} = ${num(an)}.`,
      res: {
        pede: pedeSoma ? `A soma dos ${n} primeiros termos da PG.` : `O ${n}º termo da PG.`,
        saber: 'Numa **progressão geométrica** (PG), cada termo é o anterior **multiplicado** pela razão q. Termo geral: aₙ = a₁·qⁿ⁻¹. Soma: Sₙ = a₁(qⁿ − 1)/(q − 1).',
        passos: [
          ['Escreva os termos.', Array.from({ length: n }, (_, x) => num(a1 * q ** x)).join(', ') + '.', `Comece em ${a1} e multiplique por ${q} a cada passo. Para chegar ao ${n}º termo, multiplicamos ${n - 1} vezes (por isso o expoente é n − 1).`],
          pedeSoma ? ['Some (ou use a fórmula).', `Sₙ = ${a1}·(${q}${sup(n)} − 1)/(${q} − 1) = **${num(Sn)}**.`] : ['Confira pela fórmula.', `a${n} = ${a1}·${q}${sup(n - 1)} = **${num(an)}**.`]
        ],
        alts: { [num(a1 * q ** n)]: 'Usou o expoente n em vez de n − 1: foi um termo além.', [num(a1 * q * (n - 1))]: 'Multiplicou pela razão como se fosse PA. Na PG a razão vai no expoente.', [num(pedeSoma ? an : Sn)]: pedeSoma ? `Esse é só o ${n}º termo, não a soma.` : 'Essa é a soma dos termos, não o termo pedido.', [num(a1 + (n - 1) * q)]: 'Usou a fórmula da PA. Aqui é PG.' },
        certa: pedeSoma ? `Sₙ = ${num(Sn)}.` : `a${n} = ${num(an)}.`,
        resumo: 'PA soma a razão; PG multiplica pela razão. PG: aₙ = a₁·qⁿ⁻¹ e Sₙ = a₁(qⁿ − 1)/(q − 1).'
      },
      hint: pedeSoma ? 'Use Sₙ = a₁(qⁿ − 1)/(q − 1).' : 'Na PG, cada termo é o anterior vezes a razão: aₙ = a₁·qⁿ⁻¹.' };
  }),
  fam(M, ['Sequências', 'Progressão aritmética'], 'enem', 3, 100, r => {
    const a1 = r.int(5, 60), d = r.int(2, 15), n = r.int(8, 30);
    const an = a1 + (n - 1) * d, S = (a1 + an) * n / 2;
    const quem = r.pick(['Um atleta', 'Uma estudante', 'Um ciclista', 'Uma nadadora']);
    const und = r.pick([['minutos de treino', 'minutos'], ['páginas lidas', 'páginas'], ['quilômetros pedalados', 'km']]);
    const o = opcoes(r, `${num(S)} ${und[1]}`, [num(an * n), num(an), num(a1 * n), num(S + d * n), num((a1 + an) * (n - 1) / 2)].map(x => `${x} ${und[1]}`));
    return o && { ...o, statement: `${quem} fez ${a1} ${und[0]} no 1º dia e, a cada dia, aumentou ${d} ${und[1]} em relação ao dia anterior. Qual foi o total acumulado nos ${n} primeiros dias?`,
      explanation: `É uma PA: a₁ = ${a1}, r = ${d}. a${n} = ${a1} + ${n - 1}·${d} = ${an}. Soma: (a₁ + aₙ)·n/2 = (${a1} + ${an})·${n}/2 = ${num(S)}.`,
      res: {
        pede: `O total somado nos ${n} primeiros dias.`,
        saber: 'Quando se aumenta sempre a **mesma quantidade**, temos uma **progressão aritmética** (PA). A soma de uma PA é (primeiro + último) × quantidade ÷ 2.',
        passos: [
          ['Ache o último termo.', `a${n} = ${a1} + (${n} − 1)·${d} = ${an}.`, `Do 1º ao ${n}º dia, o aumento de ${d} acontece ${n - 1} vezes (no 1º dia ainda não houve aumento).`],
          ['Use a soma da PA.', `S = (${a1} + ${an}) · ${n} ÷ 2 = **${num(S)}**.`, `Truque de Gauss: o 1º + o último dá ${a1 + an}; o 2º + o penúltimo também. Há ${n}/2 pares assim, então a soma é ${a1 + an} × ${n}/2.`]
        ],
        alts: { [`${num(an * n)} ${und[1]}`]: 'Multiplicou o último termo pela quantidade, como se todos os dias tivessem o valor do último.', [`${num(an)} ${und[1]}`]: `Esse é só o valor do ${n}º dia, não o total.`, [`${num(a1 * n)} ${und[1]}`]: 'Considerou que todos os dias tiveram o valor do 1º dia, sem os aumentos.', [`${num((a1 + an) * (n - 1) / 2)} ${und[1]}`]: `Usou ${n - 1} na fórmula da soma. Ali vai o número de termos, ${n}.` },
        certa: `S = (${a1} + ${an}) · ${n}/2 = ${num(S)}.`,
        resumo: 'PA: aₙ = a₁ + (n − 1)·r e Sₙ = (a₁ + aₙ)·n/2.'
      },
      hint: 'Ache o último termo e use Sₙ = (a₁ + aₙ)·n/2.' };
  }),
  fam(M, ['Análise combinatória', 'Combinações'], 'enem', 3, 100, r => {
    const n = r.int(5, 14), k = r.int(2, Math.min(5, n - 2));
    const grupo = r.pick([['funcionários', 'uma comissão'], ['alunos', 'uma equipe'], ['jogadores', 'um time de treino'], ['sabores', 'uma pizza'], ['livros', 'um kit de leitura']]);
    const certo = C(n, k), A = certo * fat(k);
    const o = opcoes(r, num(certo), [num(A), num(n * k), num(C(n, k - 1)), num(C(n, k + 1)), num(certo * 2), num(n ** k)]);
    return o && { ...o, statement: `De um grupo de ${n} ${grupo[0]}, serão escolhidos ${k} para formar ${grupo[1]}, sem distinção de função entre eles. De quantas maneiras diferentes isso pode ser feito?`,
      explanation: `A ordem não importa, então é combinação: C(${n}, ${k}) = ${n}!/(${k}!·${n - k}!) = ${num(certo)}. Se a ordem importasse (cargos diferentes), seriam ${num(A)} arranjos.`,
      res: {
        pede: `De quantas formas escolher ${k} de ${n}, sem importar a ordem.`,
        saber: 'Se trocar a ordem dos escolhidos **não muda** o grupo, é **combinação**: C(n, k) = n!/(k!(n − k)!). Se a ordem importa (cargos diferentes), é arranjo.',
        passos: [
          ['Decida se a ordem importa.', 'Não há funções diferentes: escolher Ana e Bruno é o mesmo que Bruno e Ana. É combinação.'],
          ['Conte como se a ordem importasse.', `${Array.from({ length: k }, (_, x) => n - x).join(' × ')} = ${num(A)}.`, `Para a 1ª vaga há ${n} opções, para a 2ª há ${n - 1}, e assim por diante.`],
          ['Descarte as repetições.', `Cada grupo foi contado ${k}! = ${fat(k)} vezes (as ordens possíveis). ${num(A)} ÷ ${fat(k)} = **${num(certo)}**.`, `O mesmo grupo de ${k} pessoas aparece em ${fat(k)} ordens diferentes na contagem anterior. Como só queremos o grupo, dividimos.`]
        ],
        alts: { [num(A)]: 'Esse é o número de **arranjos**: valeria se a ordem importasse.', [num(n * k)]: 'Multiplicar n por k não conta as escolhas corretamente.', [num(certo * 2)]: 'O dobro do certo: não descontou todas as repetições.', [num(n ** k)]: 'Permitiu escolher a mesma pessoa mais de uma vez.' },
        certa: `C(${n}, ${k}) = ${num(certo)}.`,
        resumo: 'Ordem importa: arranjo. Ordem não importa: combinação = arranjo ÷ k!.'
      },
      hint: 'Trocar a ordem dos escolhidos gera o mesmo grupo? Então use combinação.' };
  }),
  fam(M, ['Probabilidade', 'Probabilidade condicional e eventos sucessivos'], 'enem', 4, 100, r => {
    const a = r.int(2, 9), b = r.int(2, 9), t = a + b;
    const cor = r.pick([['vermelhas', 'azuis', 'bolas'], ['premiadas', 'sem prêmio', 'fichas'], ['de chocolate', 'de morango', 'balas']]);
    const certo = frac(a * (a - 1), t * (t - 1));
    const o = opcoes(r, certo, [frac(a * a, t * t), frac(a, t), frac(a - 1, t - 1), frac(2 * a, t), frac(a * b, t * (t - 1)), frac(a * (a - 1), t * t)]);
    return o && { ...o, statement: `Uma caixa tem ${a} ${cor[2]} ${cor[0]} e ${b} ${cor[2]} ${cor[1]}, todas iguais ao toque. Retiram-se duas, uma após a outra, sem reposição. Qual é a probabilidade de as duas serem ${cor[0]}?`,
      explanation: `1ª retirada: ${a}/${t}. Sem reposição, sobram ${a - 1} ${cor[0]} em ${t - 1}: ${a - 1}/${t - 1}. P = ${a}/${t} · ${a - 1}/${t - 1} = ${certo}.`,
      res: {
        pede: `A chance de tirar duas ${cor[2]} ${cor[0]} seguidas, sem devolver a primeira.`,
        saber: 'Em eventos **sucessivos**, multiplicamos as probabilidades de cada etapa. **Sem reposição**, a caixa muda depois da 1ª retirada: fica com uma a menos.',
        passos: [
          ['1ª retirada.', `${a} ${cor[0]} em ${t}: ${a}/${t}.`],
          ['2ª retirada (a caixa mudou).', `Sobram ${a - 1} ${cor[0]} em ${t - 1}: ${a - 1}/${t - 1}.`, `Como a 1ª não voltou para a caixa, há uma ${cor[0].replace(/s$/, '')} a menos **e** uma bola a menos no total.`],
          ['Multiplique.', `${a}/${t} · ${a - 1}/${t - 1} = **${certo}**.`]
        ],
        alts: { [frac(a * a, t * t)]: 'Esse seria o resultado **com reposição** (a 1ª volta para a caixa).', [frac(a, t)]: 'Essa é a chance de só uma retirada.', [frac(a - 1, t - 1)]: 'Essa é só a chance da 2ª retirada.', [frac(a * (a - 1), t * t)]: 'Mudou o numerador, mas esqueceu que o total também diminui.' },
        certa: `${a}/${t} · ${a - 1}/${t - 1} = ${certo}.`,
        resumo: 'Etapas seguidas: multiplique. Sem reposição: diminua 1 nos favoráveis e no total a partir da 2ª retirada.'
      },
      hint: 'Multiplique as probabilidades de cada etapa, lembrando que a caixa muda depois da 1ª retirada.' };
  }),
  fam(M, ['Matrizes e determinantes', 'Determinantes'], 'medio', 4, 120, r => {
    const m = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => r.int(-3, 5)));
    const [[a, b, c], [d, e, f], [g, h, i]] = m;
    const det = a * e * i + b * f * g + c * d * h - c * e * g - a * f * h - b * d * i;
    const diag = a * e * i, s = a * e * i + b * f * g + c * d * h;
    const o = opcoes(r, num(det), [num(-det), num(diag), num(s), num(det + 2), num(det - 2), num(a * e - b * d)]);
    const lin = l => '[ ' + l.map(x => (x < 0 ? '−' + Math.abs(x) : String(x)).padStart(2, ' ')).join('  ') + ' ]';
    return o && { ...o, statement: `Calcule o determinante da matriz:\n\n${m.map(lin).join('\n')}`,
      explanation: `Pela regra de Sarrus: ${pp(a)}·${pp(e)}·${pp(i)} + ${pp(b)}·${pp(f)}·${pp(g)} + ${pp(c)}·${pp(d)}·${pp(h)} − ${pp(c)}·${pp(e)}·${pp(g)} − ${pp(a)}·${pp(f)}·${pp(h)} − ${pp(b)}·${pp(d)}·${pp(i)} = ${num(s)} − ${num(c * e * g + a * f * h + b * d * i)} = ${num(det)}.`,
      res: {
        pede: 'O determinante da matriz 3×3.',
        saber: '**Regra de Sarrus** (só para 3×3): repita as duas primeiras colunas à direita. Some os produtos das 3 diagonais que descem para a direita e subtraia os produtos das 3 que sobem.',
        passos: [
          ['Diagonais principais (somam).', `${pp(a)}·${pp(e)}·${pp(i)} + ${pp(b)}·${pp(f)}·${pp(g)} + ${pp(c)}·${pp(d)}·${pp(h)} = ${num(s)}.`, 'Depois de copiar as duas primeiras colunas ao lado, desenhe três setas descendo da esquerda para a direita, começando nas três primeiras colunas da 1ª linha.'],
          ['Diagonais secundárias (subtraem).', `${pp(c)}·${pp(e)}·${pp(g)} + ${pp(a)}·${pp(f)}·${pp(h)} + ${pp(b)}·${pp(d)}·${pp(i)} = ${num(c * e * g + a * f * h + b * d * i)}.`, 'Agora as setas sobem da esquerda para a direita (ou descem da direita para a esquerda). O resultado delas entra com sinal de menos.'],
          ['Subtraia.', `${num(s)} − ${num(c * e * g + a * f * h + b * d * i)} = **${num(det)}**.`]
        ],
        alts: { [num(-det)]: 'O sinal está trocado: subtraiu na ordem errada.', [num(diag)]: 'Esse é só o produto da diagonal principal.', [num(s)]: 'Somou as diagonais principais, mas esqueceu de subtrair as secundárias.', [num(a * e - b * d)]: 'Calculou o determinante só do canto 2×2.' },
        certa: `det = ${num(s)} − ${num(c * e * g + a * f * h + b * d * i)} = ${num(det)}.`,
        resumo: 'Sarrus: (soma das descidas) − (soma das subidas). Cuidado com os sinais dos números negativos: use parênteses.'
      },
      hint: 'Repita as duas primeiras colunas ao lado e use a regra de Sarrus.' };
  }),
  fam(M, ['Números complexos', 'Operações com complexos'], 'medio', 4, 120, r => {
    const a = nz(r, -6, 6), b = nz(r, -6, 6), c = nz(r, -6, 6), d = nz(r, -6, 6);
    const re = a * c - b * d, im = a * d + b * c;
    const z = (x, y) => `${num(x)} ${y < 0 ? '−' : '+'} ${Math.abs(y) === 1 ? '' : Math.abs(y)}i`;
    const o = opcoes(r, z(re, im), [z(a * c + b * d, im), z(re, a * d - b * c), z(a * c, b * d), z(-re, im), z(re, -im), z(a + c, b + d)]);
    return o && { ...o, statement: `Sendo i a unidade imaginária (i² = −1), o produto (${z(a, b)})·(${z(c, d)}) é igual a:`,
      explanation: `Aplicando a distributiva: ${pp(a)}·${pp(c)} + ${pp(a)}·${pp(d)}i + ${pp(b)}·${pp(c)}i + ${pp(b)}·${pp(d)}i². Como i² = −1, a parte real é ${num(a * c)}${sinal(-b * d)} = ${num(re)} e a parte imaginária é ${num(a * d + b * c)}i. Resultado: ${z(re, im)}.`,
      res: {
        pede: 'O resultado da multiplicação dos dois números complexos.',
        saber: 'Multiplicamos complexos como se fossem expressões com x, usando a **distributiva** ("chuveirinho"). No fim, trocamos **i² por −1**.',
        passos: [
          ['Faça a distributiva.', `${pp(a)}·${pp(c)} + ${pp(a)}·${pp(d)}i + ${pp(b)}·${pp(c)}i + ${pp(b)}·${pp(d)}i².`, 'Cada termo do 1º parêntese multiplica cada termo do 2º: são 4 produtos.'],
          ['Troque i² por −1.', `${pp(b)}·${pp(d)}i² = ${num(-b * d)}.`, 'Como i² = −1, o último termo deixa de ter i e muda de sinal. Ele vai para a parte real.'],
          ['Junte real com real e imaginário com imaginário.', `Real: ${num(a * c)}${sinal(-b * d)} = ${num(re)}. Imaginária: ${num(a * d)}${sinal(b * c)} = ${num(im)}. Resultado: **${z(re, im)}**.`]
        ],
        alts: { [z(a * c + b * d, im)]: 'Esqueceu que i² = −1: o termo bdi² entrou com sinal positivo.', [z(a * c, b * d)]: 'Multiplicou só parte real com parte real e imaginária com imaginária. Faltaram os termos cruzados.', [z(a + c, b + d)]: 'Isso é a **soma** dos complexos, não o produto.', [z(re, -im)]: 'A parte imaginária está com o sinal trocado (esse é o conjugado do resultado).' },
        certa: `(${z(a, b)})·(${z(c, d)}) = ${z(re, im)}.`,
        resumo: '(a + bi)(c + di) = (ac − bd) + (ad + bc)i. Nunca esqueça que i² = −1.'
      },
      hint: 'Multiplique como polinômios e troque i² por −1.' };
  }),
  fam(M, ['Números complexos', 'Módulo'], 'medio', 3, 60, r => {
    const [p, q, h] = r.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10], [7, 24, 25], [9, 12, 15], [12, 16, 20], [20, 21, 29]]);
    const sa = r.pick([1, -1]), sb = r.pick([1, -1]), troca = r.chance(0.5);
    const [a, b] = troca ? [q * sa, p * sb] : [p * sa, q * sb];
    const o = opcoes(r, num(h), [num(Math.abs(a) + Math.abs(b)), num(h * h), num(Math.abs(a - b)), num(h + 1), num(Math.round(Math.sqrt(Math.abs(a) + Math.abs(b)) * 10) / 10)]);
    return o && { ...o, statement: `Qual é o módulo do número complexo z = ${num(a)} ${b < 0 ? '−' : '+'} ${Math.abs(b)}i?`,
      explanation: `|z| = √(a² + b²) = √(${a * a} + ${b * b}) = √${h * h} = ${h}.`, res: {
        pede: 'O módulo de z, que é a distância do ponto até a origem no plano.',
        saber: 'O complexo a + bi é o ponto (a, b) no plano. O **módulo** é a distância até a origem: |z| = √(a² + b²). É o teorema de Pitágoras.',
        passos: [
          ['Eleve as partes ao quadrado.', `${num(a)}² = ${a * a} e ${num(b)}² = ${b * b}.`, 'Os sinais não importam aqui: qualquer número ao quadrado fica positivo.'],
          ['Some e tire a raiz.', `√(${a * a} + ${b * b}) = √${h * h} = **${h}**.`]
        ],
        alts: { [num(Math.abs(a) + Math.abs(b))]: 'Somou as partes direto. Precisa elevar ao quadrado, somar e tirar a raiz.', [num(h * h)]: 'Esqueceu de tirar a raiz quadrada no fim.', [num(Math.abs(a - b))]: 'Subtraiu as partes, o que não dá a distância.' },
        certa: `|z| = √${h * h} = ${h}.`,
        resumo: '|a + bi| = √(a² + b²). Trios pitagóricos (3, 4, 5), (5, 12, 13) aparecem muito.'
      },
        hint: '|a + bi| = √(a² + b²): é a distância do ponto (a, b) até a origem.' };
  }),
  fam(M, ['Geometria analítica', 'Distância entre pontos'], 'medio', 3, 100, r => {
    const [p, q, h] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 6, 10], [4, 3, 5], [12, 5, 13], [9, 12, 15]]);
    const x1 = r.int(-6, 6), y1 = r.int(-6, 6), x2 = x1 + p * r.pick([1, -1]), y2 = y1 + q * r.pick([1, -1]);
    const P = (x, y) => `(${num(x)}, ${num(y)})`;
    const o = opcoes(r, num(h), [num(p + q), num(h * h), num(Math.abs(x2 + x1) + Math.abs(y2 + y1)), num(h + 2), num(Math.abs(p - q) || 7)]);
    return o && { ...o, statement: `No plano cartesiano, qual é a distância entre os pontos A${P(x1, y1)} e B${P(x2, y2)}?`,
      explanation: `d = √[(x₂ − x₁)² + (y₂ − y₁)²] = √(${p}² + ${q}²) = √${h * h} = ${h}.`, res: {
        pede: 'A distância em linha reta entre A e B.',
        saber: 'Ligando A e B e traçando uma linha horizontal e uma vertical, forma-se um **triângulo retângulo**. Os catetos são Δx e Δy; a distância é a hipotenusa: d = √(Δx² + Δy²).',
        passos: [
          ['Calcule Δx e Δy.', `Δx = ${num(x2)} − (${num(x1)}) = ${num(x2 - x1)}; Δy = ${num(y2)} − (${num(y1)}) = ${num(y2 - y1)}.`, 'Δ (delta) quer dizer "variação": quanto andou na horizontal e quanto andou na vertical de A até B.'],
          ['Use Pitágoras.', `d = √(${p}² + ${q}²) = √${h * h} = **${h}**.`]
        ],
        alts: { [num(p + q)]: 'Somou Δx e Δy. Esse é o caminho "em L", maior que a linha reta.', [num(h * h)]: 'Esqueceu de tirar a raiz quadrada.', [num(Math.abs(x2 + x1) + Math.abs(y2 + y1))]: 'Somou as coordenadas em vez de subtrair.' },
        certa: `d = √(${p}² + ${q}²) = ${h}.`,
        resumo: 'Distância entre pontos = √(Δx² + Δy²). É Pitágoras no plano.'
      },
        hint: 'A distância é a hipotenusa de um triângulo retângulo com catetos Δx e Δy.' };
  }),
  fam(M, ['Geometria analítica', 'Equação da reta'], 'medio', 3, 100, r => {
    const m = nz(r, -5, 5), n = r.int(-9, 9), x1 = r.int(-4, 3), x2 = x1 + r.int(1, 4);
    const y1 = m * x1 + n, y2 = m * x2 + n;
    const eq = (a, b) => `y = ${termo(a, 'x', true)}${b ? sinal(b) : ''}`;
    const o = opcoes(r, eq(m, n), [eq(-m, n), eq(m, -n), eq(n || 1, m), eq(m + 1, n - x1), eq(m, n + 1), eq(2 * m, n)]);
    return o && { ...o, statement: `Qual é a equação da reta que passa pelos pontos (${num(x1)}, ${num(y1)}) e (${num(x2)}, ${num(y2)})?`,
      explanation: `Coeficiente angular: m = (${num(y2)} − ${num(y1)})/(${num(x2)} − ${num(x1)}) = ${num(m)}. Substituindo (${num(x1)}, ${num(y1)}) em y = ${num(m)}x + n: n = ${num(n)}. Logo, ${eq(m, n)}.`,
      res: {
        pede: 'A equação y = mx + n da reta que passa pelos dois pontos.',
        saber: 'Na reta y = mx + n, **m** é a inclinação (quanto y sobe quando x aumenta 1) e **n** é onde a reta corta o eixo y. m = Δy/Δx.',
        passos: [
          ['Calcule a inclinação m.', `m = (${num(y2)} − ${num(y1)})/(${num(x2)} − ${num(x1)}) = ${num(y2 - y1)}/${num(x2 - x1)} = ${num(m)}.`, `De um ponto para o outro, x andou ${num(x2 - x1)} e y andou ${num(y2 - y1)}. Para cada 1 em x, y muda ${num(m)}.`],
          ['Ache n usando um dos pontos.', `${num(y1)} = ${num(m)}·(${num(x1)}) + n ⇒ n = ${num(n)}.`],
          ['Escreva a equação.', `**${eq(m, n)}**.`]
        ],
        alts: { [eq(-m, n)]: 'A inclinação está com o sinal trocado: confira a ordem da subtração em Δy/Δx.', [eq(m, -n)]: 'O termo n está com sinal trocado.', [eq(2 * m, n)]: 'A inclinação ficou dobrada.' },
        certa: `m = ${num(m)} e n = ${num(n)}.`,
        resumo: 'm = Δy/Δx; depois troque um ponto em y = mx + n para achar n. Confira com o outro ponto.'
      },
      hint: 'Calcule m = Δy/Δx e depois use um dos pontos para achar o termo independente.' };
  }),
  fam(M, ['Geometria', 'Círculo e circunferência'], 'enem', 2, 100, r => {
    const raio = r.int(2, 40), pi = r.pick([3, 3.14]), pedeArea = r.chance(0.5);
    const obj = r.pick(['uma praça circular', 'uma mesa redonda', 'um canteiro circular', 'uma pista circular', 'uma pizza']);
    const certo = pedeArea ? pi * raio * raio : 2 * pi * raio;
    const u = pedeArea ? 'm²' : 'm';
    const o = opcoes(r, `${num(certo)} ${u}`, [pi * raio, pedeArea ? 2 * pi * raio : pi * raio * raio, pi * 4 * raio * raio, 2 * raio * raio, certo * 2].map(x => `${num(x)} ${u}`));
    return o && { ...o, statement: `${obj[0].toUpperCase() + obj.slice(1)} tem raio de ${raio} m. Usando π = ${num(pi)}, ${pedeArea ? 'qual é a sua área?' : 'qual é o comprimento da sua borda (circunferência)?'}`,
      explanation: pedeArea ? `A = π·r² = ${num(pi)}·${raio}² = ${num(certo)} m².` : `C = 2·π·r = 2·${num(pi)}·${raio} = ${num(certo)} m.`,
      res: {
        pede: pedeArea ? 'A área (o espaço dentro) do círculo.' : 'O comprimento da borda (a volta) do círculo.',
        saber: 'No círculo de raio r: **área** = π·r² (o que cobre por dentro) e **comprimento da circunferência** = 2·π·r (a volta). O diâmetro é 2r.',
        passos: pedeArea ? [
          ['Eleve o raio ao quadrado.', `${raio}² = ${raio * raio}.`, 'Só o raio vai ao quadrado, não o π.'],
          ['Multiplique por π.', `${num(pi)} × ${raio * raio} = **${num(certo)} m²**.`]
        ] : [
          ['Multiplique 2 por π e pelo raio.', `2 × ${num(pi)} × ${raio} = **${num(certo)} m**.`, `2·r é o diâmetro (${2 * raio} m). A volta é um pouco mais que 3 diâmetros: π ≈ 3,14.`]
        ],
        alts: { [`${num(pi * raio)} ${u}`]: pedeArea ? 'Esqueceu de elevar o raio ao quadrado.' : 'Esqueceu o 2 da fórmula 2·π·r (isso é meia volta).', [`${num(pedeArea ? 2 * pi * raio : pi * raio * raio)} ${u}`]: pedeArea ? 'Esse é o comprimento da borda, não a área.' : 'Essa é a área, não o comprimento da borda.', [`${num(pi * 4 * raio * raio)} ${u}`]: 'Usou o diâmetro no lugar do raio na fórmula da área.', [`${num(certo * 2)} ${u}`]: 'O dobro do certo.' },
        certa: pedeArea ? `A = ${num(pi)} × ${raio}² = ${num(certo)} m².` : `C = 2 × ${num(pi)} × ${raio} = ${num(certo)} m.`,
        resumo: 'Área: π·r² (m²). Volta: 2·π·r (m). Se der o diâmetro, divida por 2 antes.'
      },
      hint: pedeArea ? 'Área do círculo: π·r².' : 'Comprimento da circunferência: 2·π·r.' };
  }),
  fam(M, ['Trigonometria', 'Trigonometria no triângulo retângulo'], 'enem', 3, 100, r => {
    const ang = r.pick([30, 45, 60]), hip = r.int(2, 30) * 2;
    const s = { 30: 0.5, 45: 0.7, 60: 0.85 }[ang], c = { 30: 0.85, 45: 0.7, 60: 0.5 }[ang];
    const ctx = r.pick([['Uma rampa', 'a altura que ela vence'], ['Uma escada apoiada num muro', 'a altura que o topo da escada alcança'], ['Um cabo esticado do alto de uma torre ao chão', 'a altura da torre']]);
    const alt = r2(hip * s);
    const o = opcoes(r, `${num(alt)} m`, [hip * c, hip / s, hip * 0.5 === alt ? hip * 0.6 : hip * 0.5, hip, hip * s * 2].map(x => `${num(r2(x))} m`));
    return o && { ...o, statement: `${ctx[0]} tem ${hip} m de comprimento e forma um ângulo de ${ang}° com o chão. Usando sen ${ang}° ≈ ${num(s)} e cos ${ang}° ≈ ${num(c)}, ${ctx[1]} é de aproximadamente:`,
      explanation: `A altura é o cateto oposto ao ângulo: altura = comprimento × sen ${ang}° = ${hip} × ${num(s)} = ${num(alt)} m.`,
      res: {
        pede: 'A altura alcançada, que é o lado do triângulo oposto ao ângulo com o chão.',
        saber: 'No triângulo retângulo: **seno** = cateto oposto ÷ hipotenusa; **cosseno** = cateto adjacente ÷ hipotenusa. Então cateto oposto = hipotenusa × seno.',
        passos: [
          ['Identifique os lados.', `Hipotenusa = ${hip} m (a peça inclinada). A altura é o cateto **oposto** ao ângulo de ${ang}°.`, 'O ângulo fica no chão. O lado "em frente" a ele, do outro lado do triângulo, é a altura: por isso é o oposto. O chão é o adjacente (encosta no ângulo).'],
          ['Use o seno.', `altura = ${hip} × sen ${ang}° = ${hip} × ${num(s)} = **${num(alt)} m**.`]
        ],
        alts: { [`${num(r2(hip * c))} m`]: 'Usou o cosseno: isso dá a distância no chão (cateto adjacente), não a altura.', [`${num(r2(hip / s))} m`]: 'Dividiu pelo seno em vez de multiplicar.', [`${num(r2(hip))} m`]: 'Esse é o comprimento da peça inclinada (hipotenusa).' },
        certa: `${hip} × ${num(s)} = ${num(alt)} m.`,
        resumo: 'SOH-CAH-TOA: Seno = Oposto/Hipotenusa; Cosseno = Adjacente/Hipotenusa; Tangente = Oposto/Adjacente.'
      },
      hint: 'Cateto oposto = hipotenusa × seno; cateto adjacente = hipotenusa × cosseno.' };
  }),
  fam(M, ['Álgebra', 'Inequações do 1º grau'], 'enem', 3, 100, r => {
    const fA = r.int(1, 6) * 10, pA = r.int(8, 20) / 2, pB = r.int(2, Math.floor(pA * 2) - 2) / 2, fB = fA + r.int(4, 40) * 5;
    const lim = (fB - fA) / (pA - pB), x = Math.floor(lim) + 1;
    if (x < 3) return null;
    const serv = r.pick([['academia', 'aulas avulsas'], ['locadora de carros', 'quilômetros'], ['plano de celular', 'gigabytes extras'], ['estacionamento', 'horas']]);
    const o = opcoes(r, `${x}`, [x - 1, x + 1, Math.round(fB / pB), Math.round(lim / 2) || x + 3, x + 5].map(String));
    return o && { ...o, statement: `Uma ${serv[0]} oferece dois planos: A, com taxa fixa de ${brl(fA)} e ${brl(pA)} por unidade, e B, com taxa fixa de ${brl(fB)} e ${brl(pB)} por unidade (as unidades são ${serv[1]}). A partir de quantas unidades o plano B passa a ser mais barato?`,
      explanation: `B < A ⇔ ${num(fB)} + ${num(pB)}x < ${num(fA)} + ${num(pA)}x ⇔ ${num(r2(pA - pB))}x > ${num(fB - fA)} ⇔ x > ${num(r2(lim))}. O menor número inteiro é ${x}.`,
      res: {
        pede: 'O menor número de unidades em que o plano B fica mais barato que o A.',
        saber: 'Cada plano tem custo = taxa fixa + preço × unidades. Comparar planos é montar uma **inequação** (desigualdade) e isolar x, como numa equação.',
        passos: [
          ['Escreva os custos.', `A = ${num(fA)} + ${num(pA)}x; B = ${num(fB)} + ${num(pB)}x.`],
          ['Monte a desigualdade B < A.', `${num(fB)} + ${num(pB)}x < ${num(fA)} + ${num(pA)}x.`],
          ['Isole x.', `${num(r2(pA - pB))}x > ${num(fB - fA)} ⇒ x > ${num(r2(lim))}.`, `Passe os termos com x para um lado e os números para o outro. O plano B começa mais caro (taxa maior), mas cada unidade é mais barata, então ele "alcança" o A depois de umas unidades.`],
          ['Escolha o menor inteiro.', `O primeiro número inteiro maior que ${num(r2(lim))} é **${x}**.`]
        ],
        alts: { [String(x - 1)]: `Com ${x - 1} unidades, o plano B ainda não é mais barato (x precisa ser maior que ${num(r2(lim))}).`, [String(x + 1)]: `Com ${x + 1} unidades B já é mais barato, mas isso começa antes, em ${x}.` },
        certa: `x > ${num(r2(lim))}, então o menor inteiro é ${x}.`,
        resumo: 'Comparar planos: iguale (ou compare) os custos e isole x. Depois arredonde para o inteiro que faz sentido.'
      },
      hint: 'Monte a desigualdade custo B < custo A e isole x.' };
  }),
  fam(M, ['Aritmética', 'MMC e MDC'], 'fundamental', 2, 100, r => {
    const a = r.pick([8, 10, 12, 15, 18, 20, 24, 30, 36, 40, 45]), b = r.pick([6, 9, 12, 14, 16, 20, 25, 27, 35, 42]); if (a === b) return null;
    const mmc = a * b / gcd(a, b), h0 = r.int(6, 9), tot = h0 * 60 + mmc;
    const hora = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}h${String(m % 60).padStart(2, '0')}`;
    const o = opcoes(r, hora(tot), [hora(h0 * 60 + a * b), hora(h0 * 60 + a + b), hora(h0 * 60 + gcd(a, b)), hora(h0 * 60 + mmc * 2), hora(h0 * 60 + Math.max(a, b))]);
    return o && { ...o, statement: `Em ${r.pick(CIDADES)}, dois ônibus partem do mesmo terminal: um a cada ${a} minutos e outro a cada ${b} minutos. Se saíram juntos às ${hora(h0 * 60)}, a próxima vez em que sairão juntos será às:`,
      explanation: `Eles coincidem a cada MMC(${a}, ${b}) = ${mmc} minutos. ${hora(h0 * 60)} + ${mmc} min = ${hora(tot)}.`, res: {
        pede: 'Quando os dois ônibus vão sair juntos de novo.',
        saber: 'Coisas que se repetem em intervalos diferentes voltam a coincidir no **MMC** (mínimo múltiplo comum) dos intervalos.',
        passos: [
          ['Liste os horários de cada um (em minutos depois da saída).', `${a}: ${[1, 2, 3, 4].map(x => a * x).join(', ')}… / ${b}: ${[1, 2, 3, 4].map(x => b * x).join(', ')}…`, 'O 1º ônibus sai nos múltiplos de ' + a + ' e o 2º nos múltiplos de ' + b + '. O primeiro número que aparece nas duas listas é quando saem juntos.'],
          ['Ache o MMC.', `MMC(${a}, ${b}) = ${mmc} minutos.`],
          ['Some ao horário inicial.', `${hora(h0 * 60)} + ${mmc} min = **${hora(tot)}**.`]
        ],
        alts: { [hora(h0 * 60 + a * b)]: `Multiplicou ${a} × ${b}. Isso é um múltiplo comum, mas não o **menor**.`, [hora(h0 * 60 + a + b)]: 'Somou os intervalos. Isso não garante que os dois saiam juntos.', [hora(h0 * 60 + gcd(a, b))]: 'Usou o MDC. Para coincidências futuras, é o MMC.' },
        certa: `MMC = ${mmc} min: ${hora(tot)}.`,
        resumo: 'Repetições que voltam a coincidir: MMC. Dividir em partes iguais, o maior possível: MDC.'
      },
        hint: 'Eventos que se repetem e voltam a coincidir: use o MMC.' };
  }),
  fam(M, ['Aritmética', 'MMC e MDC'], 'fundamental', 2, 100, r => {
    const g = r.pick([5, 6, 8, 10, 12, 15, 20, 25]), p = r.int(2, 9), q = r.int(2, 9); if (gcd(p, q) !== 1) return null;
    const a = g * p, b = g * q, pedeQtd = r.chance(0.5);
    const mat = r.pick(['fitas', 'tábuas', 'barras de ferro', 'tiras de couro', 'cordas']);
    const certo = pedeQtd ? `${p + q} pedaços` : `${g} cm`;
    const ds = pedeQtd ? [p * q, a + b, p + q + 2, g, Math.round((a + b) / 2)].map(x => `${x} pedaços`) : [a * b / g, Math.max(1, Math.round(g / 2)), g * 2, g + 5, Math.abs(a - b) || 3].map(x => `${num(x)} cm`);
    const o = opcoes(r, certo, ds);
    return o && { ...o, statement: `Um artesão tem duas ${mat}, de ${a} cm e ${b} cm. Ele quer cortá-las em pedaços todos do mesmo tamanho, o maior possível, sem sobras. ${pedeQtd ? 'Quantos pedaços terá ao final?' : 'Qual será o tamanho de cada pedaço?'}`,
      explanation: `O maior tamanho que divide as duas é o MDC(${a}, ${b}) = ${g} cm. Pedaços: ${a}/${g} + ${b}/${g} = ${p} + ${q} = ${p + q}.`, res: {
        pede: pedeQtd ? 'Quantos pedaços iguais saem no total.' : 'O tamanho de cada pedaço.',
        saber: 'Cortar em pedaços **iguais**, o **maior possível**, sem sobras: o tamanho do pedaço é o **MDC** (máximo divisor comum) dos comprimentos.',
        passos: [
          ['Ache o MDC.', `MDC(${a}, ${b}) = ${g} cm.`, `O pedaço precisa caber um número exato de vezes nos dois: tem que ser divisor de ${a} e de ${b}. Entre os divisores comuns, pegamos o maior.`],
          ['Conte os pedaços.', `${a} ÷ ${g} = ${p} e ${b} ÷ ${g} = ${q}. Total: ${p + q} pedaços.`]
        ],
        alts: pedeQtd ? { [`${p * q} pedaços`]: 'Multiplicou as quantidades de cada peça; o certo é somar.', [`${a + b} pedaços`]: 'Isso seria cortar em pedaços de 1 cm, que não é o maior tamanho possível.' } : { [`${num(a * b / g)} cm`]: 'Esse é o MMC, não o MDC.' },
        certa: pedeQtd ? `${p} + ${q} = ${p + q} pedaços de ${g} cm.` : `MDC = ${g} cm.`,
        resumo: 'Maior pedaço igual sem sobra: MDC. Próximo encontro de eventos repetidos: MMC.'
      },
        hint: 'O maior pedaço que cabe exatamente nos dois comprimentos é o MDC.' };
  }),
  fam(M, ['Aritmética', 'Divisão proporcional'], 'enem', 2, 100, r => {
    const a = r.int(1, 6), b = r.int(1, 6), c = r.int(1, 6), k = r.int(2, 40) * 100, tot = (a + b + c) * k;
    const [n1, n2, n3] = r.sample(NOMES, 3), quem = r.int(0, 2), partes = [a, b, c], nomes = [n1, n2, n3];
    const certo = partes[quem] * k;
    const o = opcoes(r, brl(certo), [brl(tot / 3), brl(partes[(quem + 1) % 3] * k), brl(partes[quem] * k * 2), brl(r2(tot * partes[quem] / 10)), brl(certo + k)]);
    return o && { ...o, statement: `${n1}, ${n2} e ${n3} investiram num negócio, respectivamente, nas proporções ${a}, ${b} e ${c}. O lucro de ${brl(tot)} será dividido em partes diretamente proporcionais ao que cada um investiu. Quanto receberá ${nomes[quem]}?`,
      explanation: `Total de partes: ${a} + ${b} + ${c} = ${a + b + c}. Cada parte vale ${brl(tot)}/${a + b + c} = ${brl(k)}. ${nomes[quem]} recebe ${partes[quem]} × ${brl(k)} = ${brl(certo)}.`,
      res: {
        pede: `Quanto ${nomes[quem]} recebe do lucro.`,
        saber: '**Divisão proporcional:** quem investiu mais recebe mais, na mesma proporção. Some as proporções para saber em quantas partes iguais o total é dividido.',
        passos: [
          ['Some as partes.', `${a} + ${b} + ${c} = ${a + b + c} partes.`],
          ['Ache o valor de uma parte.', `${brl(tot)} ÷ ${a + b + c} = ${brl(k)}.`, `É como dividir o lucro em ${a + b + c} envelopes iguais. Cada um recebe tantos envelopes quanto sua proporção.`],
          ['Multiplique pela parte da pessoa.', `${partes[quem]} × ${brl(k)} = **${brl(certo)}**.`]
        ],
        alts: { [brl(tot / 3)]: 'Dividiu igualmente entre os três, ignorando quanto cada um investiu.', [brl(partes[(quem + 1) % 3] * k)]: 'Esse é o valor de outro sócio.' },
        certa: `${partes[quem]} × ${brl(k)} = ${brl(certo)}.`,
        resumo: 'Divisão proporcional: total ÷ soma das partes = valor de uma parte; depois multiplique pela parte de cada um.'
      },
      hint: 'Some as proporções, descubra quanto vale uma parte e multiplique.' };
  }),
  fam(M, ['Estatística', 'Média ponderada'], 'enem', 2, 100, r => {
    const pesos = r.pick([[1, 2, 3], [2, 3, 5], [1, 1, 2], [3, 3, 4], [1, 2, 2]]), notas = pesos.map(() => r.int(3, 10) + r.pick([0, 0.5]));
    const sp = pesos.reduce((x, y) => x + y), mp = notas.reduce((s, n, i) => s + n * pesos[i], 0) / sp;
    if (Math.abs(mp * 100 - Math.round(mp * 100)) > 1e-6) return null;
    const ms = notas.reduce((x, y) => x + y) / 3;
    const o = opcoes(r, num(r2(mp)), [num(r2(ms)), num(r2(mp + 0.5)), num(r2(mp - 0.5)), num(r2(notas.reduce((s, n, i) => s + n * pesos[i], 0) / 3)), num(Math.max(...notas))]);
    return o && { ...o, statement: `Em uma escola, a média final é ponderada: prova 1 tem peso ${pesos[0]}, prova 2 tem peso ${pesos[1]} e o trabalho tem peso ${pesos[2]}. ${r.pick(NOMES)} tirou ${num(notas[0])}, ${num(notas[1])} e ${num(notas[2])}, nessa ordem. Qual foi a média final?`,
      explanation: `Média ponderada = (${notas.map((n, i) => `${num(n)}·${pesos[i]}`).join(' + ')})/(${pesos.join(' + ')}) = ${num(notas.reduce((s, n, i) => s + n * pesos[i], 0))}/${sp} = ${num(r2(mp))}.`,
      res: {
        pede: 'A média final, levando em conta que cada avaliação tem um peso diferente.',
        saber: 'Na **média ponderada**, cada nota "vale" tantas vezes quanto o seu peso. Multiplique cada nota pelo peso, some tudo e divida pela **soma dos pesos** (e não pela quantidade de notas).',
        passos: [
          ['Multiplique cada nota pelo peso.', notas.map((n, i) => `${num(n)} × ${pesos[i]} = ${num(n * pesos[i])}`).join('; ') + '.', `É como se a nota de peso ${pesos[2]} fosse escrita ${pesos[2]} vezes na lista.`],
          ['Some os resultados.', `${num(notas.reduce((s, n, i) => s + n * pesos[i], 0))}.`],
          ['Divida pela soma dos pesos.', `${num(notas.reduce((s, n, i) => s + n * pesos[i], 0))} ÷ ${sp} = **${num(r2(mp))}**.`]
        ],
        alts: { [num(r2(ms))]: 'Essa é a média **simples**, que ignora os pesos.', [num(r2(notas.reduce((s, n, i) => s + n * pesos[i], 0) / 3))]: 'Dividiu por 3 (número de notas). Na ponderada, divide-se pela soma dos pesos.', [num(Math.max(...notas))]: 'Essa é só a maior nota.' },
        certa: `Média = ${num(notas.reduce((s, n, i) => s + n * pesos[i], 0))}/${sp} = ${num(r2(mp))}.`,
        resumo: 'Média ponderada = Σ(nota × peso) ÷ Σ(pesos). É assim que muitos vestibulares e o SISU calculam notas.'
      },
      hint: 'Multiplique cada nota pelo seu peso, some e divida pela soma dos pesos.' };
  }),
  fam(M, ['Polinômios', 'Teorema do resto'], 'medio', 4, 120, r => {
    const c = [nz(r, -3, 4), r.int(-5, 5), r.int(-6, 6), r.int(-9, 9)], a = nz(r, -3, 3);
    const P = x => c[0] * x ** 3 + c[1] * x ** 2 + c[2] * x + c[3];
    const pol = `${termo(c[0], 'x³', true)}${termo(c[1], 'x²')}${termo(c[2], 'x')}${c[3] ? sinal(c[3]) : ''}`;
    const v = P(a);
    const o = opcoes(r, num(v), [num(P(-a)), num(c[3]), num(v + a), num(c.reduce((x, y) => x + y)), num(-v || 4), num(v * 2 || 6)]);
    return o && { ...o, statement: `Qual é o resto da divisão do polinômio P(x) = ${pol} por (x ${a < 0 ? '+ ' + Math.abs(a) : '− ' + a})?`,
      explanation: `Pelo teorema do resto, o resto é P(${num(a)}) = ${num(c[0])}·(${num(a)})³${sinal(c[1])}·(${num(a)})²${sinal(c[2])}·(${num(a)})${sinal(c[3])} = ${num(v)}.`,
      res: {
        pede: 'O resto da divisão do polinômio por (x − a), sem fazer a divisão inteira.',
        saber: '**Teorema do resto:** o resto da divisão de P(x) por (x − a) é **P(a)**. Basta trocar x pelo número que zera o divisor.',
        passos: [
          ['Ache o número que zera o divisor.', `x ${a < 0 ? '+ ' + Math.abs(a) : '− ' + a} = 0 ⇒ x = ${num(a)}.`, 'Cuidado com o sinal: (x + 2) zera em x = −2; (x − 2) zera em x = 2.'],
          ['Calcule P nesse número.', `P(${num(a)}) = ${num(c[0])}·(${num(a)})³${sinal(c[1])}·(${num(a)})²${sinal(c[2])}·(${num(a)})${sinal(c[3])} = **${num(v)}**.`, `Calcule potência por potência: (${num(a)})³ = ${num(a ** 3)} e (${num(a)})² = ${num(a ** 2)}. Depois multiplique pelos coeficientes e some.`]
        ],
        alts: { [num(P(-a))]: `Usou x = ${num(-a)}: o sinal do número foi trocado.`, [num(c[3])]: 'Esse é só o termo independente, que seria P(0).', [num(c.reduce((x, y) => x + y))]: 'Essa é a soma dos coeficientes, que é P(1).' },
        certa: `Resto = P(${num(a)}) = ${num(v)}.`,
        resumo: 'Resto da divisão por (x − a) = P(a). Se P(a) = 0, então a é raiz e a divisão é exata.'
      },
      hint: 'O resto da divisão de P(x) por (x − a) é P(a).' };
  }),
  fam(M, ['Polinômios', 'Relações de Girard'], 'medio', 5, 100, r => {
    const a = nz(r, -4, 5), b = r.int(-9, 9), c = r.int(-9, 9), d = nz(r, -12, 12), pede = r.pick(['soma', 'produto', 'soma dos produtos dois a dois']);
    const v = pede === 'soma' ? frac(-b, a) : pede === 'produto' ? frac(-d, a) : frac(c, a);
    const pol = `${termo(a, 'x³', true)}${termo(b, 'x²')}${termo(c, 'x')}${sinal(d)}`;
    const o = opcoes(r, v, [frac(b, a), frac(d, a), frac(-c, a), frac(-b, a), frac(-d, a), frac(c, a), frac(-b - d, a), frac(b + 1, a)]);
    return o && { ...o, statement: `Sejam r₁, r₂ e r₃ as raízes (reais ou complexas) da equação ${pol} = 0. Qual é a ${pede} das raízes?`,
      explanation: `Pelas relações de Girard para ax³ + bx² + cx + d = 0: soma = −b/a, soma dos produtos dois a dois = c/a, produto = −d/a. Aqui a = ${a}, b = ${b}, c = ${c}, d = ${d}, então a ${pede} é ${v}.`,
      res: {
        pede: `A ${pede} das três raízes, sem precisar descobrir cada raiz.`,
        saber: '**Relações de Girard** (ax³ + bx² + cx + d = 0): soma das raízes = −b/a; soma dos produtos dois a dois = c/a; produto das raízes = −d/a. Os sinais alternam: −, +, −.',
        passos: [
          ['Identifique os coeficientes.', `a = ${a}, b = ${b}, c = ${c}, d = ${d}.`],
          ['Use a relação certa.', pede === 'soma' ? `Soma = −b/a = ${num(-b)}/${a} = **${v}**.` : pede === 'produto' ? `Produto = −d/a = ${num(-d)}/${a} = **${v}**.` : `Soma dos produtos dois a dois = c/a = ${c}/${a} = **${v}**.`, 'Para lembrar dos sinais: começa com menos e vai alternando (− para soma, + para dois a dois, − para o produto, no grau 3).']
        ],
        alts: { [frac(b, a)]: pede === 'soma' ? 'Esqueceu o sinal de menos: soma = −b/a.' : 'Usou b no lugar do coeficiente certo.', [frac(d, a)]: pede === 'produto' ? 'Esqueceu o sinal de menos: no grau 3, produto = −d/a.' : 'Usou d no lugar do coeficiente certo.' },
        certa: `A ${pede} das raízes é ${v}.`,
        resumo: 'Grau 3: soma = −b/a; dois a dois = c/a; produto = −d/a.'
      },
      hint: 'Girard: r₁ + r₂ + r₃ = −b/a; r₁r₂ + r₁r₃ + r₂r₃ = c/a; r₁r₂r₃ = −d/a.' };
  }),
  fam(M, ['Geometria analítica', 'Área de triângulo'], 'medio', 4, 100, r => {
    const p = Array.from({ length: 3 }, () => [r.int(-5, 7), r.int(-5, 7)]);
    const D = p[0][0] * (p[1][1] - p[2][1]) + p[1][0] * (p[2][1] - p[0][1]) + p[2][0] * (p[0][1] - p[1][1]);
    if (!D) return null;
    const A = Math.abs(D) / 2;
    const P = ([x, y]) => `(${num(x)}, ${num(y)})`;
    const o = opcoes(r, num(A), [num(Math.abs(D)), num(A + 1), num(A * 4), num(Math.abs(A - 2) || 9), num(A / 2)]);
    return o && { ...o, statement: `Qual é a área do triângulo de vértices A${P(p[0])}, B${P(p[1])} e C${P(p[2])}?`,
      explanation: `A área é |D|/2, onde D é o determinante com as coordenadas: D = ${num(D)}. Área = ${Math.abs(D)}/2 = ${num(A)}.`,
      res: {
        pede: 'A área do triângulo, conhecendo só as coordenadas dos vértices.',
        saber: 'A área do triângulo com vértices (x₁, y₁), (x₂, y₂), (x₃, y₃) é |D| ÷ 2, em que D = x₁(y₂ − y₃) + x₂(y₃ − y₁) + x₃(y₁ − y₂). É o determinante das coordenadas.',
        passos: [
          ['Calcule D.', `D = ${num(p[0][0])}·(${num(p[1][1])} − ${pp(p[2][1])}) + ${num(p[1][0])}·(${num(p[2][1])} − ${pp(p[0][1])}) + ${num(p[2][0])}·(${num(p[0][1])} − ${pp(p[1][1])}) = ${num(D)}.`, 'Cada x é multiplicado pela diferença entre os y dos outros dois pontos, seguindo a ordem A, B, C. Use parênteses nos negativos.'],
          ['Tire o módulo e divida por 2.', `Área = |${num(D)}| ÷ 2 = **${num(A)}**.`, 'O módulo tira o sinal (área não pode ser negativa). O ÷ 2 aparece porque o determinante dá a área de um paralelogramo, que é o dobro do triângulo.']
        ],
        alts: { [num(Math.abs(D))]: 'Esqueceu de dividir por 2.', [num(A * 4)]: 'Quatro vezes o certo: erro no cálculo de D.', [num(A / 2)]: 'Dividiu por 2 duas vezes.' },
        certa: `Área = |${num(D)}|/2 = ${num(A)}.`,
        resumo: 'Área do triângulo por coordenadas = |D|/2. Se D = 0, os três pontos estão alinhados.'
      },
      hint: 'Monte o determinante com x, y e 1 de cada vértice; a área é metade do módulo.' };
  }),
  fam(M, ['Matemática financeira', 'Lucro e prejuízo'], 'enem', 2, 100, r => {
    const custo = r.int(4, 80) * 5, p = r.pick([10, 20, 25, 30, 40, 50, 60]), venda = r2(custo * (1 + p / 100));
    const item = r.pick(['um bolo de pote', 'uma camiseta estampada', 'um vaso de planta', 'uma capinha de celular', 'um kit de maquiagem']);
    const o = opcoes(r, brl(venda), [brl(custo + p), brl(r2(custo * p / 100)), brl(r2(custo / (1 - p / 100))), brl(r2(custo * (1 + p / 1000))), brl(r2(venda + 10))]);
    return o && { ...o, statement: `${r.pick(NOMES)} gasta ${brl(custo)} para produzir ${item} e quer ter lucro de ${p}% sobre o custo. Por quanto deve vender cada unidade?`,
      explanation: `Lucro: ${p}% de ${brl(custo)} = ${brl(r2(custo * p / 100))}. Preço de venda: ${brl(custo)} × ${num(1 + p / 100)} = ${brl(venda)}.`, res: {
        pede: `O preço de venda que dá lucro de ${p}% sobre o custo.`,
        saber: 'Lucro sobre o custo: preço de venda = custo + lucro = custo × (1 + taxa). Se o lucro é de x%, o preço é (100 + x)% do custo.',
        passos: [
          ['Calcule o lucro em reais.', `${p}% de ${brl(custo)} = ${brl(r2(custo * p / 100))}.`],
          ['Some ao custo.', `${brl(custo)} + ${brl(r2(custo * p / 100))} = **${brl(venda)}**.`, `Atalho: ${brl(custo)} × ${num(1 + p / 100)} dá o mesmo resultado direto.`]
        ],
        alts: { [brl(custo + p)]: `Somou ${p} reais, e não ${p}%.`, [brl(r2(custo * p / 100))]: 'Esse é só o lucro, não o preço de venda.', [brl(r2(custo / (1 - p / 100)))]: 'Calculou como se o lucro fosse sobre o preço de venda. A questão diz "sobre o custo".' },
        certa: `${brl(custo)} × ${num(1 + p / 100)} = ${brl(venda)}.`,
        resumo: 'Lucro sobre o custo: venda = custo × (1 + x/100). Sempre veja se a porcentagem é sobre o custo ou sobre a venda.'
      },
        hint: 'Preço = custo × (1 + taxa de lucro).' };
  }),
  fam(M, ['Geometria', 'Polígonos'], 'fundamental', 2, 40, r => {
    const n = r.int(5, 20), pedeCada = r.chance(0.5);
    const S = (n - 2) * 180, cada = r2(S / n);
    const nome = { 5: 'pentágono', 6: 'hexágono', 7: 'heptágono', 8: 'octógono', 9: 'eneágono', 10: 'decágono', 12: 'dodecágono', 15: 'pentadecágono', 20: 'icoságono' }[n] || `polígono de ${n} lados`;
    const certo = pedeCada ? cada : S;
    const o = opcoes(r, `${num(certo)}°`, [n * 180, (n - 1) * 180, 360 / n, (n - 3) * 180, r2(S / (n - 1)), 360].map(x => `${num(r2(x))}°`));
    return o && { ...o, statement: pedeCada ? `Quanto mede cada ângulo interno de um ${nome} regular?` : `Qual é a soma dos ângulos internos de um ${nome}?`,
      explanation: `Sᵢ = (n − 2)·180° = (${n} − 2)·180° = ${num(S)}°.${pedeCada ? ` Sendo regular, cada ângulo mede ${num(S)}°/${n} = ${num(cada)}°.` : ''}`, res: {
        pede: pedeCada ? `Quanto mede cada ângulo interno do ${nome} regular.` : `A soma dos ângulos internos do ${nome}.`,
        saber: 'De um vértice, dá para dividir qualquer polígono de n lados em **n − 2 triângulos**. Como cada triângulo tem 180°, a soma dos ângulos internos é Sᵢ = (n − 2)·180°. Se o polígono é **regular**, todos os ângulos são iguais: cada um é Sᵢ ÷ n.',
        passos: [
          ['Calcule a soma.', `(${n} − 2) × 180° = ${n - 2} × 180° = ${num(S)}°.`, `Desenhe o polígono e ligue um vértice a todos os outros. Formam-se ${n - 2} triângulos, e os ângulos deles juntos formam os ângulos do polígono.`],
          ...(pedeCada ? [['Divida pelo número de ângulos.', `${num(S)}° ÷ ${n} = **${num(cada)}°**.`]] : [])
        ],
        alts: { [`${num(n * 180)}°`]: 'Usou n × 180°. São n − 2 triângulos, não n.', [`${num(360 / n)}°`]: 'Esse é o ângulo **externo** de um polígono regular.', [`${num(360)}°`]: '360° é a soma dos ângulos **externos** de qualquer polígono.', [`${num(r2(S / (n - 1)))}°`]: 'Dividiu pelo número errado: são n ângulos.' },
        certa: pedeCada ? `${num(S)}° ÷ ${n} = ${num(cada)}°.` : `Sᵢ = ${num(S)}°.`,
        resumo: 'Sᵢ = (n − 2)·180°. Soma dos externos = 360°. No regular, ângulo interno = Sᵢ/n.'
      },
        hint: 'Use Sᵢ = (n − 2)·180°.' };
  }),
  fam(M, ['Estatística', 'Variância e desvio padrão'], 'medio', 4, 100, r => {
    const m = r.int(4, 20), ds = r.pick([[-2, 2, -1, 1], [-3, 3, 0, 0], [-4, 4, -2, 2], [-1, 1, -1, 1], [-3, 1, 2, 0], [-2, -2, 2, 2], [-6, 6, 0, 0, -3, 3]]);
    const xs = r.shuffle(ds.map(d => m + d)), v = ds.reduce((s, d) => s + d * d, 0) / ds.length;
    const o = opcoes(r, num(r2(v)), [num(r2(Math.sqrt(v))), num(r2(ds.reduce((s, d) => s + d * d, 0))), num(r2(ds.reduce((s, d) => s + Math.abs(d), 0) / ds.length)), num(r2(v * 2)), num(m)]);
    return o && { ...o, statement: `As notas de um grupo foram: ${xs.join(', ')}. Qual é a variância (populacional) dessas notas?`,
      explanation: `Média = ${m}. Desvios: ${ds.join(', ')}. Quadrados: ${ds.map(d => d * d).join(', ')}. Variância = ${ds.reduce((s, d) => s + d * d, 0)}/${ds.length} = ${num(r2(v))}. (O desvio padrão seria √${num(r2(v))}.)`,
      res: {
        pede: 'A variância, que mede o quanto as notas se espalham em torno da média.',
        saber: '**Variância** = média dos quadrados dos desvios. O desvio é a distância de cada valor até a média. O **desvio padrão** é a raiz quadrada da variância.',
        passos: [
          ['Calcule a média.', `Média = ${m}.`],
          ['Calcule os desvios (valor − média).', `${ds.join(', ')}.`, 'Os desvios positivos e negativos sempre se cancelam na soma (dão zero). Por isso elevamos ao quadrado: para que todos contem.'],
          ['Eleve ao quadrado e tire a média.', `(${ds.map(d => d * d).join(' + ')}) ÷ ${ds.length} = **${num(r2(v))}**.`]
        ],
        alts: { [num(r2(Math.sqrt(v)))]: 'Esse é o **desvio padrão** (a raiz da variância).', [num(r2(ds.reduce((s, d) => s + d * d, 0)))]: 'Somou os quadrados dos desvios, mas esqueceu de dividir pela quantidade.', [num(m)]: 'Essa é a média, não a variância.' },
        certa: `Variância = ${ds.reduce((s, d) => s + d * d, 0)}/${ds.length} = ${num(r2(v))}.`,
        resumo: 'Variância = média dos (desvios)². Desvio padrão = √variância. Quanto maior, mais espalhados os dados.'
      },
      hint: 'Variância = média dos quadrados dos desvios em relação à média.' };
  }),
  fam(M, ['Funções', 'Composição e inversa'], 'medio', 3, 120, r => {
    const a = nz(r, -5, 5), b = r.int(-9, 9), c = nz(r, -5, 5), d = r.int(-9, 9), k = r.int(-4, 5);
    const comp = r.chance(0.5);
    const f = x => a * x + b, g = x => c * x + d;
    const fx = `f(x) = ${termo(a, 'x', true)}${b ? sinal(b) : ''}`, gx = `g(x) = ${termo(c, 'x', true)}${d ? sinal(d) : ''}`;
    if (comp) {
      const v = f(g(k));
      const o = opcoes(r, num(v), [num(g(f(k))), num(f(k) + g(k)), num(f(k) * g(k)), num(f(g(k + 1))), num(v + 1)]);
      return o && { ...o, statement: `Dadas as funções ${fx} e ${gx}, o valor de f(g(${num(k)})) é:`, explanation: `Primeiro g(${num(k)}) = ${num(g(k))}. Depois f(${num(g(k))}) = ${num(v)}.`, res: {
        pede: `O valor de f(g(${num(k)})): aplicar g e depois f.`,
        saber: 'Na **função composta** f(g(x)), resolva **de dentro para fora**: primeiro calcule g(x); o resultado entra em f.',
        passos: [
          ['Calcule a função de dentro.', `g(${num(k)}) = ${num(c)}·(${num(k)})${sinal(d)} = ${num(g(k))}.`],
          ['Use esse resultado na função de fora.', `f(${num(g(k))}) = ${num(a)}·(${num(g(k))})${sinal(b)} = **${num(v)}**.`, 'Pense numa linha de produção: g é a primeira máquina e f é a segunda. O que sai de g entra em f.']
        ],
        alts: { [num(g(f(k)))]: 'Calculou na ordem contrária: g(f(x)). Em f(g(x)), g vem primeiro.', [num(f(k) + g(k))]: 'Somou f e g. Compor é colocar uma dentro da outra.', [num(f(k) * g(k))]: 'Multiplicou f e g. Compor não é multiplicar.' },
        certa: `g(${num(k)}) = ${num(g(k))} e f(${num(g(k))}) = ${num(v)}.`,
        resumo: 'f(g(x)): resolva de dentro para fora.'
      },
        hint: 'Na composta f(g(x)), calcule primeiro a função de dentro.' };
    }
    const y = f(k);
    const o = opcoes(r, num(k), [num(y), num(-k), num(k + 1), num(k - 1), num(a * y + b)]);
    return o && { ...o, statement: `Sendo ${fx}, qual é o valor de f⁻¹(${num(y)})?`, explanation: `f⁻¹(${num(y)}) é o x tal que f(x) = ${num(y)}: ${num(a)}x ${sinal(b)} = ${num(y)} ⇒ x = ${num(k)}.`, res: {
        pede: `O número que, colocado em f, dá ${num(y)}.`,
        saber: 'A **função inversa** desfaz o que a função faz. f⁻¹(y) é o x tal que f(x) = y. Não precisa achar a fórmula da inversa: basta resolver a equação.',
        passos: [
          ['Monte a equação f(x) = y.', `${num(a)}x ${sinal(b)} = ${num(y)}.`],
          ['Resolva.', `${num(a)}x = ${num(y - b)} ⇒ x = **${num(k)}**.`, 'Desfaça as operações na ordem contrária: primeiro tire a soma, depois a multiplicação.'],
          ['Confira.', `f(${num(k)}) = ${num(y)}. Certo.`]
        ],
        alts: { [num(y)]: 'Esse é o próprio valor dado, não o x que o produz.', [num(a * y + b)]: `Calculou f(${num(y)}), que é aplicar a função, e não a inversa.`, [num(-k)]: 'O sinal está trocado.' },
        certa: `f(${num(k)}) = ${num(y)}, logo f⁻¹(${num(y)}) = ${num(k)}.`,
        resumo: 'f⁻¹(y) = x ⇔ f(x) = y. A inversa "desfaz" a função.'
      },
        hint: 'f⁻¹(y) é o número que, colocado em f, dá y.' };
  }),
  fam(M, ['Aritmética', 'Notação científica'], 'medio', 2, 100, r => {
    const a = r.int(11, 95) / 10, b = r.pick([2, 3, 4, 5, 1.5, 2.5]), p = r.int(-8, 12), q = r.int(-6, 10);
    let m = a * b, e = p + q; if (m >= 10) { m /= 10; e++; }
    const f = (x, y) => `${num(r2(x))} × 10${sup(y)}`;
    const o = opcoes(r, f(m, e), [f(m, p * q), f(m, e - 1), f(m * 10, e - 2 === e ? e + 3 : e + 1), f(a + b, e), f(m, e + 2)]);
    return o && { ...o, statement: `O resultado de (${f(a, p)}) · (${f(b, q)}), em notação científica, é:`,
      explanation: `Multiplica-se as mantissas e somam-se os expoentes: ${num(a)} · ${num(b)} = ${num(r2(a * b))} e 10${sup(p)} · 10${sup(q)} = 10${sup(p + q)}. Ajustando para mantissa entre 1 e 10: ${f(m, e)}.`,
      res: {
        pede: 'O produto escrito em notação científica.',
        saber: '**Notação científica** é a × 10ⁿ, com 1 ≤ a < 10. Para multiplicar: multiplique os números da frente e **some** os expoentes. Se o número da frente passar de 10, ajuste.',
        passos: [
          ['Multiplique os números da frente.', `${num(a)} × ${num(b)} = ${num(r2(a * b))}.`],
          ['Some os expoentes.', `10${sup(p)} × 10${sup(q)} = 10${sup(p + q)}.`, 'Multiplicar potências de mesma base: conserva a base e soma os expoentes. Exemplo: 10² × 10³ = 100 × 1.000 = 10⁵.'],
          ['Ajuste se precisar.', a * b >= 10 ? `${num(r2(a * b))} passa de 10: vira ${num(r2(m))} × 10¹, e o expoente sobe 1. Resultado: **${f(m, e)}**.` : `${num(r2(a * b))} já está entre 1 e 10. Resultado: **${f(m, e)}**.`]
        ],
        alts: { [f(m, p * q)]: 'Multiplicou os expoentes. Na multiplicação de potências, eles se **somam**.', [f(a + b, e)]: 'Somou os números da frente; eles se multiplicam.' },
        certa: `${f(m, e)}.`,
        resumo: '(a·10ᵐ)(b·10ⁿ) = (a·b)·10ᵐ⁺ⁿ. Depois ajuste para o número da frente ficar entre 1 e 10.'
      },
      hint: 'Multiplique os números da frente e some os expoentes de 10.' };
  }),
  fam(M, ['Funções', 'Equações exponenciais'], 'medio', 3, 100, r => {
    const base = r.pick([2, 3, 5]), p = nz(r, -3, 4), x = r.int(-4, 6), q = r.int(-5, 5), m = p * x + q;
    if (Math.abs(m) > 7) return null;
    const pot = base ** Math.abs(m), rhs = m >= 0 ? num(pot) : `1/${pot}`;
    const exp = `${termo(p, 'x', true)}${q ? sinal(q) : ''}`;
    const o = opcoes(r, num(x), [num(x + 1), num(x - 1), num(-x || 2), num(m), num(r2((m + q) / p))]);
    return o && { ...o, statement: `Qual é o valor de x que satisfaz ${base}^(${exp}) = ${rhs}?`,
      explanation: `${rhs} = ${base}${sup(m)}. Igualando os expoentes: ${exp} = ${num(m)} ⇒ x = ${num(x)}.`, res: {
        pede: 'O valor de x que torna a igualdade verdadeira.',
        saber: 'Em **equações exponenciais**, escreva os dois lados como potências da **mesma base**. Se as bases são iguais, os expoentes também têm que ser iguais.',
        passos: [
          ['Escreva o lado direito na mesma base.', `${rhs} = ${base}${sup(m)}.`, m < 0 ? `Fração com 1 em cima vira expoente negativo: 1/${pot} = ${base}${sup(m)}.` : `${pot} é ${base} multiplicado por ele mesmo ${m} vez${m === 1 ? '' : 'es'}.`],
          ['Iguale os expoentes.', `${exp} = ${num(m)}.`],
          ['Resolva.', `x = **${num(x)}**.`]
        ],
        alts: { [num(m)]: `Esse é o expoente ${num(m)}, e não o x. Faltou resolver ${exp} = ${num(m)}.` },
        certa: `${exp} = ${num(m)} ⇒ x = ${num(x)}.`,
        resumo: 'Mesma base nos dois lados ⇒ iguale os expoentes. 1/aⁿ = a⁻ⁿ.'
      },
        hint: 'Escreva os dois lados na mesma base e iguale os expoentes.' };
  }),

  // ================= FÍSICA =================
  fam(F, ['Cinemática', 'Movimento uniformemente variado'], 'medio', 2, 100, r => {
    const v0 = r.int(0, 20), a = r.int(1, 6), t = r.int(2, 12), v = v0 + a * t;
    const o = opcoes(r, `${v} m/s`, [v0 + a, a * t, v0 * t + a, v + a, Math.round(v * 3.6)].map(x => `${x} m/s`));
    return o && { ...o, statement: `Um ${r.pick(['carro', 'trem', 'skate elétrico', 'ônibus', 'patinete'])} parte com velocidade de ${v0} m/s e acelera uniformemente a ${a} m/s². Qual é sua velocidade após ${t} s?`,
      explanation: `v = v₀ + a·t = ${v0} + ${a}·${t} = ${v} m/s.`, res: {
        pede: `A velocidade depois de ${t} segundos acelerando.`,
        saber: 'No **movimento uniformemente variado** (MUV), a velocidade muda sempre o mesmo tanto por segundo, e esse tanto é a aceleração. v = v₀ + a·t.',
        passos: [
          ['Veja quanto a velocidade aumenta por segundo.', `a = ${a} m/s²: ganha ${a} m/s a cada segundo.`, `"${a} m/s²" quer dizer "${a} m/s a mais em cada segundo".`],
          ['Some o ganho total à velocidade inicial.', `${v0} + ${a} × ${t} = **${v} m/s**.`]
        ],
        alts: { [`${v0 + a} m/s`]: 'Essa é a velocidade depois de só 1 segundo.', [`${a * t} m/s`]: 'Esqueceu a velocidade inicial.', [`${Math.round(v * 3.6)} m/s`]: 'Esse número é a velocidade em km/h, mas escrito como m/s.' },
        certa: `v = ${v0} + ${a}·${t} = ${v} m/s.`,
        resumo: 'MUV: v = v₀ + a·t. Sem o tempo, use Torricelli: v² = v₀² + 2aΔs.'
      },
        hint: 'No MUV, a velocidade muda a cada segundo o valor da aceleração.' };
  }),
  fam(F, ['Cinemática', 'Equação de Torricelli'], 'enem', 3, 100, r => {
    const v0 = r.pick([10, 15, 20, 25, 30]), a = r.pick([2, 4, 5, 8, 10]), d = v0 * v0 / (2 * a);
    const o = opcoes(r, `${num(d)} m`, [v0 * v0 / a, v0 / a, v0 * a, d / 2, d * 2 + 1].map(x => `${num(r2(x))} m`));
    return o && { ...o, statement: `Um motorista dirige a ${num(v0 * 3.6)} km/h (${v0} m/s) quando freia, com desaceleração constante de ${a} m/s², até parar. Qual é a distância percorrida durante a frenagem?`,
      explanation: `Torricelli: v² = v₀² − 2·a·d ⇒ 0 = ${v0}² − 2·${a}·d ⇒ d = ${v0 * v0}/${2 * a} = ${num(d)} m.`, res: {
        pede: 'A distância que o carro percorre do começo da freada até parar.',
        saber: 'A **equação de Torricelli** liga velocidades e distância sem usar o tempo: v² = v₀² + 2·a·Δs. Na freada a aceleração é negativa e, quando para, v = 0.',
        passos: [
          ['Monte a equação.', `0² = ${v0}² − 2·${a}·d.`, 'A velocidade final é zero (o carro para) e a aceleração entra negativa porque o carro está freando.'],
          ['Isole d.', `2·${a}·d = ${v0 * v0} ⇒ d = ${v0 * v0} ÷ ${2 * a} = **${num(d)} m**.`]
        ],
        alts: { [`${num(r2(v0 * v0 / a))} m`]: 'Esqueceu o 2 da fórmula (2·a·d).', [`${num(r2(v0 / a))} m`]: 'Esse é o **tempo** de frenagem (em segundos), e não a distância.', [`${num(r2(d / 2))} m`]: 'Metade do certo: o 2 foi usado duas vezes.' },
        certa: `d = ${v0}²/(2·${a}) = ${num(d)} m.`,
        resumo: 'Torricelli: v² = v₀² + 2aΔs. Repare: dobrar a velocidade quadruplica a distância de frenagem.'
      },
        hint: 'Sem o tempo, use v² = v₀² + 2aΔs.' };
  }),
  fam(F, ['Cinemática', 'Queda livre'], 'medio', 2, 60, r => {
    const t = r.int(1, 8), h = 5 * t * t, pede = r.pick(['tempo', 'velocidade']);
    const certo = pede === 'tempo' ? `${t} s` : `${10 * t} m/s`;
    const ds = pede === 'tempo' ? [h / 10, Math.round(h / 5), t * 2, t + 1, Math.round(Math.sqrt(h))].map(x => `${num(r2(x))} s`) : [5 * t, h / t * 2 + 10, 10 * t * t, 20 * t, h].map(x => `${num(r2(x))} m/s`);
    const o = opcoes(r, certo, ds);
    return o && { ...o, statement: `Um objeto é abandonado do repouso de uma altura de ${h} m. Desprezando a resistência do ar e usando g = 10 m/s², ${pede === 'tempo' ? 'quanto tempo ele leva para chegar ao chão?' : 'com que velocidade ele chega ao chão?'}`,
      explanation: `h = g·t²/2 ⇒ ${h} = 5t² ⇒ t = ${t} s. Velocidade final: v = g·t = ${10 * t} m/s.`, res: {
        pede: pede === 'tempo' ? 'Quanto tempo o objeto leva para cair.' : 'A velocidade com que o objeto chega ao chão.',
        saber: 'Na **queda livre** (sem ar), o objeto parte do repouso e ganha 10 m/s a cada segundo (g = 10 m/s²). Altura caída: h = 5t². Velocidade: v = 10t.',
        passos: [
          ['Ache o tempo pela altura.', `${h} = 5t² ⇒ t² = ${t * t} ⇒ t = ${t} s.`, `Divida a altura por 5 e tire a raiz: ${h} ÷ 5 = ${t * t}, e √${t * t} = ${t}.`],
          ...(pede === 'tempo' ? [] : [['Calcule a velocidade.', `v = 10 × ${t} = **${10 * t} m/s**.`]])
        ],
        alts: pede === 'tempo' ? { [`${num(r2(h / 10))} s`]: 'Dividiu a altura por g, como se a velocidade fosse constante.', [`${num(Math.round(h / 5))} s`]: 'Esse é t², faltou tirar a raiz.' } : { [`${5 * t} m/s`]: 'Usou 5t em vez de 10t (confundiu com a fórmula da altura).', [`${h} m/s`]: 'Essa é a altura, não a velocidade.' },
        certa: pede === 'tempo' ? `t = ${t} s.` : `v = 10 × ${t} = ${10 * t} m/s.`,
        resumo: 'Queda livre (g = 10): h = 5t² e v = 10t. Sem ar, objetos leves e pesados caem juntos.'
      },
        hint: 'Queda livre: h = 5t² e v = 10t (com g = 10 m/s²).' };
  }),
  fam(F, ['Cinemática', 'Lançamento horizontal'], 'medio', 4, 100, r => {
    const t = r.int(1, 5), v = r.int(2, 25), h = 5 * t * t, x = v * t;
    const o = opcoes(r, `${x} m`, [v * h, Math.round(v * Math.sqrt(h)), 2 * x, x + h, v * t * t].map(y => `${y} m`));
    return o && { ...o, statement: `Uma bolinha rola sobre uma mesa a ${v} m/s e cai de uma altura de ${h} m. Desprezando o ar e usando g = 10 m/s², a que distância horizontal da borda ela toca o chão?`,
      explanation: `Tempo de queda: ${h} = 5t² ⇒ t = ${t} s. Na horizontal o movimento é uniforme: x = v·t = ${v}·${t} = ${x} m.`, res: {
        pede: 'A que distância da mesa a bolinha toca o chão.',
        saber: 'No **lançamento horizontal**, dois movimentos acontecem ao mesmo tempo e não se atrapalham: na **vertical**, queda livre (h = 5t²); na **horizontal**, velocidade constante (x = v·t).',
        passos: [
          ['Descubra o tempo de queda (vertical).', `${h} = 5t² ⇒ t = ${t} s.`, 'O tempo que a bolinha fica no ar depende só da altura, não da velocidade com que sai da mesa.'],
          ['Use esse tempo na horizontal.', `x = ${v} × ${t} = **${x} m**.`, `Durante os ${t} s no ar, ela continua andando para frente a ${v} m/s.`]
        ],
        alts: { [`${v * h} m`]: 'Multiplicou a velocidade pela altura. O que se usa é o **tempo** de queda.', [`${2 * x} m`]: 'O dobro do certo.', [`${x + h} m`]: 'Somou a altura à distância horizontal.' },
        certa: `x = ${v} × ${t} = ${x} m.`,
        resumo: 'Lançamento horizontal: a altura dá o tempo (h = 5t²); o tempo dá o alcance (x = v·t).'
      },
        hint: 'Separe: na vertical é queda livre (dá o tempo); na horizontal, velocidade constante.' };
  }),
  fam(F, ['Energia', 'Trabalho e potência'], 'enem', 3, 100, r => {
    const m = r.int(2, 20) * 10, h = r.int(2, 15), t = r.pick([5, 10, 20, 25, 40, 50]), W = m * 10 * h, P = W / t;
    if (!Number.isInteger(P)) return null;
    const o = opcoes(r, `${num(P)} W`, [W, m * h / t, P * 10, W * t, P / 2].map(x => `${num(r2(x))} W`));
    return o && { ...o, statement: `Um guindaste ergue, com velocidade constante, uma carga de ${m} kg a uma altura de ${h} m em ${t} s. Usando g = 10 m/s², qual a potência média desenvolvida?`,
      explanation: `Trabalho = m·g·h = ${m}·10·${h} = ${num(W)} J. Potência = trabalho/tempo = ${num(W)}/${t} = ${num(P)} W.`, res: {
        pede: 'A potência média do guindaste, ou seja, quanta energia ele gasta por segundo.',
        saber: 'Para erguer uma carga, o **trabalho** (energia) é m·g·h. **Potência** é trabalho dividido pelo tempo: P = W ÷ t, em watts (W = J/s).',
        passos: [
          ['Calcule o trabalho.', `W = ${m} × 10 × ${h} = ${num(W)} J.`, `${m} × 10 = ${m * 10} N é o peso da carga. Levantar esse peso por ${h} m exige ${num(W)} J.`],
          ['Divida pelo tempo.', `P = ${num(W)} ÷ ${t} = **${num(P)} W**.`]
        ],
        alts: { [`${num(W)} W`]: 'Esse é o trabalho em joules. Faltou dividir pelo tempo.', [`${num(r2(m * h / t))} W`]: 'Esqueceu a gravidade (g = 10).', [`${num(W * t)} W`]: 'Multiplicou pelo tempo em vez de dividir.' },
        certa: `P = ${num(W)}/${t} = ${num(P)} W.`,
        resumo: 'Trabalho para erguer: m·g·h. Potência = trabalho ÷ tempo. 1 W = 1 J por segundo.'
      },
        hint: 'Potência é energia por tempo: P = m·g·h/t.' };
  }),
  fam(F, ['Dinâmica', 'Quantidade de movimento'], 'medio', 4, 100, r => {
    const m1 = r.int(1, 10) * 100, m2 = r.int(1, 10) * 100, v1 = r.int(2, 20), vf = m1 * v1 / (m1 + m2);
    if (Math.abs(vf * 100 - Math.round(vf * 100)) > 1e-9) return null;
    const o = opcoes(r, `${num(vf)} m/s`, [v1 / 2, v1, m2 * v1 / (m1 + m2), r2(Math.sqrt(m1 / (m1 + m2)) * v1), v1 * m1 / m2].map(x => `${num(r2(x))} m/s`));
    return o && { ...o, statement: `Um carrinho de ${m1} kg, a ${v1} m/s, colide com outro de ${m2} kg, parado. Após a colisão, eles seguem juntos. Desprezando atritos, qual a velocidade do conjunto logo após a batida?`,
      explanation: `Conservação da quantidade de movimento: ${m1}·${v1} = (${m1} + ${m2})·v ⇒ v = ${m1 * v1}/${m1 + m2} = ${num(vf)} m/s.`, res: {
        pede: 'A velocidade dos dois carrinhos juntos logo depois da batida.',
        saber: '**Quantidade de movimento** é Q = m·v. Numa colisão sem forças externas, a quantidade de movimento **total** antes é igual à total depois. Se eles grudam, seguem com a mesma velocidade.',
        passos: [
          ['Calcule Q antes.', `${m1} × ${v1} + ${m2} × 0 = ${m1 * v1} kg·m/s.`, 'O segundo carrinho está parado, então sua quantidade de movimento é zero.'],
          ['Iguale com Q depois.', `(${m1} + ${m2})·v = ${m1 * v1}.`, `Depois da batida, a massa que se move é a soma das duas (${m1 + m2} kg). Como a massa aumentou e Q é o mesmo, a velocidade diminui.`],
          ['Isole v.', `v = ${m1 * v1} ÷ ${m1 + m2} = **${num(vf)} m/s**.`]
        ],
        alts: { [`${num(r2(v1))} m/s`]: 'A velocidade não pode continuar igual: a massa em movimento aumentou.', [`${num(r2(v1 / 2))} m/s`]: 'Metade da velocidade só seria certo se as massas fossem iguais.', [`${num(r2(m2 * v1 / (m1 + m2)))} m/s`]: 'Usou a massa do carrinho parado no numerador.' },
        certa: `v = ${m1 * v1}/${m1 + m2} = ${num(vf)} m/s.`,
        resumo: 'Colisões: Q antes = Q depois (Q = m·v). Se grudam: m₁v₁ + m₂v₂ = (m₁ + m₂)·v.'
      },
        hint: 'Numa colisão, a quantidade de movimento total (m·v) se conserva.' };
  }),
  fam(F, ['Dinâmica', 'Lei de Hooke'], 'medio', 2, 100, r => {
    const k = r.int(1, 40) * 50, x = r.int(1, 20), pedeF = r.chance(0.5), Fz = k * x / 100;
    const certo = pedeF ? `${num(Fz)} N` : `${x} cm`;
    const ds = pedeF ? [k * x, k / x, Fz * 10, Fz / 2, k].map(v => `${num(r2(v))} N`) : [x * 10, Math.round(Fz), x + 2, x * 2, Math.round(k / Fz) / 10].map(v => `${num(v)} cm`);
    const o = opcoes(r, certo, ds);
    return o && { ...o, statement: pedeF ? `Uma mola de constante elástica ${num(k)} N/m é esticada em ${x} cm. Qual é a força elástica?` : `Uma mola de constante ${num(k)} N/m sustenta um peso de ${num(Fz)} N em equilíbrio. Quanto ela se deforma?`,
      explanation: `Lei de Hooke: F = k·x, com x em metros. ${x} cm = ${num(x / 100)} m; F = ${num(k)}·${num(x / 100)} = ${num(Fz)} N.`, res: {
        pede: pedeF ? 'A força que a mola faz quando esticada.' : 'Quanto a mola estica para segurar o peso.',
        saber: '**Lei de Hooke:** F = k·x. k (constante elástica, em N/m) diz quão "dura" é a mola; x é a deformação, **em metros**.',
        passos: [
          ['Passe a deformação para metros.', `${x} cm = ${num(x / 100)} m.`, 'k está em N/m, então x precisa estar em metros. Para ir de cm para m, divida por 100.'],
          pedeF ? ['Multiplique.', `F = ${num(k)} × ${num(x / 100)} = **${num(Fz)} N**.`] : ['Isole x.', `x = F ÷ k = ${num(Fz)} ÷ ${num(k)} = ${num(x / 100)} m = **${x} cm**.`]
        ],
        alts: pedeF ? { [`${num(k * x)} N`]: 'Usou x em centímetros. Precisa ser em metros.', [`${num(r2(k / x))} N`]: 'Dividiu k por x em vez de multiplicar.' } : { [`${x * 10} cm`]: 'Erro na conversão de metros para centímetros.' },
        certa: pedeF ? `F = ${num(k)} × ${num(x / 100)} = ${num(Fz)} N.` : `x = ${num(x / 100)} m = ${x} cm.`,
        resumo: 'F = k·x, com x em metros. Mola mais dura (k maior) estica menos para a mesma força.'
      },
        hint: 'F = k·x, sempre com x em metros.' };
  }),
  fam(F, ['Eletricidade', 'Associação de resistores'], 'medio', 3, 120, r => {
    const pares = [[2, 2], [3, 6], [4, 4], [4, 12], [6, 12], [10, 10], [10, 40], [12, 24], [20, 30], [6, 3], [15, 10], [20, 20], [8, 24], [30, 60], [12, 4]];
    const [a, b] = r.pick(pares), Rs = r.pick([0, 2, 4, 5, 8, 10]), Rp = a * b / (a + b), Req = Rs + Rp;
    const txt = Rs ? `um resistor de ${Rs} Ω em série com uma associação em paralelo de ${a} Ω e ${b} Ω` : `dois resistores de ${a} Ω e ${b} Ω associados em paralelo`;
    const o = opcoes(r, `${num(Req)} Ω`, [Rs + a + b, Rs + (a + b) / 2, Rs + Math.min(a, b), Rs ? Rp : a + b + 1, Rs + a * b / 10].map(x => `${num(r2(x))} Ω`));
    return o && { ...o, statement: `Qual é a resistência equivalente de um circuito formado por ${txt}?`,
      explanation: `Paralelo: R = (${a}·${b})/(${a} + ${b}) = ${num(Rp)} Ω.${Rs ? ` Somando o resistor em série: ${Rs} + ${num(Rp)} = ${num(Req)} Ω.` : ''}`, res: {
        pede: 'A resistência equivalente, ou seja, uma única resistência que faria o mesmo efeito no circuito.',
        saber: 'Em **série** (um depois do outro), as resistências **somam**. Em **paralelo** (lado a lado), a resistência total fica **menor** que a menor delas; para dois resistores: R = produto ÷ soma.',
        passos: [
          ['Resolva o paralelo.', `(${a} × ${b}) ÷ (${a} + ${b}) = ${a * b} ÷ ${a + b} = ${num(Rp)} Ω.`, 'Em paralelo, a corrente tem mais de um caminho para passar, como abrir mais faixas numa estrada. Por isso a resistência total diminui.'],
          ...(Rs ? [['Some o resistor em série.', `${Rs} + ${num(Rp)} = **${num(Req)} Ω**.`]] : [])
        ],
        alts: { [`${num(Rs + a + b)} Ω`]: 'Somou os resistores do paralelo como se estivessem em série.', [`${num(r2(Rs + (a + b) / 2))} Ω`]: 'Tirou a média dos resistores do paralelo. Isso só funciona quando são iguais... e mesmo assim dá a metade, não a média.', [`${num(Rs + Math.min(a, b))} Ω`]: 'Em paralelo, o total é **menor** que o menor resistor.' },
        certa: `Req = ${num(Req)} Ω.`,
        resumo: 'Série: some. Paralelo de dois: produto ÷ soma. Dois iguais em paralelo: metade de um.'
      },
        hint: 'Em paralelo, para dois resistores: produto sobre soma. Em série, some.' };
  }),
  fam(F, ['Eletricidade', 'Potência elétrica'], 'enem', 2, 100, r => {
    const U = r.pick([110, 127, 220]);
    const [ap, P] = r.pick([['chuveiro', r.pick([4400, 5500, 6600, 7700])], ['forno elétrico', r.pick([1100, 2200, 3300])], ['secador de cabelo', r.pick([1100, 1320, 2200])], ['aquecedor', r.pick([1100, 2200])], ['ferro de passar', r.pick([880, 1100, 1320])], ['micro-ondas', r.pick([1100, 1320])]]), i = P / U;
    if (Math.abs(i * 10 - Math.round(i * 10)) > 1e-9) return null;
    const o = opcoes(r, `${num(i)} A`, [P * U, U / P * 100, i * 2, i / 2, P / 100].map(x => `${num(r2(x))} A`));
    return o && { ...o, statement: `Um ${ap} de ${num(P)} W é ligado numa tomada de ${U} V. Qual é a corrente elétrica que passa por ele?`,
      explanation: `P = U·i ⇒ i = P/U = ${num(P)}/${U} = ${num(i)} A. É por isso que aparelhos potentes pedem fios mais grossos e disjuntor adequado.`, res: {
        pede: 'A corrente elétrica que passa pelo aparelho.',
        saber: '**Potência elétrica:** P = U · i (potência = tensão × corrente). Então a corrente é i = P ÷ U.',
        passos: [
          ['Isole a corrente.', 'i = P ÷ U.'],
          ['Substitua.', `i = ${num(P)} ÷ ${U} = **${num(i)} A**.`, `Aparelhos de aquecimento (chuveiro, forno) têm potência alta e por isso puxam muita corrente. Ligados em ${U === 220 ? '220 V' : 'tensão menor'}, a corrente ${U === 220 ? 'é menor do que seria em 127 V' : 'fica maior do que em 220 V'}.`]
        ],
        alts: { [`${num(P * U)} A`]: 'Multiplicou potência e tensão. A corrente é a divisão P ÷ U.', [`${num(r2(i * 2))} A`]: 'O dobro do certo.', [`${num(r2(P / 100))} A`]: 'Dividiu por 100 em vez de dividir pela tensão.' },
        certa: `i = ${num(P)}/${U} = ${num(i)} A.`,
        resumo: 'P = U·i. Também valem P = R·i² e P = U²/R.'
      },
        hint: 'Use P = U·i.' };
  }),
  fam(F, ['Termologia', 'Gases ideais'], 'medio', 4, 120, r => {
    const T1c = r.pick([27, 127, 77, -73, 177, 227, 0]), T1 = T1c + 273;
    const p1 = r.int(1, 6), V1 = r.int(2, 20), p2 = r.int(1, 6), V2 = r.int(2, 20);
    const T2 = p2 * V2 * T1 / (p1 * V1); if (!Number.isInteger(T2) || T2 < 100) return null;
    const o = opcoes(r, `${T2 - 273} °C`, [T2, Math.round(p2 * V2 * T1c / (p1 * V1)), T2 - 200, T1c, Math.round((T2 - 273) / 2)].map(x => `${x} °C`));
    return o && { ...o, statement: `Um gás ideal está a ${p1} atm, ocupa ${V1} L e tem temperatura de ${T1c} °C. Ele passa a ${p2} atm e ${V2} L. Qual é a nova temperatura, em °C?`,
      explanation: `p₁V₁/T₁ = p₂V₂/T₂, com T em kelvin. T₁ = ${T1c} + 273 = ${T1} K. T₂ = ${p2}·${V2}·${T1}/(${p1}·${V1}) = ${T2} K = ${T2 - 273} °C.`, res: {
        pede: 'A nova temperatura do gás, em graus Celsius.',
        saber: '**Lei geral dos gases:** p₁V₁/T₁ = p₂V₂/T₂. A temperatura **sempre em kelvin**: K = °C + 273.',
        passos: [
          ['Passe a temperatura para kelvin.', `T₁ = ${T1c} + 273 = ${T1} K.`, 'Em kelvin, zero é a menor temperatura possível. As fórmulas dos gases só funcionam com essa escala, porque usam proporções.'],
          ['Isole T₂.', `T₂ = p₂·V₂·T₁ ÷ (p₁·V₁) = ${p2}·${V2}·${T1} ÷ (${p1}·${V1}) = ${T2} K.`],
          ['Volte para Celsius.', `${T2} − 273 = **${T2 - 273} °C**.`]
        ],
        alts: { [`${T2} °C`]: 'Esse é o valor em kelvin. Faltou subtrair 273.', [`${Math.round(p2 * V2 * T1c / (p1 * V1))} °C`]: 'Fez a conta com a temperatura em °C. Precisa estar em kelvin.', [`${T1c} °C`]: 'Essa é a temperatura inicial.' },
        certa: `T₂ = ${T2} K = ${T2 - 273} °C.`,
        resumo: 'Gases: pV/T = constante, com T em kelvin (°C + 273).'
      },
        hint: 'Na lei geral dos gases, use sempre temperatura em kelvin (°C + 273).' };
  }),
  fam(F, ['Termologia', 'Dilatação térmica'], 'medio', 3, 100, r => {
    const L0 = r.int(1, 20) * 10, a = r.pick([[1.2, 'aço'], [2.4, 'alumínio'], [1.7, 'cobre'], [1.9, 'latão']]), dT = r.int(2, 10) * 10;
    const dL = L0 * a[0] * 1e-5 * dT * 1000;
    const o = opcoes(r, `${num(r2(dL))} mm`, [dL * 10, dL / 10, L0 * a[0] * dT / 100, dL * 2, dL + L0].map(x => `${num(r2(x))} mm`));
    return o && { ...o, statement: `Um trilho de ${a[1]} tem ${L0} m a 20 °C. Sendo o coeficiente de dilatação linear ${num(a[0])} × 10⁻⁵ °C⁻¹, quanto ele aumenta se a temperatura subir ${dT} °C?`,
      explanation: `ΔL = L₀·α·ΔT = ${L0} m · ${num(a[0])}×10⁻⁵ °C⁻¹ · ${dT} °C = ${num(r2(dL))} mm (1 m = 1.000 mm). Por isso os trilhos têm pequenas folgas.`, res: {
        pede: 'Quanto o trilho aumenta de comprimento com o calor.',
        saber: '**Dilatação linear:** ΔL = L₀ · α · ΔT. L₀ é o comprimento inicial, α é o coeficiente do material e ΔT é quanto a temperatura subiu.',
        passos: [
          ['Multiplique os três.', `ΔL = ${L0} × ${num(a[0])}×10⁻⁵ × ${dT} = ${num(r2(dL / 1000))} m.`, `×10⁻⁵ quer dizer dividir por 100.000. Faça ${L0} × ${num(a[0])} × ${dT} = ${num(L0 * a[0] * dT)} e depois divida por 100.000.`],
          ['Converta para milímetros.', `${num(r2(dL / 1000))} m × 1.000 = **${num(r2(dL))} mm**.`]
        ],
        alts: { [`${num(r2(dL * 10))} mm`]: 'Dez vezes maior: erro com a potência de 10.', [`${num(r2(dL / 10))} mm`]: 'Dez vezes menor: erro com a potência de 10.', [`${num(r2(dL + L0))} mm`]: 'Somou o comprimento inicial ao aumento.' },
        certa: `ΔL = ${num(r2(dL))} mm.`,
        resumo: 'ΔL = L₀·α·ΔT. Dilatação superficial usa 2α; volumétrica usa 3α.'
      },
        hint: 'ΔL = L₀·α·ΔT; depois converta metros para milímetros.' };
  }),
  fam(F, ['Óptica', 'Lentes e espelhos esféricos'], 'medio', 4, 100, r => {
    const trios = []; for (let p = 6; p <= 120; p++) for (let f = 2; f < p - 2; f++) { const q = f * p / (p - f); if (Number.isInteger(q) && q <= 200) trios.push([f, p, q]); }
    const [f, p, q] = r.pick(trios), A = r2(-q / p);
    const o = opcoes(r, `${q} cm`, [p - f, p + f, f * p, Math.round(p * f / (p + f)), q * 2].map(x => `${num(r2(x))} cm`));
    return o && { ...o, statement: `Um objeto é colocado a ${p} cm de uma lente convergente de distância focal ${f} cm. A que distância da lente se forma a imagem nítida?`,
      explanation: `Equação de Gauss: 1/f = 1/p + 1/p' ⇒ 1/p' = 1/${f} − 1/${p} ⇒ p' = ${q} cm. Aumento: A = −p'/p = ${num(A)} (imagem real e invertida).`, res: {
        pede: 'A distância entre a lente e a imagem formada.',
        saber: '**Equação de Gauss:** 1/f = 1/p + 1/p\'. f é a distância focal, p é a distância do objeto e p\' a da imagem. Para lente convergente, f é positivo.',
        passos: [
          ['Isole 1/p\'.', `1/p' = 1/${f} − 1/${p}.`],
          ['Faça a conta das frações.', `1/p' = (${p} − ${f})/(${f}·${p}) = ${p - f}/${f * p}.`, 'Para subtrair frações, use o mesmo denominador: multiplique os de baixo (ou use o MMC).'],
          ['Inverta.', `p' = ${f * p}/${p - f} = **${q} cm**.`, `Atalho útil: p' = f·p/(p − f). Como deu positivo, a imagem é real (se forma do outro lado da lente).`]
        ],
        alts: { [`${p - f} cm`]: 'Subtraiu as distâncias direto. A equação usa os **inversos**.', [`${p + f} cm`]: 'Somou as distâncias. A equação usa os inversos.', [`${num(Math.round(p * f / (p + f)))} cm`]: 'Somou 1/f + 1/p em vez de subtrair.' },
        certa: `p' = ${f}·${p}/(${p} − ${f}) = ${q} cm.`,
        resumo: "Gauss: 1/f = 1/p + 1/p'. Aumento: A = −p'/p. p' positivo = imagem real."
      },
        hint: 'Use 1/f = 1/p + 1/p\'.' };
  }),
  fam(F, ['Hidrostática', 'Pressão hidrostática'], 'enem', 3, 60, r => {
    const h = r.int(1, 12) * 5, p = 1 + h / 10;
    const quem = r.pick(['Um mergulhador', 'Um submarino de pesquisa', 'Uma câmera subaquática', 'Uma mergulhadora']);
    const o = opcoes(r, `${num(p)} atm`, [h / 10, h, 1 + h, p * 2, 1 + h / 5].map(x => `${num(r2(x))} atm`));
    return o && { ...o, statement: `${quem} está a ${h} m de profundidade no mar. Considerando que cada 10 m de água acrescentam cerca de 1 atm e que a pressão na superfície é 1 atm, qual é a pressão total nesse ponto?`,
      explanation: `Pressão da água: ${h}/10 = ${num(h / 10)} atm. Total = pressão atmosférica + hidrostática = 1 + ${num(h / 10)} = ${num(p)} atm.`, res: {
        pede: `A pressão total a ${h} m de profundidade.`,
        saber: 'Debaixo d\'água, a pressão total é a do **ar** (1 atm na superfície) **mais** a da **coluna de água**. No mar, cada 10 m de água somam cerca de 1 atm.',
        passos: [
          ['Pressão da água.', `${h} m ÷ 10 = ${num(h / 10)} atm.`, `A cada 10 m, o peso da água acima equivale a mais 1 atm. Em ${h} m, são ${num(h / 10)} blocos de 10 m.`],
          ['Some a pressão do ar.', `1 + ${num(h / 10)} = **${num(p)} atm**.`]
        ],
        alts: { [`${num(r2(h / 10))} atm`]: 'Esqueceu a pressão do ar (1 atm) que já existe na superfície.', [`${num(h)} atm`]: 'Considerou 1 atm por metro. São 10 m para cada atm.', [`${num(r2(p * 2))} atm`]: 'O dobro do certo.' },
        certa: `1 + ${num(h / 10)} = ${num(p)} atm.`,
        resumo: 'Pressão no fundo = pressão do ar + pressão da coluna de líquido (p = d·g·h).'
      },
        hint: 'Não esqueça de somar a pressão do ar na superfície (1 atm).' };
  }),
  fam(F, ['Dinâmica', 'Movimento circular'], 'medio', 3, 100, r => {
    const v = r.int(2, 30), R = r.pick([1, 2, 4, 5, 8, 10, 20, 25, 50, 100]), a = v * v / R;
    if (Math.abs(a * 100 - Math.round(a * 100)) > 1e-9) return null;
    const m = r.int(6, 16) * 100, pedeF = r.chance(0.4);
    const certo = pedeF ? `${num(r2(m * a))} N` : `${num(r2(a))} m/s²`;
    const ds = pedeF ? [m * v / R, m * v * v, m * a / 10, m * a * 2, m * R / v].map(x => `${num(r2(x))} N`) : [v / R, v * R, v * v * R, 2 * v / R, a * 2].map(x => `${num(r2(x))} m/s²`);
    const o = opcoes(r, certo, ds);
    return o && { ...o, statement: `Um ${pedeF ? `carro de ${m} kg` : 'carro'} faz uma curva circular de raio ${R} m com velocidade constante de ${v} m/s. ${pedeF ? 'Qual a intensidade da força centrípeta sobre ele?' : 'Qual é a sua aceleração centrípeta?'}`,
      explanation: `a꜀ = v²/R = ${v}²/${R} = ${num(r2(a))} m/s².${pedeF ? ` F꜀ = m·a꜀ = ${m}·${num(r2(a))} = ${num(r2(m * a))} N.` : ''}`, res: {
        pede: pedeF ? 'A força centrípeta sobre o carro na curva.' : 'A aceleração centrípeta do carro na curva.',
        saber: 'Numa curva, mesmo com velocidade constante, a **direção** muda. Isso exige uma aceleração apontando para o centro: **a꜀ = v²/R**. A força que causa isso é F꜀ = m·a꜀.',
        passos: [
          ['Calcule a aceleração centrípeta.', `a꜀ = ${v}² ÷ ${R} = ${v * v} ÷ ${R} = ${num(r2(a))} m/s².`, 'A velocidade entra ao quadrado: dobrar a velocidade na curva exige 4 vezes mais aceleração. Por isso curvas em alta velocidade são perigosas.'],
          ...(pedeF ? [['Multiplique pela massa.', `F꜀ = ${m} × ${num(r2(a))} = **${num(r2(m * a))} N**.`]] : [])
        ],
        alts: pedeF ? { [`${num(r2(m * v / R))} N`]: 'Esqueceu de elevar a velocidade ao quadrado.', [`${num(r2(m * v * v))} N`]: 'Esqueceu de dividir pelo raio.' } : { [`${num(r2(v / R))} m/s²`]: 'Esqueceu de elevar a velocidade ao quadrado.', [`${num(r2(v * R))} m/s²`]: 'Multiplicou pelo raio em vez de dividir.' },
        certa: pedeF ? `F꜀ = ${m} × ${num(r2(a))} = ${num(r2(m * a))} N.` : `a꜀ = ${num(r2(a))} m/s².`,
        resumo: 'Curvas: a꜀ = v²/R e F꜀ = m·v²/R.'
      },
        hint: 'Aceleração centrípeta: v²/R. Força: massa vezes essa aceleração.' };
  }),
  fam(F, ['Cinemática', 'Movimento circular uniforme'], 'medio', 2, 60, r => {
    const rpm = r.pick([30, 60, 90, 120, 180, 240, 300, 600, 1200, 1800, 3000, 3600]), f = rpm / 60, T = 1 / f;
    const pedeT = r.chance(0.5);
    const certo = pedeT ? `${num(r2(T))} s` : `${num(f)} Hz`;
    const ds = pedeT ? [f, rpm, 60 / f / 10, T * 2, 1 / rpm].map(x => `${num(r2(x))} s`).filter(x => x !== '0 s') : [rpm, rpm / 6, 1 / f, f * 2, rpm / 100].map(x => `${num(r2(x))} Hz`);
    const o = opcoes(r, certo, ds.concat(pedeT ? ['60 s', '1 s', '0,5 s'] : ['1 Hz', '100 Hz']));
    return o && { ...o, statement: `${r.pick(['O tambor de uma máquina de lavar', 'Um ventilador', 'Uma roda-gigante de brinquedo', 'O motor de uma furadeira', 'Um disco de vinil'])} gira a ${rpm} rotações por minuto. ${pedeT ? 'Qual é o período do movimento?' : 'Qual é a frequência, em hertz?'}`,
      explanation: `f = ${rpm} rpm ÷ 60 = ${num(f)} Hz. T = 1/f = ${num(r2(T))} s.`, res: {
        pede: pedeT ? 'O período: o tempo de uma volta completa.' : 'A frequência em hertz: quantas voltas por segundo.',
        saber: '**Frequência** (f) é quantas voltas por segundo (hertz, Hz). **Período** (T) é o tempo de uma volta. Um é o inverso do outro: T = 1/f. E rpm ÷ 60 = Hz.',
        passos: [
          ['Converta rpm para Hz.', `${rpm} ÷ 60 = ${num(f)} Hz.`, 'rpm é rotações por **minuto**. Um minuto tem 60 segundos, então por segundo são 60 vezes menos voltas.'],
          ...(pedeT ? [['Inverta para achar o período.', `T = 1 ÷ ${num(f)} = **${num(r2(T))} s**.`]] : [])
        ],
        alts: pedeT ? {} : { [`${num(rpm)} Hz`]: 'Esse é o valor em rpm. Faltou dividir por 60.' },
        certa: pedeT ? `T = 1/${num(f)} = ${num(r2(T))} s.` : `f = ${num(f)} Hz.`,
        resumo: 'Hz = rpm ÷ 60. T = 1/f.'
      },
        hint: 'Para passar de rpm para Hz, divida por 60. O período é o inverso da frequência.' };
  }),
  fam(F, ['Energia', 'Rendimento'], 'enem', 2, 80, r => {
    const tot = r.int(2, 50) * 100, util = r.int(1, 19) * tot / 20;
    const maq = r.pick(['Um motor elétrico', 'Uma lâmpada', 'Um painel solar', 'Um motor a combustão', 'Uma usina']);
    const eta = util / tot * 100;
    const o = opcoes(r, pct(eta), [100 - eta, eta / 10, tot / util, eta + 10, util / 100].map(x => pct(r2(x))));
    return o && { ...o, statement: `${maq} recebe ${num(tot)} J de energia e transforma ${num(util)} J em energia útil. Qual é o seu rendimento?`,
      explanation: `Rendimento = útil/total = ${num(util)}/${num(tot)} = ${num(r2(util / tot))} = ${pct(eta)}. O restante (${pct(100 - eta)}) é dissipado, principalmente como calor.`, res: {
        pede: 'Que porcentagem da energia recebida vira energia útil.',
        saber: '**Rendimento** (η) = energia útil ÷ energia total. Nenhuma máquina real tem 100%: parte da energia sempre se perde, geralmente como calor.',
        passos: [
          ['Divida a útil pela total.', `${num(util)} ÷ ${num(tot)} = ${num(r2(util / tot))}.`],
          ['Passe para porcentagem.', `${num(r2(util / tot))} × 100 = **${pct(eta)}**.`, 'Multiplicar por 100 transforma o número decimal em porcentagem: 0,25 = 25%.']
        ],
        alts: { [pct(r2(100 - eta))]: 'Essa é a porcentagem **perdida**, não a útil.', [pct(r2(eta / 10))]: 'Erro ao passar para porcentagem.' },
        certa: `η = ${pct(eta)}.`,
        resumo: 'η = útil ÷ total. Perdas = 100% − η.'
      },
        hint: 'η = energia útil ÷ energia total.' };
  }),
  fam(F, ['Termologia', 'Mudanças de estado'], 'medio', 4, 100, r => {
    const m = r.int(1, 20) * 10, Tf = r.int(1, 8) * 10, Q1 = m * 80, Q2 = m * 1 * Tf, Qt = Q1 + Q2;
    const o = opcoes(r, `${num(Qt)} cal`, [Q1, Q2, m * Tf * 80, Qt + m * 80, m * (80 - Tf)].map(x => `${num(x)} cal`));
    return o && { ...o, statement: `Quanto calor é preciso para transformar ${m} g de gelo a 0 °C em água a ${Tf} °C? Use calor latente de fusão do gelo = 80 cal/g e calor específico da água = 1 cal/g·°C.`,
      explanation: `Derreter: Q = m·L = ${m}·80 = ${num(Q1)} cal. Aquecer a água: Q = m·c·ΔT = ${m}·1·${Tf} = ${num(Q2)} cal. Total: ${num(Qt)} cal.`, res: {
        pede: 'O calor total para derreter o gelo e depois esquentar a água.',
        saber: 'Há dois tipos de calor: **latente** (muda o estado, sem mudar a temperatura): Q = m·L; e **sensível** (muda a temperatura): Q = m·c·ΔT. Aqui acontecem os dois, um depois do outro.',
        passos: [
          ['Derreta o gelo (calor latente).', `Q₁ = ${m} × 80 = ${num(Q1)} cal.`, 'Enquanto o gelo derrete, a temperatura fica parada em 0 °C. Toda a energia vai para quebrar a estrutura do gelo.'],
          ['Aqueça a água (calor sensível).', `Q₂ = ${m} × 1 × ${Tf} = ${num(Q2)} cal.`],
          ['Some.', `${num(Q1)} + ${num(Q2)} = **${num(Qt)} cal**.`]
        ],
        alts: { [`${num(Q1)} cal`]: 'Só derreteu o gelo; faltou aquecer a água.', [`${num(Q2)} cal`]: 'Só aqueceu a água; faltou derreter o gelo.', [`${num(m * Tf * 80)} cal`]: 'Misturou as duas fórmulas numa só.' },
        certa: `${num(Q1)} + ${num(Q2)} = ${num(Qt)} cal.`,
        resumo: 'Mudança de estado: Q = m·L. Mudança de temperatura: Q = m·c·ΔT. Some as etapas.'
      },
        hint: 'São duas etapas: mudança de estado (m·L) e aquecimento (m·c·ΔT).' };
  }),
  fam(F, ['Eletrostática', 'Lei de Coulomb'], 'medio', 3, 100, r => {
    const a = r.pick([1, 2, 3, 4]), b = r.pick([1, 2, 3]), d = r.pick([2, 3, 1 / 2]);
    const fator = a * b / (d * d);
    const f = x => x >= 1 ? `${num(r2(x))} vezes maior` : Number.isInteger(1 / x) ? `${frac(1, 1 / x)} da original` : `${num(r2(x))} vezes a original`;
    const dtxt = d === 0.5 ? 'reduzida à metade' : `multiplicada por ${d}`;
    if (fator === 1) return null;
    const o = opcoes(r, f(fator), [f(a * b / d), f(a * b * d * d), f(a + b), f(a * b), f(d * d / (a * b))]);
    return o && { ...o, statement: `Duas cargas puntiformes se atraem com força F. Uma das cargas é multiplicada por ${a}, a outra por ${b}, e a distância entre elas é ${dtxt}. A nova força passa a ser:`,
      explanation: `F = k·q₁·q₂/d². Fator = (${a}·${b})/(${d === 0.5 ? '1/2' : d})² = ${num(r2(fator))}. A força fica ${f(fator)}.`, res: {
        pede: 'Quantas vezes a força muda com as novas cargas e a nova distância.',
        saber: '**Lei de Coulomb:** F = k·q₁·q₂/d². A força é proporcional ao **produto das cargas** e inversamente proporcional ao **quadrado da distância**.',
        passos: [
          ['Efeito das cargas.', `As cargas multiplicam a força por ${a} × ${b} = ${a * b}.`],
          ['Efeito da distância.', `A distância ${dtxt} divide a força por ${d === 0.5 ? '(1/2)² = 1/4, ou seja, multiplica por 4' : `${d}² = ${d * d}`}.`, 'Como a distância vai ao quadrado no denominador: dobrar a distância divide a força por 4; reduzir à metade multiplica por 4.'],
          ['Junte os efeitos.', `Fator = ${a * b} ÷ ${d === 0.5 ? '1/4' : d * d} = ${num(r2(fator))}. A força fica **${f(fator)}**.`]
        ],
        alts: { [f(a * b / d)]: 'Esqueceu de elevar a distância ao quadrado.', [f(a * b * d * d)]: 'Multiplicou pelo quadrado da distância; o certo é dividir.', [f(a * b)]: 'Esqueceu o efeito da distância.' },
        certa: `Fator = ${num(r2(fator))}.`,
        resumo: 'F ∝ q₁·q₂/d². Distância ao quadrado: 2× mais longe ⇒ força 4× menor.'
      },
        hint: 'A força é proporcional ao produto das cargas e inversamente proporcional ao quadrado da distância.' };
  }),
  fam(F, ['Cinemática', 'Velocidade média'], 'medio', 4, 60, r => {
    const pares = [[30, 60], [40, 60], [60, 90], [20, 30], [60, 120], [40, 120], [80, 120], [45, 90], [12, 24], [10, 15]];
    const [v1, v2] = r.shuffle(r.pick(pares)), vm = 2 * v1 * v2 / (v1 + v2);
    const o = opcoes(r, `${num(vm)} km/h`, [(v1 + v2) / 2, v1 + v2, Math.abs(v2 - v1), Math.max(v1, v2), vm + 5].map(x => `${num(r2(x))} km/h`));
    return o && { ...o, statement: `Um viajante percorre metade de um trajeto a ${v1} km/h e a outra metade a ${v2} km/h. Qual é a sua velocidade média no trajeto todo?`,
      explanation: `Com distâncias iguais d, o tempo total é d/${v1} + d/${v2}. v = 2d/(d/${v1} + d/${v2}) = 2·${v1}·${v2}/(${v1} + ${v2}) = ${num(vm)} km/h. Não é a média simples (${num((v1 + v2) / 2)}).`, res: {
        pede: 'A velocidade média na viagem inteira.',
        saber: 'Velocidade média é **distância total ÷ tempo total**, nunca a média das velocidades. Quando as **distâncias** são iguais, o trecho lento dura mais e "pesa" mais.',
        passos: [
          ['Invente uma distância fácil.', `Suponha que cada metade tenha ${v1 * v2 / gcd(v1, v2)} km.`, 'Escolher um número que seja divisível pelas duas velocidades deixa as contas inteiras. O resultado final não depende desse número.'],
          ['Calcule os tempos.', `${v1 * v2 / gcd(v1, v2)}/${v1} = ${v2 / gcd(v1, v2)} h e ${v1 * v2 / gcd(v1, v2)}/${v2} = ${v1 / gcd(v1, v2)} h.`],
          ['Divida distância total por tempo total.', `${2 * v1 * v2 / gcd(v1, v2)} ÷ ${(v1 + v2) / gcd(v1, v2)} = **${num(vm)} km/h**.`]
        ],
        alts: { [`${num(r2((v1 + v2) / 2))} km/h`]: 'Essa é a média simples das velocidades. Ela só valeria se os **tempos** fossem iguais, não as distâncias.', [`${num(v1 + v2)} km/h`]: 'Somou as velocidades.', [`${num(Math.max(v1, v2))} km/h`]: 'Essa é só a maior velocidade.' },
        certa: `vₘ = 2·${v1}·${v2}/(${v1} + ${v2}) = ${num(vm)} km/h.`,
        resumo: 'vₘ = distância total ÷ tempo total. Metades de distância: 2v₁v₂/(v₁ + v₂), sempre menor que a média simples.'
      },
        hint: 'Velocidade média = distância total ÷ tempo total. Com metades de distância, use a média harmônica.' };
  }),
  fam(F, ['Hidrostática', 'Pressão'], 'fundamental', 2, 60, r => {
    const Fz = r.int(1, 30) * 100, A = r.pick([0.01, 0.02, 0.05, 0.1, 0.2, 0.25, 0.5, 2]), p = Fz / A;
    const o = opcoes(r, `${num(p)} Pa`, [Fz * A, Fz, p / 10, p * 2, Fz / (A * 100)].map(x => `${num(r2(x))} Pa`));
    return o && { ...o, statement: `Uma caixa que pesa ${num(Fz)} N está apoiada sobre uma base de ${num(A)} m². Qual é a pressão que ela exerce no chão?`,
      explanation: `p = F/A = ${num(Fz)}/${num(A)} = ${num(p)} Pa. Quanto menor a área de apoio, maior a pressão.`, res: {
        pede: 'A pressão que a caixa faz no chão.',
        saber: '**Pressão** é força dividida pela área onde ela se apoia: p = F/A. Em N e m², o resultado sai em pascal (Pa).',
        passos: [
          ['Divida a força pela área.', `p = ${num(Fz)} ÷ ${num(A)} = **${num(p)} Pa**.`, 'Dividir por um número menor que 1 aumenta o resultado. É por isso que um salto fino afunda na areia e um tênis largo não: área pequena, pressão grande.']
        ],
        alts: { [`${num(r2(Fz * A))} Pa`]: 'Multiplicou força e área. Pressão é divisão.', [`${num(Fz)} Pa`]: 'Esse é o peso; faltou dividir pela área.' },
        certa: `p = ${num(Fz)}/${num(A)} = ${num(p)} Pa.`,
        resumo: 'p = F/A. Menor área, maior pressão.'
      },
        hint: 'Pressão = força ÷ área.' };
  }),

  // ================= QUÍMICA =================
  ...(() => {
    const SUBST = [['água (H₂O)', 18], ['gás carbônico (CO₂)', 44], ['cloreto de sódio (NaCl)', 58.5], ['glicose (C₆H₁₂O₆)', 180], ['metano (CH₄)', 16], ['amônia (NH₃)', 17], ['gás oxigênio (O₂)', 32], ['hidróxido de sódio (NaOH)', 40], ['carbonato de cálcio (CaCO₃)', 100], ['ácido sulfúrico (H₂SO₄)', 98], ['etanol (C₂H₆O)', 46], ['ácido clorídrico (HCl)', 36.5], ['gás nitrogênio (N₂)', 28], ['sacarose (C₁₂H₂₂O₁₁)', 342]];
    return [
      fam(Q, ['Química geral', 'Quantidade de matéria (mol)'], 'medio', 2, 100, r => {
        const [s, Mm] = r.pick(SUBST), n = r.pick([0.1, 0.2, 0.25, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 10]), m = r2(Mm * n);
        const o = opcoes(r, `${num(n)} mol`, [m * Mm, Mm / m, n * 2, n / 2, n * 6].map(x => `${num(r2(x))} mol`));
        return o && { ...o, statement: `Quantos mols existem em ${num(m)} g de ${s}? (Massa molar: ${num(Mm)} g/mol.)`, explanation: `n = m/M = ${num(m)}/${num(Mm)} = ${num(n)} mol.`, res: {
        pede: `Quantos mols há em ${num(m)} g de ${s}.`,
        saber: '**Massa molar** (M) é a massa de 1 mol. O número de mols é quantas "porções de 1 mol" cabem na massa dada: n = m ÷ M.',
        passos: [
          ['Divida a massa pela massa molar.', `n = ${num(m)} ÷ ${num(Mm)} = **${num(n)} mol**.`, `Se 1 mol pesa ${num(Mm)} g, quantas vezes ${num(Mm)} g cabem em ${num(m)} g? Isso é uma divisão.`]
        ],
        alts: { [`${num(r2(m * Mm))} mol`]: 'Multiplicou massa e massa molar; o certo é dividir.', [`${num(r2(Mm / m))} mol`]: 'Dividiu ao contrário (M ÷ m).' },
        certa: `n = ${num(m)}/${num(Mm)} = ${num(n)} mol.`,
        resumo: 'n = m/M. Gramas ÷ (g/mol) = mol.'
      },
        hint: 'Número de mols = massa ÷ massa molar.' };
      }),
      fam(Q, ['Química geral', 'Constante de Avogadro'], 'medio', 2, 60, r => {
        const [s, Mm] = r.pick(SUBST), n = r.pick([0.5, 1, 2, 3, 4, 5, 0.1, 0.2, 10]), m = r2(Mm * n);
        const part = n * 6, e = part >= 10 ? 24 : 23, man = part >= 10 ? part / 10 : part;
        const f = (x, y) => `${num(r2(x))} × 10${sup(y)} moléculas`;
        const o = opcoes(r, f(man, e), [f(man, e - 1), f(man, e + 1), f(6, 23), f(m * 6 >= 10 ? m * 0.6 : m * 6, 23), f(man * 2, e)]);
        return o && { ...o, statement: `Quantas moléculas existem em ${num(m)} g de ${s}? (M = ${num(Mm)} g/mol; constante de Avogadro = 6 × 10²³ mol⁻¹.)`, explanation: `n = ${num(m)}/${num(Mm)} = ${num(n)} mol. Moléculas = ${num(n)} × 6 × 10²³ = ${f(man, e).replace(' moléculas', '')}.`, res: {
        pede: `Quantas moléculas há em ${num(m)} g de ${s}.`,
        saber: '1 mol de qualquer substância tem **6 × 10²³** partículas (constante de Avogadro). Então: massa → mols (÷ massa molar) → moléculas (× 6 × 10²³).',
        passos: [
          ['Ache os mols.', `n = ${num(m)} ÷ ${num(Mm)} = ${num(n)} mol.`],
          ['Multiplique por 6 × 10²³.', `${num(n)} × 6 × 10²³ = ${num(n * 6)} × 10²³ = **${f(man, e).replace(' moléculas', '')}** moléculas.`, `Em notação científica, o número da frente precisa ficar entre 1 e 10. ${n * 6 >= 10 ? `${num(n * 6)} passa de 10, então vira ${num(man)} e o expoente sobe para 24.` : ''}`]
        ],
        alts: { [f(6, 23)]: 'Esse é o número de moléculas em **1 mol**.', [f(man, e - 1)]: 'Errou a potência de 10 ao ajustar a notação científica.', [f(man, e + 1)]: 'Errou a potência de 10 ao ajustar a notação científica.' },
        certa: `${num(n)} mol × 6 × 10²³ = ${f(man, e)}.`,
        resumo: 'massa ÷ M = mols; mols × 6 × 10²³ = partículas.'
      },
        hint: 'Primeiro ache os mols; depois multiplique por 6 × 10²³.' };
      }),
      fam(Q, ['Soluções', 'Concentração em mol/L'], 'enem', 3, 100, r => {
        const [s, Mm] = r.pick(SUBST.filter(x => !/gás/.test(x[0]))), n = r.pick([0.05, 0.1, 0.2, 0.25, 0.5, 1, 2]), V = r.pick([0.1, 0.25, 0.5, 1, 2, 0.2]), m = r2(n * Mm), Cm = r2(n / V);
        if (!Cm || Cm > 5) return null;
        const o = opcoes(r, `${num(Cm)} mol/L`, [m / V, n * V, Cm * 2, Cm / 10, m / Mm].map(x => `${num(r2(x))} mol/L`));
        return o && { ...o, statement: `Dissolvem-se ${num(m)} g de ${s} em água até completar ${num(V * 1000)} mL de solução. Qual é a concentração em mol/L? (M = ${num(Mm)} g/mol.)`, explanation: `n = ${num(m)}/${num(Mm)} = ${num(n)} mol. Volume = ${num(V)} L. Concentração = ${num(n)}/${num(V)} = ${num(Cm)} mol/L.`, res: {
        pede: 'A concentração da solução em mol por litro.',
        saber: '**Concentração em quantidade de matéria** (molaridade): C = mols de soluto ÷ volume da solução em **litros**.',
        passos: [
          ['Ache os mols do soluto.', `n = ${num(m)} ÷ ${num(Mm)} = ${num(n)} mol.`],
          ['Passe o volume para litros.', `${num(V * 1000)} mL = ${num(V)} L.`, 'Para ir de mL para L, divida por 1.000.'],
          ['Divida.', `C = ${num(n)} ÷ ${num(V)} = **${num(Cm)} mol/L**.`]
        ],
        alts: { [`${num(r2(m / V))} mol/L`]: 'Usou a massa em gramas, não os mols. Isso daria g/L.', [`${num(r2(n * V))} mol/L`]: 'Multiplicou pelo volume em vez de dividir.' },
        certa: `C = ${num(n)}/${num(V)} = ${num(Cm)} mol/L.`,
        resumo: 'mol/L = (massa ÷ massa molar) ÷ volume em L.'
      },
        hint: 'Ache os mols do soluto e divida pelo volume em litros.' };
      }),
      fam(Q, ['Gases', 'Volume molar'], 'medio', 3, 60, r => {
        const gs = SUBST.filter(x => /gás|metano|amônia/.test(x[0])), [s, Mm] = r.pick(gs), n = r.pick([0.25, 0.5, 1, 1.5, 2, 3, 5, 10]), m = r2(n * Mm), V = r2(n * 22.4);
        const o = opcoes(r, `${num(V)} L`, [m * 22.4, 22.4, V / 2, n * 25, Mm / 22.4].map(x => `${num(r2(x))} L`));
        return o && { ...o, statement: `Qual volume ocupam ${num(m)} g de ${s} nas CNTP? (M = ${num(Mm)} g/mol; volume molar = 22,4 L/mol.)`, explanation: `n = ${num(m)}/${num(Mm)} = ${num(n)} mol. V = ${num(n)} × 22,4 = ${num(V)} L.`, res: {
        pede: 'O volume do gás nas condições normais (CNTP).',
        saber: 'Nas **CNTP** (0 °C e 1 atm), **1 mol de qualquer gás ocupa 22,4 L**. Então: massa → mols → volume.',
        passos: [
          ['Ache os mols.', `n = ${num(m)} ÷ ${num(Mm)} = ${num(n)} mol.`],
          ['Multiplique por 22,4 L.', `${num(n)} × 22,4 = **${num(V)} L**.`, 'Curioso: o volume não depende de qual gás é, só de quantos mols. Um mol de hidrogênio e um de gás carbônico ocupam o mesmo espaço nas CNTP.']
        ],
        alts: { [`${num(r2(m * 22.4))} L`]: 'Multiplicou a massa em gramas por 22,4. Primeiro é preciso achar os mols.', [`${num(22.4)} L`]: 'Esse é o volume de 1 mol.' },
        certa: `${num(n)} × 22,4 = ${num(V)} L.`,
        resumo: 'CNTP: 1 mol de gás = 22,4 L.'
      },
        hint: 'Nas CNTP, 1 mol de qualquer gás ocupa 22,4 L.' };
      }),
      fam(Q, ['Físico-química', 'pH e pOH'], 'enem', 4, 40, r => {
        const k = r.int(1, 13), base = r.chance(0.5), pH = base ? 14 - k : k;
        const ion = base ? `[OH⁻] = 10⁻${sup(k).replace('⁻', '')} mol/L` : `[H⁺] = 10⁻${sup(k)} mol/L`;
        const o = opcoes(r, num(pH), [num(base ? k : 14 - k), num(k + 1), num(-k), num(7), num(Math.abs(pH - 1))]);
        const car = pH < 7 ? 'ácida' : pH > 7 ? 'básica' : 'neutra';
        return o && { ...o, statement: `Uma solução aquosa, a 25 °C, tem ${ion}. Qual é o seu pH?`, explanation: base ? `pOH = ${k}; como pH + pOH = 14, pH = ${pH} (solução ${car}).` : `pH = −log[H⁺] = ${k} (solução ${car}).`, res: {
        pede: 'O pH da solução.',
        saber: 'pH = −log[H⁺] e pOH = −log[OH⁻]. A 25 °C, **pH + pOH = 14**. Quando a questão dá [OH⁻], calcule o pOH e depois faça 14 − pOH.',
        passos: base ? [
          ['Calcule o pOH.', `[OH⁻] = 10⁻${k} ⇒ pOH = ${k}.`],
          ['Use pH + pOH = 14.', `pH = 14 − ${k} = **${pH}**.`, 'Muitas soluções básicas são dadas pela concentração de OH⁻. Mas a pergunta é o pH, então falta esse último passo.']
        ] : [
          ['Leia o expoente.', `[H⁺] = 10⁻${k} ⇒ pH = **${k}**.`]
        ],
        alts: base ? { [num(k)]: 'Esse é o **pOH**, não o pH. Faltou fazer 14 − pOH.' } : { [num(14 - k)]: 'Esse seria o pOH.' },
        certa: `pH = ${pH} (solução ${car}).`,
        resumo: 'pH + pOH = 14 (25 °C). pH < 7 ácido; > 7 básico.'
      },
        hint: 'pH = −log[H⁺] e pH + pOH = 14 a 25 °C.' };
      }),
      fam(Q, ['Estequiometria', 'Cálculo estequiométrico'], 'enem', 4, 120, r => {
        const R = r.pick([
          { eq: 'CH₄ + 2 O₂ → CO₂ + 2 H₂O', a: ['metano', 16, 1], b: ['gás carbônico', 44, 1] },
          { eq: 'C₂H₆O + 3 O₂ → 2 CO₂ + 3 H₂O', a: ['etanol', 46, 1], b: ['gás carbônico', 44, 2] },
          { eq: 'CaCO₃ → CaO + CO₂', a: ['carbonato de cálcio', 100, 1], b: ['óxido de cálcio', 56, 1] },
          { eq: '2 H₂ + O₂ → 2 H₂O', a: ['gás hidrogênio', 2, 2], b: ['água', 18, 2] },
          { eq: 'N₂ + 3 H₂ → 2 NH₃', a: ['gás nitrogênio', 28, 1], b: ['amônia', 17, 2] },
          { eq: 'C₆H₁₂O₆ → 2 C₂H₆O + 2 CO₂', a: ['glicose', 180, 1], b: ['etanol', 46, 2] },
          { eq: 'Fe₂O₃ + 3 CO → 2 Fe + 3 CO₂', a: ['óxido de ferro III', 160, 1], b: ['ferro', 56, 2] },
          { eq: 'NaOH + HCl → NaCl + H₂O', a: ['hidróxido de sódio', 40, 1], b: ['cloreto de sódio', 58.5, 1] }
        ]);
        const mols = r.pick([0.5, 1, 2, 2.5, 3, 4, 5, 10, 20, 50, 100]), ma = r2(mols * R.a[1] * R.a[2] / R.a[2]);
        const mb = r2(mols / R.a[2] * R.b[2] * R.b[1]);
        const u = ma >= 1000 ? 'kg' : 'g', f = x => u === 'kg' ? `${num(r2(x / 1000))} kg` : `${num(r2(x))} g`;
        const o = opcoes(r, f(mb), [mols * R.b[1], ma * R.b[1] / R.a[1] * (R.b[2] === 1 ? 2 : 0.5), ma, mb * 2 === mb ? mb + 1 : mb / 2, ma + mb].map(f));
        return o && { ...o, statement: `Considere a reação balanceada: ${R.eq}. Partindo de ${f(ma)} de ${R.a[0]} (M = ${num(R.a[1])} g/mol), qual massa de ${R.b[0]} (M = ${num(R.b[1])} g/mol) se forma, com rendimento total?`,
          explanation: `${f(ma)} de ${R.a[0]} = ${num(r2(ma / R.a[1]))} mol. Pela proporção ${R.a[2]} : ${R.b[2]}, formam-se ${num(r2(ma / R.a[1] * R.b[2] / R.a[2]))} mol de ${R.b[0]}, ou seja, ${num(r2(ma / R.a[1] * R.b[2] / R.a[2]))} × ${num(R.b[1])} = ${f(mb)}.`,
          res: {
          pede: `A massa de ${R.b[0]} produzida a partir de ${f(ma)} de ${R.a[0]}.`,
          saber: 'No **cálculo estequiométrico**, os coeficientes da equação balanceada dão a proporção em **mols**. O caminho é sempre: massa → mols → proporção da equação → mols → massa.',
          passos: [
            ['Massa do reagente → mols.', `${f(ma)} ÷ ${num(R.a[1])} g/mol = ${num(r2(ma / R.a[1]))} mol de ${R.a[0]}.`, u === 'kg' ? 'Atenção: 1 kg = 1.000 g. Faça a conta em gramas.' : 'Dividir pela massa molar diz quantas "porções de 1 mol" existem.'],
            ['Use a proporção da equação.', `${R.a[2]} mol de ${R.a[0]} : ${R.b[2]} mol de ${R.b[0]} ⇒ ${num(r2(ma / R.a[1] * R.b[2] / R.a[2]))} mol de ${R.b[0]}.`, `Os números na frente das fórmulas (coeficientes) dizem em que proporção as substâncias reagem e se formam. Em ${R.eq}, para cada ${R.a[2]} de ${R.a[0]} formam-se ${R.b[2]} de ${R.b[0]}.`],
            ['Mols do produto → massa.', `${num(r2(ma / R.a[1] * R.b[2] / R.a[2]))} × ${num(R.b[1])} = **${f(mb)}**.`]
          ],
          alts: { [f(ma)]: `Essa é a massa de ${R.a[0]} (o reagente), não do produto.`, [f(ma + mb)]: 'Somou as massas de reagente e produto.', [f(mols * R.b[1])]: R.a[2] === R.b[2] ? 'Valor perto do certo, com erro na proporção.' : 'Ignorou a proporção entre os coeficientes da equação.' },
          certa: `${f(mb)} de ${R.b[0]}.`,
          resumo: 'Estequiometria: massa → mol → proporção dos coeficientes → mol → massa.'
        },
          hint: 'Massa → mols → proporção da equação → mols do produto → massa.' };
      }),
      fam(Q, ['Soluções', 'Mistura de soluções'], 'medio', 4, 100, r => {
        const C1 = r.int(1, 10) / 10 * r.pick([1, 2, 5]), V1 = r.int(1, 10) * 100, C2 = r.int(1, 10) / 10 * r.pick([1, 2, 5]), V2 = r.int(1, 10) * 100;
        if (C1 === C2) return null;
        const Cf = (C1 * V1 + C2 * V2) / (V1 + V2); if (Math.abs(Cf * 100 - Math.round(Cf * 100)) > 1e-9) return null;
        const o = opcoes(r, `${num(Cf)} mol/L`, [(C1 + C2) / 2, C1 + C2, (C1 * V1 + C2 * V2) / 1000, Math.max(C1, C2), Cf * 2].map(x => `${num(r2(x))} mol/L`));
        return o && { ...o, statement: `Misturam-se ${V1} mL de uma solução de NaCl a ${num(C1)} mol/L com ${V2} mL de outra solução de NaCl a ${num(C2)} mol/L. Qual é a concentração da mistura?`,
          explanation: `C·V total = ${num(C1)}·${V1} + ${num(C2)}·${V2} = ${num(r2(C1 * V1 + C2 * V2))}. Volume final = ${V1 + V2} mL. C = ${num(r2(C1 * V1 + C2 * V2))}/${V1 + V2} = ${num(Cf)} mol/L.`, res: {
          pede: 'A concentração final depois de misturar duas soluções do mesmo sal.',
          saber: 'Ao misturar soluções do **mesmo soluto**, os mols se somam e os volumes se somam. A concentração final é a média **ponderada pelos volumes**: C_f = (C₁V₁ + C₂V₂)/(V₁ + V₂).',
          passos: [
            ['Some a "quantidade de soluto" (C·V).', `${num(C1)}·${V1} + ${num(C2)}·${V2} = ${num(r2(C1 * V1 + C2 * V2))}.`, 'C × V dá a quantidade de mols (em mmol, já que o volume está em mL). É o que cada solução leva para a mistura.'],
            ['Some os volumes.', `${V1} + ${V2} = ${V1 + V2} mL.`],
            ['Divida.', `${num(r2(C1 * V1 + C2 * V2))} ÷ ${V1 + V2} = **${num(Cf)} mol/L**.`]
          ],
          alts: { [`${num(r2((C1 + C2) / 2))} mol/L`]: 'Essa é a média simples. Só valeria se os volumes fossem iguais.', [`${num(r2(C1 + C2))} mol/L`]: 'Somou as concentrações. Misturar não soma concentrações.', [`${num(Math.max(C1, C2))} mol/L`]: 'A mistura tem que ficar **entre** as duas concentrações.' },
          certa: `C_f = ${num(Cf)} mol/L.`,
          resumo: 'Mistura do mesmo soluto: C_f = (C₁V₁ + C₂V₂)/(V₁ + V₂). O resultado fica entre C₁ e C₂.'
        },
        hint: 'Na mistura do mesmo soluto, C₁V₁ + C₂V₂ = C_f·(V₁ + V₂).' };
      }),
      fam(Q, ['Química geral', 'Rendimento de reação'], 'enem', 4, 60, r => {
        const teo = r.int(2, 60) * 10, p = r.pick([50, 60, 70, 75, 80, 85, 90, 95]), real = r2(teo * p / 100);
        const prod = r.pick(['ferro', 'etanol', 'amônia', 'cal virgem', 'sabão', 'biodiesel']);
        const o = opcoes(r, `${num(real)} kg`, [teo, teo - p, teo * (100 - p) / 100, teo * p / 1000, real + 10].map(x => `${num(r2(x))} kg`));
        return o && { ...o, statement: `Uma indústria calculou que, com a matéria-prima disponível, poderia obter no máximo ${teo} kg de ${prod}. Se o rendimento real do processo é de ${p}%, quanto ${prod} é efetivamente produzido?`, explanation: `Massa real = ${teo} × ${num(p / 100)} = ${num(real)} kg.`, res: {
          pede: `Quanto ${prod} sai de verdade, com rendimento de ${p}%.`,
          saber: '**Rendimento** é a porcentagem do máximo teórico que realmente se obtém. Massa real = massa teórica × rendimento.',
          passos: [
            ['Transforme o rendimento em decimal.', `${p}% = ${num(p / 100)}.`],
            ['Multiplique.', `${teo} × ${num(p / 100)} = **${num(real)} kg**.`, `Se o máximo seria ${teo} kg e só ${p}% disso se forma, a produção real é ${p}% de ${teo}.`]
          ],
          alts: { [`${num(teo)} kg`]: 'Esse é o máximo teórico (100%).', [`${num(teo - p)} kg`]: `Tirou ${p} kg, e não ${p}%.`, [`${num(r2(teo * (100 - p) / 100))} kg`]: 'Essa é a parte **perdida**.' },
          certa: `${teo} × ${num(p / 100)} = ${num(real)} kg.`,
          resumo: 'Real = teórico × rendimento. Perdas = teórico − real.'
        },
        hint: 'Massa obtida = massa teórica × rendimento.' };
      }),
      fam(Q, ['Química analítica', 'Titulação'], 'medio', 4, 80, r => {
        const ac = r.pick([['HCl', 1], ['H₂SO₄', 2]]), Cb = r.pick([0.1, 0.2, 0.5, 1]), Vb = r.int(5, 50), Va = r.pick([10, 20, 25, 50]);
        const raw = Cb * Vb / (ac[1] * Va); if (Math.abs(raw * 100 - Math.round(raw * 100)) > 1e-9) return null; const Ca = r2(raw); if (!Ca) return null;
        const o = opcoes(r, `${num(Ca)} mol/L`, [Cb * Vb / Va, Cb * Va / Vb, Ca * 2, Cb, Ca / 2].map(x => `${num(r2(x))} mol/L`));
        return o && { ...o, statement: `Na titulação de ${Va} mL de uma solução de ${ac[0]}, gastaram-se ${Vb} mL de NaOH a ${num(Cb)} mol/L até a neutralização completa. Qual é a concentração do ácido?`,
          explanation: `Mols de NaOH = ${num(Cb)} × ${Vb}/1000. ${ac[1] === 2 ? 'Cada H₂SO₄ neutraliza 2 NaOH, então mols de ácido = metade. ' : 'A proporção HCl : NaOH é 1 : 1. '}C = ${num(Cb)}·${Vb}/(${ac[1]}·${Va}) = ${num(Ca)} mol/L.`, res: {
          pede: 'A concentração da solução de ácido.',
          saber: 'Na **titulação**, adiciona-se a base até neutralizar todo o ácido. No ponto final, **mols de H⁺ = mols de OH⁻**. Cada HCl tem 1 H⁺; cada H₂SO₄ tem 2.',
          passos: [
            ['Calcule os mols de NaOH gastos.', `${num(Cb)} mol/L × ${num(Vb / 1000)} L = ${num(r2(Cb * Vb / 1000 * 1000) / 1000)} mol.`],
            ['Ache os mols de ácido.', ac[1] === 2 ? 'Cada H₂SO₄ neutraliza 2 NaOH: mols de ácido = metade dos mols de NaOH.' : 'HCl e NaOH reagem 1 para 1: mesmos mols.', ac[1] === 2 ? 'H₂SO₄ libera dois H⁺. Então uma molécula de ácido "consome" duas de base.' : undefined],
            ['Divida pelo volume de ácido.', `C = ${num(Cb)}·${Vb} ÷ (${ac[1]}·${Va}) = **${num(Ca)} mol/L**.`]
          ],
          alts: { [`${num(r2(Cb * Vb / Va))} mol/L`]: ac[1] === 2 ? 'Esqueceu que o H₂SO₄ tem 2 H⁺.' : 'Valor perto do certo, com erro na proporção.', [`${num(r2(Cb * Va / Vb))} mol/L`]: 'Inverteu os volumes de ácido e de base.', [`${num(Cb)} mol/L`]: 'Essa é a concentração da base.' },
          certa: `C = ${num(Ca)} mol/L.`,
          resumo: 'Titulação: n(H⁺) = n(OH⁻). C_ácido·V_ácido·(nº de H⁺) = C_base·V_base·(nº de OH⁻).'
        },
        hint: 'No ponto de equivalência, mols de H⁺ = mols de OH⁻.' };
      }),
      fam(Q, ['Química ambiental', 'Partes por milhão (ppm)'], 'enem', 3, 60, r => {
        const mg = r.int(1, 50) * r.pick([1, 2, 5]) / 10, L = r.pick([1, 2, 5, 10, 0.5]), ppm = r2(mg / L);
        const sub = r.pick(['flúor', 'cloro', 'chumbo', 'nitrato', 'mercúrio']);
        const o = opcoes(r, `${num(ppm)} ppm`, [mg * L, ppm * 1000, ppm / 1000, mg, ppm * 10].map(x => `${num(r2(x))} ppm`));
        return o && { ...o, statement: `Uma amostra de ${num(L)} L de água contém ${num(mg)} mg de ${sub}. Qual é a concentração desse elemento em ppm (considerando 1 L de água ≈ 1 kg)?`, explanation: `ppm = mg de soluto por kg (≈ por litro de água): ${num(mg)} mg/${num(L)} L = ${num(ppm)} ppm.`, res: {
          pede: `A concentração de ${sub} na água, em ppm.`,
          saber: '**ppm** (partes por milhão) quer dizer 1 parte em 1.000.000. Como 1 kg = 1.000.000 mg, **1 ppm = 1 mg por kg**. Na água, 1 L ≈ 1 kg, então 1 ppm ≈ 1 mg por litro.',
          passos: [
            ['Divida a massa (mg) pelo volume (L).', `${num(mg)} mg ÷ ${num(L)} L = **${num(ppm)} ppm**.`, `Cada litro tem ${num(ppm)} mg da substância. Como um litro de água pesa cerca de 1 kg (1 milhão de mg), isso é ${num(ppm)} partes por milhão.`]
          ],
          alts: { [`${num(r2(mg * L))} ppm`]: 'Multiplicou pelo volume em vez de dividir.', [`${num(r2(ppm * 1000))} ppm`]: 'Mil vezes maior: erro na conversão de unidades.', [`${num(r2(ppm / 1000))} ppm`]: 'Mil vezes menor: erro na conversão de unidades.' },
          certa: `${num(mg)}/${num(L)} = ${num(ppm)} ppm.`,
          resumo: 'Em água: ppm ≈ mg/L.'
        },
        hint: 'Em água, 1 ppm ≈ 1 mg por litro.' };
      })
    ];
  })(),
  ...(() => {
    const EL = [['H', 'hidrogênio', 1, 1], ['He', 'hélio', 2, 4], ['Li', 'lítio', 3, 7], ['Be', 'berílio', 4, 9], ['B', 'boro', 5, 11], ['C', 'carbono', 6, 12], ['N', 'nitrogênio', 7, 14], ['O', 'oxigênio', 8, 16], ['F', 'flúor', 9, 19], ['Ne', 'neônio', 10, 20], ['Na', 'sódio', 11, 23], ['Mg', 'magnésio', 12, 24], ['Al', 'alumínio', 13, 27], ['Si', 'silício', 14, 28], ['P', 'fósforo', 15, 31], ['S', 'enxofre', 16, 32], ['Cl', 'cloro', 17, 35], ['Ar', 'argônio', 18, 40], ['K', 'potássio', 19, 39], ['Ca', 'cálcio', 20, 40], ['Fe', 'ferro', 26, 56], ['Cu', 'cobre', 29, 64], ['Zn', 'zinco', 30, 65], ['Br', 'bromo', 35, 80], ['Ag', 'prata', 47, 108], ['I', 'iodo', 53, 127], ['Au', 'ouro', 79, 197], ['Hg', 'mercúrio', 80, 201], ['Pb', 'chumbo', 82, 207], ['U', 'urânio', 92, 238], ['Sn', 'estanho', 50, 119], ['Ni', 'níquel', 28, 59], ['Mn', 'manganês', 25, 55], ['Cr', 'cromo', 24, 52], ['Co', 'cobalto', 27, 59], ['Pt', 'platina', 78, 195]];
    const camadas = z => { const cap = [2, 8, 8, 2]; const out = []; let s = z; for (const c of cap) { if (s <= 0) break; out.push(Math.min(c, s)); s -= c; } return out; };
    return [
      fam(Q, ['Estrutura atômica', 'Prótons, nêutrons e elétrons'], 'medio', 2, 200, r => {
        const [sym, nome, Z, A] = r.pick(EL), carga = r.pick([0, 0, 1, 2, -1, -2, 3]);
        if (Z - carga <= 0) return null;
        const pede = r.pick(['nêutrons', 'elétrons', 'prótons']);
        const v = { 'nêutrons': A - Z, 'elétrons': Z - carga, 'prótons': Z }[pede];
        const ion = carga ? `${sym}${carga > 0 ? sup(Math.abs(carga) > 1 ? Math.abs(carga) : '') + '⁺' : sup(Math.abs(carga) > 1 ? Math.abs(carga) : '') + '⁻'}` : sym;
        const o = opcoes(r, num(v), [num(A), num(A - Z), num(Z), num(Z + carga), num(Z - carga), num(A + Z), num(v + 1)].filter(x => x !== num(v)));
        return o && { ...o, statement: `O ${carga ? 'íon' : 'átomo'} ${ion} (${nome}) tem número atômico Z = ${Z} e número de massa A = ${A}. Quantos ${pede} ele possui?`,
          explanation: `Prótons = Z = ${Z}. Nêutrons = A − Z = ${A - Z}. Elétrons = Z ${carga ? `− (${carga > 0 ? '+' : ''}${carga})` : ''} = ${Z - carga}${carga ? (carga > 0 ? ' (cátion perde elétrons)' : ' (ânion ganha elétrons)') : ''}.`,
          res: {
          pede: `Quantos ${pede} tem o ${carga ? 'íon' : 'átomo'} ${ion}.`,
          saber: '**Z** (número atômico) = número de prótons. **A** (número de massa) = prótons + nêutrons, então nêutrons = A − Z. Elétrons: no átomo neutro, iguais aos prótons; **cátion (+)** perdeu elétrons; **ânion (−)** ganhou.',
          passos: pede === 'prótons' ? [
            ['Leia o Z.', `Prótons = Z = **${Z}**.`, 'Os prótons definem o elemento e nunca mudam quando o átomo vira íon. Só os elétrons mudam.']
          ] : pede === 'nêutrons' ? [
            ['Subtraia A − Z.', `${A} − ${Z} = **${A - Z}**.`, 'O núcleo tem prótons e nêutrons. A conta o total (A); tirando os prótons (Z), sobram os nêutrons.']
          ] : [
            ['Comece pelos prótons.', `Z = ${Z}: o átomo neutro teria ${Z} elétrons.`],
            ['Ajuste pela carga.', carga ? `Carga ${carga > 0 ? '+' : '−'}${Math.abs(carga)}: ${carga > 0 ? `perdeu ${carga}` : `ganhou ${-carga}`} elétron(s). ${Z} ${carga > 0 ? '−' : '+'} ${Math.abs(carga)} = **${Z - carga}**.` : `Sem carga: **${Z}** elétrons.`, 'Elétrons são negativos. Se o íon ficou positivo, é porque perdeu elétrons; se ficou negativo, ganhou.']
          ],
          alts: { [num(A)]: 'Esse é o número de massa (prótons + nêutrons).', [num(A + Z)]: 'Somou A e Z, o que não tem significado.', [num(Z + carga)]: 'Aplicou a carga ao contrário: cátion **perde** elétrons.' },
          certa: `${pede[0].toUpperCase() + pede.slice(1)}: ${v}.`,
          resumo: 'Prótons = Z; nêutrons = A − Z; elétrons = Z − carga.'
        },
          hint: 'Z = prótons; A = prótons + nêutrons; a carga mostra quantos elétrons foram perdidos ou ganhos.' };
      }),
      fam(Q, ['Tabela periódica', 'Símbolos dos elementos'], 'fundamental', 1, 72, (() => { let k = 0; return r => {
        const i = k % EL.length, v = Math.floor(k++ / EL.length) % 2, [sym, nome] = EL[i];
        const outros = r.shuffle(EL.filter((_, j) => j !== i));
        const o = v ? opcoes(r, nome[0].toUpperCase() + nome.slice(1), outros.map(e => e[1][0].toUpperCase() + e[1].slice(1))) : opcoes(r, sym, outros.map(e => e[0]));
        return o && { ...o, statement: v ? `Qual elemento químico tem o símbolo ${sym}?` : `Qual é o símbolo do elemento ${nome}?`, explanation: `${nome[0].toUpperCase() + nome.slice(1)}: ${sym}.${/^(Na|K|Fe|Cu|Ag|Au|Hg|Pb|Sn)$/.test(sym) ? ' O símbolo vem do nome em latim.' : ''}`, res: {
          pede: v ? `Qual elemento tem o símbolo ${sym}.` : `O símbolo do ${nome}.`,
          saber: 'Cada elemento tem um **símbolo** de uma ou duas letras (a primeira maiúscula). Muitos vêm do nome em **latim**: Na (natrium, sódio), K (kalium, potássio), Fe (ferrum, ferro), Cu (cuprum, cobre), Ag (argentum, prata), Au (aurum, ouro), Hg (hydrargyrum, mercúrio), Pb (plumbum, chumbo), Sn (stannum, estanho).',
          passos: [
            ['Responda.', `${nome[0].toUpperCase() + nome.slice(1)} = **${sym}**.`, /^(Na|K|Fe|Cu|Ag|Au|Hg|Pb|Sn)$/.test(sym) ? 'Esse é um dos símbolos que vêm do latim, por isso não lembra o nome em português.' : 'Aqui o símbolo vem das primeiras letras do nome (em português ou latim/grego).']
          ],
          certa: `${nome}: ${sym}.`,
          resumo: 'Decore os símbolos "estranhos" do latim: Na, K, Fe, Cu, Ag, Au, Hg, Pb, Sn.'
        },
        hint: 'Muitos símbolos vêm do nome em latim (Na = natrium, Fe = ferrum, Au = aurum).' };
      }; })()),
      fam(Q, ['Tabela periódica', 'Distribuição eletrônica e família'], 'medio', 3, 36, (() => { let k = 0; return r => {
        const els = EL.filter(e => e[2] <= 20 && e[2] > 2), [sym, nome, Z] = els[k % els.length], v = Math.floor(k++ / els.length) % 2;
        const cs = camadas(Z), val = cs[cs.length - 1];
        const fam = { 1: 'metais alcalinos (família 1)', 2: 'metais alcalinoterrosos (família 2)', 3: 'família do boro (13)', 4: 'família do carbono (14)', 5: 'família do nitrogênio (15)', 6: 'calcogênios (16)', 7: 'halogênios (17)', 8: 'gases nobres (18)' }[Z === 1 ? 1 : Z === 2 ? 8 : val];
        const fams = ['metais alcalinos (família 1)', 'metais alcalinoterrosos (família 2)', 'família do boro (13)', 'família do carbono (14)', 'família do nitrogênio (15)', 'calcogênios (16)', 'halogênios (17)', 'gases nobres (18)'];
        const o = v ? opcoes(r, String(val), ['1', '2', '3', '4', '5', '6', '7', '8'].filter(x => x !== String(val))) : opcoes(r, fam, r.shuffle(fams.filter(f => f !== fam)));
        return o && { ...o, statement: v ? `O ${nome} (Z = ${Z}) tem quantos elétrons na camada de valência?` : `Pela distribuição eletrônica, o ${nome} (${sym}, Z = ${Z}) pertence a qual grupo da tabela periódica?`,
          explanation: `Distribuição por camadas: ${cs.map((c, i) => `${'KLMN'[i]} = ${c}`).join(', ')}. ${Z === 1 ? 'O hidrogênio fica na coluna 1, mas não é metal alcalino.' : Z === 2 ? 'O hélio tem a camada K completa: é gás nobre.' : `Com ${val} elétron(s) de valência: ${fam}.`}`,
          res: {
          pede: v ? `Quantos elétrons o ${nome} tem na última camada.` : `Em que grupo da tabela fica o ${nome}.`,
          saber: 'Os elétrons ficam em **camadas** (K, L, M, N...). Até Z = 20, a ordem simplificada é K = 2, L = 8, M = 8, N = 2. A **última camada** (de valência) define a **família**: 1 elétron = família 1, 2 = família 2, 3 a 8 = famílias 13 a 18.',
          passos: [
            ['Distribua os elétrons.', `Z = ${Z}: ${cs.map((c, i) => `${'KLMN'[i]} = ${c}`).join(', ')}.`, 'Encha cada camada até o limite antes de passar para a próxima: K aceita 2, L aceita 8, e para os primeiros 20 elementos a M fica com até 8.'],
            ['Olhe a última camada.', `Valência: **${val}** elétron(s).`],
            ...(v ? [] : [['Ache a família.', Z === 1 ? 'Hidrogênio: coluna 1, mas não é metal alcalino.' : Z === 2 ? 'Hélio: gás nobre (camada K completa).' : `${val} elétron(s) de valência: **${fam}**.`]])
          ],
          certa: v ? `${val} elétron(s) de valência.` : `${fam}.`,
          resumo: 'Família (grupos 1, 2 e 13 a 18) = número de elétrons na última camada. 8 elétrons = gás nobre (estável).'
        },
          hint: 'Distribua os elétrons nas camadas K, L, M, N; os da última camada definem a família (nos elementos representativos).' };
      }; })())
    ];
  })()
];
