// Página de apresentação (index.html): os preços e números escritos nela precisam bater com o banco.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const ler = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const html = ler('index.html');

describe('página de apresentação', () => {
  test('preços iguais aos da tabela plans', () => {
    const sql = ler('supabase/migrations/20261215001600_planos_assinaturas.sql');
    const planos = [...html.matchAll(/data-plano="(\w+)" data-curto="(\d+)" data-longo="(\d+)" data-dias="(\d+)"/g)];
    assert.equal(planos.length, 7);
    for (const [, id, curto, longo, dias] of planos) {
      const l = sql.match(new RegExp(`\\('${id}', .*?, 30, (\\d+), '[^']+', (\\d+), (\\d+),`));
      assert.deepEqual([curto, longo, dias], [l[1], l[3], l[2]], id);
    }
  });
  test('cada questão tem uma alternativa certa', () => {
    const qs = html.split('data-questao="').slice(1);
    assert.equal(qs.length, 3);
    for (const q of qs) assert.ok(q.includes(`data-op="${q.match(/data-certa="(\w)"/)[1]}"`));
  });
  test('links internos e imagens existem', () => {
    for (const [, id] of html.matchAll(/href="#(v-[\w-]+)"/g)) assert.ok(html.includes(`id="${id}"`), id);
    for (const [, p] of html.matchAll(/(?:src|srcset)="(img\/[^"]+)"/g)) assert.ok(existsSync(new URL('../../' + p, import.meta.url)), p);
  });
  test('não promete mais questões do que o banco tem', () => {
    const n = f => JSON.parse(ler(`conteudo/${f}.json`)).q.length;
    assert.ok(n('banco') + n('provas') + n('colecao') + n('condutores') >= 23000);
    assert.ok(JSON.parse(ler('conteudo/provas.json')).q.filter(q => /^ENEM-/.test(q[0])).length > 2900);
  });
});
