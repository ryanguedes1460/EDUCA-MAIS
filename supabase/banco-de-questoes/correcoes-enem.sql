-- Educa Mais · enunciados do ENEM completados pelo caderno oficial do INEP (gerado por scripts/aplicar-correcoes-enem.mjs)
-- Cole no Supabase > SQL Editor e clique em Run. Pode rodar de novo sem problema.
begin;
update public.questions set statement = 'Uma fábrica produz barras de chocolates no formato de paralelepípedos e de cubos, com o mesmo volume. As arestas da barra de chocolate no formato de paralelepípedo medem 3 cm de largura, 18 cm de comprimento e 4 cm de espessura.

Analisando as características das figuras geométricas descritas, a medida das arestas dos chocolates que têm o formato de cubo é igual a', updated_at = now() where code = 'ENEM-2010-139';
update public.question_options set is_correct = (position = 1) where question_id = (select id from public.questions where code = 'ENEM-2010-139');
update public.questions set statement = 'O dono de uma oficina mecânica precisa de um pistão das partes de um motor, de 68 mm de diâmetro, para o conserto de um carro. Para conseguir um, esse dono vai até um ferro velho e lá encontra pistões com diâmetros iguais a 68,21 mm; 68,102 mm; 68,001 mm; 68,02 mm e 68,012 mm.

Para colocar o pistão no motor que está sendo consertado, o dono da oficina terá de adquirir aquele que tenha o diâmetro mais próximo do que precisa.

Nessa condição, o dono da oficina deverá comprar o pistão de diâmetro', updated_at = now() where code = 'ENEM-2011-136';
update public.questions set statement = 'Em uma certa cidade, os moradores de um bairro carente de espaços de lazer reivindicam à prefeitura municipal a construção de uma praça. A prefeitura concorda com a solicitação e afirma que irá construí-la em formato retangular devido às características técnicas do terreno. Restrições de natureza orçamentária impõem que sejam gastos, no máximo, 180 m de tela para cercar a praça. A prefeitura apresenta aos moradores desse bairro as medidas dos terrenos disponíveis para a construção da praça:

![](conteudo/enem/2011/140-63404fc2.webp)

Para optar pelo terreno de maior área, que atenda às restrições impostas pela prefeitura, os moradores deverão escolher o terreno.', updated_at = now() where code = 'ENEM-2011-140';
update public.questions set statement = 'Rafael mora no Centro de uma cidade e decidiu se mudar, por recomendações médicas, para uma das regiões: Rural, Comercial, Residencial Urbano ou Residencial Suburbano. A principal recomendação médica foi com as temperaturas das “ilhas de calor” da região, que deveriam ser inferiores a 31°C. Tais temperaturas são apresentadas no gráfico:

![](conteudo/enem/2011/163-1712d7cd.webp)

Escolhendo, aleatoriamente, uma das outras regiões para morar, a probabilidade de ele escolher uma região que seja adequada às recomendações médicas é', updated_at = now() where code = 'ENEM-2011-163';
update public.questions set statement = 'Uma enquete, realizada em março de 2010, perguntava aos internautas se eles acreditavam que as atividades humanas provocam o aquecimento global. Eram três as alternativas possíveis e 279 internautas responderam à enquete, como mostra o gráfico.

![](conteudo/enem/2011/175-f947e93f.webp)

Analisando os dados do gráfico, quantos internautas responderam “NÃO” à enquete?', updated_at = now() where code = 'ENEM-2011-175';
update public.questions set statement = 'A resistência das vigas de dado comprimento é diretamente proporcional à largura (b) e ao quadrado da altura (d), conforme a figura. A constante de proporcionalidade k varia de acordo com o material utilizado na sua construção.

![](conteudo/enem/2011/178-eaed6fd4.webp)

Considerando-se S como a resistência, a representação algébrica que exprime essa relação é', updated_at = now() where code = 'ENEM-2011-178';
update public.questions set statement = 'José, Carlos e Paulo devem transportar em suas bicicletas uma certa quantidade de laranjas. Decidiram dividir o trajeto a ser percorrido em duas partes, sendo que ao final da primeira parte eles redistribuiriam a quantidade de laranjas que cada um carregava dependendo do cansaço de cada um. Na primeira parte do trajeto José, Carlos e Paulo dividiram as laranjas na proporção 6 : 5 : 4, respectivamente. Na segunda parte do trajeto José, Carlos e Paulo dividiram as laranjas na proporção 4 : 4 : 2, respectivamente.

Sabendo-se que um deles levou 50 laranjas a mais no segundo trajeto, qual a quantidade de laranjas que José, Carlos e Paulo, nessa ordem, transportaram na segunda parte do trajeto?', updated_at = now() where code = 'ENEM-2012-138';
update public.questions set statement = 'A resistência mecânica S de uma viga de madeira, em forma de um paralelepípedo retângulo, é diretamente proporcional à sua largura (b) e ao quadrado de sua altura (d) e inversamente proporcional ao quadrado da distância entre os suportes da viga, que coincide com o seu comprimento (x), conforme ilustra a figura. A constante de proporcionalidade k é chamada de resistência da viga.

![](conteudo/enem/2012/143-29dbd2b9.webp)

A expressão que traduz a resistência S dessa viga de madeira é', updated_at = now() where code = 'ENEM-2012-143';
update public.questions set statement = 'Certo vendedor tem seu salário mensal calculado da seguinte maneira: ele ganha um valor fixo de R$ 750,00, mais uma comissão de R$ 3,00 para cada produto vendido. Caso ele venda mais de 100 produtos, sua comissão passa a ser de R$ 9,00 para cada produto vendido, a partir do 101º produto vendido.

Com essas informações, o gráfico que melhor representa a relação entre salário e o número de produtos vendidos é', updated_at = now() where code = 'ENEM-2012-156';
update public.questions set statement = 'Jorge quer instalar aquecedores no seu salão de beleza para melhorar o conforto dos seus clientes no inverno. Ele estuda a compra de unidades de dois tipos de aquecedores: modelo A, que consome 600 g/h (gramas por hora) de gás propano e cobre 35 m² de área, ou modelo B, que consome 750 g/h de gás propano e cobre 45 m² de área. O fabricante indica que o aquecedor deve ser instalado em um ambiente com área menor do que a da sua cobertura. Jorge vai instalar uma unidade por ambiente e quer gastar o mínimo possível com gás. A área do salão que deve ser climatizada encontra-se na planta seguinte (ambientes representados por três retângulos e um trapézio).

![](conteudo/enem/2012/159-4889b43a.webp)

Avaliando-se todas as informações, serão necessários', updated_at = now() where code = 'ENEM-2012-159';
update public.questions set statement = 'Para decorar a fachada de um edifício, um arquiteto projetou a colocação de vitrais compostos de quadrados de lado medindo 1 m, conforme a figura a seguir.

![](conteudo/enem/2012/160-c6742e65.webp)

Nesta figura, os pontos A, B, C e D são pontos médios dos lados do quadrado e os segmentos AP e QC medem 1/4 da medida do lado do quadrado. Para confeccionar um vitral, são usados dois tipos de materiais: um para a parte sombreada da figura, que custa R$ 30,00 o m², e outro para a parte mais clara (regiões ABPDA e BCDQB), que custa R$ 50,00 o m².

De acordo com esses dados, qual é o custo dos materiais usados na fabricação de um vitral?', updated_at = now() where code = 'ENEM-2012-160';
update public.questions set statement = 'As torres Puerta de Europa são duas torres inclinadas uma contra a outra, construídas numa avenida de Madri, na Espanha. A inclinação das torres é de 15° com a vertical e elas têm, cada uma, uma altura de 114 m (a altura é indicada na figura como o segmento AB). Estas torres são um bom exemplo de um prisma oblíquo de base quadrada e uma delas pode ser observada na imagem.

![](conteudo/enem/2013/136-2b7178ab.webp)

Utilizando 0,26 como valor aproximado para a tangente de 15° e duas casas decimais nas operações, descobre-se que a área da base desse prédio ocupa na avenida um espaço', updated_at = now() where code = 'ENEM-2013-136';
update public.questions set statement = 'Um banco solicitou aos seus clientes a criação de uma senha pessoal de seis dígitos, formada somente por algarismos de 0 a 9, para acesso à conta corrente pela internet.

Entretanto, um especialista em sistemas de segurança eletrônica recomendou à direção do banco recadastrar seus usuários, solicitando, para cada um deles, a criação de uma nova senha com seis dígitos, permitindo agora o uso das 26 letras do alfabeto, além dos algarismos de 0 a 9. Nesse novo sistema, cada letra maiúscula era considerada distinta de sua versão minúscula. Além disso, era proibido o uso de outros tipos de caracteres.

Uma forma de avaliar uma alteração no sistema de senhas é a verificação do coeficiente de melhora, que é a razão do novo número de possibilidades de senhas em relação ao antigo.

O coeficiente de melhora da alteração recomendada é:', updated_at = now() where code = 'ENEM-2013-138';
update public.questions set statement = 'Uma torneira não foi fechada corretamente e ficou pingando, da meia-noite às seis horas da manhã, com a frequência de uma gota a cada três segundos. Sabe-se que cada gota d’agua tem volume de 0,2 mL.

Qual foi o valor mais aproximado do total de água desperdiçada nesse período, em litros?', updated_at = now() where code = 'ENEM-2013-139';
update public.questions set statement = 'Um comerciante visita um centro de vendas para fazer cotação de preços dos produtos que deseja comprar. Verifica que se aproveita 100% da quantidade adquirida de produtos do tipo A, mas apenas 90% de produtos do tipo B. Esse comerciante deseja comprar uma quantidade de produtos, obtendo o menor custo/benefício em cada um deles. O quadro mostra o preço por quilograma, em reais, de cada produto comercializado.

![](conteudo/enem/2013/140-085223cd.webp)

Os tipos de arroz, feijão, soja e milho que devem ser escolhidos pelo comerciante são, respectivamente,', updated_at = now() where code = 'ENEM-2013-140';
update public.questions set statement = 'A Secretaria de Saúde de um município avalia um programa que disponibiliza, para cada aluno de uma escola municipal, uma bicicleta, que deve ser usada no trajeto de ida e volta, entre sua casa e a escola. Na fase de implantação do programa, o aluno que morava mais distante da escola realizou sempre o mesmo trajeto, representado na figura, na  escala 1 : 25 000, por um período de cinco dias.

![](conteudo/enem/2013/143-99ee084f.webp)

Quantos quilômetros esse aluno percorreu na fase de implantação do programa?', updated_at = now() where code = 'ENEM-2013-143';
update public.questions set statement = 'Em um certo teatro, as poltronas são divididas em setores. A figura apresenta a vista do setor 3 desse teatro, no qual as cadeiras escuras estão reservadas e as claras não foram vendidas.

![](conteudo/enem/2013/145-e171ead9.webp)

A razão que representa a quantidade de cadeiras reservadas do setor 3 em relação ao total de cadeiras desse mesmo setor é', updated_at = now() where code = 'ENEM-2013-145';
update public.question_options set body = '17/70' where position = 0 and question_id = (select id from public.questions where code = 'ENEM-2013-145');
update public.question_options set body = '17/53' where position = 1 and question_id = (select id from public.questions where code = 'ENEM-2013-145');
update public.question_options set body = '53/70' where position = 2 and question_id = (select id from public.questions where code = 'ENEM-2013-145');
update public.question_options set body = '53/17' where position = 3 and question_id = (select id from public.questions where code = 'ENEM-2013-145');
update public.question_options set body = '70/17' where position = 4 and question_id = (select id from public.questions where code = 'ENEM-2013-145');
update public.questions set statement = 'Para o reflorestamento de uma área, deve-se cercar totalmente, com tela, os lados de um terreno, exceto o lado margeado pelo rio, conforme a figura. Cada rolo de tela que será comprado para confecção da cerca contém 48 metros de comprimento.

![](conteudo/enem/2013/147-3167f5c3.webp)

A quantidade mínima de rolos que deve ser comprada para cercar esse terreno é', updated_at = now() where code = 'ENEM-2013-147';
update public.questions set statement = 'Num parque aquático existe uma piscina infantil na forma de um cilindro circular reto, de 1 m de profundidade e volume igual a 12 m³, cuja base tem raio R e centro O. Deseja-se construir uma ilha de lazer seca no interior dessa piscina, também na forma de um cilindro circular reto, cuja base estará no fundo da piscina e com centro da base coincidindo com o centro do fundo da piscina, conforme a figura. O raio da ilha de lazer será r. Deseja-se que após a construção dessa ilha, o espaço destinado à água na piscina tenha um volume de, no mínimo, 4 m³.

