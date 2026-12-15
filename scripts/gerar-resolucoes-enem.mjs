// Resoluções comentadas (explicação do professor) das questões oficiais do ENEM.
// Fonte: scripts/resolucoes/enem/<ano>.json, escritas à mão, texto original do Educa Mais.
// Confere cada uma contra conteudo/provas.json e grava os blocos ENEM-* em conteudo/resolucoes/.
import { readFileSync, readdirSync } from 'node:fs';
import { gravarBlocos } from './resolucoes/blocos.mjs';

const raiz = new URL('../', import.meta.url);
const provas = JSON.parse(readFileSync(new URL('conteudo/provas.json', raiz))).q;
const porCodigo = new Map(provas.map(q => [q[0], q]));
const DIR = new URL('scripts/resolucoes/enem/', raiz);
const L = 'ABCDE';
const erros = [];
const todas = {};

for (const f of readdirSync(DIR).filter(f => f.endsWith('.json')).sort()) {
  const lote = JSON.parse(readFileSync(new URL(f, DIR)));
  for (const [code, r] of Object.entries(lote)) {
    const q = porCodigo.get(code);
    if (!q) { erros.push(`${f}: ${code} não existe em provas.json`); continue; }
    const opcoes = q[9] || [], certa = L[q[10]];
    if (!r.pede || !r.passos?.length || !r.resumo) erros.push(`${code}: falta pede, passos ou resumo`);
    for (const p of r.passos || []) if (!p.t || !p.d) erros.push(`${code}: passo sem t ou d`);
    for (const l of L.slice(0, opcoes.length)) if (!r.alternativas?.[l]) erros.push(`${code}: falta comentário da alternativa ${l}`);
    if (!r.alternativas?.[certa]?.startsWith('Correta')) erros.push(`${code}: a alternativa ${certa} (gabarito) não está marcada como Correta`);
    for (const [l, t] of Object.entries(r.alternativas || {})) if (l !== certa && t.startsWith('Correta')) erros.push(`${code}: ${l} marcada como Correta, mas o gabarito é ${certa}`);
    if (/undefined|NaN|null/.test(JSON.stringify(r))) erros.push(`${code}: texto ruim`);
    todas[code] = r;
  }
}
if (erros.length) { console.error(erros.join('\n')); process.exit(1); }
const n = gravarBlocos(todas, /^ENEM-.*\.json$/);
console.log(`resoluções do ENEM: ${Object.keys(todas).length} questões em ${n} blocos`);
