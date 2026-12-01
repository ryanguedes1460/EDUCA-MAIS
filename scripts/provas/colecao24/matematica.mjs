// Matemática do Ensino Fundamental (1º ao 9º ano), versão 2.4.
// Parte 1: famílias com números (cada uma gera várias versões, sempre com a conta conferida pelo próprio código).
// Parte 2: questões escritas à mão (conceitos, geometria, estatística, problemas).
import { opcoes, num, brl, NOMES } from '../../banco/util.mjs';
import { bloco } from './base.mjs';

// ---------- Parte 1: famílias com números ----------
// Cada família: { subject, topic, unidade, ano, difficulty, n, make(r) → {statement, options, correct, explanation, hint} }
const F = (topic, unidade, ano, difficulty, n, make) => ({ subject: 'Matemática', topic, unidade, ano, difficulty, n, make });
const distintos = (certa, lista) => lista.filter((x, i) => x !== certa && lista.indexOf(x) === i);

export const FAMILIAS_MAT = [
  F(['Números e operações', 'Adição e subtração'], 'Números', 2, 1, 40, r => {
    const a = r.int(12, 89), b = r.int(11, 99 - a > 11 ? 99 - a : 30);
    const nome = r.pick(NOMES), [obj, quant] = r.pick([['figurinhas', 'quantas'], ['bolinhas de gude', 'quantas'], ['adesivos', 'quantos'], ['lápis de cor', 'quantos'], ['chaveiros', 'quantos']]);
    const c = a + b;
    const o = opcoes(r, num(c), distintos(c, [c + 10, c - 10, c + 1, c - 1, Math.abs(a - b), c + 2]).map(x => num(x)));
    return o && { ...o, statement: `${nome} tinha ${a} ${obj} e ganhou mais ${b}. Com ${quant} ${obj} ${nome} ficou?`, explanation: `Ganhar é juntar: ${a} + ${b} = ${c}.`, hint: 'Some as unidades e depois as dezenas.' };
  }),
  F(['Números e operações', 'Adição e subtração'], 'Números', 3, 1, 40, r => {
    const a = r.int(300, 980), b = r.int(105, a - 50);
    const c = a - b, lugar = r.pick(['uma escola', 'um sítio', 'uma biblioteca', 'um time de futebol']);
    const item = { 'uma escola': 'cadernos', 'um sítio': 'ovos', 'uma biblioteca': 'livros', 'um time de futebol': 'ingressos' }[lugar];
    const o = opcoes(r, num(c), distintos(c, [c + 100, c - 100, c + 10, c - 10, a + b, c + 1]).filter(x => x > 0).map(x => num(x)));
    return o && { ...o, statement: `${cap(lugar)} tinha ${num(a)} ${item} e distribuiu ${num(b)}. Quantos ${item} sobraram?`, explanation: `Sobrar é tirar: ${num(a)} − ${num(b)} = ${num(c)}. Confira somando: ${num(c)} + ${num(b)} = ${num(a)}.`, hint: 'Na subtração com reserva, "empreste" uma dezena ou centena da ordem vizinha.' };
  }),
  F(['Números e operações', 'Multiplicação e divisão'], 'Números', 3, 1, 50, r => {
    const a = r.int(3, 9), b = r.int(4, 9), c = a * b;
    const obj = r.pick([['caixas', 'bombons', 'Quantos'], ['pacotes', 'figurinhas', 'Quantas'], ['fileiras', 'cadeiras', 'Quantas'], ['mesas', 'pratos', 'Quantos'], ['saquinhos', 'balas', 'Quantas']]);
    const o = opcoes(r, num(c), distintos(c, [a + b, c + a, c - b, (a + 1) * b, a * (b - 1), c + 10]).map(x => num(x)));
    return o && { ...o, statement: `Há ${a} ${obj[0]} com ${b} ${obj[1]} em cada. ${obj[2]} ${obj[1]} há ao todo?`, explanation: `Grupos iguais pedem multiplicação: ${a} × ${b} = ${c}.`, hint: 'Somar parcelas iguais é o mesmo que multiplicar.' };
  }),
  F(['Números e operações', 'Multiplicação e divisão'], 'Números', 4, 2, 50, r => {
    const d = r.int(3, 9), q = r.int(6, 24), resto = r.int(1, d - 1), total = d * q + resto;
    const tipo = r.pick(['bancos', 'vans', 'mesas', 'barcos']);
    const cap1 = { bancos: 'pessoas por banco', vans: 'passageiros por van', mesas: 'convidados por mesa', barcos: 'pessoas por barco' }[tipo];
    const certa = q + 1;
    const o = opcoes(r, num(certa), distintos(certa, [q, q + 2, q - 1, resto, d]).map(x => num(x)));
    return o && { ...o, statement: `Um grupo de ${total} pessoas vai ser acomodado em ${tipo} com no máximo ${d} ${cap1}. Qual é o menor número de ${tipo} necessários para levar todos?`, explanation: `${total} ÷ ${d} = ${q}, com resto ${resto}. Os ${q} ${tipo} cheios não bastam: os ${resto} que sobram precisam de mais um. Total: ${q} + 1 = ${certa}.`, hint: 'Quando sobra resto, pense: as pessoas que sobraram ficam de fora?' };
  }),
  F(['Números e operações', 'Sistema de numeração decimal'], 'Números', 2, 1, 30, r => {
    const n = r.int(101, 999), c = Math.floor(n / 100), d = Math.floor(n / 10) % 10, u = n % 10;
    if (d === 0 || u === 0 || c === d || d === u || c === u) return null;
    const qual = r.pick(['centenas', 'dezenas', 'unidades']);
    const certa = { centenas: c, dezenas: d, unidades: u }[qual];
    const o = opcoes(r, String(certa), distintos(certa, [c, d, u, c * 10 + d, d * 10 + u, certa + 1, certa * 10]).map(String));
    return o && { ...o, statement: `No número ${n}, qual algarismo ocupa a ordem das ${qual}?`, explanation: `${n} = ${c} centena${c > 1 ? 's' : ''} + ${d} dezena${d > 1 ? 's' : ''} + ${u} unidade${u > 1 ? 's' : ''}. A ordem das ${qual} tem o algarismo ${certa}.`, hint: 'Da direita para a esquerda: unidades, dezenas, centenas.' };
  }),
  F(['Números e operações', 'Arredondamento e estimativa'], 'Números', 4, 2, 25, r => {
    const n = r.int(1010, 9890); if (n % 100 === 50) return null;
    const certa = Math.round(n / 100) * 100;
    const o = opcoes(r, num(certa), distintos(certa, [Math.floor(n / 100) * 100, Math.ceil(n / 100) * 100, Math.round(n / 10) * 10, Math.round(n / 1000) * 1000, certa + 100, certa - 100]).map(x => num(x)));
    return o && { ...o, statement: `Arredondando ${num(n)} para a centena mais próxima, obtemos:`, explanation: `Olhe o algarismo das dezenas de ${num(n)}: ${Math.floor(n / 10) % 10}. ${Math.floor(n / 10) % 10 >= 5 ? 'Como é 5 ou mais, arredonda para cima' : 'Como é menor que 5, mantém a centena'}: ${num(certa)}.`, hint: 'Olhe o algarismo logo à direita da ordem que você quer arredondar.' };
  }),
  F(['Grandezas e medidas', 'Sistema monetário'], 'Grandezas e medidas', 3, 1, 40, r => {
    const precos = r.sample([2.5, 3.75, 4.2, 5.9, 6.5, 7.25, 8.4, 3.1, 1.85, 9.3], 2);
    const total = Math.round((precos[0] + precos[1]) * 100) / 100;
    const nota = total < 10 ? 10 : total < 20 ? 20 : 50;
    const troco = Math.round((nota - total) * 100) / 100;
    const itens = r.sample(['um suco', 'um sanduíche', 'um pastel', 'uma água', 'um bolo', 'uma fruta'], 2);
    const o = opcoes(r, brl(troco), distintos(troco, [Math.round((troco + 1) * 100) / 100, Math.round((troco - 0.5) * 100) / 100, total, Math.round((troco + 0.1) * 100) / 100, Math.round((nota - precos[0]) * 100) / 100]).filter(x => x > 0).map(brl));
    return o && { ...o, statement: `Na cantina, ${r.pick(NOMES)} comprou ${itens[0]} por ${brl(precos[0])} e ${itens[1]} por ${brl(precos[1])}. Pagou com uma nota de ${brl(nota)}. Quanto recebeu de troco?`, explanation: `Total: ${brl(precos[0])} + ${brl(precos[1])} = ${brl(total)}. Troco: ${brl(nota)} − ${brl(total)} = ${brl(troco)}.`, hint: 'Primeiro some a compra; depois tire do valor pago.' };
  }),
  F(['Grandezas e medidas', 'Medidas de tempo'], 'Grandezas e medidas', 3, 2, 40, r => {
    const h = r.int(7, 16), m = r.pick([0, 10, 15, 20, 30, 40, 45]), dur = r.pick([35, 45, 50, 75, 90, 105, 120, 135]);
    const fim = h * 60 + m + dur, hh = Math.floor(fim / 60), mm = fim % 60;
    const f = (H, M) => `${H}h${String(M).padStart(2, '0')}`;
    const certa = f(hh, mm);
    const erradas = [f(hh + 1, mm), f(h + Math.floor(dur / 100), (m + dur % 100) % 60), f(hh, (mm + 10) % 60), f(hh - 1 < 0 ? 0 : hh - 1, mm), f(h + 1, m), f(hh, (mm + 30) % 60)];
    const evento = r.pick(['o filme', 'o treino', 'a aula de reforço', 'a viagem de ônibus', 'a gincana']);
    const o = opcoes(r, certa, erradas.filter(x => x !== certa));
    return o && { ...o, statement: `${cap(evento)} começou às ${f(h, m)} e durou ${dur} minutos. A que horas terminou?`, explanation: `${dur} min = ${Math.floor(dur / 60)} h ${dur % 60} min. ${f(h, m)} + ${Math.floor(dur / 60)} h ${dur % 60} min = ${certa}. Lembre: 60 minutos formam 1 hora.`, hint: 'Transforme os minutos em horas e minutos (1 h = 60 min).' };
  }),
  F(['Grandezas e medidas', 'Conversão de unidades'], 'Grandezas e medidas', 5, 2, 50, r => {
    const tipos = [
      ['km', 'm', 1000, 'distância'], ['m', 'cm', 100, 'comprimento'], ['kg', 'g', 1000, 'massa'], ['L', 'mL', 1000, 'capacidade'], ['m', 'mm', 1000, 'comprimento'], ['h', 'min', 60, 'tempo']
    ];
    const [de, para, fator] = r.pick(tipos);
    const v = r.pick([0.5, 1.5, 2, 2.5, 3, 3.2, 4.75, 0.25, 1.2, 7]);
    const certa = Math.round(v * fator * 100) / 100;
    const o = opcoes(r, `${num(certa)} ${para}`, distintos(certa, [v * 10, v * 100, v * 1000, v * 60, certa * 10, certa / 10]).filter(x => x !== certa).map(x => `${num(Math.round(x * 100) / 100)} ${para}`));
    return o && { ...o, statement: `Quanto é ${num(v)} ${de} em ${para}?`, explanation: `1 ${de} = ${num(fator)} ${para}. Então ${num(v)} × ${num(fator)} = ${num(certa)} ${para}.`, hint: 'Da unidade maior para a menor, multiplique.' };
  }),
  F(['Geometria', 'Perímetro e área'], 'Grandezas e medidas', 5, 2, 50, r => {
    const a = r.int(3, 18), b = r.int(2, 14); if (a === b) return null;
    const pede = r.pick(['área', 'perímetro']);
    const area = a * b, per = 2 * (a + b);
    const certa = pede === 'área' ? area : per, outra = pede === 'área' ? per : area;
    const un = pede === 'área' ? 'm²' : 'm';
    const o = opcoes(r, `${certa} ${un}`, distintos(certa, [outra, a + b, certa + 2, certa * 2, certa - a]).filter(x => x > 0).map(x => `${x} ${un}`));
    const lugar = r.pick(['uma horta', 'um quarto', 'um terreno', 'uma quadra de areia', 'um jardim']);
    return o && { ...o, statement: `${cap(lugar)} tem forma retangular, com ${a} m de comprimento e ${b} m de largura. Qual é a ${pede} ${pede === 'área' ? 'dele(a)' : 'dele(a), ou seja, o contorno'}?`.replace(' dele(a)', lugar.startsWith('uma') ? ' dela' : ' dele').replace(', ou seja, o contorno', ', ou seja, a medida do contorno'), explanation: pede === 'área' ? `Área do retângulo = comprimento × largura = ${a} × ${b} = ${area} m².` : `Perímetro = soma dos lados = ${a} + ${b} + ${a} + ${b} = ${per} m.`, hint: 'Área mede a superfície (multiplica); perímetro mede o contorno (soma os lados).' };
  }),
  F(['Números e operações', 'Frações'], 'Números', 4, 2, 40, r => {
    const den = r.pick([2, 3, 4, 5, 6, 8, 10]), numr = r.int(1, den - 1), k = r.pick([2, 3, 4, 5]), total = den * k * r.int(1, 3);
    const certa = total / den * numr;
    const obj = r.pick(['alunos', 'balas', 'figurinhas', 'páginas', 'reais']);
    const o = opcoes(r, num(certa), distintos(certa, [total / den, total - certa, certa + numr, total / numr, certa * 2]).filter(x => Number.isInteger(x) && x > 0).map(x => num(x)));
    return o && { ...o, statement: `Quanto é ${numr}/${den} de ${total} ${obj}?`, explanation: `Divida por ${den} e multiplique por ${numr}: ${total} ÷ ${den} = ${total / den}; ${total / den} × ${numr} = ${certa}.`, hint: 'O denominador diz em quantas partes dividir; o numerador, quantas partes pegar.' };
  }),
  F(['Números e operações', 'Frações'], 'Números', 5, 2, 30, r => {
    const base = r.pick([[1, 2], [1, 3], [2, 3], [3, 4], [2, 5], [1, 4], [3, 5]]), k = r.int(2, 6);
    const certa = `${base[0] * k}/${base[1] * k}`;
    const err = [`${base[0] + k}/${base[1] + k}`, `${base[0] * k}/${base[1] + k}`, `${base[0]}/${base[1] * k}`, `${base[0] * k + 1}/${base[1] * k}`, `${base[1] * k}/${base[0] * k}`];
    const o = opcoes(r, certa, err.filter(x => x !== certa));
    return o && { ...o, statement: `Qual fração é equivalente a ${base[0]}/${base[1]}?`, explanation: `Multiplicando numerador e denominador pelo mesmo número (${k}): ${base[0]}×${k} / ${base[1]}×${k} = ${certa}. Frações equivalentes representam a mesma parte do inteiro.`, hint: 'Multiplique (ou divida) em cima e embaixo pelo mesmo número.' };
  }),
  F(['Números e operações', 'Números decimais'], 'Números', 5, 2, 30, r => {
    const vs = r.sample([0.5, 0.45, 0.04, 0.54, 0.6, 0.06, 0.65, 0.56, 0.7, 0.07, 0.17, 0.71, 0.8, 0.08, 0.38], 5);
    const maior = Math.max(...vs);
    const o = opcoes(r, num(maior), vs.filter(x => x !== maior).map(x => num(x)));
    return o && { ...o, statement: `Qual é o MAIOR destes números: ${vs.map(x => num(x)).join('; ')}?`, explanation: `Compare casa por casa, começando pelos décimos (iguale as casas com zeros: ${vs.map(x => num(x, 2)).join('; ')}). O maior é ${num(maior)}.`, hint: 'Mais algarismos depois da vírgula NÃO significa número maior.' };
  }),
  F(['Números e operações', 'Porcentagem'], 'Números', 6, 2, 40, r => {
    const p = r.pick([10, 20, 25, 50, 5, 30, 75, 15]), v = r.pick([40, 60, 80, 120, 200, 240, 300, 360, 500, 800]);
    const certa = v * p / 100; if (!Number.isInteger(certa * 100)) return null;
    const o = opcoes(r, num(certa), distintos(certa, [v - certa, certa * 2, certa / 2, v / p, certa + 10, p, certa + 5]).filter(x => Number.isInteger(x) && x > 0).map(x => num(x)));
    return o && { ...o, statement: `Em uma escola com ${v} alunos, ${p}% usam bicicleta para chegar à aula. Quantos alunos usam bicicleta?`, explanation: `${p}% = ${p}/100. ${p}/100 × ${v} = ${num(certa)}.${p === 10 ? ' Atalho: 10% é dividir por 10.' : p === 50 ? ' Atalho: 50% é a metade.' : p === 25 ? ' Atalho: 25% é a quarta parte.' : ''}`, hint: 'Porcentagem é uma fração de denominador 100.' };
  }),
  F(['Números e operações', 'Números inteiros'], 'Números', 7, 2, 40, r => {
    const t1 = r.int(-12, 8), d = r.int(3, 15), sobe = r.chance(0.5);
    const t2 = sobe ? t1 + d : t1 - d;
    const fmt = x => (x < 0 ? '−' : '') + Math.abs(x) + ' °C';
    const cidade = r.pick(['Ushuaia', 'Moscou', 'Toronto', 'Oslo', 'uma cidade da serra gaúcha', 'Helsinque']);
    const o = opcoes(r, fmt(t2), distintos(t2, [sobe ? t1 - d : t1 + d, -t2, t2 + 1, t2 - 1, d]).map(fmt));
    return o && { ...o, statement: `De manhã, a temperatura em ${cidade} era ${fmt(t1)}. Ao longo do dia, ${sobe ? 'subiu' : 'caiu'} ${d} °C. Qual passou a ser a temperatura?`, explanation: `${sobe ? 'Subir é somar' : 'Cair é subtrair'}: (${fmt(t1).replace(' °C', '')}) ${sobe ? '+' : '−'} ${d} = ${fmt(t2).replace(' °C', '')}. Na reta numérica, ande ${d} casas para a ${sobe ? 'direita' : 'esquerda'}.`, hint: 'Use a reta numérica: à direita os números aumentam.' };
  }),
  F(['Números e operações', 'Potenciação e raiz quadrada'], 'Números', 6, 2, 40, r => {
    if (r.chance(0.5)) {
      const b = r.int(2, 12), e = b <= 5 ? r.int(2, 4) : 2, certa = b ** e;
      const o = opcoes(r, num(certa), distintos(certa, [b * e, b + e, b ** (e - 1), b ** e + b, e ** b]).filter(x => x > 0 && x < 1e6).map(x => num(x)));
      return o && { ...o, statement: `Qual é o valor de ${b}${'⁰¹²³⁴⁵'[e]}?`, explanation: `${b}${'⁰¹²³⁴⁵'[e]} = ${Array(e).fill(b).join(' × ')} = ${num(certa)}. Potência é multiplicação de fatores iguais, não ${b} × ${e}.`, hint: 'O expoente diz quantas vezes a base se repete como fator.' };
    }
    const x = r.int(4, 20), q = x * x;
    const o = opcoes(r, num(x), distintos(x, [q / 2, x + 1, x - 1, x * 2, Math.round(q / 4)]).filter(v => Number.isInteger(v) && v > 0).map(v => num(v)));
    return o && { ...o, statement: `Qual é a raiz quadrada de ${q}?`, explanation: `√${q} = ${x}, porque ${x} × ${x} = ${q}.`, hint: 'Procure o número que, multiplicado por ele mesmo, dá o valor.' };
  }),
  F(['Números e operações', 'Expressões numéricas'], 'Números', 6, 2, 40, r => {
    const a = r.int(2, 9), b = r.int(2, 9), c = r.int(2, 9), d = r.int(1, 9);
    const certa = a + b * c - d;
    const o = opcoes(r, num(certa), distintos(certa, [(a + b) * c - d, a + b * (c - d), certa + d * 2, (a + b) * (c - d), certa + 1]).map(x => num(x)));
    return o && { ...o, statement: `Qual é o valor da expressão ${a} + ${b} × ${c} − ${d}?`, explanation: `Primeiro a multiplicação: ${b} × ${c} = ${b * c}. Depois, da esquerda para a direita: ${a} + ${b * c} − ${d} = ${certa}.`, hint: 'Multiplicação e divisão vêm antes de adição e subtração.' };
  }),
  F(['Álgebra', 'Razão e proporção'], 'Álgebra', 7, 2, 40, r => {
    const a = r.int(2, 6), b = r.int(2, 9), k = r.int(2, 8);
    if (a === b) return null;
    const ing = r.pick([['xícaras de farinha', 'ovos', 'bolo'], ['litros de tinta branca', 'litros de tinta azul', 'mistura'], ['colheres de suco concentrado', 'copos de água', 'refresco']]);
    const certa = b * k;
    const o = opcoes(r, num(certa), distintos(certa, [a * k, b + k, b * k + a, certa - b, a * b * k / 2]).filter(x => Number.isInteger(x) && x > 0).map(x => num(x)));
    return o && { ...o, statement: `Uma receita de ${ing[2]} usa ${a} ${ing[0]} para ${b} ${ing[1]}. Mantendo a mesma proporção, quantos ${ing[1]} são necessários para ${a * k} ${ing[0]}?`, explanation: `${a * k} é ${k} vezes ${a}. Então os ${ing[1]} também se multiplicam por ${k}: ${b} × ${k} = ${certa}.`, hint: 'Descubra quantas vezes a receita foi aumentada.' };
  }),
  F(['Álgebra', 'Equações do 1º grau'], 'Álgebra', 7, 2, 40, r => {
    const x = r.int(2, 20), a = r.int(2, 9), b = r.int(1, 30), c = a * x + b;
    const o = opcoes(r, num(x), distintos(x, [x + 1, x - 1, (c + b) / a, c - b, Math.round(c / a)]).filter(v => Number.isInteger(v) && v > 0).map(v => num(v)));
    const nome = r.pick(NOMES);
    return o && { ...o, statement: `${nome} pensou em um número, multiplicou por ${a} e somou ${b}, obtendo ${c}. Em que número ${nome} pensou?`, explanation: `Equação: ${a}x + ${b} = ${c} → ${a}x = ${c - b} → x = ${x}. Confira: ${a} × ${x} + ${b} = ${c}.`, hint: 'Desfaça as operações na ordem inversa.' };
  }),
  F(['Geometria', 'Ângulos'], 'Geometria', 6, 2, 30, r => {
    const t = r.pick(['complementar', 'suplementar']), a = t === 'complementar' ? r.int(12, 78) : r.int(15, 165);
    const certa = (t === 'complementar' ? 90 : 180) - a;
    const o = opcoes(r, `${certa}°`, distintos(certa, [(t === 'complementar' ? 180 : 90) - a, 360 - a, a, certa + 10, Math.abs(certa - 10)]).filter(x => x > 0).map(x => `${x}°`));
    return o && { ...o, statement: `Qual é o ângulo ${t} de um ângulo de ${a}°?`, explanation: `Ângulos ${t}es somam ${t === 'complementar' ? 90 : 180}°: ${t === 'complementar' ? 90 : 180}° − ${a}° = ${certa}°.`, hint: 'Complementares somam 90°; suplementares somam 180°.' };
  }),
  F(['Geometria', 'Triângulos'], 'Geometria', 7, 2, 30, r => {
    const a = r.int(25, 95), b = r.int(20, 150 - a), c = 180 - a - b;
    if (c <= 5) return null;
    const o = opcoes(r, `${c}°`, distintos(c, [360 - a - b, 90 - Math.min(a, b), c + 10, Math.abs(a - b), a + b]).filter(x => x > 0 && x !== c).map(x => `${x}°`));
    return o && { ...o, statement: `Dois ângulos internos de um triângulo medem ${a}° e ${b}°. Quanto mede o terceiro ângulo?`, explanation: `A soma dos ângulos internos de qualquer triângulo é 180°: 180° − ${a}° − ${b}° = ${c}°.`, hint: 'A soma dos ângulos internos do triângulo é sempre a mesma.' };
  }),
  F(['Geometria', 'Teorema de Pitágoras'], 'Geometria', 9, 3, 30, r => {
    const [p, q, h] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20], [7, 24, 25], [15, 20, 25]]);
    const pedeH = r.chance(0.5);
    const certa = pedeH ? h : q;
    const o = opcoes(r, `${certa} m`, distintos(certa, [p + q, h + 1, pedeH ? h - 1 : h - p, Math.round(Math.sqrt(h * h + p * p)), certa * 2]).filter(x => x > 0).map(x => `${x} m`));
    return o && { ...o, statement: pedeH ? `Uma escada está apoiada num muro. O pé da escada fica a ${p} m do muro e o topo toca o muro a ${q} m de altura. Qual é o comprimento da escada?` : `Uma escada de ${h} m está apoiada num muro, com o pé a ${p} m da base do muro. A que altura o topo da escada toca o muro?`, explanation: pedeH ? `Pitágoras: escada² = ${p}² + ${q}² = ${p * p} + ${q * q} = ${h * h}. Escada = √${h * h} = ${h} m.` : `Pitágoras: ${h}² = ${p}² + altura² → altura² = ${h * h} − ${p * p} = ${q * q} → altura = ${q} m.`, hint: 'No triângulo retângulo: hipotenusa² = cateto² + cateto².' };
  }),
  F(['Estatística e probabilidade', 'Média aritmética'], 'Probabilidade e estatística', 6, 2, 40, r => {
    const notas = Array.from({ length: r.int(3, 5) }, () => r.int(4, 10));
    const soma = notas.reduce((a, b) => a + b, 0);
    if (soma % notas.length) return null;
    const m = soma / notas.length;
    const o = opcoes(r, num(m), distintos(m, [soma, m + 1, m - 1, Math.max(...notas), notas.length, Math.min(...notas)]).filter(x => x > 0).map(x => num(x)));
    return o && { ...o, statement: `As notas de ${r.pick(NOMES)} em ${notas.length} provas foram ${notas.join(', ')}. Qual é a média aritmética dessas notas?`, explanation: `Soma: ${notas.join(' + ')} = ${soma}. Média = ${soma} ÷ ${notas.length} = ${num(m)}.`, hint: 'Some todos os valores e divida pela quantidade de valores.' };
  }),
  F(['Estatística e probabilidade', 'Probabilidade'], 'Probabilidade e estatística', 7, 2, 40, r => {
    const cores = r.sample([['azuis', 'azul'], ['vermelhas', 'vermelha'], ['verdes', 'verde'], ['amarelas', 'amarela']], 3);
    const qt = cores.map(() => r.int(2, 9)), total = qt.reduce((a, b) => a + b, 0);
    const i = r.int(0, 2);
    const g = (a, b) => b ? g(b, a % b) : a, d = g(qt[i], total);
    const certa = `${qt[i] / d}/${total / d}`;
    const err = [`${qt[i]}/${total - qt[i]}`, `1/${total}`, `1/3`, `${total - qt[i]}/${total}`, `${qt[(i + 1) % 3]}/${total}`];
    const o = opcoes(r, certa, err.filter(x => x !== certa && x !== `${qt[i]}/${total}`));
    return o && { ...o, statement: `Uma urna tem ${cores.map((c, k) => `${qt[k]} bolas ${c[0]}`).join(', ').replace(/, ([^,]*)$/, ' e $1')}. Sorteando uma bola ao acaso, qual é a probabilidade de ela ser ${cores[i][1]}?`, explanation: `Casos favoráveis: ${qt[i]}. Casos possíveis: ${total}. Probabilidade = ${qt[i]}/${total}${d > 1 ? ` = ${certa} (simplificando)` : ''}.`, hint: 'Probabilidade = casos favoráveis ÷ casos possíveis.' };
  }),
  F(['Números e operações', 'Múltiplos e divisores'], 'Números', 6, 2, 30, r => {
    const a = r.pick([4, 6, 8, 9, 10, 12, 15]), b = r.pick([6, 8, 10, 12, 14, 15, 20]);
    if (a === b) return null;
    const g = (x, y) => y ? g(y, x % y) : x, m = a * b / g(a, b);
    const o = opcoes(r, `${m} dias`, distintos(m, [a * b, a + b, g(a, b), m * 2, Math.max(a, b)]).map(x => `${x} dias`));
    return o && { ...o, statement: `Dois ônibus saíram juntos hoje da rodoviária. Um faz a viagem a cada ${a} dias e o outro a cada ${b} dias. Daqui a quantos dias eles sairão juntos novamente pela primeira vez?`, explanation: `Procuramos o menor múltiplo comum: MMC(${a}, ${b}) = ${m}. Daqui a ${m} dias.`, hint: '"Juntos de novo" em ciclos → MMC.' };
  })
];
const cap = s => s[0].toUpperCase() + s.slice(1);

