-- Mudança de 01/01/2027: Comunidade e dados de contato. Aplicar uma vez no D1 que já existe (bancos novos já nascem com isso).
-- As tabelas precisam ser as mesmas do fim de esquema.sql (há um teste que confere).
-- Comunidade: nome de usuário, amigos, salas de estudo, mensagens e denúncias.
-- Estas tabelas não aparecem em tabelas.js de propósito: só as funções de comunidade.js leem e gravam nelas.
CREATE TABLE social_profiles (
  user_id TEXT NOT NULL PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  handle TEXT NOT NULL UNIQUE,
  busca TEXT NOT NULL DEFAULT '',          -- nome sem acento, para a busca
  searchable INTEGER NOT NULL DEFAULT 1,
  bio TEXT,
  last_active_at TEXT,
  created_at TEXT NOT NULL,
  CHECK (length(bio) <= 160)
) STRICT, WITHOUT ROWID;

CREATE TABLE friendships (
  par TEXT NOT NULL PRIMARY KEY,           -- os dois ids em ordem, "menor:maior"
  requester_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  addressee_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL,
  responded_at TEXT,
  CHECK (status IN ('pending', 'accepted')),
  CHECK (requester_id <> addressee_id)
) STRICT, WITHOUT ROWID;
CREATE INDEX friendships_pediu ON friendships (requester_id, status);
CREATE INDEX friendships_recebeu ON friendships (addressee_id, status);

CREATE TABLE user_blocks (
  blocker_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  blocked_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (blocker_id, blocked_id)
) STRICT, WITHOUT ROWID;
CREATE INDEX user_blocks_bloqueado ON user_blocks (blocked_id);

CREATE TABLE study_rooms (
  id TEXT NOT NULL PRIMARY KEY,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  topic TEXT,
  description TEXT,
  busca TEXT NOT NULL DEFAULT '',
  owner_id TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  invite_code TEXT NOT NULL UNIQUE,
  max_members INTEGER NOT NULL DEFAULT 20,
  direct_key TEXT UNIQUE,                  -- só nas conversas diretas: "menor:maior"
  archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  last_message_at TEXT,
  CHECK (kind IN ('public', 'friends', 'private', 'direct')),
  CHECK (length(trim(name)) BETWEEN 2 AND 60),
  CHECK (length(topic) <= 60),
  CHECK (length(description) <= 400),
  CHECK (max_members BETWEEN 2 AND 50)
) STRICT, WITHOUT ROWID;
CREATE INDEX study_rooms_lista ON study_rooms (archived, kind, last_message_at DESC);
CREATE INDEX study_rooms_dono ON study_rooms (owner_id);

CREATE TABLE room_members (
  room_id TEXT NOT NULL REFERENCES study_rooms(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member',
  joined_at TEXT NOT NULL,
  last_read_id INTEGER NOT NULL DEFAULT 0, -- última mensagem lida
  seen_at TEXT,                            -- última vez com a sala aberta
  in_call INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (room_id, user_id),
  CHECK (role IN ('owner', 'member'))
) STRICT, WITHOUT ROWID;
CREATE INDEX room_members_pessoa ON room_members (user_id);

CREATE TABLE room_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id TEXT NOT NULL REFERENCES study_rooms(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  CHECK (length(body) BETWEEN 1 AND 2000)
) STRICT;
CREATE INDEX room_messages_sala ON room_messages (room_id, id);
CREATE INDEX room_messages_autor ON room_messages (user_id);
CREATE INDEX room_messages_apagadas ON room_messages (room_id, id) WHERE deleted = 1;

CREATE TABLE social_reports (
  id TEXT NOT NULL PRIMARY KEY,
  reporter_id TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  target_id TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  room_id TEXT REFERENCES study_rooms(id) ON DELETE SET NULL,
  message_txt TEXT,                        -- cópia da mensagem denunciada
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TEXT NOT NULL,
  resolved_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  resolved_at TEXT,
  CHECK (length(trim(reason)) BETWEEN 3 AND 500),
  CHECK (status IN ('open', 'resolved'))
) STRICT, WITHOUT ROWID;

-- Não sabemos a idade das contas que já existem: elas começam com a Comunidade desligada, e a administração liga uma por uma.
UPDATE student_controls SET blocked_features = json_insert(blocked_features, '$[#]', 'comunidade')
  WHERE NOT EXISTS (SELECT 1 FROM json_each(blocked_features) WHERE value = 'comunidade');
INSERT INTO student_controls (user_id, blocked_features, updated_at)
  SELECT id, '["comunidade"]', strftime('%Y-%m-%dT%H:%M:%f000Z', 'now') FROM profiles WHERE role = 'student' AND id NOT IN (SELECT user_id FROM student_controls);

-- Dados públicos de contato (rodapé e aviso de privacidade). Vazios até a administração preencher.
INSERT OR IGNORE INTO app_settings (key, value, description, is_public, updated_at) VALUES
('contato.nome', '""', 'Nome ou razão social de quem responde pelo Educa Mais.', 1, '2027-01-01T00:00:00.000000Z'),
('contato.documento', '""', 'CNPJ (ou CPF) de quem vende.', 1, '2027-01-01T00:00:00.000000Z'),
('contato.endereco', '""', 'Endereço de quem vende.', 1, '2027-01-01T00:00:00.000000Z'),
('contato.email', '""', 'E-mail de atendimento e de pedidos sobre dados pessoais.', 1, '2027-01-01T00:00:00.000000Z'),
('contato.whatsapp', '""', 'WhatsApp de atendimento.', 1, '2027-01-01T00:00:00.000000Z');
