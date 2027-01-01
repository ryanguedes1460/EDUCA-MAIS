-- Banco de dados do Educa Mais no Cloudflare D1 (SQLite).
-- Quem pode ler e gravar cada tabela está em tabelas.js; as colunas também estão em colunas.js.
-- Datas: texto UTC no formato 2026-12-26T19:11:00.000000Z (sempre 6 casas, para a ordem do texto ser a ordem do tempo).
-- Sim/não: 1 e 0. Listas e objetos: texto JSON.

CREATE TABLE usuarios (
  id TEXT NOT NULL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,              -- sempre em minúsculas
  senha TEXT NOT NULL,                     -- sal.resumo (veja contas.js); a senha em si nunca chega aqui
  trocar_senha INTEGER NOT NULL DEFAULT 0, -- 1 = entrou com senha provisória, precisa criar outra
  dados TEXT NOT NULL DEFAULT '{}',        -- o que a pessoa informou no cadastro
  criado_em TEXT NOT NULL,
  ultimo_login TEXT
) STRICT, WITHOUT ROWID;

CREATE TABLE sessoes (
  id TEXT NOT NULL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  chave TEXT NOT NULL,                     -- resumo da chave de renovação atual
  chave_anterior TEXT,
  criada_em TEXT NOT NULL,
  usada_em TEXT NOT NULL
) STRICT, WITHOUT ROWID;
CREATE INDEX sessoes_usuario ON sessoes (user_id);

-- Quem pediu ajuda por ter esquecido a senha
CREATE TABLE pedidos_senha (
  user_id TEXT NOT NULL PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
  criado_em TEXT NOT NULL
) STRICT, WITHOUT ROWID;

-- Limites de uso (por pessoa, por e-mail e por endereço de internet)
CREATE TABLE limites (
  chave TEXT NOT NULL PRIMARY KEY,
  janela INTEGER NOT NULL,
  usos INTEGER NOT NULL
) STRICT, WITHOUT ROWID;

-- Números que demoram a calcular, guardados por alguns minutos, e a versão do conteúdo
CREATE TABLE guardados (
  chave TEXT NOT NULL PRIMARY KEY,
  valor TEXT NOT NULL,
  em TEXT NOT NULL
) STRICT, WITHOUT ROWID;
INSERT INTO guardados VALUES ('versao', '1', '');