![](conteudo/enem/2013/157-05b2dd08.webp)

Considere 3 como valor aproximado para π

Para satisfazer as condições dadas, o raio máximo da ilha de lazer r, em metros, estará mais próximo de', updated_at = now() where code = 'ENEM-2013-157';
update public.questions set statement = 'Deseja-se postar cartas não comerciais, sendo duas de 100 g, três de 200 g e uma de 350 g. O gráfico mostra o custo para enviar uma carta não comercial pelos Correios:

![](conteudo/enem/2013/161-71e7f83b.webp)

Disponível em: www.correios.com.br. Acesso em: 2 ago. 2012 (adaptado).

O valor total gasto, em reais, para postar essas cartas é de', updated_at = now() where code = 'ENEM-2013-161';
update public.questions set statement = 'Foi realizado um levantamento nos 200 hotéis de uma cidade, no qual foram anotados os valores, em reais, das diárias para um quarto padrão de casal e a quantidade de hotéis para cada valor da diária. Os valores das diárias foram: A = R$ 200,00; B = R$ 300,00; C = R$ 400,00 e D = R$ 600,00. No gráfico, as áreas representam as quantidades de hotéis pesquisados, em porcentagem, para cada valor da diária.

![](conteudo/enem/2013/162-7abe2076.webp)

O valor mediano da diária, em reais, para o quarto padrão de casal nessa cidade, é', updated_at = now() where code = 'ENEM-2013-162';
update public.questions set statement = 'Um programa de edição de imagens possibilita transformar figuras em outras mais complexas. Deseja-se construir uma nova figura a partir da original. A nova figura deve apresentar simetria em relação ao ponto O.

Figura original:

![](conteudo/enem/2013/164-b06811f8.webp)

A imagem que representa a nova figura é:', updated_at = now() where code = 'ENEM-2013-164';
update public.questions set statement = 'Um artesão de joias tem à sua disposição pedras brasileiras de três cores: vermelhas, azuis e verdes.

Ele pretende produzir joias constituídas por uma liga metálica, a partir de um molde no formato de um losango não quadrado com pedras nos seus vértices, de modo que dois vértices consecutivos tenham sempre pedras de cores diferentes.

A figura ilustra uma joia, produzida por esse artesão, cujos vértices A, B, C e D correspondem às posições ocupadas pelas pedras.

![](conteudo/enem/2013/165-2d41f715.webp)

Com base nas informações fornecidas, quantas joias diferentes, nesse formato, o artesão poderá obter?', updated_at = now() where code = 'ENEM-2013-165';
update public.questions set statement = 'Em setembro de 1987, Goiânia foi palco do maior acidente radioativo ocorrido no Brasil, quando uma amostra de césio-137, removida de um aparelho de radioterapia abandonado, foi manipulada inadvertidamente por parte da população. A meia-vida de um material radioativo é o tempo necessário para que a massa desse material se reduza à metade. A meia-vida do césio-137 é 30 anos e a quantidade restante de massa de um material radioativo, após t anos, é calculada pela expressão M(t) = A · (2,7)<sup>kt</sup>, onde A é a massa inicial e k é uma constante negativa.

Considere 0,3 como aproximação para log10 2.

Qual o tempo necessário, em anos, para que uma quantidade de massa do césio-137 se reduza a 10% da quantidade inicial?', updated_at = now() where code = 'ENEM-2013-166';
update public.questions set statement = 'Uma fábrica de parafusos possui duas máquinas, I e II, para a produção de certo tipo de parafuso.

Em setembro, a máquina I produziu 54/100 do total de parafusos produzidos pela fábrica. Dos parafusos produzidos por essa máquina, 25/1 000 eram defeituosos. Por sua vez, 38/1 000 dos parafusos produzidos no mesmo mês pela máquina II eram defeituosos.

O desempenho conjunto das duas máquinas é classificado conforme o quadro, em que P indica a probabilidade de um parafuso escolhido ao acaso ser defeituoso.

![](conteudo/enem/2013/168-a837d05f.webp)

O desempenho conjunto dessas máquinas, em setembro, pode ser classificado como', updated_at = now() where code = 'ENEM-2013-168';
update public.questions set statement = 'Na aferição de um novo semáforo, os tempos são ajustados de modo que, em cada ciclo completo (verde-amarelo-vermelho), a luz amarela permaneça acesa por 5 segundos, e o tempo em que a luz verde permaneça acesa seja igual a 2/3 do tempo em que a luz vermelha fique acesa. A luz verde fica acesa, em cada ciclo, durante X segundos e cada ciclo dura Y segundos.

Qual é a expressão que representa a relação entre X e Y', updated_at = now() where code = 'ENEM-2013-171';
update public.questions set statement = 'Um restaurante utiliza, para servir bebidas, bandejas com bases quadradas. Todos os copos desse restaurante têm o formato representado na figura:

![](conteudo/enem/2013/178-402e3690.webp)

Considere que AC = 7/5 BD e que l é a medida de um dos lados da base da bandeja.

Qual deve ser o menor valor da razão l/BD para que uma bandeja tenha capacidade de portar exatamente quatro copos de uma só vez?', updated_at = now() where code = 'ENEM-2013-178';
update public.questions set statement = 'Um carpinteiro fabrica portas retangulares maciças, feitas de um mesmo material. Por ter recebido de seus clientes pedidos de portas mais altas, aumentou sua altura em 1/8, preservando suas espessuras. A fim de manter o custo com o material de cada porta, precisou reduzir a largura.

A razão entre a largura da nova porta e a largura da porta anterior é', updated_at = now() where code = 'ENEM-2014-139';
update public.questions set statement = 'De acordo com a ONU, da água utilizada diariamente,

• 25% são para tomar banho, lavar as mãos e escovar os dentes.
• 33% são utilizados em descarga de banheiro.
• 27% são para cozinhar e beber.
• 15% são para demais atividades.

No Brasil, o consumo de água por pessoa chega, em média, a 200 litros por dia.

O quadro mostra sugestões de consumo moderado de água por pessoa, por dia, em algumas atividades.

![](conteudo/enem/2014/140-4c998d12.webp)

Se cada brasileiro adotar o consumo de água indicado no quadro, mantendo o mesmo consumo nas demais atividades, então economizará diariamente, em média, em litros de água,', updated_at = now() where code = 'ENEM-2014-140';
update public.questions set statement = 'Um sinalizador de trânsito tem o formato de um cone circular reto. O sinalizador precisa ser revestido externamente com adesivo fluorescente, desde sua base (base do cone) até a metade de sua altura, para sinalização noturna. O responsável pela colocação do adesivo precisa fazer o corte do material de maneira que a forma do adesivo corresponda exatamente à parte da superfície lateral a ser revestida.

Qual deverá ser a forma do adesivo?', updated_at = now() where code = 'ENEM-2014-144';
update public.questions set statement = 'Um professor, depois de corrigir as provas de sua turma, percebeu que várias questões estavam muito difíceis. Para compensar, decidiu utilizar uma função polinomial f, de grau menor que 3, para alterar as notas x da prova para notas y = f(x), da seguinte maneira:

• A nota zero permanece zero.

• A nota 10 permanece 10.

• A nota 5 passa a ser 6.

A expressão da função y = f(x) a ser utilizada pelo professor é', updated_at = now() where code = 'ENEM-2014-145';
update public.questions set statement = 'Durante a Segunda Guerra Mundial, para decifrarem as mensagens secretas, foi utilizada a técnica de decomposição em fatores primos. Um número N é dado pela expressão 2<sup>x</sup> · 5<sup>y</sup> · 7<sup>z</sup>, na qual x, y e z são números inteiros não negativos. Sabe-se que N é múltiplo de 10 e não é múltiplo de 7.

O número de divisores de N, diferentes de N, é', updated_at = now() where code = 'ENEM-2014-146';
update public.questions set statement = 'Uma criança deseja criar triângulos utilizando palitos de fósforo de mesmo comprimento. Cada triângulo será construído com exatamente 17 palitos e pelo menos um dos lados do triângulo deve ter o comprimento de exatamente 6 palitos. A figura ilustra um triângulo construído com essas características.

![](conteudo/enem/2014/147-7d03f38b.webp)

A quantidade máxima de triângulos não congruentes dois a dois que podem ser construídos é', updated_at = now() where code = 'ENEM-2014-147';
update public.questions set statement = 'Um show especial de Natal teve 45 000 ingressos vendidos. Esse evento ocorrerá em um estádio de futebol que disponibilizará 5 portões de entrada, com 4 catracas eletrônicas por portão. Em cada uma dessas catracas, passará uma única pessoa a cada 2 segundos. O público foi igualmente dividido pela quantidade de portões e catracas, indicados no ingresso para o show, para a efetiva entrada no estádio. Suponha que todos aqueles que compraram ingressos irão ao show e que todos passarão pelos portões e catracas eletrônicas indicados.

Qual é o tempo mínimo para que todos passem pelas catracas?', updated_at = now() where code = 'ENEM-2014-149';
update public.questions set statement = 'Conforme regulamento da Agência Nacional de Aviação Civil (Anac), o passageiro que embarcar em voo doméstico poderá transportar bagagem de mão, contudo a soma das dimensões da bagagem (altura + comprimento + largura) não pode ser superior a 115 cm.

A figura mostra a planificação de uma caixa que tem a forma de um paralelepípedo retângulo.

![](conteudo/enem/2014/150-d2daa25c.webp)

O maior valor possível para x, em centímetros, para que a caixa permaneça dentro dos padrões permitidos pela Anac é:', updated_at = now() where code = 'ENEM-2014-150';
update public.questions set statement = 'Uma organização não governamental divulgou um levantamento de dados realizado em algumas cidades brasileiras sobre saneamento básico. Os resultados indicam que somente 36% do esgoto gerado nessas cidades é tratado, o que mostra que 8 bilhões de litros de esgoto sem nenhum tratamento são lançados todos os dias nas águas.

Uma campanha para melhorar o saneamento básico nessas cidades tem como meta a redução da quantidade de esgoto lançado nas águas diariamente, sem tratamento, para 4 bilhões de litros nos próximos meses.

Se o volume de esgoto gerado permanecer o mesmo e a meta dessa campanha se concretizar, o percentual de esgoto tratado passará a ser', updated_at = now() where code = 'ENEM-2014-152';
update public.questions set statement = 'Uma empresa de alimentos oferece três valores diferentes de remuneração a seus funcionários, de acordo com o grau de instrução necessário para cada cargo. No ano de 2013, a empresa teve uma receita de 10 milhões de reais por mês e um gasto mensal com a folha salarial de R$ 400 000,00, distribuídos de acordo com o Gráfico 1. No ano seguinte, a empresa ampliará o número de funcionários, mantendo o mesmo valor salarial para cada categoria. Os demais custos da empresa permanecerão constantes de 2013 para 2014. O número de funcionários em 2013 e 2014, por grau de instrução, está no Gráfico 2.

![](conteudo/enem/2014/153-3938c0bb.webp)

Qual deve ser o aumento na receita da empresa para que o lucro mensal em 2014 seja o mesmo de 2013?', updated_at = now() where code = 'ENEM-2014-153';
update public.questions set statement = 'Boliche é um jogo em que se arremessa uma bola sobre uma pista para atingir dez pinos, dispostos em uma formação de base triangular, buscando derrubar o maior número de pinos. A razão entre o total de vezes em que o jogador derruba todos os pinos e o número de jogadas determina seu desempenho.

Em uma disputa entre cinco jogadores, foram obtidos os seguintes resultados:

Jogador I – Derrubou todos os pinos 50 vezes em 85 jogadas.

Jogador II – Derrubou todos os pinos 40 vezes em 65 jogadas.

Jogador III – Derrubou todos os pinos 20 vezes em 65 jogadas.

Jogador IV – Derrubou todos os pinos 30 vezes em 40 jogadas.

Jogador V – Derrubou todos os pinos 48 vezes em 90 jogadas.

Qual desses jogadores apresentou maior desempenho?', updated_at = now() where code = 'ENEM-2014-154';
update public.questions set statement = 'Ao final de uma competição de ciências em uma escola, restaram apenas três candidatos. De acordo com as regras, o vencedor será o candidato que obtiver a maior média ponderada entre as notas das provas finais nas disciplinas química e física, considerando, respectivamente, os pesos 4 e 6 para elas. As notas são sempre números inteiros. Por questões médicas, o candidato II ainda não fez a prova final de química. No dia em que sua avaliação for aplicada, as notas dos outros dois candidatos, em ambas as disciplinas, já terão sido divulgadas.

