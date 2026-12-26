// Roleta de matérias: o que aparece em cada roleta e quais questões cada cartão abre.
// Sem dependências de tela: testado em tests/unidade.
//
// Roleta de fora: matérias principais, ENEM e vestibulares próprios.
// Roleta de dentro: assuntos da matéria, matérias do ENEM ou faculdades com vestibular próprio.
import { hash } from './vestibular.js';
import { VESTIBULARES_BR } from '../data/instituicoes.js';
import { norm } from '../core/util.js';

export const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Cada assunto junta conteúdos de primeiro nível do banco: [nome, ícone, conteúdos].
// Conteúdo novo que não estiver aqui ganha um cartão próprio, para nenhuma questão sumir.
const ASSUNTOS = {
  Matemática: [
    ['Números e operações', 'calc', ['Aritmética', 'Números e operações', 'Conjuntos', 'Números complexos']],
    ['Álgebra', 'sigma', ['Álgebra', 'Polinômios', 'Matrizes e determinantes', 'Logaritmos']],
    ['Funções', 'curva', ['Funções']],
    ['Geometria', 'geometria', ['Geometria', 'Geometria plana', 'Geometria espacial', 'Trigonometria']],
    ['Geometria analítica', 'chart', ['Geometria analítica']],
    ['Matemática financeira', 'briefcase', ['Matemática financeira']],
    ['Estatística e probabilidade', 'pizza', ['Estatística', 'Probabilidade', 'Estatística e probabilidade']],
    ['Combinatória', 'dice', ['Análise combinatória']],
    ['Sequências', 'list', ['Sequências']],
    ['Medidas e escalas', 'scale', ['Grandezas e medidas']]
  ],
  Física: [
    ['Mecânica', 'tools', ['Cinemática', 'Dinâmica', 'Estática', 'Energia']],
    ['Hidráulica', 'gota', ['Hidrostática'], 'Hidrostática: pressão, densidade e empuxo'],
    ['Termologia', 'termometro', ['Termologia', 'Termodinâmica']],
    ['Óptica', 'olho', ['Óptica']],
    ['Ondas', 'waves', ['Ondulatória', 'Oscilações']],
    ['Eletricidade', 'raio', ['Eletricidade', 'Eletrostática']],
    ['Magnetismo', 'ima', ['Eletromagnetismo']],
    ['Gravitação', 'globe', ['Gravitação']]
  ],
  Química: [
    ['Química geral', 'flask', ['Química geral', 'Estequiometria', 'Gases', 'Química analítica']],
    ['Átomo e tabela', 'atom', ['Estrutura atômica', 'Tabela periódica', 'Ligações químicas']],
    ['Soluções', 'gota', ['Soluções', 'Propriedades coligativas']],
    ['Físico-química', 'termometro', ['Físico-química', 'Termoquímica', 'Cinética química', 'Equilíbrio químico']],
    ['Eletroquímica', 'raio', ['Eletroquímica']],
    ['Orgânica', 'molecula', ['Química orgânica']],
    ['Inorgânica', 'layers', ['Funções inorgânicas']],
    ['Radioatividade', 'alert', ['Radioatividade']],
    ['Meio ambiente', 'leaf', ['Química ambiental']]
  ],
  Biologia: [
    ['Células', 'celula', ['Citologia', 'Histologia', 'Embriologia']],
    ['Genética', 'dna', ['Genética']],
    ['Corpo humano', 'heart', ['Corpo humano', 'Fisiologia humana']],
    ['Ecologia', 'leaf', ['Ecologia']],
    ['Botânica', 'palm', ['Botânica']],
    ['Animais', 'activity', ['Zoologia']],
    ['Evolução', 'route', ['Evolução']],
    ['Saúde', 'shield', ['Saúde', 'Microbiologia']]
  ],
  Português: [
    ['Interpretação', 'bookOpen', ['Interpretação de texto', 'Leitura e interpretação', 'Texto']],
    ['Gramática', 'book', ['Gramática', 'Morfologia']],
    ['Sintaxe', 'list', ['Sintaxe']],
    ['Ortografia', 'pen', ['Ortografia', 'Ortografia e fonologia', 'Alfabetização']],
    ['Figuras de linguagem', 'sparkles', ['Semântica e estilística']],
    ['Variação linguística', 'message', ['Linguagem e sociedade', 'Variação linguística']],
    ['Tecnologia', 'monitor', ['Linguagem e tecnologia']]
  ],
  História: [
    ['História do Brasil', 'flag', ['História do Brasil']],
    ['Brasil Império', 'landmark', ['Brasil Império']],
    ['Brasil República', 'building', ['Brasil República']],
    ['História geral', 'globe', ['História Geral']],
    ['Tempo e fontes', 'clock', ['Tempo e fontes históricas']]
  ],
  Geografia: [
    ['População', 'users', ['População']],
    ['Mapas', 'mapa', ['Cartografia']],
    ['Brasil e regiões', 'flag', ['Brasil: território e regiões']],
    ['Clima', 'rain', ['Clima', 'Climatologia']],
    ['Relevo e águas', 'waves', ['Geografia física', 'Geologia', 'Hidrografia']],
    ['Biomas e ambiente', 'leaf', ['Biomas brasileiros', 'Geografia humana e ambiental']],
    ['Campo e indústria', 'briefcase', ['Espaço agrário e indústria']],
    ['Mundo atual', 'globe', ['Geopolítica', 'Geopolítica e globalização']],
    ['Conceitos', 'layers', ['Geografia geral']]
  ],
  Literatura: [
    ['Autores e obras', 'feather', ['Literatura brasileira']],
    ['Escolas literárias', 'bookOpen', ['Escolas literárias']]
  ],
  Inglês: [
    ['Leitura', 'bookOpen', ['Interpretação de texto']],
    ['Gramática', 'book', ['Gramática', 'Gramática da língua inglesa']],
    ['Vocabulário', 'message', ['Vocabulário']]
  ],
  Filosofia: [
    ['História da filosofia', 'scroll', ['História da filosofia', 'Filosofia antiga', 'Filosofia moderna', 'Filosofia contemporânea']],
    ['Ética', 'scale', ['Ética e conhecimento']],
    ['Política', 'landmark', ['Filosofia política']],
    ['Conceitos', 'lightbulb', ['Conceitos filosóficos']]
  ],
  Sociologia: [
    ['Pensadores', 'brain', ['Teoria sociológica', 'Sociologia clássica']],
    ['Sociedade atual', 'users', ['Sociedade contemporânea']],
    ['Trabalho', 'briefcase', ['Trabalho e sociedade']],
    ['Cultura', 'palette', ['Cultura', 'Cultura e sociedade']]
  ]
};
const ICONE = { Matemática: 'calc', Física: 'atom', Química: 'flask', Biologia: 'dna', Português: 'book', História: 'scroll', Geografia: 'globe', Literatura: 'feather', Inglês: 'languages', Filosofia: 'brain', Sociologia: 'users' };

