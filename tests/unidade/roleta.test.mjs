// Roleta de matérias: cada questão do banco precisa cair num cartão, uma vez só.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { expandir } from '../../js/core/banco.js';
import { MATERIAS, assuntos, assuntosBase, montarLista, resumosDe } from '../../js/lib/roleta.js';
import { DISCIPLINAS, RESUMOS } from '../../js/data/resumos.js';
import { hasIcon } from '../../js/app/icones.js';

const J = f => JSON.parse(readFileSync(new URL(`../../conteudo/${f}.json`, import.meta.url)));
const c = J('catalogo');
const partes = [['banco', 'e1'], ['provas', 'e2'], ['colecao', 'e3']].map(([f, p]) => expandir(J(f), p));
const junta = (k, base) => [...new Map([...base, ...partes.flatMap(p => p[k])].map(x => [x.id, x])).values()];
const cat = {
  subjects: junta('subjects', c.subjects), boards: junta('boards', c.boards), bank: partes.flatMap(p => p.questions),
  topics: junta('topics', c.topics.map(t => ({ ...t, subject_id: t.subject, parent_id: t.parent || null })))
};
const oficial = q => /Prova oficial/.test(q.source);

test('toda matéria da roleta abre assuntos com questões, sem perder nem repetir questão', () => {
  for (const m of MATERIAS.filter(x => x.tipo === 'materia')) {
    const l = assuntos(cat, m.id), s = cat.subjects.find(x => x.name === m.nome);
    const ids = l.flatMap(a => a.qs.map(q => q.id));
    assert.ok(l.length >= 2, m.nome);
    assert.equal(ids.length, cat.bank.filter(q => q.subject_id === s.id).length, m.nome);
    assert.equal(new Set(ids).size, ids.length, m.nome);
    assert.equal(new Set(l.map(a => a.id)).size, l.length);
    // conteúdo novo fora do mapa ganharia cartão solto: o mapa precisa estar completo
    assert.equal(l.length, assuntosBase(m.id).length, `${m.nome}: ${l.map(a => a.nome)}`);
  }
});

test('Física tem mecânica e hidráulica; hidráulica só traz hidrostática', () => {
  const f = assuntos(cat, 'fisica');
  assert.ok(f.find(a => a.id === 'mecanica').qs.length > 1000);
  const nomes = new Set(f.find(a => a.id === 'hidraulica').qs.map(q => { const t = cat.topics.find(x => x.id === q.topic_id); return cat.topics.find(x => x.id === t.parent_id)?.name || t.name; }));
  assert.deepEqual([...nomes], ['Hidrostática']);
});

test('ENEM só tem prova oficial; vestibulares nunca aparecem como oficiais', () => {
  assert.ok(assuntos(cat, 'enem').every(a => a.qs.every(oficial)));
  const v = assuntos(cat, 'vestibulares');
  assert.equal(v.length, assuntosBase('vestibulares').length);
  assert.ok(v.every(a => a.qs.length && !a.qs.some(oficial)));
});

test('filtros por dificuldade e origem; questões já feitas vão para o fim', () => {
  const qs = assuntos(cat, 'fisica').find(a => a.id === 'mecanica').qs;
  assert.ok(montarLista(qs, { dificuldade: '3' }).every(q => q.difficulty === 3));
  const of = montarLista(qs, { origem: 'oficial' });
  assert.ok(of.length && of.every(oficial));
  const primeira = montarLista(qs)[0];
  assert.equal(montarLista(qs, { ultimas: new Map([[primeira.id, true]]) }).at(-1).id, primeira.id);
});

test('ícones existem e a revisão encontra resumos', () => {
  for (const m of MATERIAS) { assert.ok(hasIcon(m.icone), m.icone); for (const a of assuntosBase(m.id)) assert.ok(hasIcon(a.icone), a.icone); }
  const a = assuntos(cat, 'fisica').find(x => x.id === 'mecanica');
  assert.ok(resumosDe(cat, 'fisica', a, DISCIPLINAS, RESUMOS).length > 0);
});