O quadro apresenta as notas obtidas pelos finalistas nas provas finais.

![](conteudo/enem/2014/155-d051c23d.webp)

A menor nota que o candidato II deverá obter na prova final de química para vencer a competição é', updated_at = now() where code = 'ENEM-2014-155';
update public.questions set statement = 'O condomínio de um edifício permite que cada proprietário de apartamento construa um armário em sua vaga de garagem. O projeto da garagem, na escala 1 : 100, foi disponibilizado aos interessados já com as especificações das dimensões do armário, que deveria ter o formato de um paralelepípedo retângulo reto, com dimensões, no projeto, iguais a 3 cm, 1 cm  e 2 cm.

O volume real do armário, em centímetros cúbicos, será', updated_at = now() where code = 'ENEM-2014-156';
update public.questions set statement = 'O acesso entre os dois andares de uma casa é feito através de uma escada circular (escada caracol), representada na figura. Os cinco pontos A, B, C, D, E sobre o corrimão estão igualmente espaçados, e os pontos P, A e E estão em uma mesma reta. Nessa escada, uma pessoa caminha deslizando a mão sobre o corrimão do ponto A até o ponto D.

![](conteudo/enem/2014/160-11f9c9a3.webp)

A figura que melhor representa a projeção ortogonal, sobre o piso da casa (plano), do caminho percorrido pela mão dessa pessoa é:', updated_at = now() where code = 'ENEM-2014-160';
update public.questions set statement = 'Um pesquisador está realizando várias séries de experimentos com alguns reagentes para verificar qual o mais adequado para a produção de um determinado produto. Cada série consiste em avaliar um dado reagente em cinco experimentos diferentes. O pesquisador está especialmente interessado naquele reagente que apresentar a maior quantidade dos resultados de seus experimentos acima da média encontrada para aquele reagente. Após a realização de cinco séries de experimentos, o pesquisador encontrou os seguintes resultados:

![](conteudo/enem/2014/161-46f3d644.webp)

Levando-se em consideração os experimentos feitos, o reagente que atende às expectativas do pesquisador é o', updated_at = now() where code = 'ENEM-2014-161';
update public.questions set statement = 'Um cliente de uma videolocadora tem o hábito de alugar dois filmes por vez. Quando os devolve, sempre pega outros dois filmes e assim sucessivamente. Ele soube que a videolocadora recebeu alguns lançamentos, sendo 8 filmes de ação, 5 de comédia e 3 de drama e, por isso, estabeleceu uma estratégia para ver todos esses 16 lançamentos. Inicialmente alugará, em cada vez, um filme de ação e um de comédia. Quando se esgotarem as possibilidades de comédia, o cliente alugará um filme de ação e um de drama, até que todos os lançamentos sejam vistos e sem que nenhum filme seja repetido.

De quantas formas distintas a estratégia desse cliente poderá ser posta em prática?', updated_at = now() where code = 'ENEM-2014-163';
update public.questions set statement = 'O psicólogo de uma empresa aplica um teste para analisar a aptidão de um candidato a determinado cargo. O teste consiste em uma série de perguntas cujas respostas devem ser verdadeiro ou falso e termina quando o psicólogo fizer a décima pergunta ou quando o candidato der a segunda resposta errada. Com base em testes anteriores, o psicólogo sabe que a probabilidade de o candidato errar uma resposta é 0,20.

A probabilidade de o teste terminar na quinta pergunta é', updated_at = now() where code = 'ENEM-2014-164';
update public.questions set statement = 'Uma empresa farmacêutica produz medicamentos em pílulas, cada uma na forma de um cilindro com uma semiesfera com o mesmo raio do cilindro em cada uma de suas extremidades. Essas pílulas são moldadas por uma máquina programada para que os cilindros tenham sempre 10 mm de comprimento, adequando o raio de acordo com o volume desejado.

Um medicamento é produzido em pílulas com 5 mm de raio. Para facilitar a deglutição, deseja-se produzir esse medicamento diminuindo o raio para 4 mm, e, por consequência, seu volume. Isso exige a reprogramação da máquina que produz essas pílulas.

Use 3 como valor aproximado para π.

A redução do volume da pílula, em milímetros cúbicos, após a reprogramação da máquina, será igual a', updated_at = now() where code = 'ENEM-2014-167';
update public.questions set statement = 'Uma empresa que organiza eventos de formatura confecciona canudos de diplomas a partir de folhas de papel quadradas. Para que todos os canudos fiquem idênticos, cada folha é enrolada em torno de um cilindro de madeira de diâmetro d em centímetros, sem folga, dando-se 5 voltas completas em torno de tal cilindro. Ao final, amarra-se um cordão no meio do diploma, bem ajustado, para que não ocorra o desenrolamento, como ilustrado na figura.

![](conteudo/enem/2014/170-3ce1ab6e.webp)

Em seguida, retira-se o cilindro de madeira do meio do papel enrolado, finalizando a confecção do diploma. Considere que a espessura da folha de papel original seja desprezível.

Qual é a medida, em centímetros, do lado da folha de papel usado na confecção do diploma?', updated_at = now() where code = 'ENEM-2014-170';
update public.questions set statement = 'Uma ponte precisa ser dimensionada de forma que possa ter três pontos de sustentação. Sabe-se que a carga máxima suportada pela ponte será de 12 t. O ponto de sustentação central receberá 60% da carga da ponte, e o restante da carga será distribuído igualmente entre os outros dois pontos de sustentação.

No caso de carga máxima, as cargas recebidas pelos três pontos de sustentação serão, respectivamente,', updated_at = now() where code = 'ENEM-2014-171';
update public.questions set statement = 'A maior piscina do mundo, registrada no livro Guiness, está localizada no Chile, em San Alfonso del Mar, cobrindo um terreno de 8 hectares de área.

Sabe-se que 1 hectare corresponde a 1 hectômetro quadrado.

Qual é o valor, em metros quadrados, da área coberta pelo terreno da piscina?', updated_at = now() where code = 'ENEM-2014-173';
update public.questions set statement = 'Durante uma epidemia de uma gripe viral, o secretário de saúde de um município comprou 16 galões de álcool em gel, com 4 litros de capacidade cada um, para distribuir igualmente em recipientes para 10 escolas públicas do município. O fornecedor dispõe à venda diversos tipos de recipientes, com suas respectivas capacidades listadas:

• Recipiente I: 0,125 litro
• Recipiente II: 0,250 litro
• Recipiente III: 0,320 litro
• Recipiente IV: 0,500 litro
• Recipiente V: 0,800 litro

O secretário de saúde comprará recipientes de um mesmo tipo, de modo a instalar 20 deles em cada escola, abastecidos com álcool em gel na sua capacidade máxima, de forma a utilizar todo o gel dos galões de uma só vez.

Que tipo de recipiente o secretário de saúde deve comprar?', updated_at = now() where code = 'ENEM-2014-174';
update public.questions set statement = 'Os vidros para veículos produzidos por certo fabricante têm transparências entre 70% e 90%, dependendo do lote fabricado. Isso significa que, quando um feixe luminoso incide no vidro, uma parte entre 70% e 90% da luz consegue atravessá-lo. Os veículos equipados com vidros desse fabricante terão instaladas, nos vidros das portas, películas protetoras cuja transparência, dependendo do lote fabricado, estará entre 50% e 70%. Considere que uma porcentagem P da intensidade da luz, proveniente de uma fonte externa, atravessa o vidro e a película.

De acordo com as informações, o intervalo das porcentagens que representam a variação total possível de P é', updated_at = now() where code = 'ENEM-2014-175';
update public.questions set statement = 'Um fazendeiro tem um depósito para armazenar leite formado por duas partes cúbicas que se comunicam, como indicado na figura. A aresta da parte cúbica de baixo tem medida igual ao dobro da medida da aresta da parte cúbica de cima. A torneira utilizada para encher o depósito tem vazão constante e levou 8 minutos para encher metade da parte de baixo.

![](conteudo/enem/2014/177-0a4df606.webp)

Quantos minutos essa torneira levará para encher completamente o restante do depósito?', updated_at = now() where code = 'ENEM-2014-177';
update public.questions set statement = 'Diariamente, uma residência consome 20 160 Wh. Essa residência possui 100 células solares retangulares (dispositivos capazes de converter a luz solar em energia elétrica) de dimensões 6 cm × 8 cm. Cada uma das tais células produz, ao longo do dia, 24 Wh por centímetro de diagonal. O proprietário dessa residência quer produzir, por dia, exatamente a mesma quantidade de energia que sua casa consome.

Qual deve ser a ação desse proprietário para que ele atinja o seu objetivo?', updated_at = now() where code = 'ENEM-2014-178';
update public.questions set statement = 'Uma pessoa compra semanalmente, numa mesma loja, sempre a mesma quantidade de um produto que custa R$ 10,00 a unidade. Como já sabe quanto deve gastar, leva sempre R$ 6,00 a mais do que a quantia necessária para comprar tal quantidade, para o caso de eventuais despesas extras. Entretanto, um dia, ao chegar à loja, foi informada de que o preço daquele produto havia aumentado 20%. Devido a esse reajuste, concluiu que o dinheiro levado era a quantia exata para comprar duas unidades a menos em relação à quantidade habitualmente comprada.

A quantia que essa pessoa levava semanalmente para fazer a compra era', updated_at = now() where code = 'ENEM-2014-179';
update public.questions set statement = 'Um executivo sempre viaja entre as cidades A e B, que estão localizadas em fusos horários distintos. O tempo de duração da viagem de avião entre as duas cidades é de 6 horas. Ele sempre pega um voo que sai de A às 15h e chega à cidade B às 18h (respectivos horários locais).

Certo dia, ao chegar à cidade B, soube que precisava estar de volta à cidade A, no máximo, até as 13h do dia seguinte (horário local de A).

Para que o executivo chegue à cidade A no horário correto e admitindo que não haja atrasos, ele deve pegar um voo saindo da cidade B, em horário local de B, no máximo à(s)', updated_at = now() where code = 'ENEM-2014-180';
update public.questions set statement = 'Um investidor inicia um dia com x ações de uma empresa. No decorrer desse dia, ele efetua apenas dois tipos de operações, comprar ou vender ações. Para realizar essas operações, ele segue estes critérios:
I. vende metade das ações que possui, assim que seu valor fica acima do valor ideal (Vi);
II. compra a mesma quantidade de ações que possui, assim que seu valor fica abaixo do valor mínimo (Vm);
III. vende todas as ações que possui, quando seu valor fica acima do valor ótimo (Vo).

O gráfico apresenta o período de operações e a variação do valor de cada ação, em reais, no decorrer daquele dia e a indicação dos valores ideal, mínimo e ótimo.

![](conteudo/enem/2015/136-84935bca.webp)

Quantas operações o investidor fez naquele dia?', updated_at = now() where code = 'ENEM-2015-136';
update public.questions set statement = 'O tampo de vidro de uma mesa quebrou-se e deverá ser substituído por outro que tenha a forma de círculo. O suporte de apoio da mesa tem o formato de um prisma reto, de base em forma de triângulo equilátero com lados medindo 30 cm.

Uma loja comercializa cinco tipos de tampos de vidro circulares com cortes já padronizados, cujos raios medem 18 cm, 26 cm, 30 cm, 35 cm e 60 cm. O proprietário da mesa deseja adquirir nessa loja o tampo de menor diâmetro que seja suficiente para cobrir a base superior do suporte da mesa.

Considere 1,7 como aproximação para √3.

O tampo a ser escolhido será aquele cujo raio, em centímetros, é igual a', updated_at = now() where code = 'ENEM-2015-137';
update public.questions set statement = 'No contexto da matemática recreativa, utilizando diversos materiais didáticos para motivar seus alunos, uma professora organizou um jogo com um tipo de baralho modificado. No início do jogo, vira-se uma carta do baralho na mesa e cada jogador recebe em mãos nove cartas. Deseja-se formar pares de cartas, sendo a primeira carta a da mesa e a segunda, uma carta na mão do jogador, que tenha um valor equivalente àquele descrito na carta da mesa. O objetivo do jogo é verificar qual jogador consegue o maior número de pares. Iniciado o jogo, a carta virada na mesa e as cartas da mão de um jogador são como no esquema:

![](conteudo/enem/2015/139-84f82cb3.webp)