// ---------- Parte 2: questões escritas à mão ----------
export default [
  bloco('Matemática', ['Geometria', 'Figuras geométricas'], 'Geometria', [
    [1, 1, 'Qual figura geométrica plana tem 3 lados?', ['triângulo', 'quadrado', 'círculo', 'retângulo', 'pentágono'], 'Tri = três. O triângulo tem 3 lados e 3 vértices.'],
    [2, 1, 'Uma bola de futebol lembra qual sólido geométrico?', ['esfera', 'cubo', 'cilindro', 'cone', 'pirâmide'], 'A esfera é "redonda" em todas as direções, como uma bola.'],
    [2, 1, 'Uma lata de refrigerante lembra qual sólido geométrico?', ['cilindro', 'cone', 'cubo', 'esfera', 'pirâmide'], 'O cilindro tem duas bases circulares iguais e uma superfície lateral curva, como uma lata.'],
    [4, 2, 'Quantas faces tem um cubo?', ['6', '4', '8', '12', '5'], 'O cubo (como um dado) tem 6 faces quadradas, 12 arestas e 8 vértices.'],
    [5, 2, 'Uma pirâmide de base quadrada tem quantos vértices?', ['5', '4', '6', '8', '9'], 'São 4 vértices da base mais 1 no topo (ápice): 5 vértices. Ela tem 5 faces e 8 arestas.'],
    [6, 2, 'Um polígono com 6 lados se chama:', ['hexágono', 'pentágono', 'heptágono', 'octógono', 'decágono'], 'Penta = 5, hexa = 6, hepta = 7, octo = 8, deca = 10.'],
    [7, 3, 'Usando a relação de Euler (V − A + F = 2), um poliedro com 8 vértices e 12 arestas tem quantas faces?', ['6', '4', '8', '10', '22'], 'V − A + F = 2 → 8 − 12 + F = 2 → F = 6. É o caso do cubo.'],
    [8, 3, 'Qual é a soma dos ângulos internos de um hexágono convexo?', ['720°', '540°', '360°', '900°', '1080°'], 'Si = (n − 2) × 180° = (6 − 2) × 180° = 720°.'],
    [8, 2, 'Quanto mede cada ângulo interno de um hexágono regular?', ['120°', '108°', '135°', '90°', '150°'], 'Soma: 720°. Como os 6 ângulos são iguais: 720° ÷ 6 = 120°.'],
    [9, 3, 'Um círculo tem raio de 5 cm. Usando π ≈ 3,14, sua área é aproximadamente:', ['78,5 cm²', '31,4 cm²', '15,7 cm²', '25 cm²', '157 cm²'], 'Área do círculo = π × r² = 3,14 × 25 = 78,5 cm². (31,4 cm é o comprimento da circunferência, 2πr.)']
  ]),
  bloco('Matemática', ['Grandezas e medidas', 'Medidas e unidades'], 'Grandezas e medidas', [
    [1, 1, 'Qual objeto é mais pesado?', ['uma melancia', 'uma folha de papel', 'uma pena', 'um lápis', 'uma borracha'], 'A melancia tem muito mais massa que os outros objetos.'],
    [2, 1, 'Quantos dias tem uma semana?', ['7', '5', '10', '30', '12'], 'Domingo, segunda, terça, quarta, quinta, sexta e sábado: 7 dias.'],
    [3, 1, 'Qual unidade é mais adequada para medir a distância entre duas cidades?', ['quilômetro', 'centímetro', 'milímetro', 'litro', 'grama'], 'Distâncias grandes se medem em quilômetros (1 km = 1.000 m). Litro mede capacidade e grama mede massa.'],
    [4, 1, 'Quantos meses tem um ano?', ['12', '10', '52', '365', '7'], 'O ano tem 12 meses, 52 semanas e (quase sempre) 365 dias.'],
    [5, 2, 'Um ano bissexto tem quantos dias?', ['366', '365', '360', '364', '367'], 'No ano bissexto, fevereiro tem 29 dias, e o ano tem 366. Acontece, em geral, a cada 4 anos.'],
    [6, 2, 'Uma caixa-d\'água em forma de cubo tem 2 m de aresta. Qual é o seu volume, em litros? (1 m³ = 1.000 L)', ['8.000 L', '6.000 L', '4.000 L', '2.000 L', '800 L'], 'Volume do cubo = a³ = 2 × 2 × 2 = 8 m³ = 8 × 1.000 = 8.000 L.'],
    [7, 3, 'Um mapa tem escala 1 : 100.000. Uma distância de 3 cm no mapa corresponde, na realidade, a:', ['3 km', '30 km', '300 m', '3.000 km', '30 m'], '3 cm × 100.000 = 300.000 cm = 3.000 m = 3 km.']
  ]),
  bloco('Matemática', ['Estatística e probabilidade', 'Gráficos e tabelas'], 'Probabilidade e estatística', [
    [3, 1, 'Numa votação da turma, o futebol teve 12 votos, o vôlei 8 e a natação 5. Qual esporte foi o MENOS votado?', ['natação', 'futebol', 'vôlei', 'empate entre vôlei e natação', 'empate entre os três'], 'O menor número de votos é 5, da natação.'],
    [5, 2, 'Uma turma registrou as notas: 6, 7, 7, 8, 7, 9, 5. Qual é a moda?', ['7', '6', '8', '9', '5'], 'Moda é o valor que mais aparece. O 7 aparece três vezes.'],
    [6, 2, 'Para os valores 3, 9, 4, 8, 6, a mediana é:', ['6', '4', '8', '9', '5'], 'Coloque em ordem: 3, 4, 6, 8, 9. O valor do meio é 6.'],
    [7, 2, 'Para mostrar como se divide o orçamento de uma família em partes de um todo (100%), o gráfico mais adequado é o de:', ['setores (pizza)', 'linhas', 'pictograma de tempo', 'dispersão', 'histograma'], 'O gráfico de setores mostra partes de um total. O de linhas é melhor para mostrar variação ao longo do tempo.'],
    [8, 3, 'Para os valores 2, 4, 4, 5, 10, a média e a mediana são, respectivamente:', ['5 e 4', '4 e 5', '5 e 5', '4 e 4', '25 e 4'], 'Média: (2+4+4+5+10)/5 = 25/5 = 5. Mediana (valor central já em ordem): 4. O valor 10 "puxa" a média para cima.'],
    [9, 3, 'Ao lançar duas moedas, qual é a probabilidade de sair cara nas duas?', ['1/4', '1/2', '1/3', '2/4', '3/4'], 'Resultados possíveis: (cara, cara), (cara, coroa), (coroa, cara), (coroa, coroa). Só 1 dos 4 é favorável: 1/4.']
  ]),
  bloco('Matemática', ['Álgebra', 'Padrões e sequências'], 'Álgebra', [
    [2, 1, 'Qual número continua a sequência 5, 10, 15, 20, ...?', ['25', '30', '21', '22', '40'], 'A sequência aumenta de 5 em 5: 20 + 5 = 25.'],
    [4, 2, 'Qual é o próximo termo de 2, 6, 18, 54, ...?', ['162', '108', '72', '60', '216'], 'Cada termo é o anterior multiplicado por 3: 54 × 3 = 162.'],
    [7, 2, 'Na sequência 3, 7, 11, 15, ..., qual é a expressão do termo de posição n?', ['4n − 1', '3n + 4', 'n + 4', '4n + 3', '3n'], 'A sequência cresce de 4 em 4, então tem a forma 4n + k. Para n = 1: 4 + k = 3 → k = −1. Termo: 4n − 1.'],
    [8, 3, 'Se x = 3, qual é o valor de 2x² − 5x + 1?', ['4', '−2', '10', '22', '34'], '2 × 3² − 5 × 3 + 1 = 2 × 9 − 15 + 1 = 18 − 15 + 1 = 4.'],
    [8, 3, 'A solução do sistema { x + y = 10 ; x − y = 4 } é:', ['x = 7 e y = 3', 'x = 3 e y = 7', 'x = 6 e y = 4', 'x = 5 e y = 5', 'x = 8 e y = 2'], 'Somando as equações: 2x = 14 → x = 7. Então y = 10 − 7 = 3. Confira: 7 − 3 = 4.'],
    [9, 3, 'As raízes da equação x² − 5x + 6 = 0 são:', ['2 e 3', '−2 e −3', '1 e 6', '−1 e 6', '5 e 6'], 'Procuramos dois números com soma 5 e produto 6: 2 e 3. Por Bhaskara: Δ = 25 − 24 = 1; x = (5 ± 1)/2 → 3 ou 2.'],
    [9, 3, 'O gráfico da função f(x) = 2x + 1 é:', ['uma reta crescente que corta o eixo y em 1', 'uma parábola com concavidade para cima', 'uma reta decrescente que passa pela origem', 'uma reta horizontal na altura 2', 'uma curva que nunca toca o eixo y'], 'Função do 1º grau gera reta. Coeficiente angular 2 > 0: crescente. Para x = 0, f(0) = 1: corta o eixo y em 1.']
  ]),
  bloco('Matemática', ['Números e operações', 'Problemas com números racionais'], 'Números', [
    [5, 2, 'Uma pizza foi dividida em 8 pedaços iguais. Carla comeu 3 pedaços e Bruno comeu 2. Que fração da pizza sobrou?', ['3/8', '5/8', '2/8', '1/2', '3/5'], 'Comeram 3 + 2 = 5 pedaços de 8. Sobraram 8 − 5 = 3 pedaços: 3/8.'],
    [6, 2, 'Quanto é 1/2 + 1/3?', ['5/6', '2/5', '1/5', '2/6', '1/6'], 'Denominador comum 6: 1/2 = 3/6 e 1/3 = 2/6. Soma: 5/6. Não se somam os denominadores.'],
    [6, 2, 'Qual é o resultado de 2,5 × 0,4?', ['1', '10', '0,1', '1,25', '6,25'], '25 × 4 = 100. Há 2 casas decimais no total (2,5 e 0,4): 1,00 = 1.'],
    [7, 3, 'Um produto de R$ 80,00 teve aumento de 10% e, depois, desconto de 10%. Qual é o preço final?', ['R$ 79,20', 'R$ 80,00', 'R$ 72,00', 'R$ 88,00', 'R$ 81,00'], 'Aumento: 80 × 1,1 = 88. Desconto de 10% sobre 88: 88 × 0,9 = 79,20. Os 10% são calculados sobre valores diferentes.'],
    [8, 3, 'Qual é a fração geratriz da dízima 0,333...?', ['1/3', '3/10', '33/100', '3/9 não simplificável', '1/30'], '0,333... = 3/9 = 1/3. Confira: 1 ÷ 3 = 0,333...'],
    [9, 3, 'O número √2 é:', ['irracional, pois tem infinitas casas decimais sem período', 'racional, pois vale exatamente 1,41', 'inteiro, pois é a raiz de um número inteiro', 'natural, pois é positivo', 'racional, pois pode ser escrito como 2/1'], '√2 ≈ 1,41421356... não é decimal exato nem dízima periódica: não pode ser escrito como fração de inteiros. É irracional.']
  ])
];