/** Roleta de fora. tipo: 'materia' | 'enem' | 'vestibulares'. claro = cartão em destaque. */
export const MATERIAS = [
  { id: 'enem', nome: 'ENEM', icone: 'graduation', tipo: 'enem', claro: true, sub: 'Provas oficiais, por matéria' },
  ...['Física', 'Matemática', 'Química', 'Biologia', 'Português', 'Literatura'].map(m => ({ id: slug(m), nome: m, icone: ICONE[m], tipo: 'materia' })),
  { id: 'vestibulares', nome: 'Vestibulares', icone: 'landmark', tipo: 'vestibulares', claro: true, sub: 'Faculdades com prova própria' },
  ...['História', 'Geografia', 'Filosofia', 'Sociologia', 'Inglês'].map(m => ({ id: slug(m), nome: m, icone: ICONE[m], tipo: 'materia' }))
];
export const materia = id => MATERIAS.find(m => m.id === id);

// Faculdades com vestibular próprio, uma por estilo de questões.
const CURTO = { fuvest: 'FUVEST', unicamp: 'Unicamp', unesp: 'Unesp', ita: 'ITA', ime: 'IME', uerj: 'UERJ', 'pas-unb': 'UnB', ufpr: 'UFPR', ufrgs: 'UFRGS', ufsc: 'UFSC', uece: 'UECE', uea: 'UEA', unitins: 'UNITINS', 'paes-uema': 'PAES/UEMA', uemasul: 'UEMASUL' };
// Estilos que contam para a mesma faculdade
const JUNTO = { 'paes-uema': ['Estilo UEMA'] };

