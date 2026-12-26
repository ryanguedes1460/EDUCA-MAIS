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
    for (const a of ['supabase', 'tests', 'scripts', 'docs', 'legado']) assert.ok(!existsSync(join(d, a)), a);
    for (const f of ['index.html', 'sitemap.xml', 'robots.txt']) {
      const t = readFileSync(join(d, f), 'utf8');
      assert.ok(t.includes('https://exemplo.test/'), f);
      assert.ok(!t.includes('github.io'), f);
    }
  } finally { rmSync(d, { recursive: true, force: true }); }
});
