// Grava resoluções comentadas em blocos (conteudo/resolucoes/<bloco>.json), como o app lê.
// Cada gerador cuida só dos próprios prefixos de código: apaga os blocos antigos deles e grava os novos.
import { writeFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { bloco } from '../../js/core/resolucoes.js';

const DIR = new URL('../../conteudo/resolucoes/', import.meta.url);

/** resolucoes: { código: resolução }. prefixos: regex que diz quais blocos são deste gerador. */
export function gravarBlocos(resolucoes, prefixos) {
  mkdirSync(DIR, { recursive: true });
  for (const f of readdirSync(DIR)) if (prefixos.test(f)) rmSync(new URL(f, DIR));
  const blocos = {};
  for (const [code, r] of Object.entries(resolucoes)) { const b = bloco(code); (blocos[b] ||= {})[code] = r; }
  for (const [b, conteudo] of Object.entries(blocos)) writeFileSync(new URL(b + '.json', DIR), JSON.stringify(conteudo));
  return Object.keys(blocos).length;
}

/**
 * Resolução no formato do app a partir do que a família escreveu.
 * alts: { 'texto da alternativa': 'por que está errada' } (as que não aparecem ficam sem comentário).
 * A correta recebe "Correta." + certa.
 */
export function montar(q, { pede, saber, passos, alts = {}, certa, resumo }) {
  const L = 'ABCDE';
  const alternativas = {};
  q.options.forEach((o, i) => {
    if (i === q.correct) alternativas[L[i]] = 'Correta. ' + (certa || '');
    else if (alts[o]) alternativas[L[i]] = alts[o];
  });
  const out = { pede, saber, passos: passos.filter(Boolean).map(p => (Array.isArray(p) ? { t: p[0], d: p[1], ...(p[2] ? { devagar: p[2] } : {}) } : p)), alternativas, resumo };
  for (const k of Object.keys(out)) if (out[k] == null) delete out[k];
  return out;
}