Segundo as regras do jogo, quantas cartas da mão desse jogador podem formar um par com a carta da mesa?', updated_at = now() where code = 'ENEM-2015-139';
update public.questions set statement = 'Uma fábrica de sorvetes utiliza embalagens plásticas no formato de paralelepípedo retangular reto. Internamente, a embalagem tem 10 cm de altura e base de 20 cm por 10 cm. No processo de confecção do sorvete, uma mistura é colocada na embalagem no estado líquido e, quando levada ao congelador, tem seu volume aumentado em 25%, ficando com consistência cremosa.

Inicialmente é colocada na embalagem uma mistura sabor chocolate com volume de 1 000 cm³ e, após essa mistura ficar cremosa, será adicionada uma mistura sabor morango, de modo que, ao final do processo de congelamento, a embalagem fique completamente preenchida com sorvete, sem transbordar.

O volume máximo, em cm³, da mistura sabor morango que deverá ser colocado na embalagem é', updated_at = now() where code = 'ENEM-2015-141';
update public.questions set statement = 'Em uma central de atendimento, cem pessoas receberam senhas numeradas de 1 até 100. Uma das senhas é sorteada ao acaso.

Qual é a probabilidade de a senha sorteada ser um número de 1 a 20?', updated_at = now() where code = 'ENEM-2015-142';
update public.questions set statement = 'Para resolver o problema de abastecimento de água foi decidida, numa reunião do condomínio, a construção de uma nova cisterna. A cisterna atual tem formato cilíndrico, com 3 m de altura e 2 m de diâmetro, e estimou-se que a nova cisterna deverá comportar 81 m³ de água, mantendo o formato cilíndrico e a altura da atual. Após a inauguração da nova cisterna a antiga será desativada. Utilize 3,0 como aproximação para π.

Qual deve ser o aumento, em metros, no raio da cisterna para atingir o volume desejado?', updated_at = now() where code = 'ENEM-2015-146';
update public.questions set statement = 'Numa cidade, cinco escolas de samba (I, II, III, IV e V) participaram do desfile de Carnaval. Quatro quesitos são julgados, cada um por dois jurados, que podem atribuir somente uma dentre as notas 6, 7, 8, 9 ou 10. A campeã será a escola que obtiver maior pontuação na soma de todas as notas emitidas. Em caso de empate, a campeã será a que alcançar a maior soma das notas atribuídas pelos jurados no quesito Enredo e Harmonia. A tabela mostra as notas do desfile desse ano no momento em que faltava somente a divulgação das notas do jurado B no quesito Bateria.

![](conteudo/enem/2015/147-09fe1110.webp)

Quantas configurações distintas das notas a serem atribuídas pelo jurado B no quesito Bateria tornariam campeã a Escola II?', updated_at = now() where code = 'ENEM-2015-147';
update public.questions set statement = 'Uma carga de 100 contêineres, idênticos ao modelo apresentado na Figura 1, deverá ser descarregada no porto de uma cidade. Para isso, uma área retangular de 10 m por 32 m foi cedida para o empilhamento desses contêineres (Figura 2).

![](conteudo/enem/2015/148-971eb9cd.webp)

De acordo com as normas desse porto, os contêineres deverão ser empilhados de forma a não sobrarem espaços nem ultrapassarem a área delimitada

Após o empilhamento total da carga e atendendo à norma do porto, a altura mínima a ser atingida por essa pilha de contêineres é', updated_at = now() where code = 'ENEM-2015-148';
update public.questions set statement = 'Para o modelo de um troféu foi escolhido um poliedro P, obtido a partir de cortes nos vértices de um cubo. Com um corte plano em cada um dos cantos do cubo, retira-se o canto, que é um tetraedro de arestas menores do que metade da aresta do cubo. Cada face do poliedro P, então, é pintada usando uma cor distinta das demais faces.

Com base nas informações, qual é a quantidade de cores que serão utilizadas na pintura das faces do troféu?', updated_at = now() where code = 'ENEM-2015-149';
update public.questions set statement = 'Uma padaria vende, em média, 100 pães especiais por dia e arrecada com essas vendas, em média, R$ 300,00. Constatou-se que a quantidade de pães especiais vendidos diariamente aumenta, caso o preço seja reduzido, de acordo com a equação

q = 400 – 100_p_,

na qual _q_ representa a quantidade de pães especiais vendidos diariamente e _p_, o seu preço em reais.

A fim de aumentar o fluxo de clientes, o gerente da padaria decidiu fazer uma promoção. Para tanto, modificará o preço do pão especial de modo que a quantidade a ser vendida diariamente seja a maior possível, sem diminuir a média de arrecadação diária na venda desse produto.

O preço p, em reais, do pão especial nessa promoção deverá estar no intervalo', updated_at = now() where code = 'ENEM-2015-150';
update public.questions set statement = 'O HPV é uma doença sexualmente transmissível. Uma vacina com eficácia de 98% foi criada com o objetivo de prevenir a infecção por HPV e, dessa forma, reduzir o número de pessoas que venham a desenvolver câncer de colo de útero. Uma campanha de vacinação foi lançada em 2014 pelo SUS, para um público-alvo de meninas de 11 a 13 anos de idade. Considera-se que, em uma população não vacinada, o HPV acomete 50% desse público ao longo de suas vidas. Em certo município, a equipe coordenadora da campanha decidiu vacinar meninas entre 11 e 13 anos de idade em quantidade suficiente para que a probabilidade de uma menina nessa faixa etária, escolhida ao acaso, vir a desenvolver essa doença seja, no máximo, de 5,9%. Houve cinco propostas de cobertura, de modo a atingir essa meta:

Proposta I: vacinação de 90% do público-alvo.

Proposta II: vacinação de 55,8% do público-alvo.

Proposta III: vacinação de 88,2% do público-alvo.

Proposta IV: vacinação de 49% do público-alvo.

Proposta V: vacinação de 95,9% do público-alvo.

Para diminuir os custos, a proposta escolhida deveria ser também aquela que vacinasse a menor quantidade possível de pessoas.

Disponível em: www.virushpv.com.br. Acesso em: 30 ago. 2014 (adaptado).

A proposta implementada foi a de número', updated_at = now() where code = 'ENEM-2015-151';
update public.questions set statement = 'O acréscimo de tecnologias no sistema produtivo industrial tem por objetivo reduzir custos e aumentar a produtividade. No primeiro ano de funcionamento, uma indústria fabricou 8 000 unidades de um determinado produto. No ano seguinte, investiu em tecnologia adquirindo novas máquinas e aumentou a produção em 50%. Estima-se que esse aumento percentual se repita nos próximos anos, garantindo um crescimento anual de 50%. Considere P a quantidade anual de produtos fabricados no ano t de funcionamento da indústria.

Se a estimativa for alcançada, qual é a expressão que determina o número de unidades produzidas P em função de t, para t ≥ 1?', updated_at = now() where code = 'ENEM-2015-152';
update public.question_options set body = 'P(t) = 0,5 · t<sup>−1</sup> + 8 000' where position = 0 and question_id = (select id from public.questions where code = 'ENEM-2015-152');
update public.question_options set body = 'P(t) = 50 · t<sup>−1</sup> + 8 000' where position = 1 and question_id = (select id from public.questions where code = 'ENEM-2015-152');
update public.question_options set body = 'P(t) = 4 000 · t<sup>−1</sup> + 8 000' where position = 2 and question_id = (select id from public.questions where code = 'ENEM-2015-152');
update public.question_options set body = 'P(t) = 8 000 · (0,5)<sup>t − 1</sup>' where position = 3 and question_id = (select id from public.questions where code = 'ENEM-2015-152');
update public.question_options set body = 'P(t) = 8 000 · (1,5)<sup>t − 1</sup>' where position = 4 and question_id = (select id from public.questions where code = 'ENEM-2015-152');
update public.questions set statement = 'Para uma alimentação saudável, recomenda-se ingerir, em relação ao total de calorias diárias, 60% de carboidratos, 10% de proteínas e 30% de gorduras. Uma nutricionista, para melhorar a visualização dessas porcentagens, quer dispor esses dados em um polígono. Ela pode fazer isso em um triângulo equilátero, um losango, um pentágono regular, um hexágono regular ou um octógono regular, desde que o polígono seja dividido em regiões cujas áreas sejam proporcionais às porcentagens mencionadas. Ela desenhou as seguintes figuras:

![](conteudo/enem/2015/153-867b7f6a.webp)

Entre esses polígonos, o único que satisfaz as condições necessárias para representar a ingestão correta de diferentes tipos de alimentos é o', updated_at = now() where code = 'ENEM-2015-153';
update public.questions set statement = 'Uma empresa de telefonia celular possui duas antenas que serão substituídas por uma nova, mais potente. As áreas de cobertura das antenas que serão substituídas são círculos de raio 2 km, cujas circunferências se tangenciam no ponto O, como mostra a figura.

![](conteudo/enem/2015/155-b5b18afc.webp)

O ponto _O_ indica a posição da nova antena, e sua região de cobertura será um círculo cuja circunferência tangenciará externamente as circunferências das áreas de cobertura menores.

Com a instalação da nova antena, a medida da área de cobertura, em quilômetros quadrados, foi ampliada em', updated_at = now() where code = 'ENEM-2015-155';
update public.questions set statement = 'Um casal realiza um financiamento imobiliário de R$ 180 000,00, a ser pago em 360 prestações mensais, com taxa de juros efetiva de 1% ao mês. A primeira prestação é paga um mês após a liberação dos recursos e o valor da prestação mensal é de R$ 500,00 mais juro de 1% sobre o saldo devedor (valor devido antes do pagamento). Observe que, a cada pagamento, o saldo devedor se reduz em R$ 500,00 e considere que não há prestação em atraso.

Efetuando o pagamento dessa forma, o valor, em reais, a ser pago ao banco na décima prestação é de', updated_at = now() where code = 'ENEM-2015-156';
update public.questions set statement = 'Um pesquisador, ao explorar uma floresta, fotografou uma caneta de 16,8 cm de comprimento ao lado de uma pegada. O comprimento da caneta (c), a largura (L) e o comprimento (C) da pegada, na fotografia, estão indicados no esquema.

![](conteudo/enem/2015/160-1efe6cb5.webp)

A largura e o comprimento reais da pegada, em centímetros, são, respectivamente, iguais a', updated_at = now() where code = 'ENEM-2015-160';
update public.questions set statement = 'Um arquiteto está reformando uma casa. De modo a contribuir com o meio ambiente, decide reaproveitar tábuas de madeira retiradas da casa. Ele dispõe de 40 tábuas de 540 cm, 30 de 810 cm e 10 de 1 080 cm, todas de mesma largura e espessura. Ele pediu a um carpinteiro que cortasse as tábuas em pedaços de mesmo comprimento, sem deixar sobras, e de modo que as novas peças ficassem com o maior tamanho possível, mas de comprimento menor que 2 m.

Atendendo o pedido do arquiteto, o carpinteiro deverá produzir', updated_at = now() where code = 'ENEM-2015-162';
update public.questions set statement = 'A insulina é utilizada no tratamento de pacientes com diabetes para o controle glicêmico. Para facilitar sua aplicação, foi desenvolvida uma “caneta” na qual pode ser inserido um refil contendo 3 mL de insulina, como mostra a imagem.

![](conteudo/enem/2015/163-eb67eda1.webp)

Para controle das aplicações, definiu-se a unidade de insulina como 0,01 mL. Antes de cada aplicação, é necessário descartar 2 unidades de insulina, de forma a retirar possíveis bolhas de ar.

A um paciente foram prescritas duas aplicações diárias: 10 unidades de insulina pela manhã e 10 à noite.

Qual o número máximo de aplicações por refil que o paciente poderá utilizar com a dosagem prescrita?', updated_at = now() where code = 'ENEM-2015-163';
update public.questions set statement = 'Uma família composta por sete pessoas adultas, após decidir o itinerário de sua viagem, consultou o site de uma empresa aérea e constatou que o voo para a data escolhida estava quase lotado. Na figura, disponibilizada pelo site, as poltronas ocupadas estão marcadas com X e as únicas poltronas disponíveis são as mostradas em branco.

![](conteudo/enem/2015/164-143503ba.webp)

Disponível em: www.gebh.net. Acesso em: 30 out. 2013 (adaptado).

O número de formas distintas de se acomodar a família nesse voo é calculado por', updated_at = now() where code = 'ENEM-2015-164';
update public.questions set statement = 'Alguns exames médicos requerem uma ingestão de água maior do que a habitual. Por recomendação médica, antes do horário do exame, uma paciente deveria ingerir 1 copo de água de 150 mililitros a cada meia hora, durante as 10 horas que antecederiam um exame. A paciente foi a um supermercado comprar água e verificou que havia garrafas dos seguintes tipos:

