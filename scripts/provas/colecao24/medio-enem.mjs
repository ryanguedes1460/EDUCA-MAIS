// Ensino Médio e preparação para o ENEM/vestibulares: questões contextualizadas, no estilo das competências do ENEM.
// Todas AUTORAIS (não são questões oficiais).
import { bloco } from './base.mjs';

export default [
  // ---------------- Matemática ----------------
  bloco('Matemática', ['Matemática financeira', 'Juros compostos'], 'Matemática e suas Tecnologias', [
    ['EM', 2, 'Um capital de R$ 1.000,00 é aplicado a juros compostos de 10% ao mês. Qual será o montante após 2 meses?', ['R$ 1.210,00', 'R$ 1.200,00', 'R$ 1.100,00', 'R$ 1.020,00', 'R$ 1.331,00'], 'M = C(1 + i)ⁿ = 1.000 × 1,1² = 1.000 × 1,21 = R$ 1.210,00. Nos juros simples seriam R$ 1.200,00.'],
    ['ENEM', 3, 'Uma TV custa R$ 1.800,00 à vista ou 2 parcelas de R$ 1.000,00, a primeira no ato da compra e a segunda um mês depois. A taxa de juros mensal cobrada no parcelamento é:', ['25%', '11,1%', '10%', '20%', '12,5%'], 'Pagando R$ 1.000,00 na hora, o cliente fica devendo 1.800 − 1.000 = R$ 800,00. Um mês depois paga R$ 1.000,00: são R$ 200,00 de juros sobre R$ 800,00, ou seja, 200 ÷ 800 = 25% ao mês. Calcular 200 ÷ 1.800 (11,1%) é o erro comum: os juros incidem sobre o saldo devedor.'],
    ['ENEM', 3, 'Após um aumento de 25%, um produto passou a custar R$ 150,00. Qual era o preço antes do aumento?', ['R$ 120,00', 'R$ 112,50', 'R$ 125,00', 'R$ 187,50', 'R$ 130,00'], 'Preço antigo × 1,25 = 150 → preço antigo = 150 ÷ 1,25 = R$ 120,00. Tirar 25% de 150 (R$ 112,50) é um erro comum.']
  ]),
  bloco('Matemática', ['Funções', 'Função afim e quadrática'], 'Matemática e suas Tecnologias', [
    ['EM', 2, 'Um táxi cobra R$ 5,00 de bandeirada mais R$ 3,00 por quilômetro rodado. A expressão do preço P para x quilômetros e o valor de uma corrida de 12 km são:', ['P = 5 + 3x; R$ 41,00', 'P = 3 + 5x; R$ 63,00', 'P = 8x; R$ 96,00', 'P = 5x + 3x; R$ 96,00', 'P = 5 + 3x; R$ 36,00'], 'Parte fixa 5 e parte variável 3x: P(12) = 5 + 36 = R$ 41,00.'],
    ['EM', 3, 'Uma bola é lançada e sua altura, em metros, é h(t) = −5t² + 20t, com t em segundos. A altura máxima atingida é:', ['20 m', '10 m', '40 m', '15 m', '25 m'], 'O vértice ocorre em t = −b/(2a) = −20/(−10) = 2 s. h(2) = −20 + 40 = 20 m.'],
    ['ENEM', 3, 'O lucro mensal de uma pequena fábrica é L(x) = −x² + 40x − 300, em que x é o número de peças (em centenas). O lucro é máximo quando se produzem:', ['2.000 peças', '4.000 peças', '1.000 peças', '3.000 peças', '300 peças'], 'xᵥ = −b/(2a) = −40/(−2) = 20 centenas = 2.000 peças. O lucro máximo seria L(20) = −400 + 800 − 300 = 100.']
  ]),
  bloco('Matemática', ['Geometria espacial', 'Volumes'], 'Matemática e suas Tecnologias', [
    ['EM', 2, 'Um reservatório cilíndrico tem raio da base de 2 m e altura de 3 m. Usando π = 3, sua capacidade é:', ['36.000 litros', '12.000 litros', '18.000 litros', '36 litros', '72.000 litros'], 'V = π r² h = 3 × 4 × 3 = 36 m³. Como 1 m³ = 1.000 L, são 36.000 L.'],
    ['ENEM', 3, 'Se todas as arestas de um cubo forem dobradas, seu volume ficará multiplicado por:', ['8', '2', '4', '6', '16'], 'V = a³. Com aresta 2a: (2a)³ = 8a³. A área seria multiplicada por 4 (2²).']
  ]),
  bloco('Matemática', ['Estatística', 'Leitura de dados'], 'Matemática e suas Tecnologias', [
    ['ENEM', 3, 'Em uma empresa, 9 funcionários ganham R$ 2.000,00 e o dono ganha R$ 52.000,00. Para representar o salário "típico" dessa empresa, a medida mais adequada é:', ['a mediana (R$ 2.000,00), pois não é distorcida pelo valor extremo', 'a média (R$ 7.000,00), pois considera todos', 'a soma dos salários', 'o maior salário', 'a amplitude dos salários'], 'Média = (9 × 2.000 + 52.000)/10 = 70.000/10 = R$ 7.000,00, valor que ninguém da equipe recebe. A mediana (R$ 2.000,00) representa melhor o caso típico.'],
    ['ENEM', 3, 'Em uma turma de 40 alunos, 25 gostam de futebol, 18 gostam de vôlei e 8 gostam dos dois. Quantos alunos não gostam de nenhum dos dois esportes?', ['5', '13', '0', '3', '7'], 'Gostam de pelo menos um: 25 + 18 − 8 = 35. Não gostam de nenhum: 40 − 35 = 5.']
  ]),
  bloco('Matemática', ['Análise combinatória', 'Princípio fundamental da contagem'], 'Matemática e suas Tecnologias', [
    ['EM', 2, 'Uma lanchonete oferece 3 tipos de pão, 4 recheios e 2 molhos. Quantos sanduíches diferentes podem ser montados escolhendo um de cada?', ['24', '9', '12', '18', '48'], 'Princípio multiplicativo: 3 × 4 × 2 = 24.'],
    ['EM', 3, 'Quantos anagramas tem a palavra AMOR?', ['24', '16', '12', '4', '120'], 'Quatro letras distintas: 4! = 4 × 3 × 2 × 1 = 24.'],
    ['ENEM', 4, 'De um grupo de 6 pessoas, quantas comissões diferentes de 3 pessoas podem ser formadas?', ['20', '120', '18', '60', '216'], 'A ordem não importa: combinação C(6,3) = 6!/(3!·3!) = 20. Se a ordem importasse (cargos diferentes), seriam 6 × 5 × 4 = 120.']
  ]),

  // ---------------- Física ----------------
  bloco('Física', ['Cinemática', 'Velocidade média'], 'Ciências da Natureza e suas Tecnologias', [
    ['EM', 2, 'Um ônibus percorre 240 km em 3 horas. Sua velocidade média é:', ['80 km/h', '72 km/h', '60 km/h', '720 km/h', '120 km/h'], 'v = Δs/Δt = 240 km ÷ 3 h = 80 km/h.'],
    ['EM', 2, 'Uma velocidade de 72 km/h corresponde a:', ['20 m/s', '72 m/s', '7,2 m/s', '259,2 m/s', '2 m/s'], 'Para converter km/h em m/s, divide-se por 3,6: 72 ÷ 3,6 = 20 m/s.'],
    ['ENEM', 3, 'Um carro faz metade de um percurso de 120 km a 60 km/h e a outra metade a 120 km/h. A velocidade média no percurso todo é:', ['80 km/h', '90 km/h', '100 km/h', '60 km/h', '120 km/h'], 'Tempo 1: 60 km ÷ 60 km/h = 1 h. Tempo 2: 60 km ÷ 120 km/h = 0,5 h. vm = 120 km ÷ 1,5 h = 80 km/h. Não é a média simples das velocidades.']
  ]),
  bloco('Física', ['Dinâmica', 'Leis de Newton'], 'Ciências da Natureza e suas Tecnologias', [
    ['EM', 2, 'Um passageiro de ônibus é "jogado" para a frente quando o motorista freia bruscamente. Isso é explicado pela:', ['1ª Lei de Newton (inércia)', '2ª Lei de Newton (F = m·a)', '3ª Lei de Newton (ação e reação)', 'Lei da Gravitação Universal', 'Lei de Ohm'], 'Pela inércia, o corpo tende a continuar em movimento quando o ônibus desacelera. O cinto de segurança aplica a força que o freia.'],
    ['EM', 2, 'Uma força resultante de 30 N age sobre um corpo de 6 kg. A aceleração adquirida é:', ['5 m/s²', '180 m/s²', '0,2 m/s²', '36 m/s²', '24 m/s²'], 'F = m · a → a = 30 ÷ 6 = 5 m/s².'],
    ['ENEM', 3, 'Ao nadar, uma pessoa empurra a água para trás e é impulsionada para a frente. O princípio físico envolvido é:', ['ação e reação (3ª Lei de Newton)', 'inércia (1ª Lei de Newton)', 'empuxo (Princípio de Arquimedes)', 'conservação da carga elétrica', 'refração da luz'], 'A pessoa aplica força na água (ação) e a água aplica força igual e oposta na pessoa (reação).']
  ]),
  bloco('Física', ['Energia', 'Energia e trabalho'], 'Ciências da Natureza e suas Tecnologias', [
    ['EM', 2, 'Um corpo de 2 kg se move a 10 m/s. Sua energia cinética é:', ['100 J', '20 J', '200 J', '50 J', '10 J'], 'Ec = m·v²/2 = 2 × 100 / 2 = 100 J.'],
    ['ENEM', 3, 'Desprezando atritos, uma pedra solta do repouso a 5 m de altura chega ao solo com velocidade de (g = 10 m/s²):', ['10 m/s', '5 m/s', '50 m/s', '25 m/s', '100 m/s'], 'Conservação da energia: m·g·h = m·v²/2 → v² = 2gh = 100 → v = 10 m/s.'],
    ['ENEM', 3, 'Trocar lâmpadas incandescentes por lâmpadas de LED reduz o consumo de energia porque as de LED:', ['convertem uma fração maior da energia elétrica em luz, desperdiçando menos em calor', 'funcionam sem energia elétrica', 'produzem mais calor e menos luz', 'aumentam a tensão da rede', 'armazenam energia durante o dia'], 'Na incandescente, a maior parte da energia vira calor. O LED tem maior eficiência luminosa (mais lúmens por watt).']
  ]),
  bloco('Física', ['Eletricidade', 'Circuitos e consumo'], 'Ciências da Natureza e suas Tecnologias', [
    ['EM', 2, 'Um resistor de 10 Ω está ligado a uma tensão de 20 V. A corrente que passa por ele é:', ['2 A', '200 A', '0,5 A', '30 A', '10 A'], 'Lei de Ohm: U = R · i → i = 20 ÷ 10 = 2 A.'],
    ['ENEM', 3, 'Em uma casa, as tomadas são ligadas em paralelo. Uma vantagem dessa ligação é que:', ['cada aparelho recebe a mesma tensão e funciona de forma independente dos outros', 'se um aparelho queimar, todos os outros desligam', 'a corrente é a mesma em todos os aparelhos', 'a tensão se divide entre os aparelhos', 'não há consumo de energia'], 'Em paralelo, todos ficam submetidos à tensão da rede (127 V ou 220 V) e um aparelho desligado não interrompe os outros.']
  ]),
  bloco('Física', ['Ondulatória', 'Ondas e som'], 'Ciências da Natureza e suas Tecnologias', [
    ['EM', 2, 'Uma onda tem frequência de 5 Hz e comprimento de onda de 2 m. Sua velocidade é:', ['10 m/s', '2,5 m/s', '0,4 m/s', '7 m/s', '3 m/s'], 'v = λ · f = 2 × 5 = 10 m/s.'],
    ['ENEM', 3, 'O som não se propaga no vácuo porque:', ['é uma onda mecânica e precisa de um meio material', 'é uma onda eletromagnética muito lenta', 'é absorvido pela luz', 'só existe dentro do ouvido', 'tem frequência zero no espaço'], 'Ondas mecânicas (som) precisam de matéria para vibrar. A luz, onda eletromagnética, propaga-se no vácuo.']
  ]),

  // ---------------- Química ----------------
  bloco('Química', ['Química geral', 'Substâncias e reações'], 'Ciências da Natureza e suas Tecnologias', [
    ['EM', 2, 'Na equação balanceada 2 H₂ + O₂ → 2 H₂O, quantos mols de água se formam a partir de 4 mols de H₂ (com oxigênio suficiente)?', ['4 mols', '2 mols', '8 mols', '1 mol', '6 mols'], 'A proporção H₂ : H₂O é 2 : 2 = 1 : 1. Com 4 mols de H₂, formam-se 4 mols de água.'],
    ['EM', 2, 'Uma solução com pH = 3 é:', ['ácida', 'básica', 'neutra', 'alcalina forte', 'sem íons'], 'pH < 7 indica meio ácido; pH = 7, neutro (a 25 °C); pH > 7, básico.'],
    ['EM', 3, 'A massa molar da água (H₂O) é (dados: H = 1 g/mol; O = 16 g/mol):', ['18 g/mol', '17 g/mol', '33 g/mol', '16 g/mol', '20 g/mol'], 'M = 2 × 1 + 16 = 18 g/mol.'],
    ['ENEM', 3, 'Antiácidos à base de bicarbonato de sódio aliviam a azia porque:', ['reagem com o excesso de ácido do estômago, neutralizando-o', 'aumentam a produção de ácido clorídrico', 'são ácidos fortes', 'matam as bactérias do estômago', 'dissolvem os alimentos mais rápido'], 'O bicarbonato é uma substância de caráter básico: neutraliza parte do HCl estomacal, liberando CO₂ (daí o arroto).'],
    ['ENEM', 3, 'Guardar alimentos na geladeira faz com que eles demorem mais a estragar porque:', ['a temperatura menor reduz a velocidade das reações químicas e da ação dos microrganismos', 'o frio mata todas as bactérias', 'a geladeira retira o oxigênio dos alimentos', 'o frio aumenta a energia de ativação a zero', 'os alimentos deixam de ter água'], 'A velocidade das reações diminui com a temperatura (cinética química). O frio retarda, mas não elimina, os microrganismos.']
  ]),
  bloco('Química', ['Química orgânica', 'Funções orgânicas'], 'Ciências da Natureza e suas Tecnologias', [
    ['EM', 2, 'O etanol (álcool combustível), C₂H₅OH, pertence à função orgânica:', ['álcool', 'ácido carboxílico', 'cetona', 'éter', 'aldeído'], 'O grupo hidroxila (−OH) ligado a carbono saturado caracteriza a função álcool.'],
    ['ENEM', 3, 'O etanol de cana-de-açúcar é considerado um combustível renovável porque:', ['vem de biomassa que pode ser replantada, e o CO₂ emitido é em parte reabsorvido pela fotossíntese das novas plantações', 'não libera nenhum gás ao ser queimado', 'é extraído de poços de petróleo', 'é produzido a partir do carvão mineral', 'sua queima produz apenas água'], 'A cana absorve CO₂ ao crescer. A queima do etanol libera CO₂, mas o ciclo se renova a cada safra, diferente dos combustíveis fósseis.']
  ]),

  // ---------------- Biologia ----------------
  bloco('Biologia', ['Genética', 'Primeira lei de Mendel'], 'Ciências da Natureza e suas Tecnologias', [
    ['EM', 2, 'Do cruzamento entre dois indivíduos heterozigotos (Aa × Aa), a proporção esperada de descendentes com fenótipo recessivo é:', ['1/4', '1/2', '3/4', '0', '1'], 'Aa × Aa → AA, Aa, Aa, aa. Só aa (1 em 4) mostra o fenótipo recessivo.'],
    ['ENEM', 3, 'Um casal com tipos sanguíneos A (heterozigoto) e B (heterozigoto) pode ter filhos com quais tipos sanguíneos?', ['A, B, AB e O', 'apenas A e B', 'apenas AB', 'apenas O', 'apenas A, B e AB'], 'Iᴬi × Iᴮi → IᴬIᴮ (AB), Iᴬi (A), Iᴮi (B) e ii (O). Os quatro tipos são possíveis, cada um com 1/4.']
  ]),
  bloco('Biologia', ['Ecologia', 'Relações e ciclos'], 'Ciências da Natureza e suas Tecnologias', [
    ['EM', 2, 'Os líquens são uma associação entre fungos e algas em que os dois se beneficiam e dependem um do outro. Essa relação é o:', ['mutualismo', 'parasitismo', 'predatismo', 'comensalismo', 'competição'], 'Mutualismo: benefício para os dois e associação obrigatória. A alga faz fotossíntese; o fungo dá proteção e umidade.'],
    ['ENEM', 3, 'Em lagos que recebem esgoto sem tratamento, ocorre a eutrofização, que leva à morte de peixes porque:', ['o excesso de nutrientes faz algas proliferarem; ao morrerem, sua decomposição por bactérias consome o oxigênio da água', 'o esgoto aumenta a quantidade de oxigênio dissolvido', 'os peixes passam a comer as algas e se intoxicam', 'a água fica mais fria e os peixes congelam', 'o esgoto reduz a quantidade de nutrientes'], 'Nitrogênio e fósforo do esgoto → explosão de algas → morte das algas → decomposição aeróbica intensa → falta de O₂ → morte de peixes.'],
    ['ENEM', 3, 'Bactérias fixadoras de nitrogênio (como as do gênero Rhizobium), que vivem em nódulos das raízes de leguminosas (como o feijão e a soja), são importantes porque:', ['fixam o nitrogênio do ar, transformando-o em compostos que a planta aproveita', 'produzem oxigênio pela fotossíntese', 'decompõem as raízes das plantas', 'causam doenças nas plantações', 'retiram o fósforo do solo'], 'A fixação biológica de nitrogênio reduz a necessidade de adubos nitrogenados, prática usada na agricultura brasileira.']
  ]),
  bloco('Biologia', ['Saúde', 'Doenças e prevenção'], 'Ciências da Natureza e suas Tecnologias', [
    ['EM', 2, 'Dengue, zika e chikungunya são transmitidas no Brasil principalmente pelo:', ['mosquito Aedes aegypti', 'barbeiro', 'caramujo', 'rato', 'mosquito-prego (Anopheles)'], 'O Aedes aegypti se reproduz em água parada. Eliminar criadouros é a principal forma de prevenção. O Anopheles transmite a malária e o barbeiro, a doença de Chagas.'],
    ['ENEM', 3, 'Antibióticos não devem ser usados para tratar gripe porque:', ['a gripe é causada por vírus, e antibióticos agem contra bactérias', 'a gripe é causada por fungos', 'antibióticos são vacinas', 'antibióticos fortalecem os vírus imediatamente', 'a gripe não tem causa conhecida'], 'Antibióticos não têm efeito sobre vírus. O uso indevido ainda favorece a seleção de bactérias resistentes.']
  ]),

  // ---------------- Humanas e Linguagens (médio/ENEM) ----------------
  bloco('Filosofia', ['Filosofia antiga', 'Sócrates, Platão e Aristóteles'], 'Ciências Humanas e suas Tecnologias', [
    ['EM', 2, 'A frase "Só sei que nada sei" é associada a Sócrates e expressa:', ['o reconhecimento da própria ignorância como ponto de partida para buscar o conhecimento', 'a ideia de que é impossível aprender', 'a defesa de que os sofistas sabiam tudo', 'o desprezo pela filosofia', 'a crença de que a verdade está nos sentidos'], 'Para Sócrates, admitir que não se sabe é o começo da investigação filosófica, feita pelo diálogo (maiêutica).'],
    ['EM', 3, 'No "Mito da Caverna", Platão compara os prisioneiros que só veem sombras às pessoas que:', ['confundem as aparências do mundo sensível com a verdade', 'conhecem plenamente o mundo das ideias', 'vivem em cavernas de verdade', 'são filósofos que já alcançaram a sabedoria', 'rejeitam a política'], 'Sair da caverna representa a passagem do senso comum (opinião, doxa) ao conhecimento verdadeiro (episteme), pela razão.'],
    ['ENEM', 3, 'Para Aristóteles, a felicidade (eudaimonia) é alcançada:', ['pela prática das virtudes, buscando o justo meio entre excessos', 'pelo acúmulo ilimitado de riquezas', 'pela fuga completa da vida em sociedade', 'apenas pela sorte', 'pelo prazer imediato a qualquer custo'], 'A virtude é o meio-termo: a coragem fica entre a covardia (falta) e a temeridade (excesso).']
  ]),
  bloco('Sociologia', ['Sociologia clássica', 'Durkheim, Weber e Marx'], 'Ciências Humanas e suas Tecnologias', [
    ['EM', 2, 'Para Émile Durkheim, os fatos sociais são:', ['maneiras de agir, pensar e sentir exteriores ao indivíduo e que exercem coerção sobre ele', 'ações individuais sem relação com a sociedade', 'apenas fenômenos econômicos', 'sentimentos íntimos que não podem ser estudados', 'leis da natureza física'], 'Os fatos sociais são gerais, exteriores e coercitivos, como as leis, a língua e os costumes.'],
    ['EM', 3, 'Para Karl Marx, a mais-valia corresponde:', ['ao valor produzido pelo trabalhador que excede o que ele recebe como salário e é apropriado pelo capitalista', 'ao imposto pago ao Estado', 'ao lucro do trabalhador autônomo', 'à poupança do operário', 'ao aumento do salário mínimo'], 'A mais-valia é a base da exploração do trabalho no capitalismo, segundo Marx.'],
    ['ENEM', 3, 'Para Max Weber, a burocracia moderna se caracteriza por:', ['regras impessoais, hierarquia e funções definidas por competência técnica', 'decisões tomadas por laços familiares e afetivos', 'ausência de normas escritas', 'governo baseado em tradições religiosas', 'liderança carismática sem regras'], 'É o tipo de dominação racional-legal, típica do Estado e das grandes empresas modernas.']
  ]),
  bloco('Literatura', ['Escolas literárias', 'Literatura brasileira'], 'Linguagens, Códigos e suas Tecnologias', [
    ['EM', 2, 'A Semana de Arte Moderna de 1922, em São Paulo, é o marco inicial do:', ['Modernismo brasileiro', 'Romantismo', 'Barroco', 'Arcadismo', 'Parnasianismo'], 'Artistas como Mário de Andrade, Oswald de Andrade e Anita Malfatti propuseram renovar a arte com liberdade formal e valorização da cultura brasileira.'],
    ['EM', 3, '"Dom Casmurro", de Machado de Assis, é narrado por Bentinho. Uma característica marcante da obra é:', ['a narração em 1ª pessoa, parcial, que deixa em dúvida se Capitu traiu ou não', 'a descrição idealizada do indígena como herói nacional', 'o uso de versos rimados e métricos', 'a defesa do sentimentalismo romântico sem ironia', 'a narrativa em 3ª pessoa totalmente neutra'], 'Obra do Realismo, o romance é contado por um narrador ciumento e pouco confiável; a dúvida sobre Capitu nunca se resolve.'],
    ['EM', 2, '"Vidas Secas", de Graciliano Ramos, retrata:', ['a vida de uma família de retirantes no sertão nordestino, marcada pela seca e pela exclusão social', 'a alta sociedade carioca do século XIX', 'a colonização portuguesa no século XVI', 'a vida em uma metrópole industrial europeia', 'a corte de Dom Pedro II'], 'Romance da geração de 1930 (regionalismo), apresenta Fabiano, sinhá Vitória, os meninos e a cachorra Baleia.'],
    ['ENEM', 3, 'O Romantismo indianista, em obras como "Iracema" e "O Guarani", de José de Alencar, buscava:', ['construir uma identidade nacional idealizando o indígena como herói', 'denunciar a violência contra os povos indígenas de forma realista', 'imitar fielmente a poesia árabe', 'defender a volta do Brasil a Portugal', 'retratar o operário industrial urbano'], 'Após a independência, o indígena foi idealizado como símbolo de nobreza e de origem da nação.']
  ]),
  bloco('Geografia', ['Geopolítica e globalização', 'Questões ambientais e energia'], 'Ciências Humanas e suas Tecnologias', [
    ['ENEM', 3, 'A matriz elétrica brasileira é considerada relativamente "limpa" em comparação com a média mundial porque:', ['a maior parte da eletricidade vem de fontes renováveis, sobretudo hidrelétricas, além de eólica e solar em expansão', 'o Brasil gera quase toda sua eletricidade com carvão mineral', 'o país não consome eletricidade', 'toda a energia vem de usinas nucleares', 'o petróleo não emite gases'], 'Hidrelétricas respondem pela maior parte da geração, e as fontes eólica e solar cresceram muito na última década.'],
    ['ENEM', 3, 'O desmatamento da Amazônia pode afetar as chuvas no Centro-Sul do Brasil porque:', ['a floresta lança umidade na atmosfera pela evapotranspiração, que é levada por correntes de ar ("rios voadores")', 'as árvores impedem a chegada do vento frio do Sul', 'a floresta produz toda a água dos oceanos', 'o desmatamento aumenta a evaporação do Atlântico', 'a Amazônia não tem relação com o clima de outras regiões'], 'A umidade amazônica é transportada para o Centro-Oeste, Sudeste e Sul. Menos floresta significa menos vapor e risco de menos chuva.']
  ]),
  bloco('História', ['História do Brasil', 'Cidadania e direitos'], 'Ciências Humanas e suas Tecnologias', [
    ['ENEM', 3, 'No Brasil, o voto feminino foi conquistado em 1932. Esse fato se relaciona:', ['às lutas de movimentos sufragistas pela ampliação da cidadania política das mulheres', 'à Proclamação da República em 1889', 'à Lei Áurea', 'ao fim da ditadura militar', 'à Independência de 1822'], 'O Código Eleitoral de 1932, no governo Vargas, garantiu o voto feminino, resultado da mobilização de mulheres como Bertha Lutz.'],
    ['ENEM', 4, 'A Lei de Terras de 1850 determinou que as terras públicas só poderiam ser obtidas por compra. Uma consequência dessa lei foi:', ['dificultar o acesso à terra para ex-escravizados, imigrantes pobres e camponeses, favorecendo a concentração fundiária', 'distribuir terras gratuitamente para todos os brasileiros', 'acabar com os latifúndios', 'garantir a reforma agrária no Império', 'proibir o trabalho livre no campo'], 'Aprovada no mesmo ano do fim do tráfico negreiro, a lei manteve a terra nas mãos de quem tinha dinheiro, o que ajuda a explicar a concentração fundiária no Brasil.']
  ])
];
