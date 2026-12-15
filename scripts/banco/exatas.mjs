// Famílias de questões de Matemática, Física, Química e Raciocínio lógico.
// Cada família cria várias questões parecidas (mesma ideia, números e contextos diferentes).
import { num, brl, pct, NOMES, CIDADES, opcoes, vizinhos } from './util.mjs';

const M = 'Matemática', F = 'Física', Q = 'Química', R = 'Raciocínio lógico';
const round2 = x => Math.round(x * 100) / 100;

export default [
  // ---------------- MATEMÁTICA ----------------
  {
    subject: M, topic: ['Matemática financeira', 'Porcentagem'], level: 'enem', difficulty: 2, n: 90,
    make(r) {
      const preco = r.int(4, 60) * 10, d = r.pick([5, 10, 12, 15, 20, 25, 30, 35, 40]);
      const item = r.pick(['um tênis', 'uma bicicleta', 'um celular usado', 'uma mochila', 'um fone de ouvido', 'uma cafeteira', 'um ventilador', 'uma cadeira de escritório']);
      const final = round2(preco * (1 - d / 100));
      const o = opcoes(r, brl(final), [brl(preco - d), brl(round2(preco * d / 100)), brl(round2(preco * (1 + d / 100))), brl(round2(preco * (1 - d / 1000))), brl(final + 10)]);
      return o && { ...o,
        statement: `Uma loja de ${r.pick(CIDADES)} anuncia ${item} por ${brl(preco)}. No pagamento à vista, o cliente recebe ${d}% de desconto. Quanto paga quem compra à vista?`,
        explanation: `${d}% de ${brl(preco)} = ${brl(round2(preco * d / 100))}. Preço à vista: ${brl(preco)} − ${brl(round2(preco * d / 100))} = ${brl(final)}. Atalho: multiplicar por ${num(1 - d / 100)}.`,
        res: {
          pede: 'Quanto o cliente paga **no final**, depois de tirar o desconto. A pergunta não é quanto vale o desconto, e sim o preço que sobra.',
          saber: '**Porcentagem** quer dizer "partes de 100". Então x% de um valor é o valor dividido em 100 partes, pegando x delas. Desconto diminui o preço; aumento faz o preço crescer.',
          passos: [
            ['Ache o valor do desconto.', `${d}% de ${brl(preco)} = ${brl(preco)} × ${d} ÷ 100 = **${brl(round2(preco * d / 100))}**.`, `Divida ${brl(preco)} em 100 pedacinhos iguais: cada um vale ${brl(preco / 100)}. O desconto são ${d} desses pedacinhos: ${d} × ${brl(preco / 100)} = ${brl(round2(preco * d / 100))}.`],
            ['Tire o desconto do preço.', `${brl(preco)} − ${brl(round2(preco * d / 100))} = **${brl(final)}**.`, 'O desconto é o quanto a loja deixa de cobrar. Então o cliente paga o preço cheio menos esse pedaço.'],
            ['Confira pelo atalho.', `Quem tem ${d}% de desconto paga ${100 - d}% do preço: ${num(1 - d / 100)} × ${num(preco)} = ${num(final)}. Bateu.`, `100% é o preço inteiro. Tirando ${d}%, sobram ${100 - d}%, que em número decimal é ${num(1 - d / 100)}. Multiplicar por ele já dá o preço com desconto direto.`]
          ],
          alts: { [brl(preco - d)]: `Aqui foram tirados **${d} reais**, e não ${d}%. Porcentagem não é o mesmo que reais.`, [brl(round2(preco * d / 100))]: 'Esse é só o **valor do desconto**. A questão pede quanto o cliente paga.', [brl(round2(preco * (1 + d / 100)))]: `Esse é o preço com **aumento** de ${d}%. Com desconto o preço diminui.`, [brl(round2(preco * (1 - d / 1000)))]: `Daria com desconto de ${num(d / 10)}%, dez vezes menor. Cuidado ao transformar ${d}% em ${num(d / 100)}.`, [brl(final + 10)]: 'Valor perto do certo, que aparece com erro de conta na subtração.' },
          certa: `${brl(preco)} − ${brl(round2(preco * d / 100))} = ${brl(final)}.`,
          resumo: 'Desconto de x%: multiplique por (1 − x/100). Aumento de x%: multiplique por (1 + x/100). Sempre leia se a pergunta pede o desconto ou o preço final.'
        },
        hint: `Calcule ${d}% do preço e subtraia, ou multiplique o preço por (1 − ${num(d / 100)}).` };
    }
  },
  {
    subject: M, topic: ['Matemática financeira', 'Porcentagem'], level: 'enem', difficulty: 3, n: 70,
    make(r) {
      const a = r.pick([10, 20, 25, 30, 40, 50]), b = r.pick([10, 20, 25, 30, 40, 50]);
      const fator = (1 + a / 100) * (1 - b / 100), varia = round2((fator - 1) * 100);
      const prod = r.pick(['o preço da gasolina', 'a conta de luz', 'o valor de um produto', 'o preço do quilo do feijão', 'a mensalidade de um curso']);
      const fmt = v => v === 0 ? 'Não houve variação.' : v > 0 ? `Aumento de ${pct(Math.abs(v))}` : `Redução de ${pct(Math.abs(v))}`;
      const o = opcoes(r, fmt(varia), [fmt(a - b), fmt(a + b), fmt(-(a + b)), fmt(round2(varia + 5)), fmt(round2(varia - 5)), fmt(round2(-varia))]);
      return o && { ...o,
        statement: `Em um mês, ${prod} subiu ${a}%. No mês seguinte, caiu ${b}% sobre o novo valor. Em relação ao valor inicial, a variação acumulada foi de:`,
        explanation: `Os fatores se multiplicam: ${num(1 + a / 100)} × ${num(1 - b / 100)} = ${num(round2(fator * 10000) / 10000)}. ${varia === 0 ? 'O valor final é igual ao inicial.' : `Isso corresponde a ${varia > 0 ? 'aumento' : 'redução'} de ${pct(Math.abs(varia))}.`} Somar ou subtrair as porcentagens direto é o erro mais comum.`,
        res: {
          pede: 'A variação total do valor depois de **duas** mudanças seguidas (primeiro sobe, depois cai), comparando com o valor do começo.',
          saber: 'Cada porcentagem vira um **fator**: subir x% é multiplicar por (1 + x/100); cair x% é multiplicar por (1 − x/100). Mudanças seguidas se **multiplicam**, porque a segunda é calculada sobre o valor já mudado.',
          passos: [
            ['Transforme cada mudança em fator.', `Subiu ${a}%: fator ${num(1 + a / 100)}. Caiu ${b}%: fator ${num(1 - b / 100)}.`, `Se algo custa 100 e sobe ${a}%, passa a custar ${100 + a}, ou seja, 100 × ${num(1 + a / 100)}. Se cai ${b}%, fica com ${100 - b}% do que era: × ${num(1 - b / 100)}.`],
            ['Multiplique os fatores.', `${num(1 + a / 100)} × ${num(1 - b / 100)} = ${num(round2(fator * 10000) / 10000)}.`, `Teste com 100 reais: depois da alta fica ${num(100 + a)}; a queda de ${b}% é sobre ${num(100 + a)}, e não sobre 100. Resultado: ${num(round2(100 * fator))} reais.`],
            ['Leia a variação.', varia === 0 ? 'O fator deu 1: o valor final é igual ao inicial.' : `Fator ${num(round2(fator * 10000) / 10000)} quer dizer ${varia > 0 ? 'aumento' : 'redução'} de **${pct(Math.abs(varia))}**.`, 'Fator maior que 1 é aumento (o que passa de 1 é a porcentagem). Fator menor que 1 é redução (o que falta para 1 é a porcentagem).']
          ],
          alts: { [fmt(a - b)]: 'Aqui as porcentagens foram simplesmente **subtraídas**. Isso não vale, porque a queda é calculada sobre o valor já aumentado.', [fmt(a + b)]: 'Somar as porcentagens não faz sentido: uma é alta e a outra é queda, e elas incidem sobre valores diferentes.', [fmt(-(a + b))]: 'Somou as duas como se fossem quedas. A primeira mudança foi uma alta.', [fmt(round2(varia + 5))]: 'Valor próximo, que sai de erro na multiplicação dos fatores.', [fmt(round2(varia - 5))]: 'Valor próximo, que sai de erro na multiplicação dos fatores.', [fmt(round2(-varia))]: 'O tamanho está certo, mas o sentido está trocado (aumento × redução).' },
          certa: `${num(1 + a / 100)} × ${num(1 - b / 100)} = ${num(round2(fator * 10000) / 10000)}.`,
          resumo: 'Porcentagens seguidas nunca se somam: transforme cada uma em fator e multiplique. Testar com 100 reais ajuda a conferir.'
        },
        hint: 'Porcentagens sucessivas não se somam: transforme cada uma num fator e multiplique.' };
    }
  },
  {
    subject: M, topic: ['Matemática financeira', 'Juros simples'], level: 'medio', difficulty: 2, n: 70,
    make(r) {
      const C = r.int(5, 50) * 100, i = r.pick([1, 1.5, 2, 2.5, 3, 4, 5]), t = r.int(2, 12);
      const J = round2(C * i / 100 * t);
      const o = opcoes(r, brl(J), [brl(round2(C * i / 100)), brl(round2(C + J)), brl(round2(C * (Math.pow(1 + i / 100, t) - 1))), brl(round2(J * 2)), brl(round2(C * i * t / 10))]);
      return o && { ...o,
        statement: `${r.pick(NOMES)} aplicou ${brl(C)} a juros simples de ${num(i)}% ao mês, durante ${t} meses. Qual foi o valor dos juros recebidos no período?`,
        explanation: `Juros simples: J = C × i × t = ${brl(C)} × ${num(i / 100)} × ${t} = ${brl(J)}. O montante seria ${brl(C + J)}, mas a pergunta pede só os juros.`,
        res: {
          pede: 'Só os **juros** ganhos no período, e não o total (montante) que a pessoa terá no fim.',
          saber: 'Nos **juros simples**, os juros de cada mês são sempre calculados sobre o valor inicial (capital). Então todo mês rende a mesma quantia. Fórmula: J = C × i × t, com a taxa i escrita em decimal.',
          passos: [
            ['Calcule os juros de um mês.', `${num(i)}% de ${brl(C)} = ${brl(round2(C * i / 100))} por mês.`, `${num(i)}% é ${num(i)} de cada 100. Como ${brl(C)} tem ${num(C / 100)} "centenas", os juros de um mês são ${num(C / 100)} × ${num(i)} = ${brl(round2(C * i / 100))}.`],
            ['Multiplique pelo número de meses.', `${brl(round2(C * i / 100))} × ${t} = **${brl(J)}**.`, 'Nos juros simples, o rendimento de cada mês é igual. Então basta repetir esse valor tantas vezes quantos forem os meses.'],
            ['Confira o que a questão pede.', `Os juros são ${brl(J)}. O montante (capital + juros) seria ${brl(C + J)}, mas não é isso que se pergunta.`]
          ],
          alts: { [brl(round2(C * i / 100))]: 'Esses são os juros de **um mês só**. Faltou multiplicar pelo número de meses.', [brl(round2(C + J))]: 'Esse é o **montante** (capital + juros). A pergunta pede apenas os juros.', [brl(round2(C * (Math.pow(1 + i / 100, t) - 1)))]: 'Esses seriam os juros **compostos**. A questão fala em juros simples.', [brl(round2(J * 2))]: 'O dobro do valor certo: provável erro ao contar os meses ou a taxa.', [brl(round2(C * i * t / 10))]: 'A taxa não foi transformada em decimal corretamente (dividiu por 10, e não por 100).' },
          certa: `J = ${brl(C)} × ${num(i / 100)} × ${t} = ${brl(J)}.`,
          resumo: 'Juros simples: J = C × i × t (taxa em decimal). Montante = C + J. Leia se a pergunta quer os juros ou o montante.'
        },
        hint: 'J = C · i · t, com a taxa em forma decimal.' };
    }
  },
  {
    subject: M, topic: ['Matemática financeira', 'Juros compostos'], level: 'enem', difficulty: 3, n: 60,
    make(r) {
      const C = r.int(2, 40) * 500, i = r.pick([10, 20, 5, 2]), t = r.pick([2, 2, 3]);
      const Mx = round2(C * Math.pow(1 + i / 100, t));
      const o = opcoes(r, brl(Mx), [brl(round2(C * (1 + i / 100 * t))), brl(round2(Mx - C)), brl(round2(C * (1 + i / 100) * t)), brl(round2(Mx + C * i / 100)), brl(round2(C * Math.pow(1 + i / 100, t + 1)))]);
      return o && { ...o,
        statement: `Um capital de ${brl(C)} foi investido a juros compostos de ${i}% ao mês. Qual será o montante após ${t} meses?`,
        explanation: `Juros compostos: M = C × (1 + i)^t = ${brl(C)} × ${num(1 + i / 100)}^${t} = ${brl(Mx)}. Com juros simples daria ${brl(round2(C * (1 + i / 100 * t)))}, um pouco menos.`,
        res: {
          pede: 'O **montante**, ou seja, quanto o investimento vale no final (capital + juros), com juros compostos.',
          saber: 'Nos **juros compostos**, os juros de cada mês entram no saldo e passam a render também ("juros sobre juros"). Por isso, a cada mês o saldo é multiplicado por (1 + i). Fórmula: M = C × (1 + i)ᵗ.',
          passos: [
            ['Ache o fator de um mês.', `Taxa de ${i}%: fator 1 + ${num(i / 100)} = ${num(1 + i / 100)}.`, `Crescer ${i}% é ficar com 100% + ${i}% = ${100 + i}% do valor, que em decimal é ${num(1 + i / 100)}.`],
            ['Aplique o fator mês a mês.', Array.from({ length: t }, (_, k) => `mês ${k + 1}: ${brl(round2(C * Math.pow(1 + i / 100, k + 1)))}`).join('; ') + '.', `Comece com ${brl(C)} e multiplique por ${num(1 + i / 100)} uma vez para cada mês. Repare que o rendimento de cada mês é maior que o do anterior, porque o saldo cresceu.`],
            ['Responda.', `O montante após ${t} meses é **${brl(Mx)}**.`]
          ],
          alts: { [brl(round2(C * (1 + i / 100 * t)))]: 'Esse seria o montante com **juros simples**. Nos compostos, os juros também rendem.', [brl(round2(Mx - C))]: 'Esses são só os **juros**. A pergunta pede o montante (capital + juros).', [brl(round2(C * (1 + i / 100) * t))]: 'Aqui o fator foi multiplicado pelo número de meses, quando deveria ser **elevado** a ele.', [brl(round2(Mx + C * i / 100))]: 'Somou mais um mês de juros simples ao valor certo. Confira as contas mês a mês.', [brl(round2(C * Math.pow(1 + i / 100, t + 1)))]: 'Esse é o valor depois de **um mês a mais** do que o pedido.' },
          certa: `M = ${brl(C)} × ${num(1 + i / 100)}^${t} = ${brl(Mx)}.`,
          resumo: 'Juros compostos: multiplique por (1 + i) uma vez para cada período. Juros simples: some sempre a mesma quantia. Compostos sempre dão mais que simples depois do 1º período.'
        },
        hint: 'Em juros compostos, multiplique o capital por (1 + i) uma vez para cada mês.' };
    }
  },
  {
    subject: M, topic: ['Álgebra', 'Equações do 1º grau'], level: 'fundamental', difficulty: 2, n: 80,
    make(r) {
      const fixo = r.int(3, 12) * 5, porKm = r.pick([2, 2.5, 3, 3.5, 4]), km = r.int(4, 30);
      const total = round2(fixo + porKm * km);
      const o = opcoes(r, num(km), vizinhos(r, km, num, [Math.round(total / porKm), km + 2, km - 2]));
      return o && { ...o,
        statement: `Uma corrida de aplicativo em ${r.pick(CIDADES)} custa ${brl(fixo)} fixos mais ${brl(porKm)} por quilômetro rodado. Se uma corrida custou ${brl(total)}, quantos quilômetros foram percorridos?`,
        explanation: `${brl(fixo)} + ${brl(porKm)} · x = ${brl(total)} ⇒ ${brl(porKm)} · x = ${brl(round2(total - fixo))} ⇒ x = ${num(km)} km.`,
        res: {
          pede: 'Quantos **quilômetros** a corrida teve, sabendo quanto ela custou no total.',
          saber: 'O preço tem duas partes: uma **fixa** (paga sempre) e uma que **depende dos quilômetros**. Chamando os quilômetros de x: total = fixo + preço por km × x. É uma equação do 1º grau.',
          passos: [
            ['Monte a equação.', `${brl(fixo)} + ${brl(porKm)} · x = ${brl(total)}.`, 'Leia a frase do problema e troque cada pedaço por números: "custa R$ fixos" vira o número fixo, "mais R$ por quilômetro" vira o preço vezes x.'],
            ['Tire a parte fixa.', `${brl(total)} − ${brl(fixo)} = ${brl(round2(total - fixo))}. Esse valor foi gasto só com quilômetros.`, 'A taxa fixa seria cobrada mesmo numa corrida de zero km. Então, para saber quanto foi pelos quilômetros, tire ela do total.'],
            ['Divida pelo preço do quilômetro.', `${brl(round2(total - fixo))} ÷ ${brl(porKm)} = **${num(km)} km**.`, `Se cada quilômetro custa ${brl(porKm)}, quantos "pedaços" de ${brl(porKm)} cabem em ${brl(round2(total - fixo))}? Isso é uma divisão.`],
            ['Confira.', `${brl(fixo)} + ${brl(porKm)} × ${km} = ${brl(total)}. Certo.`]
          ],
          alts: { [num(Math.round(total / porKm))]: 'Aqui o total foi dividido direto pelo preço do km, **sem tirar a parte fixa** antes.' },
          certa: `(${brl(total)} − ${brl(fixo)}) ÷ ${brl(porKm)} = ${num(km)} km.`,
          resumo: 'Problemas com "taxa fixa + valor por unidade": primeiro tire a parte fixa, depois divida pelo valor de cada unidade.'
        },
        hint: 'Tire primeiro a parte fixa e depois divida pelo preço de cada quilômetro.' };
    }
  },
  {
    subject: M, topic: ['Álgebra', 'Equações do 1º grau'], level: 'fundamental', difficulty: 1, n: 60,
    make(r) {
      const a = r.int(2, 9), x = r.int(-8, 15), b = r.int(-20, 30), c = a * x + b;
      const eq = `${a}x ${b >= 0 ? '+ ' + b : '− ' + Math.abs(b)} = ${c < 0 ? '−' + Math.abs(c) : c}`;
      const o = opcoes(r, num(x), [num(x + 1), num(x - 1), num(-x || 1), num(Math.round((c + b) / a)), num(c - b), num(x + 2)]);
      return o && { ...o, statement: `Qual é o valor de x na equação ${eq}?`,
        explanation: `${a}x = ${c} ${b >= 0 ? '− ' + b : '+ ' + Math.abs(b)} = ${c - b}. Então x = ${c - b} ÷ ${a} = ${num(x)}.`,
        res: {
          pede: 'O valor de x que deixa a igualdade verdadeira.',
          saber: 'Uma equação é como uma **balança equilibrada**: o que você fizer de um lado, precisa fazer do outro. O objetivo é deixar o x sozinho.',
          passos: [
            ['Tire o número que está somando (ou subtraindo) do lado do x.', `${a}x = ${c} ${b >= 0 ? '− ' + b : '+ ' + Math.abs(b)} = ${c - b}.`, `Na balança, se tiramos ${Math.abs(b)} de um lado, tiramos também do outro. Por isso se diz que o número "passa para o outro lado com o sinal trocado".`],
            ['Divida pelo número que multiplica o x.', `x = ${c - b} ÷ ${a} = **${num(x)}**.`, `${a}x quer dizer ${a} vezes x. Para desfazer uma multiplicação, divida os dois lados por ${a}.`],
            ['Confira.', `${a} · (${num(x)}) ${b >= 0 ? '+ ' + b : '− ' + Math.abs(b)} = ${c}. Certo.`]
          ],
          alts: { [num(-x || 1)]: 'O sinal está trocado. Confira o sinal ao passar o número para o outro lado.', [num(Math.round((c + b) / a))]: `Aqui o ${Math.abs(b)} passou para o outro lado **sem trocar o sinal**.`, [num(c - b)]: `Esse é o valor de ${a}x. Faltou dividir por ${a}.` },
          certa: `${a}x = ${c - b}, logo x = ${num(x)}.`,
          resumo: 'Para isolar o x: primeiro desfaça a soma ou subtração, depois a multiplicação. E sempre confira trocando o x pelo resultado.'
        },
        hint: 'Isole o termo com x passando o número para o outro lado com sinal trocado.' };
    }
  },
  {
    subject: M, topic: ['Geometria', 'Áreas'], level: 'enem', difficulty: 2, n: 70,
    make(r) {
      const a = r.int(6, 30), b = r.int(5, 25), preco = r.pick([8, 12, 15, 20, 25, 35, 40]);
      const area = a * b, custo = area * preco;
      const uso = r.pick(['grama', 'piso cerâmico', 'porcelanato', 'piso vinílico', 'carpete']);
      const o = opcoes(r, brl(custo), [brl(2 * (a + b) * preco), brl(area), brl(custo / 2), brl(custo * 2), brl((a + b) * preco)]);
      return o && { ...o,
        statement: `Um terreno retangular mede ${a} m por ${b} m. O proprietário quer cobri-lo totalmente com ${uso}, que custa ${brl(preco)} o metro quadrado. Qual será o gasto com o material?`,
        explanation: `Área = ${a} × ${b} = ${area} m². Custo = ${area} × ${brl(preco)} = ${brl(custo)}. Usar o perímetro (${2 * (a + b)} m) é o erro comum.`,
        res: {
          pede: 'Quanto vai custar o material para **cobrir todo** o terreno.',
          saber: '**Área** mede o tamanho de uma superfície (em m²): é o que se cobre com piso ou grama. **Perímetro** é o contorno (em m): é o que se cerca com muro ou arame. Área do retângulo = comprimento × largura.',
          passos: [
            ['Calcule a área.', `${a} m × ${b} m = **${area} m²**.`, `Imagine o terreno dividido em quadradinhos de 1 m por 1 m. Cabem ${a} em cada fileira e há ${b} fileiras: ${a} × ${b} = ${area} quadradinhos.`],
            ['Multiplique pelo preço do m².', `${area} × ${brl(preco)} = **${brl(custo)}**.`, `Cada quadradinho de 1 m² custa ${brl(preco)}. Com ${area} deles, o gasto é ${area} vezes esse preço.`]
          ],
          alts: { [brl(2 * (a + b) * preco)]: `Esse valor usa o **perímetro** (${2 * (a + b)} m), que é o contorno. Para cobrir, precisa da área.`, [brl(area)]: `Esse número é a área (${area}), escrita como se fosse dinheiro. Faltou multiplicar pelo preço.`, [brl(custo / 2)]: 'Metade do valor certo: provável erro na multiplicação.', [brl(custo * 2)]: 'O dobro do valor certo: provável erro na multiplicação.', [brl((a + b) * preco)]: 'Aqui os lados foram **somados**, e não multiplicados.' },
          certa: `${area} m² × ${brl(preco)} = ${brl(custo)}.`,
          resumo: 'Cobrir ou pintar = área (m²). Cercar ou contornar = perímetro (m).'
        },
        hint: 'Para cobrir uma superfície, o que importa é a área, não o perímetro.' };
    }
  },
  {
    subject: M, topic: ['Geometria', 'Teorema de Pitágoras'], level: 'medio', difficulty: 2, n: 60,
    make(r) {
      const [p, q, h] = r.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15], [20, 21, 29]]);
      const k = r.pick([1, 1, 2, 3]);
      const ctx = r.pick([
        [`Uma escada está apoiada num muro. O pé da escada fica a ${p * k} m do muro e o topo toca o muro a ${q * k} m do chão.`, 'Qual é o comprimento da escada?'],
        [`Um terreno retangular tem lados de ${p * k} m e ${q * k} m. Uma cerca será feita ligando dois cantos opostos.`, 'Qual o comprimento dessa cerca diagonal?'],
        [`Uma rampa sobe ${p * k} m de altura e avança ${q * k} m na horizontal.`, 'Qual é o comprimento da rampa?']
      ]);
      const o = opcoes(r, `${h * k} m`, [`${(p + q) * k} m`, `${(h + 1) * k} m`, `${(q + 1) * k} m`, `${(h - 1) * k} m`, `${Math.round(Math.sqrt(p * p + q) * k)} m`]);
      return o && { ...o, statement: `${ctx[0]} ${ctx[1]}`,
        explanation: `Pelo teorema de Pitágoras: x² = ${p * k}² + ${q * k}² = ${(p * k) ** 2} + ${(q * k) ** 2} = ${(h * k) ** 2}, logo x = ${h * k} m.`,
        res: {
          pede: 'O comprimento do lado inclinado (a diagonal) do triângulo formado.',
          saber: 'Quando dois lados formam um **ângulo reto** (90°), temos um triângulo retângulo. O lado maior, oposto ao ângulo reto, é a **hipotenusa**; os outros dois são os **catetos**. Teorema de Pitágoras: hipotenusa² = cateto² + cateto².',
          passos: [
            ['Identifique o triângulo retângulo.', `Os catetos medem ${p * k} m e ${q * k} m. O que se procura é a hipotenusa x.`, 'Muro e chão, ou altura e horizontal, ou dois lados de um retângulo, sempre formam um ângulo de 90°. O lado inclinado que liga as pontas é a hipotenusa.'],
            ['Eleve os catetos ao quadrado e some.', `${p * k}² + ${q * k}² = ${(p * k) ** 2} + ${(q * k) ** 2} = ${(h * k) ** 2}.`, `Elevar ao quadrado é multiplicar o número por ele mesmo: ${p * k} × ${p * k} = ${(p * k) ** 2}.`],
            ['Tire a raiz quadrada.', `x² = ${(h * k) ** 2} ⇒ x = √${(h * k) ** 2} = **${h * k} m**.`, `Procure o número que, multiplicado por ele mesmo, dá ${(h * k) ** 2}: ${h * k} × ${h * k} = ${(h * k) ** 2}.`]
          ],
          alts: { [`${(p + q) * k} m`]: 'Aqui os catetos foram somados. A hipotenusa é sempre **menor** que a soma dos catetos (o caminho em linha reta é mais curto).' },
          certa: `x² = ${(p * k) ** 2} + ${(q * k) ** 2} = ${(h * k) ** 2}, então x = ${h * k} m.`,
          resumo: 'Escada, rampa, diagonal de retângulo: pense em Pitágoras. Vale decorar os trios 3-4-5, 5-12-13 e 8-15-17 (e seus múltiplos).'
        },
        hint: 'Forma-se um triângulo retângulo: a hipotenusa ao quadrado é a soma dos quadrados dos catetos.' };
    }
  },
  {
    subject: M, topic: ['Geometria', 'Volumes'], level: 'enem', difficulty: 3, n: 60,
    make(r) {
      const c = r.int(2, 8) / 2, l = r.int(2, 6) / 2, h = r.int(2, 4) / 2;
      const vol = round2(c * l * h), litros = Math.round(vol * 1000);
      const o = opcoes(r, `${num(litros)} litros`, [`${num(Math.round(litros / 10))} litros`, `${num(litros * 10)} litros`, `${num(round2(vol))} litros`, `${num(Math.round(2 * (c * l + c * h + l * h) * 1000))} litros`, `${num(Math.round(litros / 2))} litros`]);
      return o && { ...o,
        statement: `Uma caixa-d'água em forma de bloco retangular mede, por dentro, ${num(c)} m de comprimento, ${num(l)} m de largura e ${num(h)} m de altura. Sabendo que 1 m³ corresponde a 1.000 litros, qual é a capacidade da caixa?`,
        explanation: `V = ${num(c)} × ${num(l)} × ${num(h)} = ${num(vol)} m³ = ${num(litros)} litros.`,
        res: {
          pede: 'Quantos **litros** cabem na caixa-d\'água.',
          saber: '**Volume** é o espaço dentro de um objeto. Num bloco retangular, volume = comprimento × largura × altura. E 1 m³ (um cubo de 1 m de lado) guarda 1.000 litros.',
          passos: [
            ['Multiplique as três medidas.', `${num(c)} × ${num(l)} × ${num(h)} = **${num(vol)} m³**.`, `Primeiro a área do fundo: ${num(c)} × ${num(l)} = ${num(round2(c * l))} m². Depois, multiplique pela altura, que diz quantas "camadas" desse fundo cabem: ${num(round2(c * l))} × ${num(h)} = ${num(vol)} m³.`],
            ['Converta para litros.', `${num(vol)} × 1.000 = **${num(litros)} litros**.`, 'Cada metro cúbico tem 1.000 litros. Para converter, multiplique por 1.000 (ande a vírgula três casas para a direita).']
          ],
          alts: { [`${num(Math.round(litros / 10))} litros`]: 'Dez vezes menos que o certo: erro na conversão (1 m³ = 1.000 L, e não 100 L).', [`${num(litros * 10)} litros`]: 'Dez vezes mais que o certo: erro na conversão de m³ para litros.', [`${num(round2(vol))} litros`]: `Esse é o volume em m³ (${num(vol)}). Faltou converter para litros.`, [`${num(Math.round(2 * (c * l + c * h + l * h) * 1000))} litros`]: 'Esse valor vem da **área das paredes** (superfície), não do volume.', [`${num(Math.round(litros / 2))} litros`]: 'Metade do valor certo: provável erro na multiplicação das medidas.' },
          certa: `${num(vol)} m³ × 1.000 = ${num(litros)} L.`,
          resumo: 'Volume do bloco = c × l × h. 1 m³ = 1.000 L e 1 dm³ = 1 L.'
        },
        hint: 'Multiplique as três medidas e converta m³ para litros (× 1.000).' };
    }
  },
  {
    subject: M, topic: ['Estatística', 'Média, moda e mediana'], level: 'enem', difficulty: 2, n: 80,
    make(r) {
      const n = r.pick([5, 6, 7]); const vals = Array.from({ length: n }, () => r.int(2, 10));
      const tipo = r.pick(['média', 'mediana']);
      const sorted = [...vals].sort((a, b) => a - b);
      const media = round2(vals.reduce((s, v) => s + v, 0) / n);
      const mediana = n % 2 ? sorted[(n - 1) / 2] : round2((sorted[n / 2 - 1] + sorted[n / 2]) / 2);
      const certo = tipo === 'média' ? media : mediana, outro = tipo === 'média' ? mediana : media;
      const o = opcoes(r, num(certo), vizinhos(r, certo, num, [outro, vals[Math.floor(n / 2)], sorted[n - 1] - sorted[0]]));
      return o && { ...o,
        statement: `As notas de ${r.pick(NOMES)} em ${n} simulados foram: ${vals.join('; ')}. Qual é a ${tipo} dessas notas?`,
        explanation: tipo === 'média'
          ? `Média = soma ÷ quantidade = ${vals.reduce((s, v) => s + v, 0)} ÷ ${n} = ${num(media)}.`
          : `Em ordem: ${sorted.join('; ')}. ${n % 2 ? `O termo do meio é ${num(mediana)}.` : `Média dos dois termos centrais: (${sorted[n / 2 - 1]} + ${sorted[n / 2]}) ÷ 2 = ${num(mediana)}.`}`,
        res: {
          pede: tipo === 'média' ? 'A **média** das notas.' : 'A **mediana** das notas, que é o valor do meio quando elas estão em ordem.',
          saber: 'A **média** é a soma de todos os valores dividida pela quantidade. A **mediana** é o valor central da lista em ordem crescente; se a quantidade de valores é par, é a média dos dois do meio.',
          passos: tipo === 'média' ? [
            ['Some todas as notas.', `${vals.join(' + ')} = ${vals.reduce((s, v) => s + v, 0)}.`],
            ['Divida pela quantidade de notas.', `${vals.reduce((s, v) => s + v, 0)} ÷ ${n} = **${num(media)}**.`, `A média é o valor que cada simulado teria se o total de pontos fosse dividido igualmente entre os ${n}.`]
          ] : [
            ['Coloque as notas em ordem crescente.', `${sorted.join('; ')}.`, 'Sem ordenar, o "meio" da lista não quer dizer nada. Esse é o erro mais comum.'],
            ['Ache o meio.', n % 2 ? `São ${n} notas (ímpar): o termo do meio é o ${(n + 1) / 2}º, que vale **${num(mediana)}**.` : `São ${n} notas (par): os do meio são ${sorted[n / 2 - 1]} e ${sorted[n / 2]}. Mediana = (${sorted[n / 2 - 1]} + ${sorted[n / 2]}) ÷ 2 = **${num(mediana)}**.`, n % 2 ? `Com ${n} valores, sobram ${(n - 1) / 2} de cada lado do termo central.` : 'Com quantidade par não há um único valor central, então usamos a média dos dois centrais.']
          ],
          alts: { [num(outro)]: tipo === 'média' ? 'Essa é a **mediana**, e não a média.' : 'Essa é a **média**, e não a mediana.', [num(vals[Math.floor(n / 2)])]: 'Esse é o valor do meio da lista **sem colocar em ordem**.', [num(sorted[n - 1] - sorted[0])]: 'Essa é a **amplitude** (maior − menor).' },
          certa: tipo === 'média' ? `Média = ${vals.reduce((s, v) => s + v, 0)} ÷ ${n} = ${num(media)}.` : `Em ordem, o centro da lista dá ${num(mediana)}.`,
          resumo: 'Média: soma ÷ quantidade. Mediana: ordene e pegue o meio. Moda: o valor que mais se repete.'
        },
        hint: tipo === 'média' ? 'Some todas as notas e divida pela quantidade.' : 'Coloque os valores em ordem antes de procurar o termo central.' };
    }
  },
  {
    subject: M, topic: ['Probabilidade', 'Probabilidade simples'], level: 'enem', difficulty: 2, n: 80,
    make(r) {
      const a = r.int(2, 12), b = r.int(2, 12), c = r.int(1, 8), tot = a + b + c;
      const cores = r.shuffle(['azuis', 'vermelhas', 'verdes', 'amarelas', 'brancas', 'pretas']).slice(0, 3);
      const g = (x, y) => { while (y) [x, y] = [y, x % y]; return x; };
      const fr = (p, q) => { const d = g(p, q); return `${p / d}/${q / d}`; };
      const o = opcoes(r, fr(a, tot), [fr(b, tot), fr(c, tot), fr(a, b + c), fr(a + b, tot), `1/${tot}`, fr(b + c, tot)]);
      return o && { ...o,
        statement: `Uma urna contém ${a} bolas ${cores[0]}, ${b} bolas ${cores[1]} e ${c} bolas ${cores[2]}, todas iguais ao toque. Retirando-se uma bola ao acaso, qual a probabilidade de ela ser ${cores[0].replace(/s$/, '')}?`,
        explanation: `Casos favoráveis: ${a}. Casos possíveis: ${a} + ${b} + ${c} = ${tot}. P = ${a}/${tot} = ${fr(a, tot)}.`,
        res: {
          pede: `A chance de sair uma bola ${cores[0].replace(/s$/, '')} numa retirada.`,
          saber: '**Probabilidade** = casos favoráveis ÷ casos possíveis. Favoráveis são os resultados que queremos; possíveis são todos os que podem acontecer.',
          passos: [
            ['Conte os casos possíveis.', `Total de bolas: ${a} + ${b} + ${c} = ${tot}.`, 'Qualquer bola da urna pode sair. Então os casos possíveis são todas as bolas.'],
            ['Conte os casos favoráveis.', `Bolas ${cores[0]}: ${a}.`],
            ['Divida e simplifique.', `P = ${a}/${tot} = **${fr(a, tot)}**.`, 'Simplificar é dividir em cima e embaixo pelo mesmo número. A fração continua valendo o mesmo.']
          ],
          alts: { [fr(b, tot)]: `Essa é a probabilidade de sair bola ${cores[1].replace(/s$/, '')}.`, [fr(c, tot)]: `Essa é a probabilidade de sair bola ${cores[2].replace(/s$/, '')}.`, [fr(a, b + c)]: 'Aqui o denominador ficou só com as **outras** bolas. O total precisa incluir todas.', [fr(a + b, tot)]: 'Juntou duas cores nos casos favoráveis.', [`1/${tot}`]: 'Essa é a chance de sair **uma bola específica**, e não uma cor.', [fr(b + c, tot)]: `Essa é a chance de **não** sair bola ${cores[0].replace(/s$/, '')}.` },
          certa: `${a} favoráveis em ${tot} possíveis: ${fr(a, tot)}.`,
          resumo: 'Probabilidade = o que eu quero ÷ tudo o que pode acontecer. Sempre confira se o total inclui todos os casos.'
        },
        hint: 'Probabilidade = casos favoráveis ÷ total de casos.' };
    }
  },
  {
    subject: M, topic: ['Aritmética', 'Regra de três'], level: 'fundamental', difficulty: 3, n: 70,
    make(r) {
      const p1 = r.pick([2, 3, 4, 5, 6, 8]), d1 = r.pick([6, 8, 10, 12, 15, 18, 20, 24, 30]);
      const p2 = r.pick([2, 3, 4, 5, 6, 8, 10, 12].filter(x => x !== p1 && (p1 * d1) % x === 0));
      if (!p2) return null;
      const d2 = p1 * d1 / p2;
      const obra = r.pick(['pintar uma escola', 'construir um muro', 'colher uma plantação', 'montar um palco', 'reformar uma praça']);
      const o = opcoes(r, `${d2} dias`, [`${Math.round(d1 * p2 / p1)} dias`, `${d1} dias`, `${d2 + 2} dias`, `${Math.max(1, d2 - 2)} dias`, `${d1 + p2 - p1} dias`]);
      return o && { ...o,
        statement: `${p1} trabalhadores, com o mesmo ritmo, levam ${d1} dias para ${obra}. Quantos dias ${p2} trabalhadores, no mesmo ritmo, levariam para fazer o mesmo serviço?`,
        explanation: `Mais trabalhadores, menos dias: as grandezas são inversamente proporcionais. ${p1} × ${d1} = ${p2} × x ⇒ x = ${p1 * d1} ÷ ${p2} = ${d2} dias.`,
        res: {
          pede: `Em quantos dias ${p2} trabalhadores fazem o mesmo serviço.`,
          saber: 'Duas grandezas são **inversamente proporcionais** quando uma aumenta e a outra diminui na mesma proporção. Mais gente trabalhando = menos dias. Nesse caso, o **produto** das duas fica constante.',
          passos: [
            ['Descubra se é direta ou inversa.', `Mais trabalhadores terminam mais rápido: é **inversa**.`, 'Pergunte: se dobrar o número de pessoas, o tempo dobra ou cai pela metade? Cai pela metade. Então é inversa.'],
            ['Calcule o "tamanho" do serviço.', `${p1} trabalhadores × ${d1} dias = ${p1 * d1} "dias de trabalho".`, `Pense que o serviço precisa de ${p1 * d1} diárias de uma pessoa. Isso não muda, seja quem for fazer.`],
            ['Divida pelo novo número de trabalhadores.', `${p1 * d1} ÷ ${p2} = **${d2} dias**.`]
          ],
          alts: { [`${Math.round(d1 * p2 / p1)} dias`]: 'Aqui a regra de três foi feita como **direta**. Mais trabalhadores não podem levar mais tempo.', [`${d1} dias`]: 'Esse é o tempo original. Com outro número de trabalhadores, o tempo muda.', [`${d1 + p2 - p1} dias`]: 'Somar ou subtrair a diferença de trabalhadores não funciona: a relação é de multiplicação.' },
          certa: `${p1} × ${d1} = ${p2} × x ⇒ x = ${d2} dias.`,
          resumo: 'Na regra de três, primeiro decida se é direta (as duas sobem juntas) ou inversa (uma sobe e a outra desce). Na inversa, multiplique em linha reta.'
        },
        hint: 'Pergunte-se: se aumentar o número de pessoas, o tempo aumenta ou diminui?' };
    }
  },
  {
    subject: M, topic: ['Sequências', 'Progressão aritmética'], level: 'medio', difficulty: 2, n: 60,
    make(r) {
      const a1 = r.int(1, 30), d = r.int(2, 9), n = r.int(10, 40), an = a1 + (n - 1) * d;
      const o = opcoes(r, num(an), [num(a1 + n * d), num(a1 + (n - 2) * d), num(n * d), num(an + d * 2), num(a1 * n)]);
      return o && { ...o,
        statement: `Uma academia tem ${a1} alunos na primeira semana e, a cada semana, entram ${d} novos alunos, sem desistências. Quantos alunos ela terá na ${n}ª semana?`,
        explanation: `É uma PA com a₁ = ${a1} e razão ${d}: aₙ = a₁ + (n − 1)·r = ${a1} + ${n - 1}·${d} = ${num(an)}.`,
        res: {
          pede: `Quantos alunos a academia terá na ${n}ª semana.`,
          saber: 'Quando a cada etapa se soma sempre a **mesma quantidade**, temos uma **progressão aritmética** (PA). Essa quantidade fixa se chama **razão**.',
          passos: [
            ['Identifique o 1º termo e a razão.', `a₁ = ${a1} (alunos da 1ª semana) e r = ${d} (novos alunos por semana).`],
            ['Conte quantas vezes a razão é somada.', `Da 1ª até a ${n}ª semana, a razão é somada ${n - 1} vezes.`, `Na 1ª semana ainda não entrou ninguém novo. Na 2ª, somou 1 vez; na 3ª, 2 vezes. Na ${n}ª, ${n - 1} vezes.`],
            ['Calcule o termo pedido.', `a${n} = ${a1} + ${n - 1}·${d} = **${num(an)}**.`]
          ],
          alts: { [num(a1 + n * d)]: `Somou a razão ${n} vezes. Na ${n}ª semana ela foi somada só ${n - 1} vezes.`, [num(a1 + (n - 2) * d)]: 'Somou a razão uma vez a menos: esse é o número da semana anterior.', [num(n * d)]: 'Esqueceu os alunos da 1ª semana (o a₁).', [num(an + d * 2)]: 'Passou duas semanas da pedida.', [num(a1 * n)]: 'Multiplicou o 1º termo pelo número de semanas, sem usar a razão.' },
          certa: `a${n} = ${a1} + (${n} − 1)·${d} = ${num(an)}.`,
          resumo: 'PA: aₙ = a₁ + (n − 1)·r. A razão é somada uma vez a menos que a posição do termo.'
        },
        hint: 'Na PA, do 1º ao n-ésimo termo somamos a razão (n − 1) vezes.' };
    }
  },
  {
    subject: M, topic: ['Análise combinatória', 'Princípio multiplicativo'], level: 'enem', difficulty: 3, n: 60,
    make(r) {
      const a = r.int(2, 6), b = r.int(2, 6), c = r.int(2, 5);
      const ctx = r.pick([
        [`Uma lanchonete monta combos com 1 sanduíche, 1 bebida e 1 sobremesa. Há ${a} sanduíches, ${b} bebidas e ${c} sobremesas.`, 'Quantos combos diferentes podem ser montados?'],
        [`Para ir de casa à escola, ${r.pick(NOMES)} pode escolher entre ${a} linhas de ônibus até o centro, ${b} até o bairro da escola e ${c} caminhos a pé no final.`, 'De quantas maneiras ela pode fazer o trajeto?'],
        [`Um uniforme é formado por camiseta, calça e tênis. Há ${a} modelos de camiseta, ${b} de calça e ${c} de tênis.`, 'Quantos uniformes diferentes existem?']
      ]);
      const t = a * b * c;
      const o = opcoes(r, num(t), [num(a + b + c), num(a * b + c), num(a * b), num(t * 2), num(a + b * c)]);
      return o && { ...o, statement: `${ctx[0]} ${ctx[1]}`,
        explanation: `Pelo princípio multiplicativo: ${a} × ${b} × ${c} = ${t}.`,
        res: {
          pede: 'De quantas maneiras diferentes dá para fazer as três escolhas juntas.',
          saber: '**Princípio multiplicativo:** quando uma escolha é feita em etapas e cada etapa não depende da outra, o total de possibilidades é a **multiplicação** das opções de cada etapa.',
          passos: [
            ['Separe as etapas.', `1ª etapa: ${a} opções. 2ª etapa: ${b} opções. 3ª etapa: ${c} opções.`],
            ['Multiplique.', `${a} × ${b} = ${a * b}; ${a * b} × ${c} = **${t}**.`, `Para cada uma das ${a} opções da 1ª etapa, existem ${b} da 2ª: isso já dá ${a * b} pares. E cada par pode ser completado de ${c} jeitos. Desenhar uma "árvore" de possibilidades mostra isso.`]
          ],
          alts: { [num(a + b + c)]: 'Aqui as opções foram **somadas**. Somar só vale quando se escolhe uma coisa **ou** outra; aqui se escolhe uma coisa **e** outra.', [num(a * b + c)]: 'Multiplicou as duas primeiras etapas, mas somou a terceira. Todas se multiplicam.', [num(a * b)]: 'Esqueceu a terceira etapa.', [num(t * 2)]: 'O dobro do certo: alguma etapa foi contada duas vezes.', [num(a + b * c)]: 'Misturou soma e multiplicação. Todas as etapas se multiplicam.' },
          certa: `${a} × ${b} × ${c} = ${t}.`,
          resumo: 'Etapas com "e" (uma coisa e outra): multiplique. Escolhas com "ou" (uma coisa ou outra): some.'
        },
        hint: 'Quando as escolhas são feitas em etapas independentes, multiplique as possibilidades de cada etapa.' };
    }
  },
  {
    subject: M, topic: ['Aritmética', 'Frações'], level: 'fundamental', difficulty: 2, n: 50,
    make(r) {
      const den = r.pick([3, 4, 5, 6, 8, 10]), numr = r.int(1, den - 1), total = den * r.int(3, 20);
      const parte = total / den * numr;
      const o = opcoes(r, num(parte), [num(total - parte), num(total / den), num(parte + total / den), num(numr * den), num(Math.round(total / numr))]);
      return o && { ...o,
        statement: `Numa turma de ${total} estudantes, ${numr}/${den} pretendem fazer o ENEM neste ano. Quantos estudantes pretendem fazer a prova?`,
        explanation: `${total} ÷ ${den} = ${total / den}; ${total / den} × ${numr} = ${parte}.`,
        res: {
          pede: `Quantos estudantes correspondem a ${numr}/${den} da turma.`,
          saber: `A fração ${numr}/${den} quer dizer: divida o todo em **${den} partes iguais** (o denominador) e pegue **${numr}** delas (o numerador).`,
          passos: [
            ['Divida o total pelo denominador.', `${total} ÷ ${den} = ${total / den}. Cada parte tem ${total / den} estudantes.`, `Imagine os ${total} estudantes formando ${den} grupos do mesmo tamanho. Cada grupo fica com ${total / den}.`],
            ['Multiplique pelo numerador.', `${total / den} × ${numr} = **${parte}**.`, `Queremos ${numr} desses grupos: ${numr} vezes ${total / den}.`]
          ],
          alts: { [num(total - parte)]: 'Esses são os estudantes que **não** pretendem fazer a prova.', [num(total / den)]: `Esse é o tamanho de **uma** parte. Faltou multiplicar por ${numr}.`, [num(numr * den)]: 'Multiplicou numerador por denominador, o que não tem relação com o total da turma.', [num(Math.round(total / numr))]: 'Dividiu pelo numerador, e não pelo denominador.' },
          certa: `${total} ÷ ${den} × ${numr} = ${parte}.`,
          resumo: 'Fração de uma quantidade: divida pelo denominador e multiplique pelo numerador.'
        },
        hint: 'Divida pelo denominador e multiplique pelo numerador.' };
    }
  },
  {
    subject: M, topic: ['Funções', 'Função afim'], level: 'medio', difficulty: 3, n: 50,
    make(r) {
      const base = r.int(10, 30) * 50, com = r.pick([2, 3, 4, 5, 8, 10]), vendas = r.int(5, 40) * 500;
      const sal = base + vendas * com / 100;
      const o = opcoes(r, brl(sal), [brl(base + vendas * com / 10), brl(vendas * com / 100), brl(base * (1 + com / 100)), brl(base + vendas), brl(sal + base / 2)]);
      return o && { ...o,
        statement: `O salário mensal de um vendedor é dado por S(x) = ${num(base)} + ${num(com / 100)}x, em reais, em que x é o total vendido no mês. Em um mês em que ele vendeu ${brl(vendas)}, qual foi seu salário?`,
        explanation: `S = ${num(base)} + ${num(com / 100)} × ${num(vendas)} = ${num(base)} + ${num(vendas * com / 100)} = ${brl(sal)}.`,
        res: {
          pede: `O salário do mês em que as vendas foram ${brl(vendas)}.`,
          saber: 'Uma **função afim** tem a forma f(x) = a + b·x: uma parte fixa (a) mais uma parte que cresce com x. Para achar o valor, basta **trocar o x pelo número** dado.',
          passos: [
            ['Identifique as partes.', `Parte fixa: ${brl(base)}. Comissão: ${num(com / 100)} de cada real vendido, ou seja, ${com}%.`, `${num(com / 100)} é a forma decimal de ${com}%. Então o vendedor ganha ${com} centavos para cada real vendido.`],
            ['Calcule a comissão.', `${num(com / 100)} × ${num(vendas)} = ${brl(vendas * com / 100)}.`],
            ['Some com a parte fixa.', `${brl(base)} + ${brl(vendas * com / 100)} = **${brl(sal)}**.`]
          ],
          alts: { [brl(base + vendas * com / 10)]: `A comissão foi calculada como se fosse ${com * 10}%. Confira a vírgula de ${num(com / 100)}.`, [brl(vendas * com / 100)]: 'Essa é só a **comissão**. Faltou somar a parte fixa.', [brl(base * (1 + com / 100))]: 'Aplicou a porcentagem sobre o salário fixo, e não sobre o valor vendido.', [brl(base + vendas)]: 'Somou o valor vendido inteiro. O vendedor ganha só uma porcentagem das vendas.' },
          certa: `S = ${num(base)} + ${num(vendas * com / 100)} = ${brl(sal)}.`,
          resumo: 'Em f(x) = a + b·x, troque o x pelo valor dado e faça a conta. "a" é o que se paga ou ganha sempre; "b·x" é o que depende de x.'
        },
        hint: 'Substitua x pelo valor vendido.' };
    }
  },
  {
    subject: M, topic: ['Grandezas e medidas', 'Escala'], level: 'enem', difficulty: 2, n: 60,
    make(r) {
      const esc = r.pick([1000, 5000, 10000, 20000, 50000, 100000, 250000, 500000]), cm = r.int(2, 18);
      const km = cm * esc / 100000;
      const fmt = v => v >= 1 ? `${num(v)} km` : `${num(v * 1000)} m`;
      const o = opcoes(r, fmt(km), [fmt(km * 10), fmt(km / 10), fmt(cm * esc / 1000), fmt(km * 100), fmt(km + 1)]);
      return o && { ...o,
        statement: `Em um mapa na escala 1 : ${num(esc)}, a distância entre duas escolas é de ${cm} cm. Qual é a distância real entre elas?`,
        explanation: `${cm} cm × ${num(esc)} = ${num(cm * esc)} cm = ${fmt(km)} (1 km = 100.000 cm).`,
        res: {
          pede: 'A distância **de verdade** entre as escolas, a partir da medida no mapa.',
          saber: `Escala 1 : ${num(esc)} quer dizer que **1 cm no mapa vale ${num(esc)} cm na realidade**. Lembre: 1 m = 100 cm e 1 km = 100.000 cm.`,
          passos: [
            ['Multiplique a medida do mapa pela escala.', `${cm} × ${num(esc)} = ${num(cm * esc)} cm reais.`, `Se 1 cm do mapa vale ${num(esc)} cm, então ${cm} cm valem ${cm} vezes isso.`],
            ['Converta para uma unidade fácil de ler.', `${num(cm * esc)} cm = **${fmt(km)}**.`, 'Para ir de cm para km, divida por 100.000 (corte cinco zeros). Para ir de cm para m, divida por 100.']
          ],
          alts: { [fmt(km * 10)]: 'Dez vezes maior: erro na conversão de unidades.', [fmt(km / 10)]: 'Dez vezes menor: erro na conversão de unidades.', [fmt(km * 100)]: 'Cem vezes maior: a conversão de cm para km foi feita errado.', [fmt(km + 1)]: 'Valor próximo, sem relação com a conta da escala.' },
          certa: `${cm} cm × ${num(esc)} = ${num(cm * esc)} cm = ${fmt(km)}.`,
          resumo: 'Distância real = distância no mapa × denominador da escala. Depois converta: 1 km = 100.000 cm.'
        },
        hint: 'Multiplique a medida do mapa pelo denominador da escala e converta a unidade.' };
    }
  },

  // ---------------- FÍSICA ----------------
  {
    subject: F, topic: ['Cinemática', 'Velocidade média'], level: 'medio', difficulty: 1, n: 70,
    make(r) {
      const t = r.pick([0.5, 1, 1.5, 2, 2.5, 3, 4, 5]), v = r.pick([40, 50, 60, 72, 80, 90, 100, 110]);
      const d = t * v;
      const o = opcoes(r, `${num(v)} km/h`, [`${num(d * t)} km/h`, `${num(round2(t / d * 100))} km/h`, `${num(v + 10)} km/h`, `${num(v / 3.6, 1)} km/h`, `${num(v - 10)} km/h`]);
      return o && { ...o,
        statement: `Um ônibus sai de ${r.pick(CIDADES)} e percorre ${num(d)} km em ${num(t)} h, sem paradas. Qual foi sua velocidade média?`,
        explanation: `vₘ = Δs ÷ Δt = ${num(d)} km ÷ ${num(t)} h = ${num(v)} km/h.`,
        res: {
          pede: 'A velocidade média do ônibus na viagem.',
          saber: '**Velocidade média** diz quanta distância é percorrida, em média, em cada unidade de tempo: vₘ = distância ÷ tempo. Em km e horas, o resultado sai em km/h.',
          passos: [
            ['Separe os dados.', `Distância: ${num(d)} km. Tempo: ${num(t)} h.`],
            ['Divida a distância pelo tempo.', `${num(d)} ÷ ${num(t)} = **${num(v)} km/h**.`, `Quer dizer que, a cada hora, o ônibus andou em média ${num(v)} km. Confira: ${num(v)} km por hora durante ${num(t)} h dá ${num(d)} km.`]
          ],
          alts: { [`${num(d * t)} km/h`]: 'Aqui distância e tempo foram **multiplicados**. Velocidade é divisão.', [`${num(v / 3.6, 1)} km/h`]: 'Esse número é a velocidade convertida para m/s, mas escrita como km/h.' },
          certa: `${num(d)} km ÷ ${num(t)} h = ${num(v)} km/h.`,
          resumo: 'vₘ = Δs ÷ Δt. Confira as unidades: km com h dá km/h; m com s dá m/s.'
        },
        hint: 'Velocidade média é distância dividida pelo tempo.' };
    }
  },
  {
    subject: F, topic: ['Cinemática', 'Conversão de unidades'], level: 'medio', difficulty: 2, n: 40,
    make(r) {
      const v = r.pick([18, 36, 54, 72, 90, 108, 126, 144]);
      const o = opcoes(r, `${num(v / 3.6)} m/s`, [`${num(v * 3.6)} m/s`, `${num(v / 3.6 * 2)} m/s`, `${num(v / 10)} m/s`, `${num(v / 3.6 + 5)} m/s`, `${num(v)} m/s`]);
      return o && { ...o, statement: `Um carro trafega a ${v} km/h numa avenida. Qual é essa velocidade em metros por segundo?`,
        explanation: `Para passar de km/h para m/s, divida por 3,6: ${v} ÷ 3,6 = ${num(v / 3.6)} m/s.`, res: {
          pede: `Quanto é ${v} km/h em metros por segundo.`,
          saber: '1 km = 1.000 m e 1 h = 3.600 s. Então 1 km/h = 1.000 m ÷ 3.600 s = 1/3,6 m/s. Regra: de km/h para m/s, **divida por 3,6**; de m/s para km/h, **multiplique por 3,6**.',
          passos: [
            ['Escolha a operação.', 'Vamos de km/h para m/s: divide por 3,6.', 'm/s é uma unidade "maior" que km/h (1 m/s = 3,6 km/h). Então o número em m/s tem que ficar menor. Por isso dividimos.'],
            ['Faça a conta.', `${v} ÷ 3,6 = **${num(v / 3.6)} m/s**.`]
          ],
          alts: { [`${num(v * 3.6)} m/s`]: 'Aqui multiplicou por 3,6. Isso é o caminho contrário (de m/s para km/h).', [`${num(v / 10)} m/s`]: 'Dividir por 10 não é a conversão certa; o fator é 3,6.', [`${num(v)} m/s`]: 'O número não muda? Muda sim: km/h e m/s são unidades diferentes.' },
          certa: `${v} ÷ 3,6 = ${num(v / 3.6)} m/s.`,
          resumo: 'km/h → m/s: ÷ 3,6. m/s → km/h: × 3,6. Valores bons de lembrar: 36 km/h = 10 m/s e 72 km/h = 20 m/s.'
        },
        hint: '1 km/h = 1.000 m ÷ 3.600 s.' };
    }
  },
  {
    subject: F, topic: ['Dinâmica', 'Leis de Newton'], level: 'medio', difficulty: 2, n: 60,
    make(r) {
      const m = r.pick([2, 4, 5, 8, 10, 20, 50, 100, 800, 1000]), a = r.pick([0.5, 1, 1.5, 2, 3, 4, 5]);
      const Fx = m * a;
      const o = opcoes(r, `${num(Fx)} N`, [`${num(m / a)} N`, `${num(m + a)} N`, `${num(Fx * 10)} N`, `${num(a / m, 2)} N`, `${num(Fx / 2)} N`]);
      return o && { ...o, statement: `Um corpo de massa ${num(m)} kg recebe uma força resultante que lhe dá aceleração de ${num(a)} m/s². Pela segunda lei de Newton, qual é a intensidade dessa força?`,
        explanation: `F = m · a = ${num(m)} × ${num(a)} = ${num(Fx)} N.`, res: {
          pede: 'A força resultante que produz essa aceleração.',
          saber: '**Segunda lei de Newton:** a força resultante é igual à massa vezes a aceleração, F = m · a. Com massa em kg e aceleração em m/s², a força sai em newtons (N).',
          passos: [
            ['Separe os dados.', `m = ${num(m)} kg; a = ${num(a)} m/s².`],
            ['Aplique F = m · a.', `F = ${num(m)} × ${num(a)} = **${num(Fx)} N**.`, 'Quanto mais massa, mais força é preciso para dar a mesma aceleração. Por isso a força é massa vezes aceleração.']
          ],
          alts: { [`${num(m / a)} N`]: 'Dividiu a massa pela aceleração. A fórmula é de multiplicação.', [`${num(m + a)} N`]: 'Somou massa e aceleração. A fórmula é F = m · a.', [`${num(Fx * 10)} N`]: 'Multiplicou por 10 a mais, como se fosse o peso (m · g).', [`${num(a / m, 2)} N`]: 'Dividiu a aceleração pela massa.' },
          certa: `F = ${num(m)} × ${num(a)} = ${num(Fx)} N.`,
          resumo: 'F = m · a. A unidade newton (N) é kg · m/s².'
        },
        hint: 'Segunda lei: força resultante = massa × aceleração.' };
    }
  },
  {
    subject: F, topic: ['Energia', 'Energia cinética e potencial'], level: 'enem', difficulty: 3, n: 60,
    make(r) {
      const m = r.pick([1, 2, 4, 5, 10, 50, 60, 70, 80]), tipo = r.pick(['cin', 'pot']);
      if (tipo === 'cin') {
        const v = r.pick([2, 4, 5, 6, 10, 20]); const E = m * v * v / 2;
        const o = opcoes(r, `${num(E)} J`, [`${num(m * v)} J`, `${num(m * v * v)} J`, `${num(m * v / 2)} J`, `${num(E * 2)} J`, `${num(E / 4)} J`]);
        return o && { ...o, statement: `Um corpo de ${m} kg se move a ${v} m/s. Qual é sua energia cinética?`,
          explanation: `Ec = m·v²/2 = ${m} × ${v}² ÷ 2 = ${num(E)} J.`, res: {
          pede: 'A energia cinética, que é a energia que o corpo tem por estar em movimento.',
          saber: '**Energia cinética:** Ec = m · v² ÷ 2. A velocidade entra **ao quadrado**: dobrar a velocidade multiplica a energia por 4.',
          passos: [
            ['Eleve a velocidade ao quadrado.', `${v}² = ${v * v}.`, `Ao quadrado é o número vezes ele mesmo: ${v} × ${v} = ${v * v}.`],
            ['Multiplique pela massa e divida por 2.', `${m} × ${v * v} ÷ 2 = **${num(E)} J**.`]
          ],
          alts: { [`${num(m * v)} J`]: 'Esqueceu de elevar a velocidade ao quadrado e de dividir por 2. (m · v é a quantidade de movimento.)', [`${num(m * v * v)} J`]: 'Faltou dividir por 2.', [`${num(m * v / 2)} J`]: 'A velocidade não foi elevada ao quadrado.', [`${num(E * 2)} J`]: 'O dobro do certo: faltou dividir por 2.', [`${num(E / 4)} J`]: 'Um quarto do certo: erro ao elevar a velocidade ao quadrado.' },
          certa: `Ec = ${m} × ${v}² ÷ 2 = ${num(E)} J.`,
          resumo: 'Ec = m·v²/2 (movimento). Ep = m·g·h (altura). A unidade de energia é o joule (J).'
        },
        hint: 'Ec = m · v² ÷ 2. Cuidado: a velocidade vai ao quadrado.' };
      }
      const h = r.pick([2, 3, 5, 10, 15, 20, 30]); const E = m * 10 * h;
      const o = opcoes(r, `${num(E)} J`, [`${num(m * h)} J`, `${num(E / 2)} J`, `${num(m * 10)} J`, `${num(E * 2)} J`, `${num(m * h * 100)} J`]);
      return o && { ...o, statement: `Um objeto de ${m} kg é levado a uma altura de ${h} m em relação ao solo. Considerando g = 10 m/s², qual é sua energia potencial gravitacional nessa posição?`,
        explanation: `Ep = m·g·h = ${m} × 10 × ${h} = ${num(E)} J.`, res: {
          pede: 'A energia potencial gravitacional, que é a energia guardada por o objeto estar no alto.',
          saber: '**Energia potencial gravitacional:** Ep = m · g · h (massa × gravidade × altura). Quanto mais alto e mais pesado, mais energia guardada.',
          passos: [
            ['Separe os dados.', `m = ${m} kg; g = 10 m/s²; h = ${h} m.`],
            ['Multiplique os três.', `${m} × 10 × ${h} = **${num(E)} J**.`, `Faça por partes: ${m} × 10 = ${m * 10} (esse é o peso, em newtons); depois ${m * 10} × ${h} = ${num(E)}.`]
          ],
          alts: { [`${num(m * h)} J`]: 'Esqueceu de multiplicar pela gravidade (g = 10).', [`${num(E / 2)} J`]: 'Dividiu por 2 como na energia cinética. A Ep não tem esse 1/2.', [`${num(m * 10)} J`]: 'Esse é o peso (m · g). Faltou multiplicar pela altura.', [`${num(E * 2)} J`]: 'O dobro do certo: erro na multiplicação.', [`${num(m * h * 100)} J`]: 'Usou g = 100. A gravidade é 10 m/s².' },
          certa: `Ep = ${m} × 10 × ${h} = ${num(E)} J.`,
          resumo: 'Ep = m·g·h. Não esqueça a gravidade (g = 10 m/s² na maioria das provas).'
        },
        hint: 'Ep = m · g · h.' };
    }
  },
  {
    subject: F, topic: ['Eletricidade', 'Consumo de energia elétrica'], level: 'enem', difficulty: 3, n: 80,
    make(r) {
      const [ap, P] = r.pick([['um chuveiro elétrico', 5500], ['um ferro de passar', 1000], ['um secador de cabelo', 2000], ['um micro-ondas', 1200], ['uma geladeira', 150], ['um computador', 300], ['um ar-condicionado', 1500], ['uma lâmpada de LED', 10]]);
      const h = r.pick([0.5, 1, 2, 3, 4, 5, 8]), dias = 30, tarifa = r.pick([0.6, 0.7, 0.8, 0.9, 1]);
      const kwh = round2(P / 1000 * h * dias), custo = round2(kwh * tarifa);
      const o = opcoes(r, brl(custo), [brl(round2(P * h * dias * tarifa)), brl(round2(kwh)), brl(round2(custo / dias)), brl(round2(custo * 2)), brl(round2(P / 1000 * h * tarifa))]);
      return o && { ...o,
        statement: `Em uma casa, ${ap} de ${num(P)} W fica ligado ${num(h)} h por dia, durante ${dias} dias. Se o kWh custa ${brl(tarifa)}, qual é o custo mensal desse aparelho?`,
        explanation: `Energia = P × t = ${num(P / 1000)} kW × ${num(h * dias)} h = ${num(kwh)} kWh. Custo = ${num(kwh)} × ${brl(tarifa)} = ${brl(custo)}.`,
        res: {
          pede: 'Quanto o aparelho custa na conta de luz em um mês.',
          saber: 'A conta de luz cobra a **energia** gasta, em kWh. Energia = potência (em kW) × tempo ligado (em horas). Depois, custo = energia × preço do kWh. Lembre: 1 kW = 1.000 W.',
          passos: [
            ['Passe a potência para kW.', `${num(P)} W ÷ 1.000 = ${num(P / 1000)} kW.`, 'O "k" de kW quer dizer mil. Então, para transformar W em kW, divida por 1.000.'],
            ['Calcule as horas do mês.', `${num(h)} h por dia × ${dias} dias = ${num(h * dias)} h.`],
            ['Calcule a energia.', `${num(P / 1000)} kW × ${num(h * dias)} h = ${num(kwh)} kWh.`],
            ['Multiplique pela tarifa.', `${num(kwh)} × ${brl(tarifa)} = **${brl(custo)}**.`]
          ],
          alts: { [brl(round2(P * h * dias * tarifa))]: 'A potência ficou em W, sem passar para kW. O resultado sai mil vezes maior.', [brl(round2(kwh))]: 'Esse número é a energia em kWh, e não o custo. Faltou multiplicar pela tarifa.', [brl(round2(custo / dias))]: 'Esse é o custo de **um dia**.', [brl(round2(custo * 2))]: 'O dobro do certo: erro em alguma multiplicação.', [brl(round2(P / 1000 * h * tarifa))]: 'Esse é o custo de um dia só. Faltou multiplicar pelos 30 dias.' },
          certa: `${num(kwh)} kWh × ${brl(tarifa)} = ${brl(custo)}.`,
          resumo: 'Custo = (potência em kW) × (horas) × (preço do kWh). Cuidado com W × kW e com dia × mês.'
        },
        hint: 'Passe a potência para kW e multiplique pelas horas do mês; depois pela tarifa.' };
    }
  },
  {
    subject: F, topic: ['Eletricidade', 'Lei de Ohm'], level: 'medio', difficulty: 2, n: 50,
    make(r) {
      const Rr = r.pick([2, 4, 5, 10, 11, 20, 22, 44, 55, 110]), U = r.pick([12, 110, 127, 220]);
      const I = round2(U / Rr);
      const o = opcoes(r, `${num(I)} A`, [`${num(U * Rr)} A`, `${num(round2(Rr / U))} A`, `${num(round2(I * 2))} A`, `${num(round2(I / 2))} A`, `${num(U + Rr)} A`]);
      return o && { ...o, statement: `Um resistor de ${Rr} Ω é ligado a uma tensão de ${U} V. Qual é a intensidade da corrente elétrica que o atravessa?`,
        explanation: `Lei de Ohm: U = R · i ⇒ i = U ÷ R = ${U} ÷ ${Rr} = ${num(I)} A.`, res: {
          pede: 'A corrente elétrica que passa pelo resistor.',
          saber: '**Lei de Ohm:** U = R · i. A tensão (U, em volts) "empurra" a corrente (i, em ampères), e a resistência (R, em ohms) "dificulta" a passagem. Para achar a corrente: i = U ÷ R.',
          passos: [
            ['Isole a corrente.', 'De U = R · i, temos i = U ÷ R.', 'Se U é R vezes i, então i é U dividido por R. Mais tensão, mais corrente; mais resistência, menos corrente.'],
            ['Substitua.', `i = ${U} ÷ ${Rr} = **${num(I)} A**.`]
          ],
          alts: { [`${num(U * Rr)} A`]: 'Multiplicou tensão e resistência. A corrente é a divisão U ÷ R.', [`${num(round2(Rr / U))} A`]: 'Dividiu ao contrário (R ÷ U).', [`${num(U + Rr)} A`]: 'Somou tensão e resistência, o que não tem sentido físico.' },
          certa: `i = ${U} ÷ ${Rr} = ${num(I)} A.`,
          resumo: 'U = R · i. Para lembrar, pense no triângulo com U em cima e R e i embaixo: tape a que você quer achar.'
        },
        hint: 'i = U ÷ R.' };
    }
  },
  {
    subject: F, topic: ['Termologia', 'Calorimetria'], level: 'enem', difficulty: 3, n: 50,
    make(r) {
      const m = r.pick([100, 200, 250, 500, 1000, 2000]), dT = r.pick([10, 20, 30, 40, 50, 60, 80]);
      const Qc = m * 1 * dT;
      const o = opcoes(r, `${num(Qc)} cal`, [`${num(m + dT)} cal`, `${num(Qc / 10)} cal`, `${num(Qc * 4)} cal`, `${num(m * dT / 2)} cal`, `${num(Qc + m)} cal`]);
      return o && { ...o, statement: `Para preparar um chá, ${num(m)} g de água são aquecidos e sua temperatura sobe ${dT} °C. Sabendo que o calor específico da água é 1 cal/g·°C, quanto calor a água recebeu?`,
        explanation: `Q = m · c · ΔT = ${num(m)} × 1 × ${dT} = ${num(Qc)} cal.`, res: {
          pede: 'Quanto calor a água recebeu para esquentar.',
          saber: '**Calor sensível:** Q = m · c · ΔT. m é a massa, c é o calor específico (quanto calor 1 g precisa para subir 1 °C) e ΔT é quanto a temperatura subiu. Para a água, c = 1 cal/g·°C.',
          passos: [
            ['Separe os dados.', `m = ${num(m)} g; c = 1 cal/g·°C; ΔT = ${dT} °C.`, `"c = 1" quer dizer que cada grama de água precisa de 1 caloria para subir 1 °C.`],
            ['Multiplique.', `Q = ${num(m)} × 1 × ${dT} = **${num(Qc)} cal**.`, `Cada grama precisa de ${dT} cal para subir ${dT} °C. Com ${num(m)} gramas: ${num(m)} × ${dT}.`]
          ],
          alts: { [`${num(m + dT)} cal`]: 'Somou massa e variação de temperatura. A fórmula é de multiplicação.', [`${num(Qc / 10)} cal`]: 'Dez vezes menor que o certo.', [`${num(Qc * 4)} cal`]: 'Multiplicou por 4 (como se convertesse para joules). A pergunta pede em calorias.', [`${num(m * dT / 2)} cal`]: 'Dividiu por 2 sem motivo.', [`${num(Qc + m)} cal`]: 'Somou a massa ao resultado.' },
          certa: `Q = ${num(m)} × 1 × ${dT} = ${num(Qc)} cal.`,
          resumo: 'Q = m·c·ΔT ("que macete"). Para a água, c = 1 cal/g·°C.'
        },
        hint: 'Use Q = m · c · ΔT.' };
    }
  },
  {
    subject: F, topic: ['Ondulatória', 'Equação fundamental da onda'], level: 'medio', difficulty: 2, n: 40,
    make(r) {
      const lam = r.pick([0.5, 1, 2, 3, 4, 5]), f = r.pick([2, 5, 10, 20, 50, 100]);
      const v = lam * f;
      const o = opcoes(r, `${num(v)} m/s`, [`${num(round2(lam / f))} m/s`, `${num(round2(f / lam))} m/s`, `${num(lam + f)} m/s`, `${num(v * 2)} m/s`, `${num(v / 2)} m/s`]);
      return o && { ...o, statement: `Uma onda tem comprimento de ${num(lam)} m e frequência de ${f} Hz. Qual é a velocidade de propagação dessa onda?`,
        explanation: `v = λ · f = ${num(lam)} × ${f} = ${num(v)} m/s.`, res: {
          pede: 'A velocidade com que a onda se propaga.',
          saber: '**Equação fundamental da onda:** v = λ · f. λ (lambda) é o comprimento de onda (distância entre duas cristas) e f é a frequência (quantas ondas passam por segundo).',
          passos: [
            ['Entenda a fórmula.', `Por segundo passam ${f} ondas, e cada uma tem ${num(lam)} m.`, `Se a cada segundo passam ${f} ondas de ${num(lam)} m, a "fila" de ondas avança ${f} × ${num(lam)} metros por segundo.`],
            ['Multiplique.', `v = ${num(lam)} × ${f} = **${num(v)} m/s**.`]
          ],
          alts: { [`${num(round2(lam / f))} m/s`]: 'Dividiu λ por f. A fórmula é de multiplicação.', [`${num(round2(f / lam))} m/s`]: 'Dividiu f por λ. A fórmula é v = λ · f.', [`${num(lam + f)} m/s`]: 'Somou as grandezas.' },
          certa: `v = ${num(lam)} × ${f} = ${num(v)} m/s.`,
          resumo: 'v = λ · f, para qualquer onda (som, luz, ondas no mar).'
        },
        hint: 'v = λ · f.' };
    }
  },
  {
    subject: F, topic: ['Hidrostática', 'Densidade e pressão'], level: 'medio', difficulty: 2, n: 40,
    make(r) {
      const m = r.pick([200, 300, 500, 800, 1000, 1500, 2700]), V = r.pick([100, 200, 250, 500, 1000]);
      const d = round2(m / V);
      const o = opcoes(r, `${num(d)} g/cm³`, [`${num(round2(V / m))} g/cm³`, `${num(m * V)} g/cm³`, `${num(round2(d * 10))} g/cm³`, `${num(round2(d / 2))} g/cm³`, `${num(round2(d + 1))} g/cm³`]);
      return o && { ...o, statement: `Um bloco maciço tem massa de ${num(m)} g e volume de ${num(V)} cm³. Qual é a densidade do material?`,
        explanation: `d = m ÷ V = ${num(m)} ÷ ${num(V)} = ${num(d)} g/cm³. ${d < 1 ? 'Como é menor que 1 g/cm³, ele flutua na água.' : d > 1 ? 'Como é maior que 1 g/cm³, ele afunda na água.' : 'Igual à da água.'}`,
        res: {
          pede: 'A densidade do material do bloco.',
          saber: '**Densidade** diz quanta massa cabe em cada unidade de volume: d = m ÷ V. A água tem densidade 1 g/cm³: o que tem densidade menor flutua nela, e o que tem maior afunda.',
          passos: [
            ['Divida a massa pelo volume.', `${num(m)} g ÷ ${num(V)} cm³ = **${num(d)} g/cm³**.`, `Quer dizer que cada cubinho de 1 cm³ desse material tem ${num(d)} g.`],
            ['Interprete.', d < 1 ? 'É menor que 1 g/cm³: o bloco flutuaria na água.' : d > 1 ? 'É maior que 1 g/cm³: o bloco afundaria na água.' : 'É igual à da água.']
          ],
          alts: { [`${num(round2(V / m))} g/cm³`]: 'Dividiu o volume pela massa (ao contrário).', [`${num(m * V)} g/cm³`]: 'Multiplicou massa e volume.', [`${num(round2(d * 10))} g/cm³`]: 'Dez vezes maior que o certo.' },
          certa: `d = ${num(m)} ÷ ${num(V)} = ${num(d)} g/cm³.`,
          resumo: 'd = m ÷ V. Comparar com 1 g/cm³ (água) diz se flutua ou afunda.'
        },
        hint: 'Densidade = massa ÷ volume.' };
    }
  },

  // ---------------- QUÍMICA ----------------
  {
    subject: Q, topic: ['Química geral', 'Massa molar'], level: 'medio', difficulty: 2, n: 50,
    make(r) {
      const [nome, f, mm] = r.pick([['água', 'H₂O', 18], ['gás carbônico', 'CO₂', 44], ['metano', 'CH₄', 16], ['amônia', 'NH₃', 17], ['glicose', 'C₆H₁₂O₆', 180], ['cloreto de sódio', 'NaCl', 58.5], ['ácido sulfúrico', 'H₂SO₄', 98], ['etanol', 'C₂H₆O', 46], ['carbonato de cálcio', 'CaCO₃', 100], ['gás oxigênio', 'O₂', 32]]);
      const mols = r.pick([0.5, 1, 2, 3, 4, 5, 10]);
      const massa = round2(mm * mols);
      const o = opcoes(r, `${num(massa)} g`, [`${num(mm)} g`, `${num(round2(mm / mols))} g`, `${num(round2(massa * 2))} g`, `${num(round2(massa + mm))} g`, `${num(round2(mols * 6))} g`]);
      return o && { ...o, statement: `Quantos gramas correspondem a ${num(mols)} mol de ${nome} (${f})? Dados: H = 1, C = 12, N = 14, O = 16, Na = 23, S = 32, Cl = 35,5, Ca = 40.`,
        explanation: `Massa molar do ${f} = ${num(mm)} g/mol. Massa = n × M = ${num(mols)} × ${num(mm)} = ${num(massa)} g.`, res: {
          pede: `A massa, em gramas, de ${num(mols)} mol de ${nome}.`,
          saber: '**Mol** é uma "quantidade padrão" de partículas. A **massa molar** (g/mol) é a massa de 1 mol, e se calcula somando as massas dos átomos da fórmula. Massa = número de mols × massa molar.',
          passos: [
            ['Calcule a massa molar.', `${f}: ${num(mm)} g/mol.`, `Some a massa de cada átomo, contando quantas vezes ele aparece (o número pequeno embaixo). Por exemplo, H₂O = 2 × 1 + 16 = 18.`],
            ['Multiplique pelo número de mols.', `${num(mols)} × ${num(mm)} = **${num(massa)} g**.`]
          ],
          alts: { [`${num(mm)} g`]: 'Essa é a massa de **1 mol**. A questão pede outra quantidade de mols.', [`${num(round2(mm / mols))} g`]: 'Dividiu pela quantidade de mols em vez de multiplicar.', [`${num(round2(massa + mm))} g`]: 'Somou 1 mol a mais.' },
          certa: `${num(mols)} × ${num(mm)} = ${num(massa)} g.`,
          resumo: 'm = n × M. Primeiro a massa molar (soma dos átomos), depois multiplique pelos mols.'
        },
        hint: 'Some as massas dos átomos da fórmula e multiplique pelo número de mols.' };
    }
  },
  {
    subject: Q, topic: ['Soluções', 'Concentração comum'], level: 'enem', difficulty: 2, n: 60,
    make(r) {
      const m = r.pick([2, 5, 10, 20, 30, 40, 50, 60]), V = r.pick([0.25, 0.5, 1, 2, 4, 5]);
      const C = round2(m / V);
      const sol = r.pick(['soro caseiro', 'uma solução de açúcar', 'uma salmoura', 'um suco concentrado', 'uma solução de limpeza']);
      const o = opcoes(r, `${num(C)} g/L`, [`${num(round2(m * V))} g/L`, `${num(round2(V / m))} g/L`, `${num(round2(C / 1000))} g/L`, `${num(round2(C * 2))} g/L`, `${num(m)} g/L`]);
      return o && { ...o, statement: `Para preparar ${sol}, dissolvem-se ${m} g de soluto em água até completar ${num(V)} L de solução. Qual a concentração comum obtida?`,
        explanation: `C = m ÷ V = ${m} g ÷ ${num(V)} L = ${num(C)} g/L.`, res: {
          pede: 'A concentração da solução, em gramas por litro.',
          saber: '**Concentração comum** diz quantos gramas de soluto há em cada litro de solução: C = massa do soluto (g) ÷ volume da solução (L).',
          passos: [
            ['Separe os dados.', `Soluto: ${m} g. Solução: ${num(V)} L.`],
            ['Divida.', `${m} ÷ ${num(V)} = **${num(C)} g/L**.`, `Se ${m} g estão espalhados em ${num(V)} L, cada litro fica com ${m} ÷ ${num(V)} gramas.`]
          ],
          alts: { [`${num(round2(m * V))} g/L`]: 'Multiplicou massa e volume. Concentração é divisão.', [`${num(round2(V / m))} g/L`]: 'Dividiu ao contrário (volume ÷ massa).', [`${num(m)} g/L`]: `Isso só valeria se o volume fosse 1 L. Aqui são ${num(V)} L.` },
          certa: `C = ${m} ÷ ${num(V)} = ${num(C)} g/L.`,
          resumo: 'C = m ÷ V (g/L). Volume sempre em litros: 500 mL = 0,5 L.'
        },
        hint: 'Concentração comum = massa do soluto ÷ volume da solução em litros.' };
    }
  },
  {
    subject: Q, topic: ['Soluções', 'Diluição'], level: 'enem', difficulty: 3, n: 50,
    make(r) {
      const C1 = r.pick([20, 40, 50, 60, 80, 100, 120]), V1 = r.pick([100, 200, 250, 500]), k = r.pick([2, 4, 5, 10]);
      const V2 = V1 * k, C2 = round2(C1 / k);
      const o = opcoes(r, `${num(C2)} g/L`, [`${num(C1 * k)} g/L`, `${num(C1)} g/L`, `${num(round2(C1 / k / 2))} g/L`, `${num(round2(C2 + 5))} g/L`, `${num(round2(C1 - k))} g/L`]);
      return o && { ...o, statement: `${V1} mL de uma solução de concentração ${C1} g/L são diluídos com água até ${num(V2)} mL. Qual a nova concentração?`,
        explanation: `Na diluição a massa de soluto não muda: C₁·V₁ = C₂·V₂ ⇒ ${C1} × ${V1} = C₂ × ${num(V2)} ⇒ C₂ = ${num(C2)} g/L.`, res: {
          pede: 'A concentração depois de acrescentar água.',
          saber: 'Na **diluição** só se acrescenta água: a quantidade de soluto **não muda**, mas fica espalhada num volume maior. Por isso C₁ · V₁ = C₂ · V₂.',
          passos: [
            ['Veja quantas vezes o volume aumentou.', `De ${V1} mL para ${num(V2)} mL: ${k} vezes maior.`, 'Como o soluto é o mesmo, se o volume fica k vezes maior, a concentração fica k vezes menor.'],
            ['Divida a concentração.', `${C1} ÷ ${k} = **${num(C2)} g/L**.`],
            ['Confira com a fórmula.', `${C1} × ${V1} = ${num(C2)} × ${num(V2)} = ${C1 * V1}.`]
          ],
          alts: { [`${num(C1 * k)} g/L`]: 'A concentração **aumentou**? Acrescentar água sempre deixa a solução mais fraca.', [`${num(C1)} g/L`]: 'Essa é a concentração antes da diluição.' },
          certa: `C₂ = ${C1} × ${V1} ÷ ${num(V2)} = ${num(C2)} g/L.`,
          resumo: 'Diluir: C₁·V₁ = C₂·V₂. Mais água, menor concentração na mesma proporção.'
        },
        hint: 'Use C₁ · V₁ = C₂ · V₂.' };
    }
  },
  {
    subject: Q, topic: ['Físico-química', 'pH e acidez'], level: 'enem', difficulty: 3, n: 40,
    make(r) {
      const p = r.int(1, 13), prod = p < 7 ? 'ácida' : p > 7 ? 'básica' : 'neutra';
      const o = opcoes(r, `pH = ${p}, solução ${prod}`, [`pH = ${14 - p || 7}, solução ${14 - p < 7 ? 'ácida' : 14 - p > 7 ? 'básica' : 'neutra'}`, `pH = ${p}, solução ${prod === 'ácida' ? 'básica' : 'ácida'}`, `pH = −${p}, solução ${prod}`, `pH = ${p + 1}, solução ${prod}`, `pH = 10${p}, solução neutra`]);
      return o && { ...o, statement: `A 25 °C, uma solução aquosa tem concentração de íons H⁺ igual a 10⁻${p} mol/L. Qual é o pH e o caráter dessa solução?`,
        explanation: `pH = −log[H⁺] = −log(10⁻${p}) = ${p}. A 25 °C, pH menor que 7 é ácido, igual a 7 é neutro e maior que 7 é básico: a solução é ${prod}.`,
        res: {
          pede: 'O pH da solução e se ela é ácida, neutra ou básica.',
          saber: 'O **pH** mede a acidez. Quando [H⁺] = 10⁻ˣ mol/L, o pH é **x**. A 25 °C: pH < 7 é ácido, pH = 7 é neutro e pH > 7 é básico.',
          passos: [
            ['Leia o expoente.', `[H⁺] = 10⁻${p}: o pH é **${p}**.`, 'pH = −log[H⁺]. O log de 10 elevado a um número é o próprio número; o sinal de menos tira o negativo do expoente.'],
            ['Compare com 7.', `${p} ${p < 7 ? '< 7: ácida' : p > 7 ? '> 7: básica' : '= 7: neutra'}.`]
          ],
          alts: { [`pH = ${p}, solução ${prod === 'ácida' ? 'básica' : 'ácida'}`]: 'O pH está certo, mas a classificação está trocada. Abaixo de 7 é ácido; acima, básico.', [`pH = −${p}, solução ${prod}`]: 'O pH não fica negativo aqui: o sinal de menos da fórmula cancela o do expoente.', [`pH = 10${p}, solução neutra`]: 'Confundiu a concentração com o pH.' },
          certa: `pH = ${p}: solução ${prod}.`,
          resumo: '[H⁺] = 10⁻ˣ ⇒ pH = x. Menor que 7, ácido; 7, neutro; maior que 7, básico (a 25 °C).'
        },
        hint: 'O pH é o expoente da concentração de H⁺ com o sinal trocado.' };
    }
  },
  {
    subject: Q, topic: ['Radioatividade', 'Meia-vida'], level: 'enem', difficulty: 3, n: 40,
    make(r) {
      const m0 = r.pick([80, 100, 160, 200, 320, 400, 640]), T = r.pick([5, 8, 10, 20, 30]), n = r.int(1, 4);
      const mf = m0 / 2 ** n;
      const o = opcoes(r, `${num(mf)} g`, [`${num(m0 - n * m0 / 4)} g`, `${num(m0 / (2 * n))} g`, `${num(mf * 2)} g`, `${num(mf / 2)} g`, `${num(m0 / n)} g`]);
      return o && { ...o, statement: `Um isótopo radioativo usado em medicina tem meia-vida de ${T} dias. Partindo de ${m0} g, qual massa ainda restará após ${n * T} dias?`,
        explanation: `${n * T} dias = ${n} meias-vidas. A cada meia-vida a massa cai pela metade: ${m0} ÷ 2^${n} = ${num(mf)} g.`, res: {
          pede: `Quanto do isótopo sobra depois de ${n * T} dias.`,
          saber: '**Meia-vida** é o tempo para metade da amostra radioativa se desintegrar. A cada meia-vida, a massa que sobra **cai pela metade**.',
          passos: [
            ['Conte as meias-vidas.', `${n * T} ÷ ${T} = ${n} meia${n > 1 ? 's' : ''}-vida${n > 1 ? 's' : ''}.`],
            ['Divida por 2 a cada meia-vida.', Array.from({ length: n }, (_, k) => `${num(m0 / 2 ** k)} → ${num(m0 / 2 ** (k + 1))}`).join('; ') + ` g. Sobram **${num(mf)} g**.`, 'Não se tira a mesma quantidade a cada vez: tira-se a **metade do que sobrou**. Por isso as quedas vão ficando menores.']
          ],
          alts: { [`${num(m0 - n * m0 / 4)} g`]: 'Tirou sempre a mesma quantidade. Na meia-vida, tira-se metade do que restou.', [`${num(m0 / (2 * n))} g`]: `Dividiu por 2 × ${n}. O certo é dividir por 2 ${n} vezes (2^${n}).`, [`${num(mf * 2)} g`]: 'Contou uma meia-vida a menos.', [`${num(mf / 2)} g`]: 'Contou uma meia-vida a mais.', [`${num(m0 / n)} g`]: 'Dividiu pelo número de meias-vidas, o que não é o processo certo.' },
          certa: `${m0} ÷ 2^${n} = ${num(mf)} g.`,
          resumo: 'Massa final = massa inicial ÷ 2ⁿ, em que n é o número de meias-vidas.'
        },
        hint: 'Conte quantas meias-vidas se passaram e divida por 2 essa quantidade de vezes.' };
    }
  },
  {
    subject: Q, topic: ['Estequiometria', 'Proporção em massa'], level: 'enem', difficulty: 4, n: 40,
    make(r) {
      const [reac, a, b, mA, mB] = r.pick([
        ['C + O₂ → CO₂ (carbono e gás carbônico)', 'carbono', 'gás carbônico', 12, 44],
        ['CH₄ + 2 O₂ → CO₂ + 2 H₂O (metano e gás carbônico)', 'metano', 'gás carbônico', 16, 44],
        ['2 H₂ + O₂ → 2 H₂O (hidrogênio e água)', 'hidrogênio', 'água', 4, 36],
        ['CaCO₃ → CaO + CO₂ (calcário e cal virgem)', 'calcário (CaCO₃)', 'cal virgem (CaO)', 100, 56]
      ]);
      const k = r.pick([2, 3, 5, 10, 0.5, 25]);
      const res = round2(mB * k);
      const o = opcoes(r, `${num(res)} g`, [`${num(round2(mA * k))} g`, `${num(round2(mA / mB * k))} g`, `${num(round2(res / 2))} g`, `${num(round2(res * 2))} g`, `${num(round2(mB + mA * k))} g`]);
      return o && { ...o, statement: `Na reação ${reac}, ${num(mA)} g de ${a} produzem ${num(mB)} g de ${b}. Quantos gramas de ${b} se formam a partir de ${num(round2(mA * k))} g de ${a}?`,
        explanation: `A proporção em massa é constante: ${num(mA)} g → ${num(mB)} g. Multiplicando por ${num(k)}: ${num(round2(mA * k))} g → ${num(res)} g.`, res: {
          pede: `Quanto de ${b} se forma com a nova quantidade de ${a}.`,
          saber: 'Numa reação química, as massas guardam sempre a **mesma proporção** (lei de Proust). Se a quantidade de reagente aumenta k vezes, a de produto também aumenta k vezes.',
          passos: [
            ['Ache quantas vezes o reagente aumentou.', `${num(round2(mA * k))} ÷ ${num(mA)} = ${num(k)}.`],
            ['Aplique a mesma proporção no produto.', `${num(mB)} × ${num(k)} = **${num(res)} g**.`, `Monte a regra de três: ${num(mA)} g de ${a} estão para ${num(mB)} g de ${b}, assim como ${num(round2(mA * k))} g estão para x. Multiplicando em cruz: x = ${num(round2(mA * k))} × ${num(mB)} ÷ ${num(mA)} = ${num(res)}.`]
          ],
          alts: { [`${num(round2(mA * k))} g`]: `Essa é a massa de ${a} (o reagente), e não de ${b}.`, [`${num(round2(mA / mB * k))} g`]: 'A proporção foi montada de cabeça para baixo.', [`${num(round2(mB + mA * k))} g`]: 'Somou as massas em vez de manter a proporção.' },
          certa: `${num(mB)} × ${num(k)} = ${num(res)} g.`,
          resumo: 'Estequiometria em massa: monte a regra de três com a proporção dada pela reação.'
        },
        hint: 'Monte uma regra de três com a proporção dada.' };
    }
  },

  // ---------------- RACIOCÍNIO LÓGICO ----------------
  {
    subject: R, topic: ['Sequências', 'Sequências numéricas'], level: 'concurso', difficulty: 2, n: 60,
    make(r) {
      const tipo = r.pick(['pa', 'pg', 'alt']);
      let seq, prox, regra;
      if (tipo === 'pa') { const a = r.int(1, 20), d = r.int(2, 11); seq = [0, 1, 2, 3, 4].map(i => a + i * d); prox = a + 5 * d; regra = `soma-se ${d} a cada termo`; }
      else if (tipo === 'pg') { const a = r.int(1, 5), q = r.pick([2, 3]); seq = [0, 1, 2, 3, 4].map(i => a * q ** i); prox = a * q ** 5; regra = `multiplica-se por ${q} a cada termo`; }
      else { const a = r.int(1, 10), x = r.int(2, 5), y = r.int(1, 4); seq = [a]; for (let i = 1; i < 5; i++) seq.push(i % 2 ? seq[i - 1] + x : seq[i - 1] - y); prox = seq[4] + x; regra = `alterna-se +${x} e −${y}`; }
      const o = opcoes(r, num(prox), vizinhos(r, prox, num, [prox + 1, prox - 2, seq[4] * 2]));
      return o && { ...o, statement: `Qual é o próximo termo da sequência ${seq.join(', ')}, …?`, explanation: `Na sequência, ${regra}. O próximo termo é ${num(prox)}.`, res: {
          pede: 'O número que vem depois na sequência.',
          saber: 'Para descobrir a regra de uma sequência, compare **termos vizinhos**: veja a diferença entre eles (soma ou subtração) ou a razão (multiplicação). Às vezes a regra alterna.',
          passos: [
            ['Compare vizinhos.', seq.slice(1).map((x, i) => `${seq[i]} → ${x}`).join('; ') + '.', 'Escreva embaixo de cada par quanto mudou: se as mudanças forem iguais, é soma; se cada termo for o anterior vezes um número, é multiplicação.'],
            ['Descubra a regra.', `Aqui, ${regra}.`],
            ['Aplique no último termo.', `Depois de ${seq[4]}, vem **${num(prox)}**.`]
          ],
          certa: `Seguindo a regra (${regra}), o próximo é ${num(prox)}.`,
          resumo: 'Sequências: olhe primeiro as diferenças; se não forem constantes, olhe as razões; se nada servir, procure um padrão que alterna.'
        },
        hint: 'Observe a diferença (ou a razão) entre termos vizinhos.' };
    }
  },
  {
    subject: R, topic: ['Lógica proposicional', 'Negação'], level: 'concurso', difficulty: 3, n: 50,
    make(r) {
      const p = r.pick(['João estuda', 'Maria vai à praia', 'o ônibus atrasou', 'choveu ontem', 'Pedro passou no ENEM', 'a loja abriu', 'Ana fez a redação']);
      const q = r.pick(['ele é aprovado', 'ela leva protetor solar', 'cheguei tarde', 'o jogo foi adiado', 'ele comemorou', 'houve fila', 'ela revisou o texto']);
      const neg = s => s.replace(/^(o |a )?/, m => m).replace(/(\w+)( |$)/, (w) => w) ;
      void neg;
      const tipo = r.pick(['se', 'e', 'ou']);
      const naoP = `não é verdade que ${p}`;
      let enun, certo, ds, exp;
      if (tipo === 'se') { enun = `Se ${p}, então ${q}`; certo = `${p[0].toUpperCase() + p.slice(1)} e não é verdade que ${q}.`; ds = [`Se ${q}, então ${p}.`, `Se não é verdade que ${p}, então não é verdade que ${q}.`, `Não é verdade que ${p} ou ${q}.`, `${naoP[0].toUpperCase() + naoP.slice(1)} e ${q}.`]; exp = 'A negação de "se p, então q" é "p e não q".'; }
      else if (tipo === 'e') { enun = `${p[0].toUpperCase() + p.slice(1)} e ${q}`; certo = `Não é verdade que ${p} ou não é verdade que ${q}.`; ds = [`Não é verdade que ${p} e não é verdade que ${q}.`, `Se ${p}, então ${q}.`, `${p[0].toUpperCase() + p.slice(1)} ou ${q}.`, `${naoP[0].toUpperCase() + naoP.slice(1)} e ${q}.`]; exp = 'Pela lei de De Morgan, ~(p ∧ q) ≡ ~p ∨ ~q.'; }
      else { enun = `${p[0].toUpperCase() + p.slice(1)} ou ${q}`; certo = `Não é verdade que ${p} e não é verdade que ${q}.`; ds = [`Não é verdade que ${p} ou não é verdade que ${q}.`, `${p[0].toUpperCase() + p.slice(1)} e ${q}.`, `Se ${p}, então não é verdade que ${q}.`, `${naoP[0].toUpperCase() + naoP.slice(1)} ou ${q}.`]; exp = 'Pela lei de De Morgan, ~(p ∨ q) ≡ ~p ∧ ~q.'; }
      const o = opcoes(r, certo, ds);
      return o && { ...o, statement: `Qual é a negação lógica da proposição: "${enun}"?`, explanation: exp, res: {
          pede: 'A frase que diz exatamente o contrário da original.',
          saber: 'Negações importantes: "p **e** q" vira "não p **ou** não q". "p **ou** q" vira "não p **e** não q" (leis de De Morgan). "**Se** p, **então** q" vira "p **e** não q".',
          passos: [
            ['Identifique o conectivo.', tipo === 'se' ? 'É um condicional: "se ..., então ...".' : tipo === 'e' ? 'É uma conjunção: "... e ...".' : 'É uma disjunção: "... ou ...".'],
            ['Aplique a regra de negação.', exp, tipo === 'se' ? 'Pense numa promessa: "se chover, levo guarda-chuva". Ela só é quebrada se chover **e** eu **não** levar o guarda-chuva.' : tipo === 'e' ? 'Para "p e q" ser falsa, basta que **uma** das partes falhe. Por isso a negação usa "ou".' : 'Para "p ou q" ser falsa, as **duas** partes precisam falhar. Por isso a negação usa "e".'],
            ['Escreva a negação.', `"${certo}"`]
          ],
          certa: exp,
          resumo: 'Negar "e" vira "ou"; negar "ou" vira "e" (trocando cada parte por sua negação). Negar "se p, então q" é "p e não q".'
        },
        hint: 'Lembre das leis de De Morgan e da negação do condicional.' };
    }
  }
];