• Garrafa I: 0,15 litro
• Garrafa II: 0,30 litro
• Garrafa III: 0,75 litro
• Garrafa IV: 1,50 litro
• Garrafa V: 3,00 litros

A paciente decidiu comprar duas garrafas do mesmo tipo, procurando atender à recomendação médica e, ainda, de modo a consumir todo o líquido das duas garrafas antes do exame.

Qual o tipo de garrafa escolhida pela paciente?', updated_at = now() where code = 'ENEM-2015-166';
update public.questions set statement = 'Uma família fez uma festa de aniversário e enfeitou o local da festa com bandeirinhas de papel. Essas bandeirinhas foram feitas da seguinte maneira: inicialmente, recortaram as folhas de papel em forma de quadrado, como mostra a Figura 1. Em seguida, dobraram as folhas quadradas ao meio sobrepondo os lados BC e AD, de modo que C e D coincidam, e o mesmo ocorra com A e B, conforme ilustrado na Figura 2. Marcaram os pontos médios O e N, dos lados FG e AF, respectivamente, e o ponto M do lado AD, de modo que AM seja igual a um quarto de AD. A seguir, fizeram cortes sobre as linhas pontilhadas ao longo da folha dobrada.

![](conteudo/enem/2015/167-2268b8ec.webp)

Após os cortes, a folha é aberta e a bandeirinha está pronta.

A figura que representa a forma da bandeirinha pronta é', updated_at = now() where code = 'ENEM-2015-167';
update public.questions set statement = 'Em uma escola, a probabilidade de um aluno compreender e falar inglês é de 30%. Três alunos dessa escola, que estão em fase final de seleção de intercâmbio, aguardam, em uma sala, serem chamados para uma entrevista. Mas, ao invés de chamá-los um a um, o entrevistador entra na sala e faz, oralmente, uma pergunta em inglês que pode ser respondida por qualquer um dos alunos.

A probabilidade de o entrevistador ser entendido e ter sua pergunta oralmente respondida em inglês é', updated_at = now() where code = 'ENEM-2015-168';
update public.questions set statement = 'O polímero de PET (Politereftalato de Etileno) é um dos plásticos mais reciclados em todo o mundo devido à sua extensa gama de aplicações, entre elas, fibras têxteis, tapetes, embalagens, filmes e cordas. Os gráficos mostram o destino do PET reciclado no Brasil, sendo que, no ano de 2010, o total de PET reciclado foi de 282 kton (quilotoneladas).

![](conteudo/enem/2015/169-fed74b1c.webp)

De acordo com os gráficos, a quantidade de embalagens PET recicladas destinadas à produção de tecidos e malhas, em kton, é mais aproximada de', updated_at = now() where code = 'ENEM-2015-169';
update public.questions set statement = 'Um concurso é composto por cinco etapas. Cada etapa vale 100 pontos. A pontuação final de cada candidato é a média de suas notas nas cinco etapas. A classificação obedece à ordem decrescente das pontuações finais. O critério de desempate baseia-se na maior pontuação na quinta etapa.

![](conteudo/enem/2015/170-8e79e15b.webp)

A ordem de classificação final desse concurso é', updated_at = now() where code = 'ENEM-2015-170';
update public.questions set statement = 'O índice pluviométrico é utilizado para mensurar a precipitação da água da chuva, em milímetros, em determinado período de tempo. Seu cálculo é feito de acordo com o nível de água da chuva acumulada em 1 m², ou seja, se o índice for de 10 mm, significa que a altura do nível de água acumulada em um tanque aberto, em formato de um cubo com 1 m² de área de base, é de 10 mm. Em uma região, após um forte temporal, verificou-se que a quantidade de chuva acumulada em uma lata de formato cilíndrico, com raio 300 mm e altura 1 200 mm, era de um terço da sua capacidade.

Utilize 3,0 como aproximação para π.

O índice pluviométrico da região, durante o período do temporal, em milímetros, é de', updated_at = now() where code = 'ENEM-2015-171';
update public.questions set statement = 'Deseja-se comprar lentes para óculos. As lentes devem ter espessuras mais próximas possíveis da medida 3 mm. No estoque de uma loja, há lentes de espessuras: 3,10 mm; 3,021 mm; 2,96 mm; 2,099 mm e 3,07 mm.

Se as lentes forem adquiridas nessa loja, a espessura escolhida será, em milímetros, de', updated_at = now() where code = 'ENEM-2015-173';
update public.questions set statement = 'Um estudante está pesquisando o desenvolvimento de certo tipo de bactéria. Para essa pesquisa, ele utiliza uma estufa para armazenar as bactérias. A temperatura no interior dessa estufa, em graus Celsius, é dada pela expressão T(h) = −h<sup>2</sup> + 22h − 85, em que h representa as horas do dia. Sabe-se que o número de bactérias é o maior possível quando a estufa atinge sua temperatura máxima e, nesse momento, ele deve retirá-las da estufa. A tabela associa intervalos de temperatura, em graus Celsius, com as classificações: muito baixa, baixa, média, alta e muito alta.

![](conteudo/enem/2015/174-9ac3cd8a.webp)

Quando o estudante obtém o maior número possível de bactérias, a temperatura no interior da estufa está classificada como', updated_at = now() where code = 'ENEM-2015-174';
update public.questions set statement = 'A figura representa a vista superior de uma bola de futebol americano, cuja forma é um elipsoide obtido pela rotação de uma elipse em torno do eixo das abscissas. Os valores a e b são, respectivamente, a metade do seu comprimento horizontal e a metade do seu comprimento vertical. Para essa bola, a diferença entre os comprimentos horizontal e vertical é igual à metade do comprimento vertical.

![](conteudo/enem/2015/175-6b6ae3c5.webp)

Considere que o volume aproximado dessa bola é dado por _V_ = 4_ab_².

O volume dessa bola, em função apenas de b, é dado por', updated_at = now() where code = 'ENEM-2015-175';
update public.questions set statement = 'Após realizar uma pesquisa de mercado, uma operadora de telefonia celular ofereceu aos clientes que utilizavam até 500 ligações ao mês o seguinte plano mensal: um valor fixo de R$ 12,00 para os clientes que fazem até 100 ligações ao mês. Caso o cliente faça mais de 100 ligações, será cobrado um valor adicional de R$ 0,10 por ligação, a partir da 101ª até a 300ª; e caso realize entre 300 e 500 ligações, será cobrado um valor fixo mensal de R$ 32,00.

Com base nos elementos apresentados, o gráfico que melhor representa a relação entre o valor mensal pago nesse plano e o número de ligações feitas é:', updated_at = now() where code = 'ENEM-2015-176';
update public.questions set statement = 'Alguns medicamentos para felinos são administrados com base na superfície corporal do animal. Foi receitado a um felino pesando 3,0 kg um medicamento na dosagem diária de 250 mg por metro quadrado de superfície corporal.

O quadro apresenta a relação entre a massa do felino, em quilogramas, e a área de sua superfície corporal, em metros quadrados.

![](conteudo/enem/2015/177-b816c051.webp)

A dose diária, em miligramas, que esse felino deverá receber é de', updated_at = now() where code = 'ENEM-2015-177';
update public.questions set statement = 'Para economizar em suas contas mensais de água, uma família de 10 pessoas deseja construir um reservatório para armazenar a água captada das chuvas, que tenha capacidade suficiente para abastecer a família por 20 dias. Cada pessoa da família consome, diariamente, 0,08 m³ de água.

Para que os objetivos da família sejam atingidos, a capacidade mínima, em litros, do reservatório a ser construído deve ser', updated_at = now() where code = 'ENEM-2015-178';
update public.questions set statement = 'Uma competição esportiva envolveu 20 equipes com 10 atletas cada. Uma denúncia à organização dizia que um dos atletas havia utilizado substância proibida. Os organizadores, então, decidiram fazer um exame antidoping. Foram propostos três modos diferentes para escolher os atletas que irão realizá-lo:

Modo I: sortear três atletas dentre todos os participantes;

Modo II: sortear primeiro uma das equipes e, desta, sortear três atletas;

Modo III: sortear primeiro três equipes e, então, sortear um atleta de cada uma dessas três equipes.

Considere que todos os atletas têm igual probabilidade de serem sorteados e que P(I), P(II) e P(III) sejam as probabilidades de o atleta que utilizou a substância proibida seja um dos escolhidos para o exame no caso do sorteio ser feito pelo modo I, II ou III.

Comparando-se essas probabilidades, obtém-se', updated_at = now() where code = 'ENEM-2015-179';
update public.questions set statement = 'Segundo o Instituto Brasileiro de Geografia e Estatística (IBGE), produtos sazonais são aqueles que apresentam ciclos bem definidos de produção, consumo e preço. Resumidamente, existem épocas do ano em que a sua disponibilidade nos mercados varejistas ora é escassa, com preços elevados, ora é abundante, com preços mais baixos, o que ocorre no mês de produção máxima da safra.

A partir de uma série histórica, observou-se que o preço P, em reais, do quilograma de um certo produto sazonal pode ser descrito pela função

![](conteudo/enem/2015/180-0718a550.webp)

onde _x_ representa o mês do ano, sendo _x_ = 1 associado ao mês de janeiro, _x_ = 2 ao mês de fevereiro, e assim sucessivamente, até _x_ = 12 associado ao mês de dezembro.

Na safra, o mês de produção máxima desse produto é', updated_at = now() where code = 'ENEM-2015-180';
update public.questions set statement = 'Em regiões agrícolas, é comum a presença de silos para armazenamento e secagem da produção de grãos, no formato de um cilindro reto, sobreposto por um cone, e dimensões indicadas na figura. O silo fica cheio e o transporte dos grãos é feito em caminhões de carga cuja capacidade é de 20 m³. Uma região possui um silo cheio e apenas um caminhão para transportar os grãos para a usina de beneficiamento.

![](conteudo/enem/2016/136-27018caf.webp)

Utilize 3 como aproximação para π.
O número mínimo de viagens que o caminhão precisará fazer para transportar todo o volume de grãos armazenados no silo é', updated_at = now() where code = 'ENEM-2016-136';
update public.questions set statement = 'Em uma empresa de móveis, um cliente encomenda um guarda-roupa nas dimensões 220 cm de altura, 120 cm de largura e 50 cm de profundidade. Alguns dias depois, o projetista, com o desenho elaborado na escala 1 : 8, entra em contato com o cliente para fazer sua apresentação. No momento da impressão, o profissional percebe que o desenho não caberia na folha de papel que costumava usar. Para resolver o problema, configurou a impressora para que a figura fosse reduzida em 20%.

A altura, a largura e a profundidade do desenho impresso para a apresentação serão, respectivamente,', updated_at = now() where code = 'ENEM-2016-137';
update public.questions set statement = 'A London Eye é uma enorme roda-gigante na capital inglesa. Por ser um dos monumentos construídos para celebrar a entrada do terceiro milênio, ela também é conhecida como Roda do Milênio. Um turista brasileiro, em visita à Inglaterra, perguntou a um londrino o diâmetro (destacado na imagem) da Roda do Milênio e ele respondeu que ele tem 443 pés.

![](conteudo/enem/2016/138-484f68f6.webp)

Não habituado com a unidade pé, e querendo satisfazer sua curiosidade, esse turista consultou um manual de unidades de medidas e constatou que 1 pé equivale a 12 polegadas, e que 1 polegada equivale a 2,54 cm. Após alguns cálculos de conversão, o turista ficou surpreendido com o resultado obtido em metros.
Qual a medida que mais se aproxima do diâmetro da Roda do Milênio, em metro?', updated_at = now() where code = 'ENEM-2016-138';
update public.questions set statement = 'O procedimento de perda rápida de “peso” é comum entre os atletas dos esportes de combate. Para participar de um torneio, quatro atletas da categoria até 66 kg, Peso-Pena, foram submetidos a dietas balanceadas e atividades físicas. Realizaram três “pesagens” antes do início do torneio. Pelo regulamento do torneio, a primeira luta deverá ocorrer entre o atleta mais regular e o menos regular quanto aos “pesos”. As informações com base nas pesagens dos atletas estão no quadro.

![](conteudo/enem/2016/140-ae197a69.webp)