-- Arquivos enviados (o conteúdo fica no Workers KV, com a chave "balde/nome")
CREATE TABLE arquivos (
  balde TEXT NOT NULL,
  nome TEXT NOT NULL,
  tipo TEXT NOT NULL,
  tamanho INTEGER NOT NULL,
  dono TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  criado_em TEXT NOT NULL,
  pedacos INTEGER NOT NULL DEFAULT 0,      -- arquivo grande dividido (nome#0, nome#1...); 0 = inteiro
  PRIMARY KEY (balde, nome)
) STRICT, WITHOUT ROWID;

CREATE TABLE roles (
  id TEXT NOT NULL PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  permissions TEXT NOT NULL DEFAULT '[]',
  is_system INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (length(description) <= 300),
  CHECK ((length(name) >= 2) AND (length(name) <= 60))
) STRICT, WITHOUT ROWID;

CREATE TABLE profiles (
  id TEXT NOT NULL PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' REFERENCES roles(id) ON UPDATE CASCADE,
  status TEXT NOT NULL DEFAULT 'active',
  blocked_reason TEXT,
  study_profile TEXT NOT NULL DEFAULT 'enem',
  school_year TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  last_seen_at TEXT,
  total_respostas INTEGER NOT NULL DEFAULT 0,
  CHECK (length(blocked_reason) <= 300),
  CHECK ((length(trim(display_name)) >= 1) AND (length(trim(display_name)) <= 60)),
  CHECK (length(school_year) <= 40),
  CHECK (status IN ('active', 'blocked')),
  CHECK (study_profile IN ('enem', 'medio', 'fundamental', 'concurso', 'cnh'))
) STRICT, WITHOUT ROWID;

CREATE TABLE areas (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (name),
  CHECK ((length(name) >= 2) AND (length(name) <= 80))
) STRICT;

CREATE TABLE subjects (
  id INTEGER PRIMARY KEY,
  area_id INTEGER NOT NULL REFERENCES areas(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  color TEXT,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (name),
  CHECK ((length(name) >= 2) AND (length(name) <= 80))
) STRICT;

CREATE TABLE topics (
  id INTEGER PRIMARY KEY,
  subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  parent_id INTEGER REFERENCES topics(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK ((length(name) >= 2) AND (length(name) <= 120))
) STRICT;

CREATE TABLE exam_boards (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'banca',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (name),
  CHECK (kind IN ('banca', 'instituicao', 'escola', 'autoral', 'estilo')),
  CHECK ((length(name) >= 2) AND (length(name) <= 80))
) STRICT;

CREATE TABLE questions (
  id TEXT NOT NULL PRIMARY KEY,
  code TEXT,
  subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
  topic_id INTEGER REFERENCES topics(id) ON DELETE SET NULL,
  level TEXT NOT NULL,
  difficulty INTEGER NOT NULL DEFAULT 2,
  board_id INTEGER REFERENCES exam_boards(id) ON DELETE SET NULL,
  year INTEGER,
  qtype TEXT NOT NULL DEFAULT 'multiple_choice',
  theme TEXT,
  statement TEXT NOT NULL,
  image_path TEXT,
  image_alt TEXT,
  explanation TEXT NOT NULL,
  hint TEXT,
  source TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  created_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  owner_id TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  visibility TEXT NOT NULL DEFAULT 'public',
  updated_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  opcoes TEXT NOT NULL DEFAULT '[]',   -- alternativas: [{id, question_id, position, body, is_correct, updated_at}]
  busca TEXT NOT NULL DEFAULT '',      -- enunciado, tema e resolução em minúsculas e sem acento
  CHECK ((difficulty >= 1) AND (difficulty <= 5)),
  CHECK ((length(explanation) >= 2) AND (length(explanation) <= 8000)),
  CHECK (length(hint) <= 1000),
  CHECK (length(image_alt) <= 300),
  CHECK (level IN ('fundamental', 'medio', 'enem', 'concurso', 'cnh')),
  CHECK (qtype IN ('multiple_choice', 'true_false')),
  CHECK (length(source) <= 300),
  CHECK ((length(statement) >= 5) AND (length(statement) <= 8000)),
  CHECK (status IN ('draft', 'published', 'archived')),
  CHECK (length(theme) <= 120),
  CHECK (visibility IN ('private', 'pending_public', 'public')),
  CHECK ((year >= 1950) AND (year <= 2100))
) STRICT, WITHOUT ROWID;

CREATE TABLE question_revisions (
  id INTEGER PRIMARY KEY,
  question_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  snapshot TEXT NOT NULL,
  changed_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  changed_at TEXT NOT NULL,
  UNIQUE (question_id, version)
) STRICT;

CREATE TABLE student_groups (
  id TEXT NOT NULL PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (name),
  CHECK (length(description) <= 300),
  CHECK ((length(trim(name)) >= 2) AND (length(trim(name)) <= 80))
) STRICT, WITHOUT ROWID;

CREATE TABLE student_group_members (
  group_id TEXT NOT NULL REFERENCES student_groups(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  added_at TEXT NOT NULL,
  PRIMARY KEY (group_id, user_id)
) STRICT, WITHOUT ROWID;

CREATE TABLE student_controls (
  user_id TEXT NOT NULL PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  blocked_features TEXT NOT NULL DEFAULT '[]',
  note TEXT,
  pending INTEGER NOT NULL DEFAULT 0,
  approved_at TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  requested_role TEXT NOT NULL DEFAULT 'student',
  CHECK (length(note) <= 500),
  CHECK (requested_role IN ('student', 'teacher'))
) STRICT, WITHOUT ROWID;

CREATE TABLE materials (
  id TEXT NOT NULL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
  storage_path TEXT NOT NULL,
  mime_type TEXT,
  size_bytes INTEGER,
  access TEXT NOT NULL DEFAULT 'authenticated',
  status TEXT NOT NULL DEFAULT 'published',
  created_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  visibility TEXT NOT NULL DEFAULT 'todos',
  UNIQUE (storage_path),
  CHECK (access IN ('authenticated', 'staff')),
  CHECK (length(description) <= 1000),
  CHECK (length(mime_type) <= 100),
  CHECK ((size_bytes >= 0) AND (size_bytes <= 104857600)),
  CHECK (status IN ('draft', 'published', 'archived')),
  CHECK ((length(trim(title)) >= 2) AND (length(trim(title)) <= 160)),
  CHECK (visibility IN ('todos', 'liberados'))
) STRICT, WITHOUT ROWID;

CREATE TABLE lessons (
  id TEXT NOT NULL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
  module TEXT,
  position INTEGER NOT NULL DEFAULT 0,
  video_provider TEXT,
  video_ref TEXT,
  body TEXT,
  material_id TEXT REFERENCES materials(id) ON DELETE SET NULL,
  duration_min INTEGER,
  pre_codes TEXT NOT NULL DEFAULT '[]',
  post_codes TEXT NOT NULL DEFAULT '[]',
  access TEXT NOT NULL DEFAULT 'liberados',
  status TEXT NOT NULL DEFAULT 'draft',
  created_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (access IN ('todos', 'liberados')),
  CHECK (length(body) <= 60000),
  CHECK (length(description) <= 2000),
  CHECK ((duration_min >= 1) AND (duration_min <= 600)),
  CHECK (length(module) <= 120),
  CHECK (status IN ('draft', 'published', 'archived')),
  CHECK ((length(trim(title)) >= 2) AND (length(trim(title)) <= 160)),
  CHECK (video_provider IN ('youtube', 'vimeo', 'arquivo', 'link')),
  CHECK (length(video_ref) <= 500)
) STRICT, WITHOUT ROWID;

CREATE TABLE access_rules (
  id INTEGER PRIMARY KEY,
  item_kind TEXT NOT NULL,
  item_id TEXT NOT NULL,
  target_kind TEXT NOT NULL,
  target_id TEXT NOT NULL,
  allow INTEGER NOT NULL,
  created_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  UNIQUE (item_kind, item_id, target_kind, target_id),
  CHECK (item_kind IN ('lesson', 'material')),
  CHECK (target_kind IN ('user', 'group'))
) STRICT;

CREATE TABLE classes (
  id TEXT NOT NULL PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  join_code TEXT NOT NULL,
  is_open INTEGER NOT NULL DEFAULT 1,
  archived_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (join_code),
  CHECK (length(description) <= 500),
  CHECK ((length(trim(name)) >= 2) AND (length(trim(name)) <= 80))
) STRICT, WITHOUT ROWID;

CREATE TABLE class_members (
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'active',
  share_progress INTEGER NOT NULL DEFAULT 1,
  joined_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (class_id, user_id),
  CHECK (status IN ('active', 'left', 'removed'))
) STRICT, WITHOUT ROWID;

CREATE TABLE lists (
  id TEXT NOT NULL PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  mode TEXT NOT NULL DEFAULT 'lista',
  time_limit_min INTEGER,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (length(description) <= 1000),
  CHECK (mode IN ('lista', 'simulado')),
  CHECK (status IN ('draft', 'published', 'archived')),
  CHECK ((time_limit_min >= 1) AND (time_limit_min <= 600)),
  CHECK ((length(trim(title)) >= 2) AND (length(trim(title)) <= 120))
) STRICT, WITHOUT ROWID;

CREATE TABLE list_items (
  list_id TEXT NOT NULL REFERENCES lists(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE RESTRICT,
  position INTEGER NOT NULL,
  PRIMARY KEY (list_id, question_id),
  CHECK ((position >= 0) AND (position <= 299))
) STRICT, WITHOUT ROWID;

CREATE TABLE list_assignments (
  id TEXT NOT NULL PRIMARY KEY,
  list_id TEXT NOT NULL REFERENCES lists(id) ON DELETE CASCADE,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  opens_at TEXT NOT NULL,
  due_at TEXT,
  created_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  UNIQUE (list_id, class_id),
  CHECK ((due_at IS NULL) OR (due_at > opens_at))
) STRICT, WITHOUT ROWID;

CREATE TABLE correction_requests (
  id TEXT NOT NULL PRIMARY KEY,
  question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  requested_by TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  response TEXT,
  resolved_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  resolved_at TEXT,
  created_at TEXT NOT NULL,
  CHECK ((length(trim(message)) >= 5) AND (length(trim(message)) <= 2000)),
  CHECK (length(response) <= 2000),
  CHECK (status IN ('open', 'resolved', 'rejected'))
) STRICT, WITHOUT ROWID;

CREATE TABLE teacher_requests (
  user_id TEXT NOT NULL PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  message TEXT,
  subjects TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  note TEXT,
  decided_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  decided_at TEXT,
  created_at TEXT NOT NULL,
  CHECK (length(message) <= 1000),
  CHECK (length(note) <= 500),
  CHECK (status IN ('pending', 'approved', 'rejected')),
  CHECK (length(subjects) <= 300)
) STRICT, WITHOUT ROWID;

CREATE TABLE doubts (
  id TEXT NOT NULL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
  lesson_id TEXT REFERENCES lessons(id) ON DELETE SET NULL,
  question_id TEXT REFERENCES questions(id) ON DELETE SET NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'aberta',
  answer TEXT,
  answered_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  answered_at TEXT,
  seen_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  recipient TEXT NOT NULL DEFAULT 'professor',
  kind TEXT NOT NULL DEFAULT 'duvida',
  page TEXT,
  device TEXT,
  CHECK (length(answer) <= 8000),
  CHECK ((length(trim(body)) >= 5) AND (length(trim(body)) <= 4000)),
  CHECK (length(device) <= 200),
  CHECK (kind IN ('duvida', 'erro', 'sugestao')),
  CHECK (length(page) <= 200),
  CHECK (recipient IN ('professor', 'desenvolvedor')),
  CHECK (status IN ('aberta', 'respondida', 'fechada'))
) STRICT, WITHOUT ROWID;

CREATE TABLE question_comments (
  id TEXT NOT NULL PRIMARY KEY,
  question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'visible',
  created_at TEXT NOT NULL,
  CHECK ((length(trim(body)) >= 2) AND (length(trim(body)) <= 2000)),
  CHECK (status IN ('visible', 'hidden'))
) STRICT, WITHOUT ROWID;

CREATE TABLE driver_materials (
  id TEXT NOT NULL PRIMARY KEY,
  kind TEXT NOT NULL,
  subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
  uf TEXT,
  title TEXT NOT NULL,
  summary TEXT,
  body TEXT NOT NULL DEFAULT '',
  video_url TEXT,
  legal_basis TEXT,
  source_url TEXT,
  reviewed_at TEXT,
  duration_min INTEGER,
  position INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  created_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (length(body) <= 60000),
  CHECK ((duration_min >= 1) AND (duration_min <= 600)),
  CHECK (kind IN ('resumo', 'aula', 'regra_estadual', 'aviso')),
  CHECK (length(legal_basis) <= 300),
  CHECK (status IN ('draft', 'published', 'archived')),
  CHECK (length(summary) <= 600),
  CHECK ((length(trim(title)) >= 2) AND (length(trim(title)) <= 160))
) STRICT, WITHOUT ROWID;

CREATE TABLE app_settings (
  key TEXT NOT NULL PRIMARY KEY,
  value TEXT NOT NULL,
  description TEXT,
  is_public INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  updated_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  CHECK (length(description) <= 300)
) STRICT, WITHOUT ROWID;

CREATE TABLE plans (
  id TEXT NOT NULL PRIMARY KEY,
  name TEXT NOT NULL,
  audience TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  features TEXT NOT NULL DEFAULT '[]',
  seats INTEGER NOT NULL DEFAULT 1,
  short_label TEXT NOT NULL DEFAULT 'Mensal',
  short_days INTEGER NOT NULL DEFAULT 30,
  short_cents INTEGER NOT NULL,
  long_label TEXT NOT NULL DEFAULT 'Anual',
  long_days INTEGER NOT NULL DEFAULT 365,
  long_cents INTEGER NOT NULL,
  highlight INTEGER NOT NULL DEFAULT 0,
  self_service INTEGER NOT NULL DEFAULT 1,
  active INTEGER NOT NULL DEFAULT 1,
  position INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  CHECK (length(audience) <= 120),
  CHECK (length(description) <= 600),
  CHECK (long_cents >= 0),
  CHECK ((long_days >= 1) AND (long_days <= 800)),
  CHECK (length(long_label) <= 40),
  CHECK ((length(name) >= 2) AND (length(name) <= 60)),
  CHECK ((seats >= 1) AND (seats <= 10)),
  CHECK (short_cents >= 0),
  CHECK ((short_days >= 1) AND (short_days <= 400)),
  CHECK (length(short_label) <= 40)
) STRICT, WITHOUT ROWID;

CREATE TABLE subscriptions (
  id TEXT NOT NULL PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL REFERENCES plans(id),
  status TEXT NOT NULL DEFAULT 'active',
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  origin TEXT NOT NULL DEFAULT 'pix',
  note TEXT,
  created_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (length(note) <= 300),
  CHECK (origin IN ('pix', 'pix_inter', 'cortesia', 'escola')),
  CHECK (status IN ('active', 'canceled'))
) STRICT, WITHOUT ROWID;

CREATE TABLE subscription_members (
  subscription_id TEXT NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  added_at TEXT NOT NULL,
  PRIMARY KEY (subscription_id, user_id)
) STRICT, WITHOUT ROWID;

CREATE TABLE payments (
  id TEXT NOT NULL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL REFERENCES plans(id),
  period TEXT NOT NULL,
  days INTEGER NOT NULL,
  amount_cents INTEGER NOT NULL,
  txid TEXT NOT NULL,
  method TEXT NOT NULL DEFAULT 'pix',
  status TEXT NOT NULL DEFAULT 'waiting',
  subscription_id TEXT REFERENCES subscriptions(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  paid_at TEXT,
  confirmed_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  note TEXT,
  UNIQUE (txid),
  CHECK (amount_cents > 0),
  CHECK (method IN ('pix', 'pix_inter')),
  CHECK (length(note) <= 300),
  CHECK (period IN ('short', 'long')),
  CHECK (status IN ('waiting', 'paid', 'canceled'))
) STRICT, WITHOUT ROWID;

CREATE TABLE user_settings (
  user_id TEXT NOT NULL PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  theme TEXT NOT NULL DEFAULT 'auto',
  color_primary TEXT,
  color_secondary TEXT,
  color_accent TEXT,
  device_mode TEXT NOT NULL DEFAULT 'auto',
  card_style TEXT NOT NULL DEFAULT 'elevated',
  density TEXT NOT NULL DEFAULT 'comfortable',
  font_scale REAL NOT NULL DEFAULT 1.00,
  reduce_motion INTEGER NOT NULL DEFAULT 0,
  home_sections TEXT NOT NULL DEFAULT '["continuar","metas","revisoes","trilha","ferramentas"]',
  daily_goal_min INTEGER NOT NULL DEFAULT 60,
  focus_minutes INTEGER NOT NULL DEFAULT 25,
  short_break_min INTEGER NOT NULL DEFAULT 5,
  long_break_min INTEGER NOT NULL DEFAULT 15,
  last_view TEXT,
  updated_at TEXT NOT NULL,
  synced_at TEXT NOT NULL,
  background TEXT NOT NULL DEFAULT 'none',
  radius TEXT NOT NULL DEFAULT 'normal',
  font_family TEXT NOT NULL DEFAULT 'padrao',
  custom_themes TEXT NOT NULL DEFAULT '[]',
  protect_content INTEGER NOT NULL DEFAULT 1,
  study_goal TEXT,
  CHECK (background IN ('none', 'pontos', 'grade', 'ondas', 'degrade', 'estrelas', 'cadernos')),
  CHECK (card_style IN ('elevated', 'flat', 'outlined')),
  CHECK ((daily_goal_min >= 10) AND (daily_goal_min <= 720)),
  CHECK (density IN ('comfortable', 'compact')),
  CHECK (device_mode IN ('auto', 'desktop', 'tablet', 'mobile')),
  CHECK ((focus_minutes >= 1) AND (focus_minutes <= 180)),
  CHECK (font_family IN ('padrao', 'arredondada', 'leitura', 'dislexia')),
  CHECK ((font_scale >= 0.85) AND (font_scale <= 1.30)),
  CHECK (length(last_view) <= 40),
  CHECK ((long_break_min >= 1) AND (long_break_min <= 90)),
  CHECK (radius IN ('reto', 'normal', 'redondo')),
  CHECK ((short_break_min >= 1) AND (short_break_min <= 60)),
  CHECK (theme IN ('auto', 'light', 'dark', 'sepia', 'ocean', 'forest', 'contrast', 'azul', 'preto', 'rosa', 'roxo', 'verde', 'laranja', 'vermelho', 'lilas', 'cafe', 'meia-noite', 'menta', 'girassol'))
) STRICT, WITHOUT ROWID;

CREATE TABLE decks (
  id TEXT NOT NULL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
  color TEXT,
  is_favorite INTEGER NOT NULL DEFAULT 0,
  kind TEXT NOT NULL DEFAULT 'user',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  synced_at TEXT NOT NULL,
  UNIQUE (id, user_id),
  CHECK (kind IN ('user', 'errors')),
  CHECK ((length(trim(name)) >= 1) AND (length(trim(name)) <= 60))
) STRICT, WITHOUT ROWID;

CREATE TABLE flashcards (
  id TEXT NOT NULL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  deck_id TEXT NOT NULL,
  front TEXT NOT NULL,
  back TEXT NOT NULL,
  subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
  is_favorite INTEGER NOT NULL DEFAULT 0,
  source_question_id TEXT REFERENCES questions(id) ON DELETE SET NULL,
  ease REAL NOT NULL DEFAULT 2.5,
  interval_days REAL NOT NULL DEFAULT 0,
  repetitions INTEGER NOT NULL DEFAULT 0,
  lapses INTEGER NOT NULL DEFAULT 0,
  due_at TEXT NOT NULL,
  last_reviewed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  synced_at TEXT NOT NULL,
  FOREIGN KEY (deck_id, user_id) REFERENCES decks(id, user_id) ON DELETE CASCADE,
  UNIQUE (id, user_id),
  CHECK ((length(trim(back)) >= 1) AND (length(trim(back)) <= 3000)),
  CHECK ((ease >= 1.3) AND (ease <= 5)),
  CHECK ((length(trim(front)) >= 1) AND (length(trim(front)) <= 1000)),
  CHECK (lapses >= 0),
  CHECK (repetitions >= 0)
) STRICT, WITHOUT ROWID;

CREATE TABLE flashcard_reviews (
  id TEXT NOT NULL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  card_id TEXT NOT NULL,
  rating INTEGER NOT NULL,
  interval_before REAL NOT NULL DEFAULT 0,
  interval_after REAL NOT NULL DEFAULT 0,
  reviewed_at TEXT NOT NULL,
  synced_at TEXT NOT NULL,
  FOREIGN KEY (card_id, user_id) REFERENCES flashcards(id, user_id) ON DELETE CASCADE,
  CHECK ((rating >= 0) AND (rating <= 3))
) STRICT, WITHOUT ROWID;

CREATE TABLE notes (
  id TEXT NOT NULL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
  is_favorite INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  synced_at TEXT NOT NULL,
  CHECK (length(body) <= 50000),
  CHECK (length(title) <= 120)
) STRICT, WITHOUT ROWID;

CREATE TABLE plan_tasks (
  id TEXT NOT NULL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  weekday INTEGER NOT NULL,
  start_time TEXT NOT NULL DEFAULT '19:00:00',
  duration_min INTEGER NOT NULL DEFAULT 50,
  done_on TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  synced_at TEXT NOT NULL,
  subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
  note TEXT,
  auto INTEGER NOT NULL DEFAULT 0,
  CHECK ((duration_min >= 5) AND (duration_min <= 600)),
  CHECK (length(note) <= 300),
  CHECK ((length(trim(title)) >= 1) AND (length(trim(title)) <= 60)),
  CHECK ((weekday >= 0) AND (weekday <= 6))
) STRICT, WITHOUT ROWID;

CREATE TABLE goals (
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  target INTEGER NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  synced_at TEXT NOT NULL,
  PRIMARY KEY (user_id, kind),
  CHECK (kind IN ('daily_focus_minutes', 'weekly_questions', 'weekly_reviews', 'target_accuracy', 'weekly_study_days')),
  CHECK ((target >= 1) AND (target <= 100000))
) STRICT, WITHOUT ROWID;

CREATE TABLE favorites (
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  synced_at TEXT NOT NULL,
  PRIMARY KEY (user_id, question_id)
) STRICT, WITHOUT ROWID;

CREATE TABLE exam_attempts (
  id TEXT NOT NULL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT,
  filters TEXT NOT NULL DEFAULT '{}',
  total INTEGER NOT NULL DEFAULT 0,
  correct INTEGER NOT NULL DEFAULT 0,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  synced_at TEXT NOT NULL,
  assignment_id TEXT REFERENCES list_assignments(id) ON DELETE SET NULL,
  UNIQUE (id, user_id),
  CHECK (correct >= 0),
  CHECK (length(title) <= 120),
  CHECK ((total >= 0) AND (total <= 300))
) STRICT, WITHOUT ROWID;

CREATE TABLE answers (
  id TEXT NOT NULL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE RESTRICT,
  option_id TEXT,
  is_correct INTEGER NOT NULL DEFAULT 0,
  time_spent_ms INTEGER,
  used_hint INTEGER NOT NULL DEFAULT 0,
  mode TEXT NOT NULL DEFAULT 'pratica',
  exam_attempt_id TEXT,
  answered_at TEXT NOT NULL,
  synced_at TEXT NOT NULL,
  FOREIGN KEY (exam_attempt_id, user_id) REFERENCES exam_attempts(id, user_id) ON DELETE CASCADE,
  CHECK (mode IN ('pratica', 'simulado', 'revisao')),
  CHECK ((time_spent_ms >= 0) AND (time_spent_ms <= 7200000))
) STRICT, WITHOUT ROWID;

CREATE TABLE study_sessions (
  id TEXT NOT NULL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  subject TEXT,
  started_at TEXT NOT NULL,
  duration_sec INTEGER NOT NULL,
  synced_at TEXT NOT NULL,
  CHECK ((duration_sec >= 1) AND (duration_sec <= 86400)),
  CHECK (kind IN ('foco', 'questoes', 'revisao', 'leitura')),
  CHECK (length(subject) <= 60)
) STRICT, WITHOUT ROWID;

CREATE TABLE app_usage (
  id TEXT NOT NULL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  started_at TEXT NOT NULL,
  ended_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  synced_at TEXT NOT NULL,
  CHECK (kind IN ('aberto', 'questoes'))
) STRICT, WITHOUT ROWID;

CREATE TABLE lesson_progress (
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  completed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  synced_at TEXT NOT NULL,
  PRIMARY KEY (user_id, lesson_id)
) STRICT, WITHOUT ROWID;

CREATE TABLE login_sessions (
  id TEXT NOT NULL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  device TEXT,
  user_agent TEXT,
  started_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  ended_at TEXT,
  device_id TEXT,
  platform TEXT,
  CHECK (length(device) <= 40),
  CHECK (length(platform) <= 60),
  CHECK (length(user_agent) <= 300)
) STRICT, WITHOUT ROWID;

CREATE TABLE lesson_access_log (
  id INTEGER PRIMARY KEY,
  lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  accessed_at TEXT NOT NULL
) STRICT;

CREATE TABLE material_access_log (
  id INTEGER PRIMARY KEY,
  material_id TEXT NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  accessed_at TEXT NOT NULL
) STRICT;

CREATE TABLE activity_log (
  id INTEGER PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  target TEXT,
  details TEXT NOT NULL DEFAULT '{}',
  device_id TEXT,
  screen TEXT,
  at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  CHECK (length(screen) <= 40),
  CHECK (length(target) <= 160)
) STRICT;

CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY,
  actor_id TEXT,
  action TEXT NOT NULL,
  target_table TEXT,
  target_id TEXT,
  details TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
) STRICT;

CREATE TABLE security_events (
  id INTEGER PRIMARY KEY,
  user_id TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  kind TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
) STRICT;

CREATE TABLE vestibular_cards (
  code TEXT NOT NULL PRIMARY KEY,
  subject TEXT NOT NULL,
  front TEXT NOT NULL,
  back TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK ((length(trim(back)) >= 1) AND (length(trim(back)) <= 3000)),
  CHECK ((length(trim(front)) >= 1) AND (length(trim(front)) <= 1000)),
  CHECK ((length(subject) >= 2) AND (length(subject) <= 40))
) STRICT, WITHOUT ROWID;

CREATE TABLE vestibular_profiles (
  user_id TEXT NOT NULL PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  faculdades TEXT NOT NULL,
  questoes_dia INTEGER NOT NULL DEFAULT 20,
  dificuldades TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL,
  CHECK (questoes_dia IN (10, 20, 30, 40))
) STRICT, WITHOUT ROWID;

-- Alternativas como tabela (só leitura): uma linha por alternativa
CREATE VIEW question_options AS
  SELECT o.value ->> 'id' AS id, q.id AS question_id, o.value ->> 'position' AS position, o.value ->> 'body' AS body,
         o.value ->> 'is_correct' AS is_correct, q.updated_at AS updated_at
  FROM questions q, json_each(q.opcoes) o;

-- Cada índice custa uma gravação a mais por linha no plano grátis: só entram os que evitam varreduras.
CREATE UNIQUE INDEX topics_unique_name ON topics (subject_id, coalesce(parent_id, 0), lower(name));
CREATE UNIQUE INDEX questions_code ON questions (code);
CREATE INDEX questions_data ON questions (updated_at);
CREATE INDEX questions_dono ON questions (owner_id) WHERE owner_id IS NOT NULL;
CREATE INDEX questions_fora ON questions (id) WHERE status <> 'published' OR visibility <> 'public';
CREATE INDEX questions_imagem ON questions (image_path) WHERE image_path IS NOT NULL;
CREATE INDEX questions_disciplina ON questions (subject_id);
CREATE INDEX grupo_pessoa ON student_group_members (user_id);
CREATE INDEX turmas_dono ON classes (owner_id);
CREATE INDEX turma_pessoa ON class_members (user_id);
CREATE INDEX listas_dono ON lists (owner_id);
CREATE INDEX lista_questao ON list_items (question_id);
CREATE INDEX envios_turma ON list_assignments (class_id);
CREATE INDEX duvidas_pessoa ON doubts (user_id);
CREATE INDEX comentarios_questao ON question_comments (question_id);
CREATE INDEX assinaturas_dono ON subscriptions (owner_id);
CREATE INDEX assinatura_pessoa ON subscription_members (user_id);
CREATE INDEX pagamentos_pessoa ON payments (user_id);
CREATE INDEX logins_pessoa ON login_sessions (user_id);
CREATE INDEX aula_acesso_pessoa ON lesson_access_log (user_id, accessed_at);
CREATE INDEX material_acesso_pessoa ON material_access_log (user_id, accessed_at);
CREATE INDEX atividade_pessoa ON activity_log (user_id, at);
CREATE INDEX respostas_prova ON answers (exam_attempt_id) WHERE exam_attempt_id IS NOT NULL;
CREATE INDEX provas_lista ON exam_attempts (assignment_id) WHERE assignment_id IS NOT NULL;
CREATE INDEX decks_sinc ON decks (user_id, synced_at);
CREATE INDEX flashcards_sinc ON flashcards (user_id, synced_at);
CREATE INDEX flashcard_reviews_sinc ON flashcard_reviews (user_id, synced_at);
CREATE INDEX notes_sinc ON notes (user_id, synced_at);
CREATE INDEX plan_tasks_sinc ON plan_tasks (user_id, synced_at);
CREATE INDEX goals_sinc ON goals (user_id, synced_at);
CREATE INDEX favorites_sinc ON favorites (user_id, synced_at);
CREATE INDEX exam_attempts_sinc ON exam_attempts (user_id, synced_at);
CREATE INDEX answers_sinc ON answers (user_id, synced_at);
CREATE INDEX study_sessions_sinc ON study_sessions (user_id, synced_at);
CREATE INDEX app_usage_sinc ON app_usage (user_id, synced_at);
CREATE INDEX lesson_progress_sinc ON lesson_progress (user_id, synced_at);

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
