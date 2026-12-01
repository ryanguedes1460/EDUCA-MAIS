// Infrações, penalidades e pontuação: questões AUTORAIS da Educa Mais.
// Parte escrita à mão + uma tabela de infrações (natureza conforme o CTB, com as alterações das
// Leis nº 13.281/2016 e nº 14.071/2020) que vira questões "qual é a natureza desta infração?".
export const NATUREZAS = ['leve', 'média', 'grave', 'gravíssima'];
// [conduta, natureza, artigo, observação para a explicação]
export const TABELA = [
  ['avançar o sinal vermelho do semáforo ou o de parada obrigatória', 'gravíssima', 'art. 208', ''],
  ['dirigir sem possuir CNH, Permissão para Dirigir ou ACC', 'gravíssima', 'art. 162, I', 'A multa é multiplicada por três.'],
  ['deixar o condutor ou o passageiro de usar o cinto de segurança', 'grave', 'art. 167', 'Retenção do veículo até a colocação do cinto.'],
  ['dirigir segurando ou manuseando telefone celular', 'gravíssima', 'art. 252, parágrafo único', ''],
  ['dirigir usando fones nos ouvidos conectados a aparelhagem sonora ou a celular', 'média', 'art. 252, VI', ''],
  ['dirigir com o braço do lado de fora do veículo', 'média', 'art. 252, I', ''],
  ['estacionar em fila dupla', 'grave', 'art. 181, XI', 'Remoção do veículo.'],
  ['estacionar sobre a calçada (passeio) ou sobre a faixa de pedestres', 'grave', 'art. 181, VIII', 'Remoção do veículo.'],
  ['estacionar nas esquinas, a menos de 5 m do alinhamento da via transversal', 'média', 'art. 181, I', ''],
  ['estacionar afastado da guia da calçada de 50 cm a 1 m', 'leve', 'art. 181, II', ''],
  ['estacionar em vaga de idoso ou de pessoa com deficiência sem a credencial', 'gravíssima', 'art. 181, XX', ''],
  ['transitar pelo acostamento, calçada, ciclovia ou canteiro central', 'gravíssima', 'art. 193', 'A multa é multiplicada por três.'],
  ['ultrapassar pela direita (fora das exceções previstas)', 'média', 'art. 199', ''],
  ['ultrapassar pela contramão em local com linha contínua', 'gravíssima', 'art. 203, V', 'A multa é multiplicada por cinco.'],
  ['deixar de dar preferência ao pedestre na faixa sem semáforo', 'gravíssima', 'art. 214, I', ''],
  ['deixar de dar passagem a ambulância ou bombeiros em serviço de urgência', 'gravíssima', 'art. 189', ''],
  ['fazer retorno em local proibido pela sinalização', 'gravíssima', 'art. 206, I', ''],
  ['converter à direita ou à esquerda em local proibido pela sinalização', 'grave', 'art. 207', ''],
  ['transitar em velocidade até 20% acima da máxima permitida', 'média', 'art. 218, I', ''],
  ['transitar em velocidade de 20% a 50% acima da máxima permitida', 'grave', 'art. 218, II', ''],
  ['transitar em velocidade mais de 50% acima da máxima permitida', 'gravíssima', 'art. 218, III', 'Multa multiplicada por três e suspensão do direito de dirigir.'],
  ['transitar em velocidade inferior à metade da máxima da via, sem motivo', 'média', 'art. 219', ''],
  ['usar a buzina entre 22 h e 6 h', 'leve', 'art. 227, III', ''],
  ['atirar do veículo objetos ou substâncias na via', 'média', 'art. 172', ''],
  ['dirigir sem atenção ou sem os cuidados indispensáveis à segurança', 'leve', 'art. 169', ''],
  ['usar o farol alto em vias com iluminação pública', 'leve', 'art. 224', ''],
  ['conduzir motocicleta sem capacete de segurança', 'gravíssima', 'art. 244, I', 'Suspensão do direito de dirigir.'],
  ['transportar criança sem observar as normas de segurança (cadeirinha)', 'gravíssima', 'art. 168', ''],
  ['dirigir sob a influência de álcool', 'gravíssima', 'art. 165', 'Multa multiplicada por dez e suspensão do direito de dirigir por 12 meses.'],
  ['recusar-se a fazer o teste do etilômetro (bafômetro)', 'gravíssima', 'art. 165-A', 'Multa multiplicada por dez e suspensão do direito de dirigir por 12 meses.'],
  ['parar sobre a faixa de pedestres na mudança de sinal luminoso', 'média', 'art. 183', ''],
  ['deixar de guardar 1,50 m de distância lateral ao ultrapassar bicicleta', 'média', 'art. 201', ''],
  ['disputar corrida (racha) em via pública', 'gravíssima', 'art. 173', 'Multa multiplicada por dez e suspensão do direito de dirigir.'],
  ['conduzir veículo sem estar registrado e devidamente licenciado', 'gravíssima', 'art. 230, V', 'Remoção do veículo.'],
  ['deixar de prestar socorro à vítima, podendo fazê-lo', 'gravíssima', 'art. 176, I', 'Multa multiplicada por cinco e suspensão do direito de dirigir.']
];

