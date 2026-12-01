// Versão 2.4: coleção curada de questões AUTORAIS, escritas uma a uma (não são geradas por sorteio),
// para o Ensino Fundamental (1º ao 9º ano), o Ensino Médio e a preparação para o ENEM e vestibulares.
// Cada questão diz o ano/etapa e a unidade temática da BNCC a que pertence.
//
// Formato de cada questão escrita à mão:
//   [etapa, dificuldade, enunciado, [CORRETA, errada, errada, errada, errada], explicação]
//   etapa: 1..9 (ano do fundamental), 'EM' (ensino médio) ou 'ENEM' (preparação ENEM/vestibular)
//   dificuldade: 1 fácil, 2 médio, 3 difícil (no médio/ENEM também 4 = muito difícil)
// A PRIMEIRA alternativa é sempre a correta: o gerador embaralha a ordem de forma fixa (com semente).

export const ETAPA = e => typeof e === 'number' ? `Ensino Fundamental, ${e}º ano` : e === 'EM' ? 'Ensino Médio' : 'preparação para o ENEM e vestibulares';
export const NIVEL = e => typeof e === 'number' ? 'fundamental' : e === 'EM' ? 'medio' : 'enem';

/**
 * Um bloco de questões de uma matéria e conteúdo.
 * subject: nome da matéria no catálogo; topic: [unidade, conteúdo]; unidade: unidade temática da BNCC (ou área do ENEM)
 */
export const bloco = (subject, topic, unidade, questoes) => ({ subject, topic, unidade, questoes });

/** Confere um bloco: 5 alternativas diferentes, textos preenchidos, etapa e dificuldade válidas. */
export function conferir(b) {
  for (const q of b.questoes) {
    const [etapa, dif, enun, alts, exp] = q;
    const onde = `${b.subject} / ${b.topic[1]}: ${String(enun).slice(0, 60)}`;
    if (!(etapa === 'EM' || etapa === 'ENEM' || (Number.isInteger(etapa) && etapa >= 1 && etapa <= 9))) throw new Error('Etapa inválida em ' + onde);
    if (![1, 2, 3, 4].includes(dif)) throw new Error('Dificuldade inválida em ' + onde);
    if (!enun || !exp || exp.length < 15) throw new Error('Enunciado ou explicação faltando em ' + onde);
    if (!Array.isArray(alts) || alts.length !== 5 || new Set(alts.map(a => String(a).trim())).size !== 5 || alts.some(a => !String(a).trim())) throw new Error('Alternativas inválidas em ' + onde);
  }
  return b;
}
