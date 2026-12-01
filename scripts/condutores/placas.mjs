// Placas de trânsito desenhadas pela Educa Mais (SVG autoral, sem copiar imagens de terceiros),
// seguindo cores, formas e significados do Manual Brasileiro de Sinalização de Trânsito (CONTRAN).
// Cada placa vira conteudo/placas/<arquivo>.svg e pode ser usada no enunciado de uma questão:
//   ![Placa R-1](conteudo/placas/r-1.svg)
const RED = '#c8102e', YEL = '#f5c400', BLK = '#111', WHT = '#fff', BLUE = '#1d4f9c', GREEN = '#0b6b3a', BROWN = '#7a4a1e', ORANGE = '#f08a00';
const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">${body}</svg>`;

// ---------- molduras ----------
const circ = s => `<circle cx="100" cy="100" r="88" fill="${WHT}" stroke="${RED}" stroke-width="16"/>${s}`;
const proib = s => circ(`${s}<line x1="40" y1="40" x2="160" y2="160" stroke="${RED}" stroke-width="15"/>`);
const obrig = s => circ(s);  // regulamentação de obrigação (sem tarja)
const losango = s => `<rect x="34" y="34" width="132" height="132" rx="10" transform="rotate(45 100 100)" fill="${YEL}" stroke="${BLK}" stroke-width="7"/>${s}`;
const quadrado = (cor, s) => `<rect x="14" y="14" width="172" height="172" rx="14" fill="${cor}"/>${s}`;
const txt = (t, size = 44, y = 116, cor = BLK, x = 100) => `<text x="${x}" y="${y}" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="${size}" text-anchor="middle" fill="${cor}">${t}</text>`;

