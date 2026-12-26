// Leitura e gravação das tabelas pela internet: /rest/v1/<tabela>.
// Entende o mesmo formato de pedido da biblioteca que o site já usa (filtros, colunas, ordem, limite, gravação em lote).
import { Erro, responder, linhas, linha, cmd, lit, data, negar, agora, limitar, novaVersao, UUID, semAcento } from './comum.js';
import { TABELAS, tabela, ler } from './tabelas.js';

// ---------- leitura ----------
const NOME = /^[a-z_][a-z0-9_]*$/;
const RESERVADOS = new Set(['select', 'order', 'limit', 'offset', 'on_conflict', 'columns', 'or', 'and']);

/** Separa por vírgula, respeitando parênteses e aspas. */
function partes(s) {
  const r = []; let n = 0, aspas = false, ini = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (aspas) { if (ch === '\\') i++; else if (ch === '"') aspas = false; } else if (ch === '"') aspas = true;
    else if (ch === '(') n++; else if (ch === ')') n--; else if (ch === ',' && !n) { r.push(s.slice(ini, i)); ini = i + 1; }
  }
  if (s.length > ini) r.push(s.slice(ini));
  return r;
}
const semAspas = s => /^".*"$/s.test(s) ? s.slice(1, -1).replace(/\\(.)/g, '$1') : s;