Após as três “pesagens”, os organizadores do torneio informaram aos atletas quais deles se enfrentariam na primeira luta.
A primeira luta foi entre os atletas', updated_at = now() where code = 'ENEM-2016-140';
update public.questions set statement = 'De forma geral, os pneus radiais trazem em sua lateral uma marcação do tipo abc/deRfg, como 185/65R15. Essa marcação identifica as medidas do pneu da seguinte forma:
• abc é a medida da largura do pneu, em milímetro;
• de é igual ao produto de 100 pela razão entre a medida da altura (em milímetro) e a medida da largura do pneu (em milímetro);
• R significa radial;
• fg é a medida do diâmetro interno do pneu, em polegada.

A figura ilustra as variáveis relacionadas com esses dados.

![](conteudo/enem/2016/141-5157ff2e.webp)

O proprietário de um veículo precisa trocar os pneus de seu carro e, ao chegar a uma loja, é informado por um vendedor que há somente pneus com os seguintes códigos: 175/65R15, 175/75R15, 175/80R15, 185/60R15 e 205/55R15. Analisando, juntamente com o vendedor, as opções de pneus disponíveis, concluem que o pneu mais adequado para seu veículo é o que tem a menor altura.
Desta forma, o proprietário do veículo deverá comprar o pneu com a marcação', updated_at = now() where code = 'ENEM-2016-141';
update public.questions set statement = 'Um senhor, pai de dois filhos, deseja comprar dois terrenos, com áreas de mesma medida, um para cada filho. Um dos terrenos visitados já está demarcado e, embora não tenha um formato convencional (como se observa na Figura B), agradou ao filho mais velho e, por isso, foi comprado. O filho mais novo possui um projeto arquitetônico de uma casa que quer construir, mas, para isso, precisa de um terreno na forma retangular (como mostrado na Figura A) cujo comprimento seja 7 m maior do que a largura.

![](conteudo/enem/2016/143-ed2f51dd.webp)

Para satisfazer o filho mais novo, esse senhor precisa encontrar um terreno retangular cujas medidas, em metro, do comprimento e da largura sejam iguais, respectivamente, a', updated_at = now() where code = 'ENEM-2016-143';
update public.questions set statement = 'Uma pessoa comercializa picolés. No segundo dia de certo evento ela comprou 4 caixas de picolés, pagando R$ 16,00 a caixa com 20 picolés para revendê-los no evento. No dia anterior, ela havia comprado a mesma quantidade de picolés, pagando a mesma quantia, e obtendo um lucro de R$ 40,00 (obtido exclusivamente pela diferença entre o valor de venda e o de compra dos picolés) com a venda de todos os picolés que possuía.

Pesquisando o perfil do público que estará presente no evento, a pessoa avalia que será possível obter um lucro 20% maior do que o obtido com a venda no primeiro dia do evento.

Para atingir seu objetivo, e supondo que todos os picolés disponíveis foram vendidos no segundo dia, o valor de venda de cada picolé, no segundo dia, deve ser', updated_at = now() where code = 'ENEM-2016-146';
update public.questions set statement = 'O tênis é um esporte em que a estratégia de jogo a ser adotada depende, entre outros fatores, de o adversário ser canhoto ou destro.

Um clube tem um grupo de 10 tenistas, sendo que 4 são canhotos e 6 são destros. O técnico do clube deseja realizar uma partida de exibição entre dois desses jogadores, porém, não poderão ser ambos canhotos.

Qual o número de possibilidades de escolha dos tenistas para a partida de exibição?', updated_at = now() where code = 'ENEM-2016-147';
update public.questions set statement = 'Para uma feira de ciências, dois projéteis de foguetes, A e B, estão sendo construídos para serem lançados. O planejamento é que eles sejam lançados juntos, com o objetivo de o projétil B interceptar o A quando esse alcançar sua altura máxima. Para que isso aconteça, um dos projéteis descreverá uma trajetória parabólica, enquanto o outro irá descrever uma trajetória supostamente retilínea. O gráfico mostra as alturas alcançadas por esses projéteis em função do tempo, nas simulações realizadas.

![](conteudo/enem/2016/149-555013c9.webp)

Com base nessas simulações, observou-se que a trajetória do projétil B deveria ser alterada para que o objetivo fosse alcançado.

Para alcançar o objetivo, o coeficiente angular da reta que representa a trajetória de B deverá', updated_at = now() where code = 'ENEM-2016-149';
update public.questions set statement = 'Para a construção de isolamento acústico numa parede cuja área mede 9 m², sabe-se que, se a fonte sonora estiver a 3 m do plano da parede, o custo é de R$ 500,00. Nesse tipo de isolamento, a espessura do material que reveste a parede é inversamente proporcional ao quadrado da distância até a fonte sonora, e o custo é diretamente proporcional ao volume do material do revestimento.

Uma expressão que fornece o custo para revestir uma parede de área A (em metro quadrado), situada a D metros da fonte sonora, é', updated_at = now() where code = 'ENEM-2016-150';
update public.questions set statement = 'A fim de acompanhar o crescimento de crianças, foram criadas pela Organização Mundial da Saúde (OMS) tabelas de altura, também adotadas pelo Ministério da Saúde do Brasil. Além de informar os dados referentes ao índice de crescimento, a tabela traz gráficos com curvas, apresentando padrões de crescimento estipulados pela OMS.

O gráfico apresenta o crescimento de meninas, cuja análise se dá pelo ponto de intersecção entre o comprimento, em centímetro, e a idade, em mês completo e ano, da criança.

![](conteudo/enem/2016/151-b9e723b5.webp)

Uma menina aos 3 anos de idade tinha altura de 85 centímetros e aos 4 anos e 4 meses sua altura chegou a um valor que corresponde a um ponto exatamente sobre a curva p50.

Qual foi o aumento percentual da altura dessa menina, descrito com uma casa decimal, no período considerado?', updated_at = now() where code = 'ENEM-2016-151';
update public.questions set statement = 'Um adolescente vai a um parque de diversões tendo, prioritariamente, o desejo de ir a um brinquedo que se encontra na área IV, dentre as áreas I, II, III, IV e V existentes. O esquema ilustra o mapa do parque, com a localização da entrada, das cinco áreas com os brinquedos disponíveis e dos possíveis caminhos para se chegar a cada área. O adolescente não tem conhecimento do mapa do parque e decide ir caminhando da entrada até chegar à área IV.

![](conteudo/enem/2016/152-b9f02657.webp)

Suponha que relativamente a cada ramificação, as opções existentes de percurso pelos caminhos apresentem iguais probabilidades de escolha, que a caminhada foi feita escolhendo ao acaso os caminhos existentes e que, ao tomar um caminho que chegue a uma área distinta da IV, o adolescente necessariamente passa por ela ou retorna.

Nessas condições, a probabilidade de ele chegar à área IV sem passar por outras áreas e sem
retornar é igual a', updated_at = now() where code = 'ENEM-2016-152';
update public.questions set statement = 'Os alunos de uma escola utilizaram cadeiras iguais às da figura para uma aula ao ar livre. A professora, ao final da aula, solicitou que os alunos fechassem as cadeiras para guardá-las. Depois de guardadas, os alunos fizeram um esboço da vista lateral da cadeira fechada.

![](conteudo/enem/2016/155-bb458c60.webp)

Qual é o esboço obtido pelos alunos?', updated_at = now() where code = 'ENEM-2016-155';
update public.questions set statement = 'Para garantir a segurança de um grande evento público que terá início às 4 h da tarde, um organizador precisa monitorar a quantidade de pessoas presentes em cada instante. Para cada 2 000 pessoas se faz necessária a presença de um policial. Além disso, estima-se uma densidade de quatro pessoas por metro quadrado de área de terreno ocupado. Às 10 h da manhã, o organizador verifica que a área de terreno já ocupada equivale a um quadrado com lados medindo 500 m. Porém, nas horas seguintes, espera-se que o público aumente a uma taxa de 120 000 pessoas por hora até o início do evento, quando não será mais permitida a entrada de público.

Quantos policiais serão necessários no início do evento para garantir a segurança?', updated_at = now() where code = 'ENEM-2016-156';
update public.questions set statement = 'A permanência de um gerente em uma empresa está condicionada à sua produção no semestre. Essa produção é avaliada pela média do lucro mensal do semestre. Se a média for, no mínimo, de 30 mil reais, o gerente permanece no cargo, caso contrário, ele será despedido. O quadro mostra o lucro mensal, em milhares de reais, dessa empresa, de janeiro a maio do ano em curso.

![](conteudo/enem/2016/157-a509eb59.webp)

Qual deve ser o lucro mínimo da empresa no mês de junho, em milhares de reais, para o gerente continuar no cargo no próximo semestre?', updated_at = now() where code = 'ENEM-2016-157';
update public.questions set statement = 'Um posto de saúde registrou a quantidade de vacinas aplicadas contra febre amarela nos últimos cinco meses:
• 1º mês: 21;
• 2º mês: 22;
• 3º mês: 25;
• 4º mês: 31;
• 5º mês: 21.

No início do primeiro mês, esse posto de saúde tinha 228 vacinas contra febre amarela em estoque. A política de reposição do estoque prevê a aquisição de novas vacinas, no início do sexto mês, de tal forma que a quantidade inicial em estoque para os próximos meses seja igual a 12 vezes a média das quantidades mensais dessas vacinas aplicadas nos últimos cinco meses.

Para atender essas condições, a quantidade de vacinas contra febre amarela que o posto de saúde deve adquirir no início do sexto mês é', updated_at = now() where code = 'ENEM-2016-159';
update public.questions set statement = 'Uma liga metálica sai do forno a uma temperatura de 3 000 °C e diminui 1% de sua temperatura a cada 30 min.

Use 0,477 como aproximação para log10 3 e 1,041 como aproximação para log10 11.
O tempo decorrido, em hora, até que a liga atinja 30℃ é mais próximo de', updated_at = now() where code = 'ENEM-2016-160';
update public.questions set statement = 'Um petroleiro possui reservatório em formato de um paralelepípedo retangular com as dimensões dadas por 60 m x 10 m de base e 10 m de altura. Com o objetivo de minimizar o impacto ambiental de um eventual vazamento, esse reservatório é subdividido em três compartimentos, A, B e C, de mesmo volume, por duas placas de aço retangulares com dimensões de 7 m de altura e 10 m de base, de modo que os compartimentos são interligados, conforme a figura. Assim, caso haja rompimento no casco do reservatório, apenas uma parte de sua carga vazará.

![](conteudo/enem/2016/161-576da257.webp)

Suponha que ocorra um desastre quando o petroleiro se encontra com sua carga máxima: ele sofre um acidente que ocasiona um furo no fundo do compartimento C.
Para fins de cálculo, considere desprezíveis as espessuras das placas divisórias.
Após o fim do vazamento, o volume de petróleo derramado terá sido de', updated_at = now() where code = 'ENEM-2016-161';
update public.questions set statement = 'O cultivo de uma flor rara só é viável se do mês do plantio para o mês subsequente o clima da região possuir as seguintes peculiaridades:
• a variação do nível de chuvas (pluviosidade), nesses meses, não for superior a 50 mm;
• a temperatura mínima, nesses meses, for superior a 15 °C;
• ocorrer, nesse período, um leve aumento não superior a 5 °C na temperatura máxima.

Um floricultor, pretendendo investir no plantio dessa flor em sua região, fez uma consulta a um meteorologista que lhe apresentou o gráfico com as condições previstas para os 12 meses seguintes nessa região.

![](conteudo/enem/2016/162-2d6250c2.webp)

Com base nas informações do gráfico, o floricultor verificou que poderia plantar essa flor rara.
O mês escolhido para o plantio foi', updated_at = now() where code = 'ENEM-2016-162';
update public.questions set statement = 'Densidade absoluta (d) é a razão entre a massa de um corpo e o volume por ele ocupado. Um professor propôs à sua turma que os alunos analisassem a densidade de três corpos: dA, dB, dC. Os alunos verificaram que o corpo A possuía 1,5 vez a massa do corpo B e esse, por sua vez, tinha 3/4 da massa do corpo C. Observaram, ainda, que o volume do corpo A era o mesmo do corpo B e 20% maior do que o volume do corpo C.

