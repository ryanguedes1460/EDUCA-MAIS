import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { publicar } from '../../scripts/publicar.mjs';
import { listAssets } from '../../scripts/build.mjs';

test('pacote do Cloudflare tem todos os arquivos do app, o endereço novo e nada interno', () => {
  const d = mkdtempSync(join(tmpdir(), 'educa-'));
  try {
    publicar(d, 'https://exemplo.test');
    for (const a of [...listAssets(), 'sw.js', 'config.js', 'conteudo/banco.json']) assert.ok(existsSync(join(d, a)), a);
    for (const a of ['index.js', 'contas.js', 'rest.js']) assert.ok(existsSync(join(d, '_worker.js', a)), a);
    assert.ok(!existsSync(join(d, '_worker.js', 'semente.sql')));
    assert.deepEqual(JSON.parse(readFileSync(join(d, '_routes.json'), 'utf8')).include, ['/auth/v1/*', '/rest/v1/*', '/storage/v1/*'], 'só o servidor conta no limite de pedidos');
    for (const a of ['supabase', 'servidor', 'tests', 'scripts', 'docs', 'legado']) assert.ok(!existsSync(join(d, a)), a);
    assert.match(readFileSync(join(d, '_headers'), 'utf8'), /Strict-Transport-Security[\s\S]*frame-ancestors 'none'/);
    for (const f of ['index.html', 'sitemap.xml', 'robots.txt']) {
      const t = readFileSync(join(d, f), 'utf8');
      assert.ok(t.includes('https://exemplo.test/'), f);
      assert.ok(!t.includes('github.io'), f);
    }
  } finally { rmSync(d, { recursive: true, force: true }); }
});