function coluna(t, n) {
  if (!NOME.test(n) || !t.colunas[n] || t.internas?.includes(n)) throw new Erro(`column ${t.nome}.${String(n).slice(0, 60)} does not exist`, '42703');
  return n;
}
function valorFiltro(t, col, v) {
  switch (t.colunas[col].tipo) {
    case 'b': return v === 'true' || v === '1' ? 1 : 0;
    case 'i': case 'r': { const n = Number(v); if (v === '' || Number.isNaN(n)) throw new Erro(`invalid input syntax for number: "${v.slice(0, 40)}"`, '22P02'); return n; }
    case 'd': return data(v);
    case 'u': if (!UUID.test(v)) throw new Erro(`invalid input syntax for type uuid: "${v.slice(0, 40)}"`, '22P02'); return v;
    default: return v;
  }
}
const COMPARA = { eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=' };
function filtro(t, a, col, expr, P) {
  if (t.nome === 'questions' && col === 'search') {
    const m = /^fts(?:\([a-z]+\))?\.(.*)$/s.exec(expr); if (!m) throw new Erro('Busca inválida.', '42601');
    const palavras = semAcento(m[1]).toLowerCase().split(/[\s&|]+/).filter(Boolean).slice(0, 8);
    // sem o "s" final, "funções" também encontra "função" e "células" encontra "célula"
    return palavras.length ? '(' + palavras.map(w => `instr(${a}.busca, ${P(w.length > 4 ? w.replace(/s$/, '') : w)}) > 0`).join(' AND ') + ')' : '1';
  }
  coluna(t, col);
  if (expr.startsWith('not.')) return `NOT coalesce(${filtro(t, a, col, expr.slice(4), P)}, 0)`;
  const i = expr.indexOf('.'), op = expr.slice(0, i), v = expr.slice(i + 1), k = `${a}.${col}`;
  if (COMPARA[op]) return `${k} ${COMPARA[op]} ${P(valorFiltro(t, col, v))}`;
  if (op === 'is') return { null: `${k} IS NULL`, not_null: `${k} IS NOT NULL`, true: `${k} = 1`, false: `${k} = 0` }[v] || (() => { throw new Erro('Filtro inválido.', '42601'); })();
  if (op === 'in') return `${k} IN (SELECT value FROM json_each(${P(JSON.stringify(partes(v.replace(/^\(|\)$/g, '')).map(x => valorFiltro(t, col, semAspas(x)))))}))`;
  if (op === 'like' || op === 'ilike') { const p = v.replace(/\*/g, '%'); if (p.length > 40) throw new Erro('Busca longa demais.', '22023'); return `${k} LIKE ${P(p)}`; }
  throw new Erro(`Filtro não aceito: ${op.slice(0, 20)}`, '42601');
}
function grupo(t, a, s, juntar, P) {
  const xs = partes(s.replace(/^\(|\)$/g, '')).map(x => {
    const g = /^(and|or)(\(.*\))$/s.exec(x); if (g) return grupo(t, a, g[2], g[1], P);
    const i = x.indexOf('.'); const m = /^([a-z]+\.)(.*)$/s.exec(x.slice(i + 1));
    return filtro(t, a, x.slice(0, i), m && m[1] !== 'in.' && m[1] !== 'not.' ? m[1] + semAspas(m[2]) : x.slice(i + 1), P);
  });
  return '(' + xs.join(juntar === 'or' ? ' OR ' : ' AND ') + ')';
}
function filtros(t, a, q, P) {
  const r = [];
  for (const [k, v] of q) {
    if (k === 'or' || k === 'and') r.push(grupo(t, a, v, k, P));
    else if (!RESERVADOS.has(k)) r.push(filtro(t, a, k, v, P));
  }
  return r;
}

/** Colunas pedidas → um texto JSON por linha, montado pelo próprio banco (poupa o processamento do servidor). */
async function montar(c, t, a, pedido, nivel = 0) {
  const campos = [];
  const por = n => {
    const k = `${a}.${n}`, tipo = t.colunas[n].tipo;
    campos.push([n, tipo === 'b' ? `iif(${k} IS NULL, 'null', iif(${k}, 'true', 'false'))` : tipo === 'j' ? `ifnull(${k}, 'null')` : `json_quote(${k})`]);
  };
  for (const x of partes(pedido.replace(/\s+/g, ''))) {
    if (x === '*') { Object.keys(t.colunas).filter(n => !t.internas?.includes(n)).forEach(por); continue; }
    const m = /^([a-z_]+)\((.*)\)$/.exec(x);
    if (!m) { por(coluna(t, x)); continue; }
    const rel = t.relacoes[m[1]]; if (!rel || nivel > 1) throw new Erro(`Could not find a relationship between '${t.nome}' and '${m[1]}'`, 'PGRST200');
    const f = tabela(m[1]), e = `${a}_${campos.length}`, onde = `${rel[1](a, e)} AND ${await f.ler(c, e)}`;
    if (m[2] === 'count') { campos.push([m[1], `'[{"count":' || (SELECT count(*) FROM ${f.nome} ${e} WHERE ${onde}) || '}]'`]); continue; }
    const linhaF = await montar(c, f, e, m[2], nivel + 1);
    campos.push([m[1], rel[0] === 'varios' ? `'[' || (SELECT ifnull(group_concat(${linhaF}, ','), '') FROM ${f.nome} ${e} WHERE ${onde}) || ']'` : `ifnull((SELECT ${linhaF} FROM ${f.nome} ${e} WHERE ${onde}), 'null')`]);
  }
  if (!campos.length) por(t.pk[0]);
  return campos.map(([n, sql], i) => `'${i ? ',' : '{'}"${n}":' || ${sql}`).join(' || ') + " || '}'";
}

/** Ordem alfabética do português: ignora acentos e maiúsculas. */
const ALFABETICAS = new Set(['name', 'title', 'display_name', 'module']);
const alfabeto = k => [['áàâã', 'a'], ['éê', 'e'], ['í', 'i'], ['óôõ', 'o'], ['úü', 'u'], ['ç', 'c']].reduce((s, [de, para]) => [...de + de.toUpperCase()].reduce((x, ch) => `replace(${x}, '${ch}', '${para}')`, s), `lower(${k})`);
export const ordemAlfabetica = alfabeto;
function ordem(t, a, s) {
  return partes(s).map(x => {
    const [n, ...m] = x.split('.'); coluna(t, n);
    const desc = m.includes('desc'), k = `${a}.${n}`;
    const nulos = t.colunas[n].obrigatoria ? '' : m.includes('nullsfirst') ? ' NULLS FIRST' : m.includes('nullslast') ? ' NULLS LAST' : desc ? ' NULLS FIRST' : ' NULLS LAST';
    return (ALFABETICAS.has(n) ? alfabeto(k) : k) + (desc ? ' DESC' : '') + nulos;
  }).join(', ');
}
function parametros() { const v = []; const P = x => { v.push(x); return '?' + v.length; }; P.v = v; return P; }
const inteiro = (v, max) => Math.min(Math.max(parseInt(v, 10) || 0, 0), max);
const LIMITE = 1000;

async function consultar(c, t, q, { extra = null, P = parametros() } = {}) {
  const corpo = await montar(c, t, 'a', q.get('select') || '*');
  const onde = [await t.ler(c, 'a'), ...(extra ? [extra(P)] : filtros(t, 'a', q, P))].join(' AND ');
  return { corpo, onde, P };
}
const PODE = { 42501: 401 };
function exigirPessoa(c, t) { if (!c.uid && !t.publica) throw new Erro(`permission denied for table ${t.nome}`, '42501', PODE[42501]); }

async function selecionar(c, t, q, req) {
  exigirPessoa(c, t);
  const { corpo, onde, P } = await consultar(c, t, q);
  const lim = q.has('limit') ? inteiro(q.get('limit'), 10000) : LIMITE, ini = inteiro(q.get('offset'), 1e7);
  const contar = /count=/.test(req.headers.get('prefer') || '');
  const cs = [];
  if (req.method !== 'HEAD') cs.push(cmd(c.db, `SELECT ${corpo} AS j FROM ${t.nome} a WHERE ${onde}${q.get('order') ? ' ORDER BY ' + ordem(t, 'a', q.get('order')) : ''} LIMIT ${lim} OFFSET ${ini}`, ...P.v));
  if (contar) cs.push(cmd(c.db, `SELECT count(*) AS n FROM ${t.nome} a WHERE ${onde}`, ...P.v));
  const r = cs.length ? await c.db.batch(cs) : [];
  const js = req.method === 'HEAD' ? [] : r[0].results.map(x => x.j);
  const total = contar ? r[r.length - 1].results[0].n : '*';
  return entregar(js, req, 200, { 'content-range': `${js.length ? `${ini}-${ini + js.length - 1}` : '*'}/${total}` });
}
function entregar(js, req, status = 200, cab = {}) {
  if (/vnd\.pgrst\.object/.test(req.headers.get('accept') || '')) {
    if (js.length !== 1) return responder({ code: 'PGRST116', message: 'Cannot coerce the result to a single JSON object', details: `The result contains ${js.length} rows`, hint: null }, 406);
    return responder(js[0], status, cab);
  }
  return responder(req.method === 'HEAD' ? null : `[${js.join(',')}]`, status, cab);
}

// ---------- gravação ----------
/** Confere e converte uma linha recebida. Coluna desconhecida ou tipo errado é recusado. */
function conferirLinha(t, l) {
  if (!l || typeof l !== 'object' || Array.isArray(l)) throw new Erro('Formato inválido.', '22P02');
  const o = {};
  for (const k in l) {
    if (!Object.hasOwn(t.colunas, k) || t.internas?.includes(k)) throw new Erro(`Could not find the '${k.slice(0, 60)}' column of '${t.nome}' in the schema cache`, 'PGRST204');
    let v = l[k]; const tipo = t.colunas[k].tipo;
    if (v != null) {
      if (tipo === 'd') v = data(v);
      else if (tipo === 'u') { v = String(v).toLowerCase(); if (!UUID.test(v)) throw new Erro('invalid input syntax for type uuid', '22P02'); }
      else if (tipo === 'b') { if (typeof v !== 'boolean') v = v === 'true' || v === 1; }
      else if (tipo === 'i') { v = v === '' ? NaN : Number(v); if (!Number.isSafeInteger(v)) throw new Erro(`invalid input syntax for type integer (${k})`, '22P02'); }
      else if (tipo === 'r') { v = v === '' ? NaN : Number(v); if (!Number.isFinite(v)) throw new Erro(`invalid input syntax for number (${k})`, '22P02'); }
      else if (tipo === 't') v = String(v);
    }
    o[k] = v;
  }
  return o;
}
function conferirValores(t, l) {
  for (const k in t.confere) {
    const v = l[k], r = t.confere[k];
    if (v != null && !(r instanceof RegExp ? r.test(v) : r(v))) throw new Erro(`violates check constraint "${t.nome}_${k}_check"`, '23514');
  }
}
function completar(c, t, l) { for (const k in t.padrao) if (l[k] === undefined) l[k] = t.padrao[k](c); return l; }

const valorSql = (t, k) => t.colunas[k].tipo === 'j' ? `CASE WHEN j.value ->> '${k}' IS NULL THEN NULL ELSE j.value -> '${k}' END` : `j.value ->> '${k}'`;
/** Parte lotes grandes em pedaços de até 1 MB (o limite de cada valor no banco é 2 MB). */
function pedacos(ls) {
  const r = []; let atual = [], n = 0;
  for (const l of ls) { const s = JSON.stringify(l); if (n && n + s.length > 1e6) { r.push(atual); atual = []; n = 0; } atual.push(s); n += s.length; }
  if (atual.length) r.push(atual);
  return r.map(x => `[${x.join(',')}]`);
}
const colunasDe = ls => [...new Set(ls.flatMap(l => Object.keys(l)))];
export function inserirLinhas(db, t, ls, fim = '') {
  const cs = colunasDe(ls);
  return pedacos(ls).map(p => cmd(db, `INSERT INTO ${t.nome} (${cs.join(', ')}) SELECT ${cs.map(k => valorSql(t, k)).join(', ')} FROM json_each(?1) j WHERE 1 ORDER BY j.key ${fim}`, p));
}
function atualizarLinhas(db, t, ls, cs) {
  const chave = t.pk.map(k => `${t.nome}.${k} = j.value ->> '${k}'`).join(' AND ');
  return pedacos(ls).map(p => cmd(db, `UPDATE ${t.nome} SET ${cs.map(k => `${k} = ${valorSql(t, k)}`).join(', ')} FROM json_each(?1) j WHERE ${chave}`, p));
}
function auditoria(c, t, acao, l) {
  const info = t.nome === 'questions' ? { code: l.code, status: l.status, visibility: l.visibility, owner_id: l.owner_id } : t.nome === 'app_settings' ? { value: acao === 'delete' ? null : l.key === 'visual.foto' ? '(imagem)' : l.value }
    : t.nome === 'roles' ? { permissions: l.permissions } : l.name !== undefined ? { name: l.name } : l.title !== undefined ? { title: l.title } : l.status !== undefined ? { status: l.status } : {};
  return { actor_id: c.uid, action: acao, target_table: t.nome, target_id: String(l.id ?? l.key ?? l.user_id), details: info, created_at: agora() };
}
const registrar = (c, t, acao, ls) => t.auditar ? inserirLinhas(c.db, TABELAS.audit_log, ls.map(l => auditoria(c, t, acao, l))) : [];
const igual = (a, b) => a === b || JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * Grava linhas novas e alteradas de uma vez só (ou tudo ou nada).
 * novas: linhas completas; mudadas: [{ novo, antigo }]
 */
export async function gravar(c, t, novas, mudadas = [], { conferido = false } = {}) {
  for (const l of novas) completar(c, t, l);
  const itens = [...novas.map(novo => ({ novo, antigo: null })), ...mudadas];
  if (!itens.length) return itens;
  if (t.toca) for (const l of mudadas) l.novo.updated_at = agora();
  for (const l of novas) for (const k of ['created_at', 'updated_at', 'synced_at', 'joined_at']) if (t.colunas[k] && l[k] == null) l[k] = agora();
  if (novas.length && t.limite) await limitar(c, ...t.limite, novas.length);
  await t.antes?.(c, itens);
  for (const { novo, antigo } of itens) {
    conferirValores(t, novo);
    if (!conferido && !antigo && !(await t.inserir?.(c, novo))) negar(`new row violates row-level security policy for table "${t.nome}"`);
    if (t.aceitar && !conferido && !(await t.aceitar(c, novo, antigo))) negar(`new row violates row-level security policy for table "${t.nome}"`);
  }
  const cs = [];
  if (novas.length) cs.push(...inserirLinhas(c.db, t, novas), ...registrar(c, t, 'insert', novas));
  if (mudadas.length) {
    const cols = Object.keys(t.colunas).filter(k => mudadas.some(({ novo, antigo }) => !igual(novo[k], antigo[k])));
    const chaves = [...new Set([...t.pk, ...cols])];
    if (cols.length) cs.push(...atualizarLinhas(c.db, t, mudadas.map(({ novo }) => Object.fromEntries(chaves.map(k => [k, novo[k] ?? null]))), cols));
    cs.push(...registrar(c, t, 'update', mudadas.map(l => l.novo)));
  }
  if (t.depois) cs.push(...t.depois(c, itens));
  if (t.conteudo) cs.push(novaVersao(c.db));
  await c.db.batch(cs);
  return itens;
}

/** Dados de estudo: um comando só para o lote todo, com "a última edição vence". */
async function gravarEstudo(c, t, ls, { ignorar, juntar }) {
  if (!c.ativo) negar(`new row violates row-level security policy for table "${t.nome}"`);
  const pedidas = colunasDe(ls);
  ls.forEach((l, i) => {
    if (l.user_id !== undefined && l.user_id !== c.uid) negar(`new row violates row-level security policy for table "${t.nome}"`);
    l.user_id = c.uid; completar(c, t, l);
    if (t.colunas.created_at) l.created_at ??= agora(i);
    if (t.colunas.updated_at && (!l.updated_at || Date.parse(l.updated_at) > Date.now() + 3e5)) l.updated_at = agora(i);   // relógio do aparelho muito adiantado
    l.synced_at = agora(i);
    if (t.nome === 'answers') l.is_correct = false;
    conferirValores(t, l);
  });
  const itens = ls.map(novo => ({ novo, antigo: null }));
  if (t.limite) await limitar(c, ...t.limite, ls.length);
  await t.antes?.(c, itens);
  const alvo = `ON CONFLICT (${t.pk.join(', ')})`;
  const mudar = pedidas.filter(k => !t.pk.includes(k) && k !== 'user_id' && k !== 'created_at');
  const fim = ignorar ? `${alvo} DO NOTHING` : !juntar ? '' : `${alvo} DO UPDATE SET ${[...new Set([...mudar, 'updated_at', 'synced_at'])].map(k => `${k} = excluded.${k}`).join(', ')}
    WHERE ${t.nome}.user_id = excluded.user_id AND excluded.updated_at >= ${t.nome}.updated_at`;
  const cs = [...inserirLinhas(c.db, t, ls, fim), ...(t.depois ? t.depois(c, itens) : [])];
  // o id já existe e é de outra pessoa: nada foi gravado por cima, e quem pediu fica sabendo
  if (t.pk[0] === 'id' && juntar && !ignorar) cs.push(cmd(c.db, `SELECT count(*) AS n FROM json_each(?1) j JOIN ${t.nome} x ON x.id = j.value WHERE x.user_id <> ?2`, JSON.stringify(ls.map(l => l.id)), c.uid));
  const r = await c.db.batch(cs);
  if (t.pk[0] === 'id' && juntar && !ignorar && r[r.length - 1].results[0].n) negar(`new row violates row-level security policy for table "${t.nome}"`);
  return itens;
}

const porChave = (t, ls) => P => `(${t.pk.map(k => 'a.' + k).join(', ')}) IN (SELECT ${t.pk.map((_, i) => `value ->> ${i}`).join(', ')} FROM json_each(${P(JSON.stringify(ls.map(l => t.pk.map(k => l[k]))))}))`;
async function devolver(c, t, q, ls, req, status) {
  if (!/return=representation/.test(req.headers.get('prefer') || '')) return responder(null, status === 201 ? 201 : 204);
  if (!ls.length) return entregar([], req, status);
  const { corpo, onde, P } = await consultar(c, t, q, { extra: porChave(t, ls) });
  return entregar((await linhas(c.db, `SELECT ${corpo} AS j FROM ${t.nome} a WHERE ${onde}`, ...P.v)).map(x => x.j), req, status);
}
const proibida = (t, c) => { throw new Erro(`permission denied for table ${t.nome}`, '42501', c.uid ? 403 : 401); };

async function inserir(c, t, q, req) {
  if (!c.uid || !(t.estudo || t.inserir)) proibida(t, c);
  const corpo = await req.json(); const recebidas = Array.isArray(corpo) ? corpo : [corpo];
  if (!recebidas.length) return devolver(c, t, q, [], req, 201);
  if (recebidas.length > 1000) throw new Erro('Linhas demais em um envio só.', '54000', 413);
  const ls = recebidas.map(l => conferirLinha(t, l));
  const pref = req.headers.get('prefer') || '', juntar = /resolution=merge-duplicates/.test(pref), ignorar = /resolution=ignore-duplicates/.test(pref);
  if (t.estudo) {
    if (juntar && t.soInsere) proibida(t, c);
    return devolver(c, t, q, (await gravarEstudo(c, t, ls, { ignorar, juntar })).map(i => i.novo), req, 201);
  }
  let antigas = [];
  if (juntar || ignorar) {
    if (juntar && !t.alterar) proibida(t, c);
    const P = parametros(); antigas = (await linhas(c.db, `SELECT a.*, ${t.alterar ? await t.alterar(c, 'a') : '0'} AS _pode FROM ${t.nome} a WHERE ${porChave(t, ls)(P)}`, ...P.v));
  }
  const chave = l => t.pk.map(k => l[k]).join('|'), mapa = new Map(antigas.map(l => [chave(l), l]));
  const novas = ls.filter(l => !mapa.has(chave(l))), mudadas = [];
  if (juntar) for (const l of ls) {
    const v = mapa.get(chave(l)); if (!v) continue;
    if (!v._pode || t.colunasAlterar) proibida(t, c);
    delete v._pode; const antigo = ler(t, v); mudadas.push({ antigo, novo: { ...antigo, ...l } });
  }
  const r = await gravar(c, t, novas, mudadas);
  return devolver(c, t, q, r.map(i => i.novo), req, 201);
}

async function alterar(c, t, q, req) {
  if (!c.uid || !t.alterar || t.soInsere) proibida(t, c);
  const m = conferirLinha(t, await req.json());
  if (t.colunasAlterar && Object.keys(m).some(k => !t.colunasAlterar.includes(k))) proibida(t, c);
  const P = parametros(), fs = filtros(t, 'a', q, P);
  if (!fs.length) throw new Erro('UPDATE requires a WHERE clause', '21000');
  if (t.estudo) {
    // mesma regra da sincronização: versão mais antiga que a guardada é ignorada
    delete m.user_id; if (!c.ativo) return devolver(c, t, q, [], req, 200);
    if (t.colunas.updated_at && (!m.updated_at || Date.parse(m.updated_at) > Date.now() + 3e5)) m.updated_at = agora();
    m.synced_at = agora(); conferirValores(t, m);
  }
  const achadas = await linhas(c.db, `SELECT a.* FROM ${t.nome} a WHERE ${[await t.alterar(c, 'a'), ...fs].join(' AND ')} LIMIT 1000`, ...P.v);
  let mudadas = achadas.map(v => { const antigo = ler(t, v); return { antigo, novo: { ...antigo, ...m } }; });
  if (t.estudo) mudadas = mudadas.filter(({ antigo: v }) => !v.updated_at || m.updated_at >= v.updated_at);
  await gravar(c, t, [], mudadas);
  return devolver(c, t, q, mudadas.map(i => i.novo), req, 200);
}

async function apagar(c, t, q, req) {
  if (!c.uid || !t.apagar) proibida(t, c);
  const P = parametros(), fs = filtros(t, 'a', q, P);
  if (!fs.length) throw new Erro('DELETE requires a WHERE clause', '21000');
  const achadas = (await linhas(c.db, `SELECT a.* FROM ${t.nome} a WHERE ${[await t.apagar(c, 'a'), ...fs].join(' AND ')} LIMIT 1000`, ...P.v)).map(l => ler(t, l));
  if (achadas.length) t.antesDeApagar?.(c, achadas);
  const resposta = await devolver(c, t, q, achadas, req, 200);
  if (achadas.length) {
    const P2 = parametros(), onde = porChave(t, achadas)(P2).replaceAll('a.', `${t.nome}.`);
    await c.db.batch([cmd(c.db, `DELETE FROM ${t.nome} WHERE ${onde}`, ...P2.v), ...registrar(c, t, 'delete', achadas), ...(t.conteudo ? [novaVersao(c.db)] : [])]);
  }
  return resposta;
}

export async function rest(c, nome, url, req) {
  const t = tabela(nome), q = url.searchParams;
  switch (req.method) {
    case 'GET': case 'HEAD': return selecionar(c, t, q, req);
    case 'POST': return inserir(c, t, q, req);
    case 'PATCH': return alterar(c, t, q, req);
    case 'DELETE': return apagar(c, t, q, req);
    default: throw new Erro('Método não aceito.', '42601', 405);
  }
}