Após a análise, os alunos ordenaram corretamente as densidades desses corpos da seguinte maneira', updated_at = now() where code = 'ENEM-2016-163';
update public.question_options set body = 'd<sub>B</sub> < d<sub>A</sub> < d<sub>C</sub>' where position = 0 and question_id = (select id from public.questions where code = 'ENEM-2016-163');
update public.question_options set body = 'd<sub>B</sub> = d<sub>A</sub> < d<sub>C</sub>' where position = 1 and question_id = (select id from public.questions where code = 'ENEM-2016-163');
update public.question_options set body = 'd<sub>C</sub> < d<sub>B</sub> = d<sub>A</sub>' where position = 2 and question_id = (select id from public.questions where code = 'ENEM-2016-163');
update public.question_options set body = 'd<sub>B</sub> < d<sub>C</sub> < d<sub>A</sub>' where position = 3 and question_id = (select id from public.questions where code = 'ENEM-2016-163');
update public.question_options set body = 'd<sub>C</sub> < d<sub>B</sub> < d<sub>A</sub>' where position = 4 and question_id = (select id from public.questions where code = 'ENEM-2016-163');
update public.questions set statement = 'No tanque de um certo carro de passeio cabem até 50 L de combustível, e o rendimento médio deste carro na estrada é de 15 km/L de combustível. Ao sair para uma viagem de 600 km o motorista observou que o marcador de combustível estava exatamente sobre uma das marcas da escala divisória do medidor, conforme figura a seguir.

![](conteudo/enem/2016/164-6be55162.webp)

Como o motorista conhece o percurso, sabe que existem, até a chegada a seu destino, cinco postos de abastecimento de combustível, localizados a 150 km, 187 km, 450 km, 500 km e 570 km do ponto de partida.

Qual a máxima distância, em quilômetro, que poderá percorrer até ser necessário reabastecer o veículo, de modo a não ficar sem combustível na estrada?', updated_at = now() where code = 'ENEM-2016-164';
update public.questions set statement = 'Sob a orientação de um mestre de obras, João e Pedro trabalharam na reforma de um edifício. João efetuou reparos na parte hidráulica nos andares 1, 3, 5, 7, e assim sucessivamente, de dois em dois andares. Pedro trabalhou na parte elétrica nos andares 1, 4, 7, 10, e assim sucessivamente, de três em três andares. Coincidentemente, terminaram seus trabalhos no último andar. Na conclusão da reforma, o mestre de obras informou, em seu relatório, o número de andares do edifício. Sabe-se que, ao longo da execução da obra, em exatamente 20 andares, foram realizados reparos nas partes hidráulica e elétrica por João e Pedro.

Qual é o número de andares desse edifício?', updated_at = now() where code = 'ENEM-2016-165';
update public.questions set statement = 'Um túnel deve ser lacrado com uma tampa de concreto. A seção transversal do túnel e a tampa de concreto têm contornos de um arco de parábola e mesmas dimensões. Para determinar o custo da obra, um engenheiro deve calcular a área sob o arco parabólico em questão. Usando o eixo horizontal no nível do chão e o eixo de simetria da parábola como eixo vertical, obteve a seguinte equação para a parábola:

y = 9 − x<sup>2</sup>, sendo x e y medidos em metros.

Sabe-se que a área sob uma parábola como esta é igual a 2/3 da área do retângulo cujas dimensões são, respectivamente, iguais à base e à altura da entrada do túnel.

Qual é a área da parte frontal da tampa de concreto, em metro quadrado?', updated_at = now() where code = 'ENEM-2016-167';
update public.questions set statement = 'Um marceneiro está construindo um material didático que corresponde ao encaixe de peças de madeira com 10 cm de altura e formas geométricas variadas, num bloco de madeira em que cada peça se posicione na perfuração com seu formato correspondente, conforme ilustra a figura. O bloco de madeira já possui três perfurações prontas de bases distintas: uma quadrada (Q), de lado 4 cm, uma retangular (R), com base 3 cm e altura 4 cm, e uma em forma de um triângulo equilátero (T), de lado 6,8 cm. Falta realizar uma perfuração de base circular (C).

O marceneiro não quer que as outras peças caibam na perfuração circular e nem que a peça de base circular caiba nas demais perfurações e, para isso, escolherá o diâmetro do círculo que atenda a tais condições. Procurou em suas ferramentas uma serra copo (broca com formato circular) para perfurar a base em madeira, encontrando cinco exemplares, com diferentes medidas de diâmetros, como segue: (I) 3,8 cm; (II) 4,7 cm; (III) 5,6 cm; (IV) 7,2 cm e (V) 9,4 cm.

![](conteudo/enem/2016/172-3fe1c831.webp)

Considere 1,4 e 1,7 como aproximações para √2 e √3 , respectivamente.
Para que seja atingido o seu objetivo, qual dos exemplares de serra copo o marceneiro deverá escolher?', updated_at = now() where code = 'ENEM-2016-172';
update public.questions set statement = 'Em um exame, foi feito o monitoramento dos níveis de duas substâncias presentes (A e B) na corrente sanguínea de uma pessoa, durante um período de 24 h, conforme o resultado apresentado na figura. Um nutricionista, no intuito de prescrever uma dieta para essa pessoa, analisou os níveis dessas substâncias, determinando que, para uma dieta semanal eficaz, deverá ser estabelecido um parâmetro cujo valor será dado pelo número de vezes em que os níveis de A e de B forem iguais, porém, maiores que o nível mínimo da substância A durante o período de duração da dieta.

![](conteudo/enem/2016/173-fdf8c101.webp)

Considere que o padrão apresentado no resultado do exame, no período analisado, se repita para os dias subsequentes.

O valor do parâmetro estabelecido pelo nutricionista, para uma dieta semanal, será igual a', updated_at = now() where code = 'ENEM-2016-173';
update public.questions set statement = 'Um paciente necessita de reidratação endovenosa feita por meio de cinco frascos de soro durante 24 h. Cada frasco tem um volume de 800 mL de soro. Nas primeiras quatro horas, deverá receber 40% do total a ser aplicado. Cada mililitro de soro corresponde a 12 gotas.

O número de gotas por minuto que o paciente deverá receber após as quatro primeiras horas será', updated_at = now() where code = 'ENEM-2016-174';
update public.questions set statement = 'É comum os artistas plásticos se apropriarem de entes matemáticos para produzirem, por exemplo, formas e imagens por meio de manipulações. Um artista plástico, em uma de suas obras, pretende retratar os diversos polígonos obtidos pelas intersecções de um plano com uma pirâmide regular de base quadrada.

Segundo a classificação dos polígonos, quais deles são possíveis de serem obtidos pelo artista plástico?', updated_at = now() where code = 'ENEM-2016-175';
update public.questions set statement = 'A figura representa o globo terrestre e nela estão marcados os pontos A, B e C. Os pontos A e B estão localizados sobre um mesmo paralelo, e os pontos B e C, sobre um mesmo meridiano. É traçado um caminho do ponto A até C, pela superfície do globo, passando por B, de forma que o trecho de A até B se dê sobre o paralelo que passa por A e B e, o trecho de B até C se dê sobre o meridiano que passa por B e C. Considere que o plano a é paralelo à linha do equador na figura.

![](conteudo/enem/2016/178-9dd54a28.webp)

A projeção ortogonal, no plano α, do caminho traçado no globo pode ser representada por', updated_at = now() where code = 'ENEM-2016-178';
update public.questions set statement = 'Diante da hipótese do comprometimento da qualidade da água retirada do volume morto de alguns sistemas hídricos, os técnicos de um laboratório decidiram testar cinco tipos de filtros de água.

Dentre esses, os quatro com melhor desempenho serão escolhidos para futura comercialização.

Nos testes, foram medidas as massas de agentes contaminantes, em miligrama, que não são capturados por cada filtro em diferentes períodos, em dia, como segue:
• Filtro 1 (F1): 18 mg em 6 dias;
• Filtro 2 (F2): 15 mg em 3 dias;
• Filtro 3 (F3): 18 mg em 4 dias;
• Filtro 4 (F4): 6 mg em 3 dias;
• Filtro 5 (F5): 3 mg em 2 dias.

Ao final, descarta-se o filtro com a maior razão entre a medida da massa de contaminantes não capturados e o número de dias, o que corresponde ao de pior desempenho.

O filtro descartado é o', updated_at = now() where code = 'ENEM-2016-179';
update public.questions set statement = 'Em 2011, um terremoto de magnitude 9,0 na escala Richter causou um devastador tsunami no Japão, provocando um alerta na usina nuclear de Fukushima. Em 2013, outro terremoto, de magnitude 7,0 na mesma escala, sacudiu Sichuan (sudoeste da China), deixando centenas de mortos e milhares de feridos. A magnitude de um terremoto na escala Richter pode ser calculada por

![](conteudo/enem/2016/180-903f1104.webp)

sendo E a energia, em kWh, liberada pelo terremoto e E0 uma constante real positiva. Considere que E1 e E2 representam as energias liberadas nos terremotos ocorridos no Japão e na China, respectivamente.

Qual a relação entre E1 e E2?', updated_at = now() where code = 'ENEM-2016-180';
update public.question_options set body = 'E<sub>1</sub> = E<sub>2</sub> + 2' where position = 0 and question_id = (select id from public.questions where code = 'ENEM-2016-180');
update public.question_options set body = 'E<sub>1</sub> = 10<sup>2</sup> · E<sub>2</sub>' where position = 1 and question_id = (select id from public.questions where code = 'ENEM-2016-180');
update public.question_options set body = 'E<sub>1</sub> = 10<sup>3</sup> · E<sub>2</sub>' where position = 2 and question_id = (select id from public.questions where code = 'ENEM-2016-180');
update public.question_options set body = 'E<sub>1</sub> = 10<sup>9/7</sup> · E<sub>2</sub>' where position = 3 and question_id = (select id from public.questions where code = 'ENEM-2016-180');
update public.question_options set body = 'E<sub>1</sub> = (9/7) · E<sub>2</sub>' where position = 4 and question_id = (select id from public.questions where code = 'ENEM-2016-180');
update public.questions set statement = 'Um cientista, em seus estudos para modelar a pressão arterial de uma pessoa, utiliza uma função do tipo P(t) = A + Bcos(kt) em que A, B e k são constantes reais positivas e t representa a variável tempo, medida em segundo. Considere que um batimento cardíaco representa o intervalo de tempo entre duas sucessivas pressões máximas.

Ao analisar um caso específico, o cientista obteve os dados:

![](conteudo/enem/2017/166-41a14ec3.webp)

A função P(t) obtida, por este cientista, ao analisar o caso específico foi', updated_at = now() where code = 'ENEM-2017-166';
update public.questions set statement = 'Para decorar uma mesa de festa infantil, um chefe de cozinha usará um melão esférico com diâmetro medindo 10 cm, o qual servirá de suporte para espetar diversos doces. Ele irá retirar uma calota esférica do melão, conforme ilustra a figura, e, para garantir a estabilidade deste suporte, dificultando que o melão role sobre a mesa, o chefe fará o corte de modo que o raio r da seção circular de corte seja de pelo menos 3 cm. Por outro lado, o chefe desejará dispor da maior área possível da região em que serão afixados os doces.

![](conteudo/enem/2017/167-7bf9f382.webp)

Para atingir todos os seus objetivos, o chefe deverá cortar a calota do melão numa altura h, em centímetro, igual a', updated_at = now() where code = 'ENEM-2017-167';
update public.questions set statement = 'Numa avenida existem 10 semáforos. Por causa de uma pane no sistema, os semáforos ficaram sem controle durante uma hora, e fixaram suas luzes unicamente em verde ou vermelho. Os semáforos funcionam de forma independente; a probabilidade de acusar a cor verde é de 2/3 e a de acusar a cor vermelha é de 1/3. Uma pessoa percorreu a pé toda essa avenida durante o período da pane, observando a cor da luz de cada um desses semáforos.

Qual a probabilidade de que esta pessoa tenha observado exatamente um sinal na cor verde?', updated_at = now() where code = 'ENEM-2017-175';
update public.questions set statement = 'Uma empresa construirá sua página na internet e espera atrair um público de aproximadamente um milhão de clientes. Para acessar essa página, será necessária uma senha com formato a ser definido pela empresa. Existem cinco opções de formato oferecidas pelo programador, descritas no quadro, em que “L” e “D” representam, respectivamente, letra maiúscula e dígito.

![](conteudo/enem/2017/177-56a01150.webp)

As letras do alfabeto, entre as 26 possíveis, bem como os dígitos, entre os 10 possíveis, podem se repetir em qualquer das opções.  
A empresa quer escolher uma opção de formato cujo número de senhas distintas possíveis seja superior ao número esperado de clientes, mas que esse número não seja superior ao dobro do número esperado de clientes.