export default [
  { subject: 'Infrações e Penalidades', topic: 'Pontuação e valores das multas', questoes: [
    [1, 'Pelo CTB, uma infração gravíssima soma no prontuário do condutor:', ['7 pontos', '5 pontos', '4 pontos', '3 pontos'], 'Pontuação: leve 3, média 4, grave 5 e gravíssima 7 pontos.', 'CTB, art. 259'],
    [1, 'Uma infração leve soma:', ['3 pontos', '4 pontos', '5 pontos', '7 pontos'], 'Leve: 3 pontos. Média: 4. Grave: 5. Gravíssima: 7.', 'CTB, art. 259'],
    [2, 'Uma infração grave soma:', ['5 pontos', '7 pontos', '4 pontos', '3 pontos'], 'Pelo art. 259 do CTB: gravíssima soma 7 pontos, grave 5, média 4 e leve 3.', 'CTB, art. 259'],
    [2, 'Uma infração média soma:', ['4 pontos', '3 pontos', '5 pontos', '7 pontos'], 'Pelo art. 259 do CTB: gravíssima soma 7 pontos, grave 5, média 4 e leve 3.', 'CTB, art. 259'],
    [3, 'O valor da multa de uma infração gravíssima, sem fator multiplicador, é de:', ['R$ 293,47', 'R$ 195,23', 'R$ 130,16', 'R$ 88,38'], 'Valores do art. 258 (Lei nº 13.281/2016): leve R$ 88,38; média R$ 130,16; grave R$ 195,23; gravíssima R$ 293,47.', 'CTB, art. 258'],
    [3, 'O valor da multa de uma infração média é de:', ['R$ 130,16', 'R$ 88,38', 'R$ 195,23', 'R$ 293,47'], 'Pelo art. 258 do CTB, a multa média é de R$ 130,16. As outras: leve R$ 88,38, grave R$ 195,23 e gravíssima R$ 293,47.', 'CTB, art. 258'],
    [4, 'Pelas regras da Lei nº 14.071/2020, o condutor que, em 12 meses, somar pontos tendo DUAS ou mais infrações gravíssimas terá o direito de dirigir suspenso ao atingir:', ['20 pontos', '30 pontos', '40 pontos', '10 pontos'], 'Limites em 12 meses: 20 pontos com duas ou mais gravíssimas; 30 pontos com uma gravíssima; 40 pontos sem nenhuma gravíssima.', 'CTB, art. 261, I'],
    [4, 'Se, nos 12 meses, o condutor não tiver nenhuma infração gravíssima, a suspensão do direito de dirigir por pontos ocorre ao atingir:', ['40 pontos', '20 pontos', '30 pontos', '50 pontos'], 'Sem gravíssimas, o limite é de 40 pontos em 12 meses.', 'CTB, art. 261, I, c'],
    [4, 'Com exatamente UMA infração gravíssima nos últimos 12 meses, o limite de pontos para suspensão é de:', ['30 pontos', '20 pontos', '40 pontos', '25 pontos'], 'Com uma gravíssima, o limite é de 30 pontos em 12 meses.', 'CTB, art. 261, I, b']
  ] },
  { subject: 'Infrações e Penalidades', topic: 'Penalidades e medidas administrativas', questoes: [
    [2, 'São exemplos de PENALIDADES previstas no CTB:', ['advertência por escrito, multa, suspensão do direito de dirigir e cassação da CNH', 'retenção e remoção do veículo', 'recolhimento do documento e transbordo da carga', 'teste de bafômetro e vistoria'], 'Penalidades são aplicadas pela autoridade de trânsito (art. 256). Retenção, remoção e recolhimento são medidas administrativas (art. 269).', 'CTB, arts. 256 e 269'],
    [2, 'São exemplos de MEDIDAS ADMINISTRATIVAS:', ['retenção do veículo, remoção do veículo e recolhimento do documento de habilitação', 'multa e advertência por escrito', 'cassação da CNH', 'frequência obrigatória em curso de reciclagem como pena criminal'], 'As medidas administrativas, como retenção e remoção, buscam corrigir a irregularidade na hora.', 'CTB, art. 269'],
    [3, 'A penalidade de suspensão do direito de dirigir, na primeira vez, será aplicada por um prazo de:', ['6 meses a 1 ano', '1 a 5 anos', '30 a 60 dias', '2 a 5 anos'], 'Pela Lei nº 14.071/2020, a suspensão é de 6 meses a 1 ano e, na reincidência em 12 meses, de 8 meses a 2 anos.', 'CTB, art. 261, § 1º'],
    [3, 'Para voltar a dirigir após a suspensão, o condutor deve:', ['cumprir o prazo e fazer o curso de reciclagem', 'apenas pagar as multas', 'tirar uma nova CNH desde o início', 'esperar 5 anos'], 'Após cumprir a suspensão, é obrigatório o curso de reciclagem para ter o documento de volta.', 'CTB, arts. 261, § 2º, e 268'],
    [3, 'A cassação do documento de habilitação ocorre, por exemplo, quando o condutor:', ['dirige qualquer veículo estando com o direito de dirigir suspenso', 'recebe a primeira multa leve', 'esquece o CRLV em casa', 'atrasa o licenciamento por um dia'], 'Dirigir com o direito de dirigir suspenso leva à cassação. Depois de 2 anos, é possível pedir nova habilitação, refazendo os exames.', 'CTB, art. 263'],
    [3, 'A penalidade de advertência por escrito pode substituir a multa quando a infração for:', ['leve ou média, e o condutor não tiver cometido nenhuma outra infração nos últimos 12 meses', 'gravíssima', 'grave, em qualquer caso', 'cometida por condutor com a Permissão para Dirigir'], 'Pela Lei nº 14.071/2020, a advertência por escrito é imposta à infração leve ou média quando o infrator não cometeu nenhuma outra infração nos últimos 12 meses.', 'CTB, art. 267'],
    [2, 'O prazo para o órgão de trânsito expedir a notificação da autuação, depois da infração, é de até:', ['30 dias', '1 ano', '5 anos', '7 dias'], 'Se a notificação da autuação não for expedida em até 30 dias, o auto de infração é arquivado.', 'CTB, art. 281, parágrafo único, II']
  ] }
];
