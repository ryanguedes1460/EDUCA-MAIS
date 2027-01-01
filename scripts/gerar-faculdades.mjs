// Gera conteudo/faculdades.json: todas as instituições de ensino superior do Brasil.
// Fonte: Microdados do Censo da Educação Superior (INEP), arquivo MICRODADOS_ED_SUP_IES_<ano>.CSV.
//   node scripts/gerar-faculdades.mjs caminho/MICRODADOS_ED_SUP_IES_2024.CSV 2024
// As que já estão em js/data/instituicoes.js (com sigla própria no app) ficam de fora para não repetir.
import { readFileSync, writeFileSync } from 'node:fs';
import { UNIVERSIDADES } from '../js/data/instituicoes.js';

const [arquivo, ano] = process.argv.slice(2);
const linhas = new TextDecoder('latin1').decode(readFileSync(arquivo)).split(/\r?\n/).filter(Boolean).map(l => l.split(';'));
const col = Object.fromEntries(linhas[0].map((n, i) => [n.trim(), i]));
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const MIUDAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'a', 'o', 'na', 'no', 'para', 'com']);
const SIGLAS = /^(ii|iii|iv|vi|vii|viii|ix|xi|xii|xiii|xxiii|unip|fgv|espm|puc|senac|senai|sesi|sesc|ibmec|fmu|uni(?!dade$|ao$|ão$|versidade$|versit|ficad|das$|dos$)[a-z]*|fa[a-z]{1,4}|[b-df-hj-np-tv-z]{2,6})$/;
/** O Censo mistura nomes em maiúsculas e normais: só os em maiúsculas são arrumados. */
function nome(s) {
  s = s.replace(/\s+/g, ' ').trim();
  if (s !== s.toUpperCase()) return s;
  return s.toLowerCase().split(' ').map((p, i) => i && MIUDAS.has(p) ? p : SIGLAS.test(p) && p.length < 8 ? p.toUpperCase()
    : p.replace(/(^|[-(./'’])(\p{L})/gu, (_, a, b) => a + b.toUpperCase())).join(' ');
}

const jaTem = new Set(Object.entries(UNIVERSIDADES).flatMap(([uf, l]) => l.flatMap(([s, n]) => [`${uf}|${norm(s)}`, `${uf}|${norm(n)}`])));
const publica = l => l[col.TP_REDE] === '1';
const repetida = l => { const uf = l[col.SG_UF_IES]; return jaTem.has(`${uf}|${norm(l[col.NO_IES])}`) || (publica(l) && jaTem.has(`${uf}|${norm(l[col.SG_IES] || '')}`)); };
const fora = linhas.slice(1).filter(repetida);
const faculdades = linhas.slice(1).filter(l => !repetida(l) && norm(l[col.NO_IES]) !== 'instituto militar de engenharia')
  .map(l => [+l[col.CO_IES], (l[col.SG_IES] || '').trim(), nome(l[col.NO_IES]), l[col.SG_UF_IES], l[col.NO_MUNICIPIO_IES], publica(l) ? 1 : 0])
  .sort((a, b) => a[2].localeCompare(b[2], 'pt-BR') || a[0] - b[0]);

writeFileSync(new URL('../conteudo/faculdades.json', import.meta.url), JSON.stringify({ fonte: `INEP, Censo da Educação Superior ${ano}`, colunas: ['codigo', 'sigla', 'nome', 'uf', 'cidade', 'publica'], faculdades }).replaceAll('],[', '],\n[') + '\n');
console.log(`${linhas.length - 1} no Censo, ${fora.length} já estavam no app, ${faculdades.length} gravadas.`);
const achadas = new Set(fora.flatMap(l => [`${l[col.SG_UF_IES]}|${norm(l[col.NO_IES])}`, `${l[col.SG_UF_IES]}|${norm(l[col.SG_IES] || '')}`]));
console.log('Do app, sem par no Censo:', Object.entries(UNIVERSIDADES).flatMap(([uf, l]) => l.filter(([s, n]) => !achadas.has(`${uf}|${norm(s)}`) && !achadas.has(`${uf}|${norm(n)}`)).map(([s]) => `${s}/${uf}`)).join(', ') || 'nenhuma');
