// Ambiente dos testes de integração: sobe o servidor novo neste mesmo processo, com um banco na memória,
// e conversa com ele pela mesma biblioteca que o site usa. Cada arquivo de teste tem o seu banco.
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { startServer, ambienteLocal } from '../../scripts/servidor.mjs';
import { criarConta } from '../../servidor/contas.js';
import { derivarSenha } from '../../js/core/senha.js';
import { agora } from '../../servidor/comum.js';

export const servidor = await ambienteLocal();
const http = await startServer(+process.env.PORTA_TESTE || 0, servidor); http.unref();
export const URL_TESTE = `http://127.0.0.1:${http.address().port}`;
const db = servidor.DB.direto;
// Nos testes antigos as contas novas já entram liberadas; os testes da liberação manual ligam a opção quando precisam.
db.exec("UPDATE app_settings SET value = 'false' WHERE key = 'liberacao_manual'");

export const anonClient = () => createClient(URL_TESTE, 'educa-mais', { auth: { persistSession: false, autoRefreshToken: false } });

/** Cria uma conta direto no banco (como se a pessoa tivesse se cadastrado). */
export async function criarUsuario(nome, email, senha, dados = {}) {
  return (await criarConta(servidor.DB, { email, senha: await derivarSenha(email, senha), dados: { display_name: nome, ...dados } })).id;
}
export async function entrar(client, email, senha) {
  const { error } = await client.auth.signInWithPassword({ email, password: await derivarSenha(email, senha) });
  if (error) throw error;
}
export async function newUser(name = 'Aluno Teste', dados) {
  const email = `t-${randomUUID().slice(0, 8)}@teste.educamais.dev`, password = 'senhaTeste123';
  const id = await criarUsuario(name, email, password, dados), client = anonClient();
  await entrar(client, email, password);
  return { id, email, password, client };
}
/** Consulta direta no banco, para conferir o que ficou gravado. Devolve texto: colunas separadas por "|". */
export function sql(consulta) { return db.prepare(consulta).all().map(l => Object.values(l).join('|')).join('\n'); }

/** Primeira conta de administração: feita direto no banco (veja docs/SERVIDOR.md). */
export function tornarAdmin(email, nome) {
  const u = db.prepare('SELECT id FROM usuarios WHERE email = ?').get(email);
  db.prepare("UPDATE profiles SET role = 'admin', status = 'active', display_name = ? WHERE id = ?").run(nome, u.id);
  db.prepare("INSERT INTO audit_log (action, target_table, target_id, details, created_at) VALUES ('admin.bootstrap', 'profiles', ?, '{}', ?)").run(u.id, agora());
}
export async function newAdmin(name = 'Ryan') { const u = await newUser(name); tornarAdmin(u.email, name); return u; }

export const uuid = () => randomUUID();
export const Q1 = 'e0000000-0000-4000-a000-000000000001';   // 2x + 6 = 20 → correta: posição 1 ("7")
export const Q1_OK = 'e0000000-0000-4000-b000-00000000000b'; // opção posição 1 (1*10+1 = 11 = 0xb)
export const Q1_BAD = 'e0000000-0000-4000-b000-00000000000a'; // posição 0