const oficial = q => /Prova oficial/.test(q.source || '');
const itens = m => {
  if (m.tipo === 'enem') return Object.keys(ICONE).map(n => ({ id: slug(n), nome: n, icone: ICONE[n], materia: n }));
  if (m.tipo === 'vestibulares') return VESTIBULARES_BR.filter(v => CURTO[v.id]).map(v => ({ id: v.id, nome: CURTO[v.id], icone: 'building', sigla: true, estilos: [v.banca, ...(JUNTO[v.id] || [])], sub: v.uf }));
  return ASSUNTOS[m.nome].map(([nome, icone, conteudos, sub]) => ({ id: slug(nome), nome, icone, conteudos, sub }));
};

/** Roleta de dentro sem o banco de questões (página aberta, para quem não tem conta). */
export const assuntosBase = id => { const m = materia(id); return m ? itens(m) : []; };

/** Roleta de dentro com as questões de cada cartão: [{ id, nome, icone, qs }]. Só aparece o que tem questão. */
export function assuntos(cat, id) {
  const m = materia(id);
  if (!m) return [];
  if (m.tipo !== 'materia') {
    const nomeMat = new Map(cat.subjects.map(s => [s.id, s.name])), banca = new Map(cat.boards.map(b => [b.id, b.name]));
    const grupo = new Map();
    for (const q of cat.bank) {
      const k = m.tipo === 'enem' ? (oficial(q) ? nomeMat.get(q.subject_id) : null) : banca.get(q.board_id);
      if (k) { if (!grupo.has(k)) grupo.set(k, []); grupo.get(k).push(q); }
    }
    return itens(m).map(a => ({ ...a, qs: (a.estilos || [a.materia]).flatMap(k => grupo.get(k) || []) })).filter(a => a.qs.length);
  }
  const s = cat.subjects.find(x => x.name === m.nome);
  if (!s) return [];
  const raiz = new Map();   // conteúdo → nome do conteúdo de primeiro nível
  const porId = new Map(cat.topics.filter(t => t.subject_id === s.id).map(t => [t.id, t]));
  for (const t of porId.values()) { let r = t; while (r.parent_id && porId.has(r.parent_id)) r = porId.get(r.parent_id); raiz.set(t.id, r.name); }
  const lista = itens(m).map(a => ({ ...a, qs: [] }));
  const dono = new Map(lista.flatMap(a => a.conteudos.map(c => [norm(c), a])));
  for (const q of cat.bank) {
    if (q.subject_id !== s.id) continue;
    const nome = raiz.get(q.topic_id) || 'Outros conteúdos';
    let a = dono.get(norm(nome));
    if (!a) { a = { id: slug(nome), nome, icone: ICONE[m.nome], conteudos: [nome], qs: [] }; dono.set(norm(nome), a); lista.push(a); }
    a.qs.push(q);
  }
  return lista.filter(a => a.qs.length);
}

/**
 * Lista de questões do cartão: filtra e mistura. As que a pessoa ainda não fez vêm primeiro.
 * ultimas: Map(question_id → acertou na última resposta).
 */
export function montarLista(qs, { dificuldade = '', origem = '', nivel = '', ultimas = new Map() } = {}) {
  return qs.filter(q => (!dificuldade || q.difficulty === +dificuldade) && (!nivel || q.level === nivel) && (!origem || (origem === 'oficial') === oficial(q)))
    .map(q => [ultimas.has(q.id) ? 1 : 0, hash('roleta' + q.id), q])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
}

/** Resumos ligados ao cartão: os da matéria (ENEM) ou só os do assunto. */
export function resumosDe(cat, idMateria, assunto, DISCIPLINAS, RESUMOS) {
  const m = materia(idMateria);
  if (!m || m.tipo === 'vestibulares') return [];
  const d = DISCIPLINAS.find(x => x.materia === (m.tipo === 'enem' ? assunto.materia : m.nome));
  if (!d) return [];
  const todos = RESUMOS.filter(r => r.disc === d.id).sort((a, b) => b.prioridade - a.prioridade);
  if (m.tipo === 'enem') return todos;
  const usados = new Set(assunto.qs.map(q => q.topic_id));
  const nomes = cat.topics.filter(t => usados.has(t.id)).map(t => norm(t.name)).concat(assunto.conteudos.map(norm));
  return todos.filter(r => nomes.some(n => n.includes(norm(r.busca))));
}
