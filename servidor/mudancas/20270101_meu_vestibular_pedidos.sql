-- Mudança de 01/01/2027: pedidos de faculdades e área particular. Aplicar uma vez no D1 que já existe (bancos novos já nascem com isso).
-- As tabelas precisam ser as mesmas do fim de esquema.sql (há um teste que confere).
-- Meu Vestibular: pedidos de faculdades, o que foi preparado para cada uma e a área particular de uma conta.
CREATE TABLE faculty_requests (
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  faculdade TEXT NOT NULL,                 -- "ies:<código do INEP>" (conteudo/faculdades.json)
  created_at TEXT NOT NULL,
  due_at TEXT NOT NULL,                    -- prazo prometido à pessoa: um dia
  PRIMARY KEY (user_id, faculdade)
) STRICT, WITHOUT ROWID;
CREATE INDEX faculty_requests_prazo ON faculty_requests (due_at);

CREATE TABLE faculty_kits (
  faculdade TEXT NOT NULL PRIMARY KEY,
  situacao TEXT NOT NULL,
  estilos TEXT NOT NULL DEFAULT '[]',      -- bancas cujas questões entram no treino desta faculdade
  recado TEXT,                             -- aviso para quem escolheu
  updated_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL,
  CHECK (situacao IN ('pronta', 'sem_material')),
  CHECK (length(recado) <= 400)
) STRICT, WITHOUT ROWID;

CREATE TABLE private_area (
  owner_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  part TEXT NOT NULL,                      -- geral, provas, videos, conteudos, cartoes (gravadas pela administração do banco) ou estado (a própria pessoa)
  body TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (owner_id, part)
) STRICT, WITHOUT ROWID;