// ---------- pictogramas (pretos, centrados em 100,100) ----------
const seta = d => `<path d="${d}" fill="none" stroke="${BLK}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>`;
const ponta = (x, y, rot) => `<path d="M0 -16 L14 6 L-14 6 Z" fill="${BLK}" transform="translate(${x} ${y}) rotate(${rot})"/>`;
const SETAS = {
  cima: seta('M100 150 V70') + ponta(100, 62, 0),
  esq: seta('M118 150 V105 Q118 85 98 85 H72') + ponta(64, 85, -90),
  dir: seta('M82 150 V105 Q82 85 102 85 H128') + ponta(136, 85, 90),
  retornoEsq: seta('M120 150 V90 Q120 62 96 62 Q72 62 72 90 V118') + ponta(72, 126, 180),
  retornoDir: seta('M80 150 V90 Q80 62 104 62 Q128 62 128 90 V118') + ponta(128, 126, 180),
  frenteEsq: seta('M110 150 V68') + ponta(110, 60, 0) + seta('M110 118 Q110 100 90 100 H76') + ponta(68, 100, -90),
  frenteDir: seta('M90 150 V68') + ponta(90, 60, 0) + seta('M90 118 Q90 100 110 100 H124') + ponta(132, 100, 90),
  duplo: seta('M80 150 V70') + ponta(80, 62, 0) + seta('M120 50 V130') + ponta(120, 138, 180)
};
const carro = (x = 100, y = 100, s = 1, cor = BLK) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${cor}"><path d="M-44 6 L-38 -10 Q-34 -20 -24 -22 L-14 -36 Q-10 -40 -4 -40 H18 Q24 -40 28 -36 L40 -22 Q48 -20 48 -10 V6 Z"/><circle cx="-24" cy="10" r="10"/><circle cx="28" cy="10" r="10"/></g>`;
const caminhao = (x = 100, y = 100, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${BLK}"><rect x="-50" y="-38" width="62" height="44"/><path d="M16 -24 H36 L48 -8 V6 H16 Z"/><circle cx="-34" cy="12" r="9"/><circle cx="-12" cy="12" r="9"/><circle cx="34" cy="12" r="9"/></g>`;
const onibus = () => `<g fill="${BLK}"><rect x="52" y="66" width="96" height="58" rx="8"/><rect x="60" y="74" width="80" height="20" fill="${WHT}"/><circle cx="72" cy="128" r="9"/><circle cx="128" cy="128" r="9"/></g>`;
const bicicleta = (x = 100, y = 108, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${BLK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><circle cx="-30" cy="12" r="20"/><circle cx="32" cy="12" r="20"/><path d="M-30 12 L-8 -18 H22 L32 12 M-8 -18 L4 12 L22 -18 M-14 -28 H-2 M22 -18 L18 -30 H28"/></g>`;
const moto = () => `<g fill="none" stroke="${BLK}" stroke-width="8" stroke-linecap="round"><circle cx="66" cy="118" r="18"/><circle cx="134" cy="118" r="18"/></g><path d="M66 118 L88 96 H118 L134 118 M118 96 L124 80 H136" fill="none" stroke="${BLK}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M84 96 Q96 82 112 90 L118 96 Z" fill="${BLK}"/>`;
const pedestre = (x = 100, y = 100, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="2" cy="-44" r="11" fill="${BLK}"/><path d="M0 -28 L-4 8 M-4 8 L-18 44 M-4 8 L14 42 M-2 -22 L-22 0 M0 -22 L20 -2" fill="none" stroke="${BLK}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></g>`;
const crianca = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="0" cy="-36" r="10" fill="${BLK}"/><path d="M0 -22 L0 8 M0 8 L-12 38 M0 8 L12 38 M0 -16 L-16 4 M0 -16 L16 4" fill="none" stroke="${BLK}" stroke-width="9" stroke-linecap="round"/><rect x="-14" y="-20" width="12" height="16" fill="${BLK}"/></g>`;
const trator = () => `<g fill="${BLK}"><rect x="76" y="76" width="30" height="30"/><rect x="72" y="70" width="38" height="6"/><rect x="104" y="92" width="34" height="18"/><circle cx="86" cy="122" r="20" fill="none" stroke="${BLK}" stroke-width="9"/><circle cx="132" cy="124" r="11"/></g>`;
const buzina = () => `<path d="M62 88 H84 L128 62 V138 L84 112 H62 Z" fill="${BLK}"/><path d="M138 82 Q150 100 138 118" fill="none" stroke="${BLK}" stroke-width="7" stroke-linecap="round"/>`;
const semaforo = () => `<rect x="80" y="52" width="40" height="96" rx="10" fill="${BLK}"/><circle cx="100" cy="72" r="11" fill="${RED}"/><circle cx="100" cy="100" r="11" fill="${YEL}"/><circle cx="100" cy="128" r="11" fill="#1aa64a"/>`;

const P = [];
const add = (code, cat, name, desc, body, extra = {}) => P.push({ code, file: code.toLowerCase().replace(/[^a-z0-9]+/g, '-'), cat, name, desc, svg: svg(body), ...extra });

// ---------------- Regulamentação ----------------
const REG = 'regulamentacao';
add('R-1', REG, 'Parada obrigatória', 'O condutor deve parar totalmente o veículo antes de entrar ou cruzar a via e só seguir quando for seguro.',
  `<path d="M71 12 H129 L188 71 V129 L129 188 H71 L12 129 V71 Z" fill="${RED}" stroke="${WHT}" stroke-width="8" transform="scale(.96) translate(4 4)"/>${txt('PARE', 50, 117, WHT)}`);
add('R-2', REG, 'Dê a preferência', 'Reduza a velocidade e, se for preciso, pare para dar passagem aos veículos da via em que vai entrar.',
  `<path d="M18 30 H182 L100 178 Z" fill="${WHT}" stroke="${RED}" stroke-width="16" stroke-linejoin="round"/>`);
add('R-3', REG, 'Sentido proibido', 'É proibido seguir em frente nesta direção: a via é de sentido contrário.',
  `<circle cx="100" cy="100" r="92" fill="${RED}"/><rect x="34" y="84" width="132" height="32" fill="${WHT}"/>`);
add('R-4a', REG, 'Proibido virar à esquerda', 'Não é permitido fazer a conversão à esquerda neste local.', proib(SETAS.esq));
add('R-4b', REG, 'Proibido virar à direita', 'Não é permitido fazer a conversão à direita neste local.', proib(SETAS.dir));
add('R-5a', REG, 'Proibido retornar à esquerda', 'Não é permitido fazer o retorno (meia-volta) pela esquerda neste local.', proib(SETAS.retornoEsq));
add('R-5b', REG, 'Proibido retornar à direita', 'Não é permitido fazer o retorno pela direita neste local.', proib(SETAS.retornoDir));
add('R-6a', REG, 'Proibido estacionar', 'É proibido estacionar, mas é permitido parar rapidamente para embarque e desembarque.', proib(txt('E', 92, 132)));
add('R-6b', REG, 'Estacionamento regulamentado', 'É permitido estacionar, nas condições indicadas (horário, tempo, tipo de veículo).', obrig(txt('E', 92, 132)));
add('R-6c', REG, 'Proibido parar e estacionar', 'É proibido parar e também estacionar neste trecho.', circ(`<line x1="40" y1="40" x2="160" y2="160" stroke="${RED}" stroke-width="15"/><line x1="160" y1="40" x2="40" y2="160" stroke="${RED}" stroke-width="15"/>`));
add('R-7', REG, 'Proibido ultrapassar', 'É proibido ultrapassar outros veículos neste trecho.', proib(carro(72, 112, .62, RED) + carro(128, 112, .62)));
add('R-8a', REG, 'Proibido mudar de faixa da esquerda para a direita', 'É proibido passar da faixa da esquerda para a da direita.', proib(seta('M76 150 V110 L124 76 V60') + ponta(124, 56, 0) + `<line x1="124" y1="150" x2="124" y2="112" stroke="${BLK}" stroke-width="5" stroke-dasharray="10 8"/>`));
add('R-8b', REG, 'Proibido mudar de faixa da direita para a esquerda', 'É proibido passar da faixa da direita para a da esquerda.', proib(seta('M124 150 V110 L76 76 V60') + ponta(76, 56, 0) + `<line x1="76" y1="150" x2="76" y2="112" stroke="${BLK}" stroke-width="5" stroke-dasharray="10 8"/>`));
add('R-9', REG, 'Proibido trânsito de caminhões', 'Caminhões não podem circular nesta via.', proib(caminhao(100, 104, .95)));
add('R-10', REG, 'Proibido trânsito de veículos automotores', 'Nenhum veículo automotor pode circular nesta via.', proib(carro(100, 108, .95)));
add('R-12', REG, 'Proibido trânsito de bicicletas', 'Bicicletas não podem circular nesta via.', proib(bicicleta()));
add('R-13', REG, 'Proibido trânsito de tratores e máquinas de obras', 'Tratores e máquinas de obra não podem circular nesta via.', proib(trator()));
add('R-15', REG, 'Altura máxima permitida', 'Veículos mais altos que o valor indicado (com a carga) não podem passar.', obrig(`${ponta(100, 52, 180)}${ponta(100, 150, 0)}${txt('3,5 m', 40, 114)}`));
add('R-19', REG, 'Velocidade máxima permitida', 'Indica a velocidade máxima permitida a partir da placa. Neste exemplo, 60 km/h.', obrig(txt('60', 74, 126)), { variavel: true });
add('R-20', REG, 'Proibido acionar buzina ou sinal sonoro', 'É proibido usar a buzina neste local (ex.: perto de hospitais).', proib(buzina()));
add('R-24a', REG, 'Sentido de circulação da via', 'Indica o único sentido de circulação permitido.', `<rect x="14" y="62" width="172" height="76" rx="8" fill="${WHT}" stroke="${RED}" stroke-width="10"/><path d="M40 100 H140" stroke="${BLK}" stroke-width="14"/><path d="M134 76 L166 100 L134 124 Z" fill="${BLK}"/>`);
add('R-25a', REG, 'Vire à esquerda', 'É obrigatório virar à esquerda.', obrig(SETAS.esq));
add('R-25b', REG, 'Vire à direita', 'É obrigatório virar à direita.', obrig(SETAS.dir));
add('R-25c', REG, 'Siga em frente ou à esquerda', 'Só é permitido seguir em frente ou virar à esquerda.', obrig(SETAS.frenteEsq));
add('R-25d', REG, 'Siga em frente ou à direita', 'Só é permitido seguir em frente ou virar à direita.', obrig(SETAS.frenteDir));
add('R-26', REG, 'Siga em frente', 'É obrigatório seguir em frente.', obrig(SETAS.cima));
add('R-28', REG, 'Duplo sentido de circulação', 'A via tem circulação nos dois sentidos.', obrig(SETAS.duplo));
add('R-29', REG, 'Proibido trânsito de pedestres', 'Pedestres não podem circular neste local.', proib(pedestre(100, 104, .95)));
add('R-32', REG, 'Circulação exclusiva de ônibus', 'Faixa ou via de uso exclusivo de ônibus.', obrig(onibus()));
add('R-34', REG, 'Circulação exclusiva de bicicletas', 'Via ou faixa só para bicicletas (ciclovia ou ciclofaixa).', obrig(bicicleta()));
add('R-37', REG, 'Proibido trânsito de motocicletas, motonetas e ciclomotores', 'Motos, motonetas e ciclomotores não podem circular nesta via.', proib(moto()));

// ---------------- Advertência ----------------
const ADV = 'advertencia';
const curva = (d) => losango(seta(d).replace(/stroke-width="13"/, 'stroke-width="14"'));
add('A-1a', ADV, 'Curva acentuada à esquerda', 'Atenção: curva fechada à esquerda à frente. Reduza a velocidade.', losango(seta('M110 148 V108 L76 74') + ponta(70, 68, -45)));
add('A-1b', ADV, 'Curva acentuada à direita', 'Atenção: curva fechada à direita à frente. Reduza a velocidade.', losango(seta('M90 148 V108 L124 74') + ponta(130, 68, 45)));
add('A-2a', ADV, 'Curva à esquerda', 'Atenção: curva suave à esquerda à frente.', curva('M112 150 V112 Q112 78 82 62'));
add('A-2b', ADV, 'Curva à direita', 'Atenção: curva suave à direita à frente.', curva('M88 150 V112 Q88 78 118 62'));
add('A-5a', ADV, 'Curva em "S" à esquerda', 'Atenção: sequência de duas curvas, a primeira para a esquerda.', curva('M100 152 Q130 128 100 102 Q70 76 100 50'));
add('A-6', ADV, 'Cruzamento de vias', 'Atenção: cruzamento à frente.', losango(`<path d="M100 48 V152 M48 100 H152" stroke="${BLK}" stroke-width="16"/>`));
add('A-8', ADV, 'Interseção em "T"', 'Atenção: a via termina em outra que corta à esquerda e à direita.', losango(`<path d="M100 150 V86 M54 86 H146" stroke="${BLK}" stroke-width="16"/>`));
add('A-9', ADV, 'Bifurcação em "Y"', 'Atenção: a via se divide em duas à frente.', losango(`<path d="M100 152 V108 L66 66 M100 108 L134 66" fill="none" stroke="${BLK}" stroke-width="16" stroke-linejoin="round"/>`));
add('A-12', ADV, 'Interseção em círculo (rotatória)', 'Atenção: rotatória à frente. Quem já circula nela tem preferência.', losango(`<circle cx="100" cy="100" r="30" fill="none" stroke="${BLK}" stroke-width="12"/><path d="M128 76 l8 -14 l8 14" fill="${BLK}"/><path d="M72 124 l-8 14 l-8 -14" fill="${BLK}"/>`));
add('A-14', ADV, 'Semáforo à frente', 'Atenção: semáforo à frente, prepare-se para parar.', losango(semaforo()));
add('A-15', ADV, 'Parada obrigatória à frente', 'Atenção: placa de PARE (parada obrigatória) logo à frente.', losango(`<path d="M86 70 H114 L132 88 V112 L114 130 H86 L68 112 V88 Z" fill="${RED}"/>`));
add('A-17', ADV, 'Pista irregular', 'Atenção: pista com buracos ou ondulações à frente.', losango(`<path d="M52 128 Q64 108 76 128 Q88 108 100 128 Q112 108 124 128 Q136 108 148 128 V140 H52 Z" fill="${BLK}"/>`));
add('A-18', ADV, 'Saliência ou lombada', 'Atenção: lombada à frente. Reduza a velocidade.', losango(`<path d="M48 132 H72 Q100 88 128 132 H152 V142 H48 Z" fill="${BLK}"/>`));
add('A-19', ADV, 'Depressão', 'Atenção: depressão (valeta) na pista à frente.', losango(`<path d="M48 110 H72 Q100 152 128 110 H152 V100 H48 Z" fill="${BLK}"/>`));
add('A-20a', ADV, 'Declive acentuado', 'Atenção: descida forte à frente. Use marcha reduzida e não desça em ponto morto.', losango(`<path d="M52 72 L148 132 H52 Z" fill="${BLK}"/>${txt('10%', 26, 92, BLK, 122)}`));
add('A-20b', ADV, 'Aclive acentuado', 'Atenção: subida forte à frente.', losango(`<path d="M52 132 L148 72 V132 Z" fill="${BLK}"/>${txt('10%', 26, 92, BLK, 78)}`));
add('A-21a', ADV, 'Estreitamento de pista ao centro', 'Atenção: a pista fica mais estreita dos dois lados.', losango(`<path d="M72 150 V120 L86 92 V52 M128 150 V120 L114 92 V52" fill="none" stroke="${BLK}" stroke-width="12"/>`));
add('A-25', ADV, 'Mão dupla adiante', 'Atenção: a via que era de sentido único passa a ter circulação nos dois sentidos.', losango(SETAS.duplo));
add('A-28', ADV, 'Pista escorregadia', 'Atenção: pista que pode ficar escorregadia (chuva, óleo, areia). Reduza a velocidade.', losango(carro(100, 82, .6) + `<path d="M74 112 q8 10 -2 20 q-10 10 0 20 M126 112 q-8 10 2 20 q10 10 0 20" fill="none" stroke="${BLK}" stroke-width="7" stroke-linecap="round"/>`));
add('A-30a', ADV, 'Trânsito de ciclistas', 'Atenção: ciclistas circulando na via.', losango(bicicleta(100, 104, .85)));
add('A-31', ADV, 'Trânsito de tratores ou maquinaria agrícola', 'Atenção: máquinas agrícolas na via.', losango(`<g transform="translate(100 100) scale(.85) translate(-100 -100)">${trator()}</g>`));
add('A-32a', ADV, 'Trânsito de pedestres', 'Atenção: pedestres circulando na via ou atravessando.', losango(pedestre(100, 106, .85)));
add('A-32b', ADV, 'Passagem sinalizada de pedestres', 'Atenção: faixa de pedestres à frente.', losango(pedestre(100, 92, .7) + `<path d="M60 142 H140" stroke="${BLK}" stroke-width="10" stroke-dasharray="12 8"/>`));
add('A-33a', ADV, 'Área escolar', 'Atenção: escola próxima, crianças atravessando. Redobre a atenção.', losango(crianca(84, 104, .9) + crianca(118, 110, .75)));
add('A-37', ADV, 'Altura limitada', 'Atenção: à frente existe um obstáculo com altura limitada (viaduto, túnel).', losango(`${ponta(100, 62, 180)}${ponta(100, 140, 0)}${txt('3,5 m', 32, 112)}`));
add('A-41', ADV, 'Cruz de Santo André', 'Indica o local exato da passagem de nível (cruzamento com linha de trem). Pare, olhe e escute.', `<g transform="translate(100 100)"><rect x="-96" y="-15" width="192" height="30" fill="${WHT}" stroke="${RED}" stroke-width="7" transform="rotate(45)"/><rect x="-96" y="-15" width="192" height="30" fill="${WHT}" stroke="${RED}" stroke-width="7" transform="rotate(-45)"/></g>`);
add('A-45', ADV, 'Rua sem saída', 'Atenção: a via à frente não tem saída.', losango(`<path d="M100 150 V76" stroke="${BLK}" stroke-width="16"/><rect x="66" y="60" width="68" height="18" fill="${RED}"/>`));

// ---------------- Indicação, serviços, turismo e obras ----------------
const IND = 'indicacao';
add('IND-DIR', IND, 'Placa de indicação de sentido (verde)', 'Placas verdes orientam o condutor sobre direções, destinos e distâncias.', quadrado(GREEN, `<rect x="26" y="26" width="148" height="148" rx="8" fill="none" stroke="${WHT}" stroke-width="4"/>${txt('Centro', 34, 92, WHT)}<path d="M66 128 H124" stroke="${WHT}" stroke-width="12"/><path d="M120 112 L142 128 L120 144 Z" fill="${WHT}"/>`));
add('SAU-HOSP', IND, 'Serviço auxiliar: pronto-socorro / hospital', 'Placas azuis com pictograma indicam serviços auxiliares, como hospital, posto e telefone.', quadrado(BLUE, `<rect x="44" y="44" width="112" height="112" rx="6" fill="${WHT}"/><path d="M88 66 H112 V88 H134 V112 H112 V134 H88 V112 H66 V88 H88 Z" fill="${RED}"/>`));
add('SAU-EST', IND, 'Serviço auxiliar: área de estacionamento', 'Indica local destinado a estacionamento.', quadrado(BLUE, txt('E', 110, 140, WHT)));
add('TUR', IND, 'Atrativo turístico (marrom)', 'Placas marrons indicam atrativos turísticos (praias, museus, parques).', quadrado(BROWN, `<path d="M52 140 L84 86 L104 118 L120 98 L150 140 Z" fill="${WHT}"/><circle cx="128" cy="68" r="12" fill="${WHT}"/>`));
add('OBRAS', IND, 'Sinalização de obras (laranja)', 'Placas laranjas são temporárias e avisam sobre obras e serviços na pista.', `<rect x="34" y="34" width="132" height="132" rx="10" transform="rotate(45 100 100)" fill="${ORANGE}" stroke="${BLK}" stroke-width="7"/>${txt('OBRAS', 34, 112)}`);

export const CATEGORIAS = { regulamentacao: 'Regulamentação', advertencia: 'Advertência', indicacao: 'Indicação, serviços e obras' };
export default P;