A opção que mais se adequa às condições da empresa é', updated_at = now() where code = 'ENEM-2017-177';
update public.questions set statement = 'Um morador de uma região metropolitana tem 50% de probabilidade de atrasar-se para o trabalho quando chove na região; caso não chova, sua probabilidade de atraso é de 25%. Para um determinado dia, o serviço de meteorologia estima em 30% a probabilidade da ocorrência de chuva nessa região.

Qual é a probabilidade de esse morador se atrasar para o serviço no dia para o qual foi dada a estimativa de chuva?', updated_at = now() where code = 'ENEM-2017-179';
update public.questions set statement = 'Às 17 h 15 min começa uma forte chuva, que cai com intensidade constante. Uma piscina em forma de um paralelepípedo retângulo, que se encontrava inicialmente vazia, começa a acumular a água da chuva e, às 18 horas, o nível da água em seu interior alcança 20 cm de altura. Nesse instante, é aberto o registro que libera o escoamento da água por um ralo localizado no fundo dessa piscina, cuja vazão é constante. Às 18 h 40 min a chuva cessa e, nesse exato instante, o nível da água na piscina baixou para 15 cm.

O instante em que a água dessa piscina terminar de escoar completamente está compreendido entre', updated_at = now() where code = 'ENEM-2017-180';
update public.questions set statement = 'O proprietário de um apartamento decidiu instalar porcelanato no piso da sala. Essa sala tem formato retangular com 3,2 m de largura e 3,6 m de comprimento. As peças do porcelanato têm formato de um quadrado com lado medindo 80 cm. Esse porcelanato é vendido em dois tipos de caixas, com os preços indicados a seguir.

*   Caixas do tipo A: 4 unidades de piso, R$ 35,00;
*   Caixas do tipo B: 3 unidades de piso, R$ 27,00.

Na instalação do porcelanato, as peças podem ser recortadas e devem ser assentadas sem espaçamento entre elas, aproveitando-se ao máximo os recortes feitos.

A compra que atende às necessidades do proprietário, proporciona a menor sobra de pisos e resulta no menor preço é', updated_at = now() where code = 'ENEM-2020-140';
update public.question_options set body = '5 caixas do tipo A.' where position = 0 and question_id = (select id from public.questions where code = 'ENEM-2020-140');
update public.question_options set body = '1 caixa do tipo A e 4 caixas do tipo B.' where position = 1 and question_id = (select id from public.questions where code = 'ENEM-2020-140');
update public.question_options set body = '3 caixas do tipo A e 2 caixas do tipo B.' where position = 2 and question_id = (select id from public.questions where code = 'ENEM-2020-140');
update public.question_options set body = '5 caixas do tipo A e 1 caixa do tipo B.' where position = 3 and question_id = (select id from public.questions where code = 'ENEM-2020-140');
update public.question_options set body = '6 caixas do tipo B.' where position = 4 and question_id = (select id from public.questions where code = 'ENEM-2020-140');
update public.questions set statement = 'Uma rede de hamburgueria tem três franquias em  
cidades distintas. Visando incluir um novo tipo de lanche  
no cardápio, o gerente de marketing da rede sugeriu que  
fossem colocados à venda cinco novos tipos de lanche,  
em edições especiais. Os lanches foram oferecidos pelo  
mesmo período de tempo em todos os franqueados,  
O tipo que apresentasse a maior média por franquia  
seria incluído definitivamente no cardápio. Terminado o  
período de experiência, a gerência recebeu um relatório  
descrevendo as quantidades vendidas, em unidade, de  
cada um dos cinco tipos de lanche nas três franquias

![](conteudo/enem/2021/139-0c2cb7d1.webp)

Com base nessas informações, a gerência decidiu incluir no cardápio o lanche de tipo', updated_at = now() where code = 'ENEM-2021-139';
update public.question_options set is_correct = (position = 4) where question_id = (select id from public.questions where code = 'ENEM-2021-139');
update public.questions set statement = 'Em um estudo realizado pelo IBGE em quatro estados e no Distrito Federal, com mais de 5 mil pessoas com 10 anos ou mais, observou-se que a leitura ocupa, em média, apenas seis minutos do dia de cada pessoa.  
Na faixa de idade de 10 a 24 anos, a média diária é de três minutos. No entanto, no grupo de idades entre 24 e 60 anos, o tempo médio diário dedicado à leitura é de 5 minutos. Entre os mais velhos, com 60 anos ou mais, a média é de 12 minutos.  
A quantidade de pessoas entrevistadas de cada faixa de idade seguiu a distribuição percentual descrita no quadro.

![](conteudo/enem/2021/145-9fa287d2.webp)

Os valores de x e y do quadro são, respectivamente, iguais a', updated_at = now() where code = 'ENEM-2021-145';
update public.question_options set is_correct = (position = 2) where question_id = (select id from public.questions where code = 'ENEM-2021-145');
update public.questions set statement = 'Para a comunicação entre dois navios é utilizado um sistema de codificação com base em valores numéricos. Para isso, são consideradas as operações triângulo ![](conteudo/enem/2021/152-566c5d72.webp) e estrela \*, definidas sobre o conjunto dos números reais por x![](conteudo/enem/2021/152-60957aae.webp)y = x² + xy – y² e x \* y = xy + x.

O navio que deseja enviar uma mensagem deve fornecer um valor de entrada b, que irá gerar um valor de saída, a ser enviado ao navio receptor, dado pela soma da duas maiores soluções da equação (a![](conteudo/enem/2021/152-b78eb0e6.webp)b)\*(b![](conteudo/enem/2021/152-54a56c94.webp)a) = 0. Cada valor possível de entrada e saída representa uma mensagem diferente já conhecida pelos dois navios.

Um navio deseja enviar ao outro a mensagem “ATENÇÃO!”. Para isso, deve utilizar o valor de entrada b=1.

Dessa forma, o valor recebido pelo navio receptor será', updated_at = now() where code = 'ENEM-2021-152';
update public.question_options set is_correct = (position = 4) where question_id = (select id from public.questions where code = 'ENEM-2021-152');
update public.questions set statement = 'Um automóvel apresenta um desempenho médio de 16 km/L. Um engenheiro desenvolveu um novo motor a combustão que economiza, em relação ao consumo do motor anterior, 0,1 L de combustível a cada 20 km percorridos.

O valor do desempenho médio do automóvel com o novo motor, em quilômetro por litro, expresso com uma casa decimal, é', updated_at = now() where code = 'ENEM-2021-165';
update public.questions set statement = 'Dentre as diversas planificações possíveis para o cubo, uma delas é a que se encontra apresentada na Figura 1.

![](conteudo/enem/2022/143-4da64c40.webp)

Em um cubo, foram pintados, em três de suas faces, quadrados de cor cinza escura, que ocupam um quarto dessas faces, tendo esses três quadrados um vértice em comum, conforme ilustrado na Figura 2.

![](conteudo/enem/2022/143-a05cd294.webp)

A planificação do cubo da Figura 2, conforme o tipo de planificação apresentada na Figura 1, é', updated_at = now() where code = 'ENEM-2022-143';
update public.question_options set is_correct = (position = 3) where question_id = (select id from public.questions where code = 'ENEM-2022-143');
update public.questions set statement = 'Uma equipe de marketing digital foi contratada para aumentar as vendas de um produto ofertado em um site de comércio eletrônico. Para isso, elaborou um anúncio que, quando o cliente clica sobre ele, é direcionado  
para a página de vendas do produto. Esse anúncio foi divulgado em duas redes sociais, A e B, e foram obtidos os seguintes resultados:

• rede social A: o anúncio foi visualizado por 3 000 pessoas; 10% delas clicaram sobre o anúncio e foram redirecionadas para o site; 3% das que clicaram sobre o anúncio compraram o produto. O investimento feito para a publicação do anúncio nessa rede foi de R$ 100,00;

• rede social B: o anúncio foi visualizado por 1 000 pessoas; 30% delas clicaram sobre o anúncio e foram redirecionadas para o site; 2% das que  
clicaram sobre o anúncio compraram o produto. O investimento feito para a publicação do anúncio nessa rede foi de R$ 200,00.

Por experiência, o pessoal da equipe de marketing considera que a quantidade de novas pessoas que verão o anúncio é diretamente proporcional ao investimento realizado, e que a quantidade de pessoas que comprarão o produto também se manterá proporcional à quantidade de pessoas que clicarão sobre o anúncio.  
O responsável pelo produto decidiu, então, investir mais R$ 300,00 em cada uma das duas redes sociais para a divulgação desse anúncio e obteve, de fato, o aumento proporcional esperado na quantidade de clientes que compraram esse produto. Para classificar o aumento obtido na quantidade (Q) de compradores desse produto, em consequência dessa segunda divulgação, em relação aos resultados observados na primeira divulgação, o responsável pelo produto adotou o seguinte critério:

• Q ≤ 60%: não satisfatório;
• 60% < Q ≤ 100%: regular;
• 100% < Q ≤ 150%: bom;
• 150% < Q ≤ 190%: muito bom;
• 190% < Q ≤ 200%: excelente.

O aumento na quantidade de compradores, em consequência dessa segunda divulgação, em relação ao que foi registrado com a primeira divulgação, foi classificado como', updated_at = now() where code = 'ENEM-2022-147';
update public.questions set statement = 'Um atleta iniciou seu treinamento visando as competições de fim de ano. Seu treinamento consiste em cinco tipos diferentes de treinos: treino ![](conteudo/enem/2022/159-1de0b45e.webp),  treino ![](conteudo/enem/2022/159-0ab1a35f.webp), treino  ![](conteudo/enem/2022/159-8b00bc00.webp), treino ![](conteudo/enem/2022/159-14be4d1d.webp) e treino ![](conteudo/enem/2022/159-136e1c72.webp). A sequência dos treinamentos deve seguir esta ordem:

![](conteudo/enem/2022/159-1c8945f7.webp)

A letra R significa repouso. Após completar a sequência de treinamentos, o atleta começa novamente a sequência a partir do treino ![](conteudo/enem/2022/159-660fa349.webp), e segue a ordem descrita. Após 24 semanas completas de treinamento, se dará o inicio das competições.

A sequência de treinamentos que o atleta realizará na 24ª semana de treinos é', updated_at = now() where code = 'ENEM-2022-159';
update public.questions set statement = 'No alojamento de uma universidade, há alguns quartos com o padrão superior ao dos demais. Um desses quartos ficou disponível, e muitos estudantes se candidataram para morar no local. Para escolher quem ficará com o quarto, um sorteio será realizado. Para esse sorteio, cartões individuais com os nomes de todos os estudantes inscritos serão depositados em uma urna, sendo que, para cada estudante de primeiro ano, será depositado um único cartão com seu nome; para cada estudante de segundo ano, dois cartões com seu nome; e, para cada estudante de terceiro ano, três cartões com seu nome. Foram inscritos 200 estudantes de primeiro ano, 150 de segundo ano e 100 de terceiro ano. Todos os cartões têm a mesma probabilidade de serem sorteados.

Qual a probabilidade de o vencedor do sorteio ser um estudante do terceiro ano?', updated_at = now() where code = 'ENEM-2023-141';
update public.questions set statement = 'A água utilizada pelos 75 moradores de um vilarejo provém de um reservatório de formato cilíndrico circular reto cujo raio da base mede 5 metros, sempre abastecido no primeiro dia de cada mês por caminhões-pipa. Cada morador desse vilarejo consome, em média, 200 litros de água por dia.

No mês de junho de um determinado ano, o vilarejo festejou o dia do seu padroeiro e houve um gasto extra de água nos primeiros 20 dias. Passado esse período, as pessoas verificaram a quantidade de água presente no reservatório e constataram que o nível da coluna de água estava em 1,5 metro. Decidiram, então, fazer um racionamento de água durante os 10 dias seguintes. Considere 3 como aproximação para π.

Qual é a quantidade mínima de água, em litro, que cada morador, em média, deverá economizar por dia, de modo que o reservatório não fique sem água nos próximos 10 dias?', updated_at = now() where code = 'ENEM-2023-142';
update public.questions set statement = 'O triângulo da figura é denominado triângulo mágico. Nos círculos, escrevem-se os números de 1 a 6, sem repetição, com um número em cada círculo. O objetivo é distribuir os números de forma que as somas dos números em cada lado do triângulo sejam iguais.

![](conteudo/enem/2023/146-74e0c851.webp)

Considere que os números colocados nos vértices do triângulo estejam em progressão aritmética de razão igual a 2.
Nas condições propostas, quais as possíveis soluções para as somas dos números que formam os lados do triângulo?', updated_at = now() where code = 'ENEM-2023-146';
commit;
