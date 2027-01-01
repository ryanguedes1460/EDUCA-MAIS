import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { registrarFaculdades, aplicarKits, faculdade, siglaDe, situacao, normalizarPerfil, FACULDADES } from '../../js/lib/vestibular.js';
import { diasAte, filaRevisao, ritmo } from '../../js/lib/area-particular.js';
const ler = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');

test('lista do INEP: completa, sem repetir código e com estado', () => {
  const { faculdades } = JSON.parse(ler('conteudo/faculdades.json'));
  assert.ok(faculdades.length > 2300);
  assert.equal(new Set(faculdades.map(f => f[0])).size, faculdades.length);
  const fs = registrarFaculdades(faculdades);
  assert.ok(fs.every(f => f.nome && /^[A-Z]{2}$/.test(f.uf) && f.estilos.length && siglaDe(f)));
});
test('faculdade por pedido: treino do estado, depois o preparado, e as situações', () => {
  const [f] = registrarFaculdades([[999, 'FAZ', 'Faculdade Z', 'SP', 'Cidade', 0]]), t = Date.parse('2027-01-01T00:00:00Z'), pedido = { due_at: '2027-01-02T00:00:00Z' };
  assert.ok(f.estilos.includes('Estilo Unesp'));
  assert.equal(situacao(f, pedido, t), 'preparando'); assert.equal(situacao(f, pedido, t + 2 * 864e5), 'geral');
  aplicarKits([{ faculdade: 'ies:999', situacao: 'pronta', estilos: ['Estilo FUVEST'] }]);
  assert.deepEqual([situacao(f, pedido, t), f.estilos], ['pronta', ['Estilo FUVEST']]);
  aplicarKits([{ faculdade: 'ies:999', situacao: 'sem_material', estilos: [] }]);
  assert.equal(situacao(f, pedido, t), 'sem_material'); assert.ok(f.estilos.includes('Estilo Unesp'));
  assert.equal(situacao(FACULDADES[0]), 'disponivel');
  assert.deepEqual(normalizarPerfil({ faculdades: ['ies:999', 'ies:0', 'nada', 'ies:999'] }).faculdades, ['ies:999']);
  assert.equal(faculdade('nada'), undefined);
});
test('área particular: dias até a prova, ordem da revisão e ritmo', () => {
  assert.equal(diasAte('2027-12-09', '2027-01-01'), 342); assert.equal(diasAte('2027-01-01', '2027-01-01'), 0);
  const c = (id, p) => ({ id, p, m: 'X', obj: 1, diss: 0 }), cs = [c('a', 3), c('b', 1), c('d', 1), c('e', 2)], agora = Date.parse('2027-02-10T00:00:00Z');
  const estado = { c: { a: { n: 1, em: '2027-02-08T00:00:00Z' }, d: { n: 3, em: '2027-02-01T00:00:00Z' } } };
  assert.deepEqual(filaRevisao(cs, estado, { agora }).map(x => x.id), ['a', 'b', 'e']);   // "sei" ainda descansa
  assert.deepEqual(ritmo(cs, estado, 44), { faltam: 2, semanas: 2, porSemana: 1 });
});
test('o service worker nunca guarda respostas do servidor', () => {
  const ouvintes = {}, self = { addEventListener: (t, f) => { ouvintes[t] = f; }, location: { origin: 'https://x.dev' } };
  vm.runInNewContext(ler('sw.js'), { self, location: self.location, URL, caches: { open: async () => ({ match: async () => 1 }), match: async () => 1 }, fetch: async () => ({ ok: true, clone() {} }), setTimeout, clearTimeout, Response, Promise });
  const atende = url => { let sim = false; ouvintes.fetch({ request: { method: 'GET', url, mode: 'cors', destination: '', headers: new Headers() }, respondWith: p => { sim = true; Promise.resolve(p).catch(() => {}); }, waitUntil() {} }); return sim; };
  for (const p of ['rest/v1/profiles?select=*', 'auth/v1/user', 'storage/v1/object/a']) assert.equal(atende('https://x.dev/' + p), false, p);
  assert.equal(atende('https://x.dev/css/educa.css'), true);
});
