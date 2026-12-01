// Coleção 2.4, segunda leva: reforça 1º ano, 8º e 9º anos, Arte, Educação Física e mais questões de Ciências,
// Português e Humanas. Questões autorais escritas à mão.
import { bloco } from './base.mjs';

export default [
  // ---------------- 1º e 2º anos (alfabetização e primeiros números) ----------------
  bloco('Português', ['Alfabetização', 'Letras e palavras'], 'Análise linguística/semiótica', [
    [1, 1, 'Qual palavra começa com a mesma letra de "BOLA"?', ['BONECA', 'CASA', 'DADO', 'PATO', 'FACA'], 'BOLA e BONECA começam com a letra B.'],
    [1, 1, 'Qual é a primeira letra do alfabeto?', ['A', 'B', 'Z', 'E', 'O'], 'O alfabeto começa com A, B, C, D, E...'],
    [1, 1, 'Quantas letras tem a palavra "SOL"?', ['3', '2', '4', '5', '1'], 'S-O-L: são 3 letras.'],
    [1, 1, 'Qual destas palavras rima com "CANETA"?', ['BORBOLETA', 'JANELA', 'CADEIRA', 'MESA', 'LIVRO'], 'CaNETA e borboLETA terminam com o mesmo som (-eta).'],
    [1, 1, 'Qual destas letras é uma vogal?', ['E', 'B', 'T', 'M', 'R'], 'As vogais são A, E, I, O, U. As outras letras são consoantes.'],
    [2, 1, 'Qual palavra está escrita com letra inicial maiúscula porque é um nome próprio?', ['Maria', 'mesa', 'gato', 'escola', 'flor'], 'Nomes de pessoas, cidades e países (nomes próprios) começam com letra maiúscula.'],
    [2, 1, 'Coloque em ordem alfabética: uva, abacate, manga. A primeira palavra será:', ['abacate', 'manga', 'uva', 'nenhuma', 'todas empatadas'], 'Pela primeira letra: A (abacate), M (manga), U (uva).']
  ]),
  bloco('Matemática', ['Números e operações', 'Contagem e números até 100'], 'Números', [
    [1, 1, 'Quanto é 2 + 3?', ['5', '4', '6', '23', '1'], 'Juntando 2 com 3 temos 5. Conte nos dedos: 3, 4, 5.'],
    [1, 1, 'Qual número vem logo depois do 19?', ['20', '18', '21', '10', '91'], 'Depois do 19 vem o 20 (2 dezenas).'],
    [1, 1, 'Pedro tinha 5 balas e comeu 2. Quantas balas sobraram?', ['3', '7', '2', '5', '4'], '5 − 2 = 3. Tirar é subtrair.'],
    [1, 1, 'Qual número é MAIOR?', ['15', '9', '12', '7', '11'], '15 é o maior: tem 1 dezena e 5 unidades.'],
    [2, 1, 'Uma dúzia de ovos tem quantos ovos?', ['12', '10', '6', '24', '20'], 'Uma dúzia = 12. Meia dúzia = 6.'],
    [2, 1, 'Qual é o dobro de 8?', ['16', '10', '4', '18', '88'], 'Dobro é duas vezes: 8 + 8 = 16.'],
    [2, 1, 'Qual é a metade de 10?', ['5', '20', '2', '8', '4'], 'Metade é dividir em 2 partes iguais: 10 ÷ 2 = 5.'],
    [3, 1, 'Qual número é ímpar?', ['17', '12', '20', '34', '8'], 'Números ímpares terminam em 1, 3, 5, 7 ou 9. 17 termina em 7.']
  ]),
  bloco('Ciências', ['Vida e evolução', 'Seres vivos e ambiente'], 'Vida e evolução', [
    [1, 1, 'Qual destes animais vive principalmente na água?', ['peixe', 'cachorro', 'galinha', 'cavalo', 'gato'], 'O peixe respira por brânquias e vive na água.'],
    [1, 1, 'Qual parte do corpo usamos para ouvir?', ['orelhas', 'olhos', 'nariz', 'mãos', 'pés'], 'A audição acontece pelas orelhas (ouvidos).'],
    [2, 1, 'O que a semente precisa para germinar (começar a crescer)?', ['água, ar e temperatura adequada', 'apenas escuridão total e frio', 'somente sal', 'plástico e areia seca', 'apenas vento'], 'Com água, ar e temperatura adequada, a semente germina. A luz fica importante depois, quando a planta começa a fazer fotossíntese.']
  ]),

  // ---------------- Português 8º e 9º anos ----------------
  bloco('Português', ['Sintaxe', 'Período composto'], 'Análise linguística/semiótica', [
    [9, 3, 'Em "Estudei bastante, por isso fui aprovado", a oração destacada "por isso fui aprovado" é coordenada:', ['conclusiva', 'adversativa', 'aditiva', 'explicativa', 'alternativa'], '"Por isso" (= portanto) introduz uma conclusão do fato anterior.'],
    [9, 3, 'Em "Ele não veio à festa porque estava doente", a oração "porque estava doente" expressa:', ['causa', 'consequência', 'finalidade', 'condição', 'concessão'], 'A oração subordinada adverbial causal explica o motivo de ele não ter vindo.'],
    [9, 3, 'Em "Quero que você venha", a oração "que você venha" funciona como:', ['objeto direto do verbo querer (oração subordinada substantiva objetiva direta)', 'sujeito do verbo querer', 'adjunto adverbial de tempo', 'aposto do pronome', 'oração coordenada aditiva'], 'Quem quer, quer algo: "que você venha" = isso. É oração substantiva objetiva direta, introduzida pela conjunção integrante "que".'],
    [8, 2, 'Em "Fui ao mercado e comprei frutas", as orações estão ligadas por uma conjunção que indica:', ['adição', 'oposição', 'conclusão', 'explicação', 'alternância'], '"E" é conjunção coordenativa aditiva: soma as ações.'],
    [9, 3, 'Assinale a frase com pontuação correta.', ['Ana, a minha prima, chegou ontem de Belém.', 'Ana a minha prima, chegou ontem de Belém.', 'Ana, a minha prima chegou, ontem de Belém.', 'Ana a minha, prima chegou ontem de Belém.', 'Ana, a minha prima chegou ontem, de Belém.'], 'O aposto "a minha prima" explica quem é Ana e deve ficar entre vírgulas. Não se separa o sujeito do verbo por uma só vírgula.']
  ]),
  bloco('Português', ['Leitura e interpretação', 'Argumentação'], 'Leitura', [
    [8, 2, 'Em um artigo de opinião, a frase "Segundo o IBGE, 7% da população com 15 anos ou mais não sabe ler e escrever" é um argumento do tipo:', ['dados estatísticos (argumento por evidência)', 'argumento de autoridade religiosa', 'opinião sem fundamento', 'narração de ficção', 'pergunta retórica'], 'Dados de fonte confiável dão credibilidade ao texto argumentativo.'],
    [9, 3, 'Na redação do ENEM, a proposta de intervenção deve:', ['apresentar ação, agente, meio/modo, finalidade e detalhamento, respeitando os direitos humanos', 'ser uma pergunta sem resposta', 'trazer apenas uma crítica ao governo', 'repetir o tema com outras palavras', 'conter uma história em primeira pessoa'], 'A competência 5 avalia a proposta de intervenção completa e que respeite os direitos humanos.'],
    [9, 3, 'Em uma notícia, o título "Chuva forte alaga ruas do centro" usa o verbo no presente para:', ['dar ideia de atualidade e proximidade do fato', 'indicar que o fato ainda vai acontecer', 'mostrar opinião do jornalista', 'narrar uma lenda antiga', 'dar uma ordem ao leitor'], 'Manchetes costumam usar o presente para tornar o fato mais atual e direto, mesmo tendo ocorrido no passado recente.']
  ]),

  // ---------------- Ciências 8º e 9º anos ----------------
  bloco('Ciências', ['Matéria e energia', 'Química no 9º ano'], 'Matéria e energia', [
    [9, 2, 'O número atômico de um elemento químico corresponde ao número de:', ['prótons no núcleo', 'nêutrons no núcleo', 'moléculas', 'camadas eletrônicas', 'isótopos'], 'O número atômico (Z) identifica o elemento: todo átomo de carbono tem 6 prótons, por exemplo.'],
    [9, 2, 'Na tabela periódica, os elementos de uma mesma coluna (família ou grupo) têm:', ['propriedades químicas semelhantes', 'a mesma massa', 'o mesmo número de prótons', 'sempre o mesmo estado físico', 'a mesma cor'], 'Elementos da mesma família têm o mesmo número de elétrons na camada de valência, por isso reagem de modo parecido.'],
    [9, 3, 'A fórmula H₂O indica que uma molécula de água tem:', ['2 átomos de hidrogênio e 1 de oxigênio', '2 átomos de oxigênio e 1 de hidrogênio', '1 átomo de hidrogênio e 1 de oxigênio', '2 moléculas de hidrogênio e 2 de oxigênio', 'hidrogênio e ozônio'], 'O índice 2 se refere ao H; o O, sem índice, aparece 1 vez.'],
    [9, 3, 'Segundo a Lei de Lavoisier, em uma reação em recipiente fechado:', ['a massa total dos reagentes é igual à massa total dos produtos', 'a massa dos produtos é sempre maior', 'a matéria desaparece', 'só os gases têm massa', 'os átomos se transformam em outros elementos'], '"Na natureza nada se cria, nada se perde, tudo se transforma": os átomos se reorganizam, mas a massa total se conserva.']
  ]),
  bloco('Ciências', ['Matéria e energia', 'Física no 9º ano'], 'Matéria e energia', [
    [9, 2, 'A densidade de um objeto de 200 g e volume de 50 cm³ é:', ['4 g/cm³', '250 g/cm³', '0,25 g/cm³', '150 g/cm³', '10.000 g/cm³'], 'd = m/V = 200 g ÷ 50 cm³ = 4 g/cm³. Como é maior que a da água (1 g/cm³), o objeto afunda.'],
    [9, 2, 'Um objeto flutua na água quando:', ['sua densidade média é menor que a da água', 'é muito pesado', 'é feito de metal maciço', 'é muito grande', 'é colorido'], 'Corpos menos densos que o líquido flutuam. Navios de aço flutuam porque o casco cheio de ar deixa a densidade média baixa.'],
    [8, 2, 'Os ímãs atraem objetos feitos de:', ['ferro', 'plástico', 'madeira', 'vidro', 'papel'], 'Ferro, níquel e cobalto são atraídos por ímãs (materiais ferromagnéticos).'],
    [8, 2, 'Em um circuito simples com pilha, fio e lâmpada, a lâmpada acende quando:', ['o circuito está fechado, permitindo a passagem de corrente elétrica', 'o fio está cortado', 'a pilha está desligada do fio', 'a lâmpada está fora do circuito', 'o fio é de borracha'], 'A corrente só circula em um caminho fechado entre os polos da pilha.']
  ]),
  bloco('Ciências', ['Vida e evolução', 'Reprodução e hereditariedade'], 'Vida e evolução', [
    [8, 2, 'A reprodução em que há união de gametas (espermatozoide e óvulo) é chamada:', ['sexuada', 'assexuada', 'brotamento', 'divisão binária', 'regeneração'], 'Na reprodução sexuada, a fecundação une gametas e gera variabilidade genética nos descendentes.'],
    [8, 2, 'Plantar um pedaço do caule da mandioca (maniva) para obter uma nova planta é um exemplo de reprodução:', ['assexuada (vegetativa)', 'sexuada', 'por sementes', 'por esporos de fungos', 'por fecundação cruzada'], 'A nova planta vem de uma parte da planta-mãe, sem gametas: é clone dela.'],
    [9, 3, 'Uma característica determinada por um gene recessivo só se manifesta quando o indivíduo tem:', ['duas cópias do alelo recessivo (aa)', 'apenas uma cópia do alelo recessivo (Aa)', 'nenhuma cópia do alelo recessivo', 'dois alelos dominantes (AA)', 'cromossomos a mais'], 'O alelo dominante (A) "esconde" o recessivo. Só o homozigoto recessivo (aa) mostra a característica.']
  ]),

  // ---------------- História e Geografia (anos iniciais e finais) ----------------
  bloco('História', ['Tempo e fontes históricas', 'Comunidade e cultura'], 'Mundo pessoal: eu, meu lugar no mundo', [
    [2, 1, 'Festas juninas, com quadrilha, fogueira e comidas de milho, são uma tradição muito forte em qual região do Brasil?', ['Nordeste', 'Sul', 'só no exterior', 'nenhuma região', 'apenas em Brasília'], 'O São João é celebrado em todo o país, mas é especialmente forte no Nordeste, em cidades como Caruaru e Campina Grande.'],
    [3, 1, 'O Bumba meu boi, patrimônio cultural do Brasil, é uma manifestação muito tradicional no estado do:', ['Maranhão', 'Rio Grande do Sul', 'Paraná', 'Santa Catarina', 'Acre'], 'O Complexo Cultural do Bumba meu boi do Maranhão é reconhecido como patrimônio cultural do Brasil e da humanidade.'],
    [5, 2, 'Povos africanos trazidos ao Brasil contribuíram para a cultura brasileira com:', ['ritmos como o samba, a capoeira, palavras e pratos como o acarajé', 'apenas a língua inglesa', 'a invenção da neve', 'nenhuma contribuição', 'apenas a arquitetura gótica'], 'A cultura afro-brasileira está na música, na dança, na religião, na culinária e no vocabulário.']
  ]),
  bloco('Geografia', ['Brasil: território e regiões', 'Paisagem e lugar'], 'O sujeito e seu lugar no mundo', [
    [1, 1, 'Qual destes elementos é natural (não foi construído pelo ser humano)?', ['um rio', 'uma ponte', 'uma rua', 'um prédio', 'uma praça'], 'Rios, montanhas e florestas são elementos naturais. Pontes, ruas e prédios são elementos culturais (construídos).'],
    [3, 1, 'Na zona urbana encontramos principalmente:', ['ruas, prédios, comércio e grande concentração de pessoas', 'grandes plantações e pastos', 'apenas florestas', 'só rios e lagos', 'apenas fazendas'], 'Zona urbana é a cidade; zona rural é o campo.'],
    [8, 2, 'O MERCOSUL é um bloco econômico formado inicialmente por:', ['Brasil, Argentina, Uruguai e Paraguai', 'Brasil, Estados Unidos e México', 'Chile, Peru e Colômbia', 'Portugal, Espanha e França', 'China, Japão e Coreia do Sul'], 'Criado em 1991 pelo Tratado de Assunção, o MERCOSUL busca facilitar o comércio entre os países-membros.'],
    [8, 2, 'A América é dividida, do ponto de vista físico, em:', ['América do Norte, América Central e América do Sul', 'América Latina e América Anglo-Saxônica apenas', 'América Oriental e Ocidental', 'América Tropical e Polar', 'quatro partes iguais'], 'Fisicamente: Norte, Central e Sul. A divisão em América Latina e Anglo-Saxônica é histórico-cultural.'],
    [9, 3, 'A União Europeia é um exemplo de bloco econômico porque:', ['integra países com livre circulação de mercadorias, serviços, capitais e pessoas, e muitos usam uma moeda comum (o euro)', 'reúne apenas países da Ásia', 'proíbe o comércio entre os membros', 'é uma empresa privada', 'é um país único com um só presidente'], 'A UE é o bloco com maior grau de integração, chegando à união monetária na zona do euro.']
  ]),

  // ---------------- Arte e Educação Física (BNCC) ----------------
  bloco('Artes', ['Artes visuais', 'Elementos da linguagem visual'], 'Artes visuais', [
    [3, 1, 'Misturando as cores amarelo e azul, obtemos:', ['verde', 'laranja', 'roxo', 'marrom', 'rosa'], 'Na mistura de pigmentos, amarelo + azul = verde; amarelo + vermelho = laranja; azul + vermelho = roxo.'],
    [5, 2, 'As cores primárias (dos pigmentos tradicionais) são:', ['vermelho, amarelo e azul', 'verde, laranja e roxo', 'preto, branco e cinza', 'rosa, marrom e bege', 'azul, verde e preto'], 'As primárias não são obtidas pela mistura de outras. Misturando duas delas, obtemos as secundárias.'],
    [7, 2, 'A pintora brasileira Tarsila do Amaral, autora de "Abaporu", fez parte do:', ['Modernismo', 'Barroco', 'Renascimento', 'Impressionismo francês', 'Arte rupestre'], 'Abaporu (1928) inspirou o Movimento Antropofágico, proposto por Oswald de Andrade.'],
    [6, 2, 'As pinturas feitas em paredes de cavernas na Pré-história, como as da Serra da Capivara (PI), são chamadas de:', ['arte rupestre', 'arte digital', 'grafite urbano', 'arte barroca', 'mosaico bizantino'], 'A Serra da Capivara, no Piauí, tem um dos maiores conjuntos de pinturas rupestres das Américas.'],
    [8, 2, 'O artista mineiro Aleijadinho, que esculpiu os profetas de Congonhas, é um dos grandes nomes do:', ['Barroco brasileiro', 'Modernismo', 'Cubismo', 'Romantismo', 'Arte contemporânea digital'], 'Antônio Francisco Lisboa, o Aleijadinho, atuou em Minas Gerais no século XVIII.']
  ]),
  bloco('Artes', ['Música e dança', 'Linguagens artísticas'], 'Música', [
    [4, 1, 'O frevo, dança e ritmo de muita energia, com sombrinhas coloridas, é típico do carnaval de:', ['Pernambuco', 'Rio Grande do Sul', 'Amazonas', 'Santa Catarina', 'Goiás'], 'O frevo, de Recife e Olinda, é Patrimônio Cultural Imaterial da Humanidade pela UNESCO.'],
    [6, 2, 'Em música, o som "grave" ou "agudo" se refere à:', ['altura do som (frequência)', 'intensidade (volume)', 'duração', 'timbre de um só instrumento', 'letra da canção'], 'Altura: grave × agudo (frequência). Intensidade: forte × fraco (volume). Timbre: o que diferencia uma voz ou instrumento de outro.']
  ]),
  bloco('Educação Física', ['Práticas corporais', 'Esportes, jogos e saúde'], 'Esportes', [
    [3, 1, 'Antes de começar uma atividade física intensa, é importante:', ['fazer aquecimento', 'comer muito', 'ficar parado por uma hora', 'tomar refrigerante', 'dormir'], 'O aquecimento prepara músculos, articulações e coração, reduzindo o risco de lesões.'],
    [5, 1, 'No futebol, cada time começa a partida com quantos jogadores em campo?', ['11', '5', '6', '9', '7'], 'Futebol de campo: 11 por equipe (incluindo o goleiro). Futsal: 5; vôlei: 6; basquete: 5.'],
    [6, 2, 'A capoeira, reconhecida como patrimônio cultural, é uma prática que combina:', ['luta, dança, música e jogo, com origem afro-brasileira', 'apenas corrida de longa distância', 'natação e mergulho', 'ginástica artística olímpica', 'xadrez e damas'], 'A roda de capoeira tem berimbau, cânticos e movimentos de ataque e esquiva. É Patrimônio Cultural Imaterial da Humanidade.'],
    [8, 2, 'Para a saúde, a Organização Mundial da Saúde recomenda que crianças e adolescentes façam atividade física moderada a vigorosa por, em média:', ['60 minutos por dia', '10 minutos por semana', '5 horas seguidas uma vez por mês', 'nenhum tempo', 'apenas aos finais de semana, 15 minutos'], 'A recomendação da OMS para 5 a 17 anos é de pelo menos 60 minutos diários, em média, de atividade moderada a vigorosa.'],
    [9, 2, 'No vôlei, cada equipe pode tocar na bola, no máximo, quantas vezes antes de passá-la para o outro lado (sem contar o toque do bloqueio)?', ['3', '2', '4', '5', '1'], 'São até 3 toques por equipe (geralmente recepção, levantamento e ataque).']
  ]),
  bloco('Espanhol', ['Língua espanhola', 'Vocabulário e leitura'], 'Conhecimentos linguísticos', [
    [8, 2, 'Em espanhol, a palavra "embarazada" significa:', ['grávida', 'envergonhada', 'embaraçada', 'embrulhada', 'atrasada'], 'Falso amigo: "embarazada" = grávida. Envergonhada = "avergonzada".'],
    [8, 2, 'Em espanhol, "exquisito" significa:', ['delicioso, muito saboroso', 'estranho', 'esquisito, feio', 'esquecido', 'escondido'], 'Falso amigo: "exquisito" = delicioso. "Esquisito" em português = "raro" ou "extraño".'],
    ['ENEM', 3, 'Em um cartaz em espanhol lê-se: "Prohibido el paso a personas ajenas a la obra". O aviso informa que:', ['só pessoas que trabalham na obra podem passar', 'todos podem visitar a obra', 'a obra está à venda', 'é proibido trabalhar na obra', 'a obra foi concluída'], '"Personas ajenas a la obra" = pessoas que não têm relação com a obra. O acesso é restrito aos trabalhadores.']
  ]),

  // ---------------- Médio/ENEM: mais contexto ----------------
  bloco('Matemática', ['Trigonometria', 'Trigonometria no triângulo retângulo'], 'Matemática e suas Tecnologias', [
    ['EM', 3, 'Uma rampa forma ângulo de 30° com o chão e tem 10 m de comprimento. A altura que ela atinge é (sen 30° = 0,5):', ['5 m', '10 m', '8,66 m', '20 m', '2,5 m'], 'sen 30° = altura / hipotenusa → altura = 10 × 0,5 = 5 m.'],
    ['ENEM', 3, 'Uma pessoa a 20 m de um prédio vê seu topo sob um ângulo de 45°. Desprezando a altura dos olhos, a altura do prédio é:', ['20 m', '10 m', '40 m', '28 m', '14 m'], 'tg 45° = 1 = altura / 20 → altura = 20 m.']
  ]),
  bloco('Matemática', ['Probabilidade', 'Probabilidade condicional e eventos'], 'Matemática e suas Tecnologias', [
    ['EM', 3, 'Ao lançar um dado comum de 6 faces, qual é a probabilidade de sair um número par OU maior que 4?', ['2/3', '1/2', '5/6', '1/3', '1/6'], 'Pares: {2, 4, 6}. Maiores que 4: {5, 6}. União: {2, 4, 5, 6} = 4 de 6 = 2/3.'],
    ['ENEM', 4, 'Em uma cidade, 2% das pessoas têm certa doença. Um teste dá positivo para 90% dos doentes e para 5% dos saudáveis. Em 1.000 pessoas testadas, quantos resultados positivos são esperados?', ['67', '20', '18', '49', '90'], 'Doentes: 20 → positivos: 18. Saudáveis: 980 → falsos positivos: 49. Total: 18 + 49 = 67. Note que a maioria dos positivos é falso positivo.']
  ]),
  bloco('Física', ['Termologia', 'Calor e temperatura'], 'Ciências da Natureza e suas Tecnologias', [
    ['EM', 2, 'Uma temperatura de 25 °C corresponde, na escala Kelvin, a:', ['298 K', '248 K', '25 K', '77 K', '−248 K'], 'T(K) = T(°C) + 273 = 25 + 273 = 298 K.'],
    ['ENEM', 3, 'Garrafas térmicas mantêm a temperatura do líquido porque a parede dupla com vácuo e a superfície espelhada dificultam, respectivamente:', ['a condução/convecção e a irradiação', 'apenas a irradiação', 'a evaporação e a fusão', 'a reflexão e a refração', 'a dilatação e a contração'], 'Sem matéria (vácuo) não há condução nem convecção. O espelhamento reflete a radiação térmica.']
  ]),
  bloco('Biologia', ['Citologia', 'Fotossíntese e respiração'], 'Ciências da Natureza e suas Tecnologias', [
    ['EM', 2, 'Na fotossíntese, as plantas usam a energia luminosa para produzir glicose a partir de:', ['gás carbônico e água, liberando oxigênio', 'oxigênio e glicose, liberando gás carbônico', 'nitrogênio e sal', 'água e oxigênio, liberando metano', 'gás carbônico e oxigênio, liberando água apenas'], '6 CO₂ + 6 H₂O + luz → C₆H₁₂O₆ + 6 O₂. Ocorre nos cloroplastos.'],
    ['ENEM', 3, 'Durante a noite, uma planta em um quarto fechado:', ['continua respirando, consome O₂ e libera CO₂, mas não faz fotossíntese', 'faz fotossíntese mais intensa', 'para todas as atividades', 'libera oxigênio em grande quantidade', 'absorve apenas nitrogênio'], 'A respiração celular ocorre dia e noite; a fotossíntese depende de luz. Ainda assim, o consumo de O₂ por uma planta é pequeno.']
  ]),
  bloco('Química', ['Química ambiental', 'Poluição e chuva ácida'], 'Ciências da Natureza e suas Tecnologias', [
    ['ENEM', 3, 'A chuva ácida está associada principalmente à emissão de:', ['óxidos de enxofre e de nitrogênio, que reagem com a água da atmosfera', 'gás oxigênio pelas florestas', 'vapor de água dos oceanos', 'gás hélio', 'gás nitrogênio (N₂) puro do ar'], 'SO₂ e NOₓ, emitidos por indústrias e veículos, formam ácidos (como H₂SO₄ e HNO₃) na atmosfera.'],
    ['EM', 2, 'O descarte de pilhas e baterias no lixo comum é prejudicial porque elas podem conter:', ['metais pesados, como mercúrio, chumbo e cádmio, que contaminam solo e água', 'apenas papel', 'açúcar e água', 'oxigênio puro', 'apenas plástico biodegradável'], 'Metais pesados se acumulam nas cadeias alimentares (bioacumulação). O descarte deve ser feito em pontos de coleta.']
  ]),
  bloco('Sociologia', ['Cultura e sociedade', 'Cultura, etnocentrismo e cidadania'], 'Ciências Humanas e suas Tecnologias', [
    ['EM', 2, 'Julgar os costumes de outros povos como inferiores, tomando a própria cultura como padrão, é o que se chama de:', ['etnocentrismo', 'relativismo cultural', 'aculturação', 'multiculturalismo', 'cidadania'], 'O relativismo cultural, ao contrário, procura compreender cada cultura a partir de seus próprios valores.'],
    ['ENEM', 3, 'O conceito de "racismo estrutural" indica que:', ['o racismo está presente no funcionamento das instituições e nas relações sociais, e não apenas em atitudes individuais', 'o racismo só existe em leis antigas já revogadas', 'apenas pessoas mal-educadas são racistas', 'o racismo é um fenômeno exclusivamente biológico', 'o racismo foi extinto com a Lei Áurea'], 'Desigualdades no acesso a emprego, renda, educação e segurança mostram que o racismo se reproduz pelas estruturas sociais.']
  ]),
  bloco('Filosofia', ['Filosofia moderna', 'Racionalismo, empirismo e ética'], 'Ciências Humanas e suas Tecnologias', [
    ['EM', 2, 'A frase "Penso, logo existo" é de:', ['René Descartes', 'John Locke', 'Karl Marx', 'Platão', 'Jean-Paul Sartre'], 'Descartes, racionalista, buscou uma verdade indubitável pela dúvida metódica.'],
    ['EM', 3, 'Para os empiristas, como John Locke, o conhecimento:', ['vem da experiência sensível; a mente ao nascer é como uma "tábula rasa"', 'é inato e independe da experiência', 'vem apenas da revelação religiosa', 'é impossível de ser alcançado', 'depende só da intuição matemática'], 'O empirismo se opõe ao racionalismo, que valoriza ideias inatas e a razão.'],
    ['ENEM', 3, 'Para Kant, agir moralmente é agir segundo o imperativo categórico, que exige:', ['agir de modo que a regra da sua ação possa valer como lei universal', 'buscar sempre o próprio prazer', 'seguir apenas os costumes da maioria', 'agir conforme as consequências vantajosas', 'obedecer a qualquer ordem do governante'], 'A moral kantiana é do dever: uma ação é correta se sua máxima pudesse ser seguida por todos, tratando as pessoas como fins, nunca só como meios.']
  ])
];
