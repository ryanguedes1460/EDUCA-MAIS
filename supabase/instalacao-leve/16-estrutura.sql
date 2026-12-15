-- Educa Mais · instalação leve, estrutura 16 de 16 (gerado por scripts/gerar-sql-leve.mjs)
-- Rode os arquivos desta pasta na ordem dos números. Inclui: 20261215001600_comunidade.sql

-- >>>>>>>>>> 20261215001600_comunidade.sql
-- =====================================================================
-- Educa Mais · Migração 16: Comunidade (amigos, salas de estudo e chat).
-- Não apaga nada; pode rodar de novo.
--  - perfil social (@nome de usuário, aparecer ou não na busca, "online agora");
--  - amizades (pedido, aceite, remoção) e bloqueio entre contas;
--  - salas de estudo públicas, só para amigos, privadas (com código) e conversas diretas;
--  - mensagens em tempo real (Supabase Realtime, respeitando as regras de acesso);
--  - denúncias de mensagens e contas, que só a administração vê;
--  - parte "comunidade", que a administração pode bloquear por aluno.
-- Tudo o que muda dados passa por funções do servidor que conferem as regras.
-- =====================================================================

alter table public.student_controls drop constraint if exists student_controls_blocked_features_check;
alter table public.student_controls add constraint student_controls_blocked_features_check check (blocked_features <@ array[
  'questoes', 'flashcards', 'plano', 'foco', 'anotacoes', 'desempenho', 'resultados', 'redacao', 'aulas', 'materiais', 'turmas', 'duvidas', 'condutores', 'comunidade',
  'prof_banco', 'prof_listas', 'prof_turmas', 'prof_pdf', 'prof_pesquisa', 'prof_banco_geral']);

-- ---------------------------------------------------------------------
-- Perfil social
-- ---------------------------------------------------------------------
create table if not exists public.social_profiles (
  user_id        uuid primary key references public.profiles (id) on delete cascade,
  handle         text not null unique check (handle ~ '^[a-z0-9_.]{3,20}$'),
  searchable     boolean not null default true,
  bio            text check (char_length(bio) <= 160),
  last_active_at timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
comment on table public.social_profiles is 'Nome de usuário (@) e preferências da Comunidade. O e-mail nunca aparece para outros alunos.';

create table if not exists public.friendships (
  id           uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id) on delete cascade,
  addressee_id uuid not null references public.profiles (id) on delete cascade,
  status       text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at   timestamptz not null default now(),
  responded_at timestamptz,
  check (requester_id <> addressee_id)
);
create unique index if not exists friendships_pair_idx on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index if not exists friendships_addressee_idx on public.friendships (addressee_id, status);

create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

-- ---------------------------------------------------------------------
-- Salas de estudo e mensagens
-- ---------------------------------------------------------------------
create table if not exists public.study_rooms (
  id              uuid primary key default gen_random_uuid(),
  kind            text not null check (kind in ('public', 'friends', 'private', 'direct')),
  name            text not null check (char_length(btrim(name)) between 2 and 60),
  topic           text check (char_length(topic) <= 60),                 -- matéria ou prova (ENEM, Matemática...)
  description     text check (char_length(description) <= 400),
  owner_id        uuid references public.profiles (id) on delete set null,
  invite_code     text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 8)),
  max_members     smallint not null default 20 check (max_members between 2 and 50),
  direct_key      text unique,                                           -- só nas conversas diretas: "idA:idB"
  archived        boolean not null default false,
  created_at      timestamptz not null default now(),
  last_message_at timestamptz
);
create index if not exists study_rooms_list_idx on public.study_rooms (kind, archived, last_message_at desc nulls last);

create table if not exists public.room_members (
  room_id      uuid not null references public.study_rooms (id) on delete cascade,
  user_id      uuid not null references public.profiles (id) on delete cascade,
  role         text not null default 'member' check (role in ('owner', 'member')),
  joined_at    timestamptz not null default now(),
  last_read_at timestamptz not null default now(),
  primary key (room_id, user_id)
);
create index if not exists room_members_user_idx on public.room_members (user_id);

create table if not exists public.room_messages (
  id         bigint generated always as identity primary key,
  room_id    uuid not null references public.study_rooms (id) on delete cascade,
  user_id    uuid references public.profiles (id) on delete set null,
  body       text not null check (char_length(btrim(body)) between 1 and 2000),
  deleted    boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists room_messages_room_idx on public.room_messages (room_id, id desc);

create table if not exists public.social_reports (
  id          uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles (id) on delete set null,
  target_id   uuid references public.profiles (id) on delete set null,
  room_id     uuid references public.study_rooms (id) on delete set null,
  message_id  bigint references public.room_messages (id) on delete set null,
  message_txt text check (char_length(message_txt) <= 2000),               -- cópia da mensagem denunciada
  reason      text not null check (char_length(btrim(reason)) between 3 and 500),
  status      text not null default 'open' check (status in ('open', 'resolved')),
  created_at  timestamptz not null default now(),
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz
);

-- ---------------------------------------------------------------------
-- Funções auxiliares
-- ---------------------------------------------------------------------
create or replace function public.is_room_member(p_room uuid)
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.room_members m where m.room_id = p_room and m.user_id = auth.uid()) $$;

create or replace function public.are_friends(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.friendships f where f.status = 'accepted'
         and least(f.requester_id, f.addressee_id) = least(a, b) and greatest(f.requester_id, f.addressee_id) = greatest(a, b)) $$;

create or replace function public.is_blocked_between(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.user_blocks k where (k.blocker_id = a and k.blocked_id = b) or (k.blocker_id = b and k.blocked_id = a)) $$;

/** Confere se a conta pode usar a Comunidade (ativa, liberada e sem bloqueio da parte). */
create or replace function public.social_guard()
returns uuid language plpgsql stable security definer set search_path = ''
as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Entre na sua conta para usar a Comunidade.' using errcode = '42501'; end if;
  if not public.is_active() then raise exception 'Sua conta está bloqueada.' using errcode = '42501'; end if;
  if public.feature_blocked('comunidade', uid) then raise exception 'A Comunidade não está liberada para a sua conta.' using errcode = '42501'; end if;
  return uid;
end $$;

/** Cria o perfil social na primeira vez, com um @ tirado do nome (ex.: ana.souza4821). */
create or replace function public.social_ensure(p_user uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare base text; cand text; tries int := 0;
begin
  if exists (select 1 from public.social_profiles where user_id = p_user) then return; end if;
  select lower(translate(coalesce(p.display_name, 'aluno'), 'ÁÀÂÃÄáàâãäÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÕÖóòôõöÚÙÛÜúùûüÇçÑñ', 'AAAAAaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNn'))
    into base from public.profiles p where p.id = p_user;
  base := regexp_replace(regexp_replace(coalesce(base, 'aluno'), '[^a-z0-9]+', '.', 'g'), '^\.+|\.+$', '', 'g');
  base := left(coalesce(nullif(base, ''), 'aluno'), 14);
  if char_length(base) < 3 then base := base || 'aluno'; end if;
  loop
    tries := tries + 1;
    cand := base || lpad((floor(random() * 10000))::int::text, 4, '0');
    begin
      insert into public.social_profiles (user_id, handle) values (p_user, cand);
      return;
    exception when unique_violation then
      if exists (select 1 from public.social_profiles where user_id = p_user) then return; end if;
      if tries > 20 then raise; end if;
    end;
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Regras de acesso (RLS). Escritas só pelas funções abaixo, exceto mensagens.
-- ---------------------------------------------------------------------
alter table public.social_profiles enable row level security;
alter table public.friendships     enable row level security;
alter table public.user_blocks     enable row level security;
alter table public.study_rooms     enable row level security;
alter table public.room_members    enable row level security;
alter table public.room_messages   enable row level security;
alter table public.social_reports  enable row level security;

grant select on public.social_profiles, public.friendships, public.user_blocks, public.study_rooms, public.room_members, public.room_messages to authenticated;
grant select on public.social_reports to authenticated;
grant insert (room_id, user_id, body) on public.room_messages to authenticated;

drop policy if exists social_profiles_self on public.social_profiles;
create policy social_profiles_self on public.social_profiles for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists friendships_parts on public.friendships;
create policy friendships_parts on public.friendships for select to authenticated using ((select auth.uid()) in (requester_id, addressee_id));
drop policy if exists user_blocks_self on public.user_blocks;
create policy user_blocks_self on public.user_blocks for select to authenticated using (blocker_id = (select auth.uid()));
drop policy if exists study_rooms_read on public.study_rooms;
create policy study_rooms_read on public.study_rooms for select to authenticated using (
  public.is_room_member(id) or public.is_admin()
  or (not archived and kind = 'public')
  or (not archived and kind = 'friends' and public.are_friends(owner_id, (select auth.uid()))));
drop policy if exists room_members_read on public.room_members;
create policy room_members_read on public.room_members for select to authenticated using (public.is_room_member(room_id) or public.is_admin());
drop policy if exists room_messages_read on public.room_messages;
create policy room_messages_read on public.room_messages for select to authenticated using (public.is_room_member(room_id) or public.is_admin());
drop policy if exists room_messages_write on public.room_messages;
create policy room_messages_write on public.room_messages for insert to authenticated with check (
  user_id = (select auth.uid()) and public.is_room_member(room_id) and public.is_active() and not public.feature_blocked('comunidade'));
drop policy if exists social_reports_admin on public.social_reports;
create policy social_reports_admin on public.social_reports for select to authenticated using (public.is_admin());

-- Mensagens: sala arquivada e conversa direta com bloqueio não aceitam; limite de envio; atualiza a sala.
create or replace function public.room_message_guard()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare r public.study_rooms;
begin
  select * into r from public.study_rooms where id = new.room_id;
  if r.archived then raise exception 'Esta sala foi encerrada.' using errcode = '42501'; end if;
  if r.kind = 'direct' and exists (select 1 from public.room_members m where m.room_id = r.id and m.user_id <> new.user_id
                                   and public.is_blocked_between(m.user_id, new.user_id)) then
    raise exception 'Não é possível enviar mensagens para esta pessoa.' using errcode = '42501';
  end if;
  new.body := btrim(new.body);
  new.deleted := false;
  new.created_at := now();
  return new;
end $$;
drop trigger if exists room_message_guard on public.room_messages;
create trigger room_message_guard before insert on public.room_messages for each row execute function public.room_message_guard();
drop trigger if exists rate_room_messages_min on public.room_messages;
create trigger rate_room_messages_min before insert on public.room_messages for each row execute function public.enforce_rate_limit('mensagens_min', '20', '60');
drop trigger if exists rate_room_messages on public.room_messages;
create trigger rate_room_messages before insert on public.room_messages for each row execute function public.enforce_rate_limit('mensagens', '400', '3600');

create or replace function public.room_message_after()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  update public.study_rooms set last_message_at = new.created_at where id = new.room_id;
  update public.room_members set last_read_at = new.created_at where room_id = new.room_id and user_id = new.user_id;
  return null;
end $$;
drop trigger if exists room_message_after on public.room_messages;
create trigger room_message_after after insert on public.room_messages for each row execute function public.room_message_after();

-- Tempo real: as mensagens novas chegam na hora para quem está na sala (o Realtime respeita a RLS).
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'room_messages') then
    alter publication supabase_realtime add table public.room_messages;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- Perfil social e amigos
-- ---------------------------------------------------------------------
create or replace function public.social_me()
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare uid uuid := public.social_guard(); s public.social_profiles;
begin
  perform public.social_ensure(uid);
  update public.social_profiles set last_active_at = now() where user_id = uid returning * into s;
  return jsonb_build_object('handle', s.handle, 'searchable', s.searchable, 'bio', s.bio);
end $$;

create or replace function public.social_update(p_handle text, p_searchable boolean, p_bio text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare uid uuid := public.social_guard(); h text := lower(btrim(coalesce(p_handle, '')));
begin
  perform public.social_ensure(uid);
  if h !~ '^[a-z0-9_.]{3,20}$' then raise exception 'O nome de usuário precisa ter de 3 a 20 letras minúsculas, números, ponto ou _.' using errcode = '22023'; end if;
  if exists (select 1 from public.social_profiles where handle = h and user_id <> uid) then raise exception 'Esse nome de usuário já está em uso.' using errcode = '23505'; end if;
  update public.social_profiles set handle = h, searchable = coalesce(p_searchable, true), bio = nullif(btrim(coalesce(p_bio, '')), ''), updated_at = now() where user_id = uid;
  return public.social_me();
end $$;

/** Mantém o "online agora" (o app chama a cada minuto enquanto está aberto). */
create or replace function public.social_ping()
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then return; end if;
  update public.social_profiles set last_active_at = now() where user_id = auth.uid();
end $$;

/** Busca pessoas pelo nome ou pelo @. Mostra só quem aceitou aparecer na busca. */
create or replace function public.social_search(p_q text)
returns table (id uuid, display_name text, handle text, relation text, online boolean)
language plpgsql security definer set search_path = ''
as $$
declare uid uuid := public.social_guard(); q text := btrim(coalesce(p_q, ''));
begin
  q := ltrim(q, '@');
  if char_length(q) < 2 then return; end if;
  perform public.check_rate('busca_pessoas', 120, 3600);
  q := replace(replace(replace(q, '\', '\\'), '%', '\%'), '_', '\_');
  return query
    select p.id, p.display_name, s.handle,
      coalesce((select case when f.status = 'accepted' then 'friend' when f.requester_id = uid then 'sent' else 'received' end
                from public.friendships f where least(f.requester_id, f.addressee_id) = least(uid, p.id) and greatest(f.requester_id, f.addressee_id) = greatest(uid, p.id)), 'none'),
      coalesce(s.last_active_at > now() - interval '3 minutes', false)
    from public.social_profiles s join public.profiles p on p.id = s.user_id
    where s.user_id <> uid and p.status = 'active' and (s.searchable or public.are_friends(uid, p.id))
      and not public.is_blocked_between(uid, p.id)
      and (s.handle ilike q || '%' or p.display_name ilike '%' || q || '%')
    order by (s.handle ilike q || '%') desc, p.display_name
    limit 20;
end $$;

/** Envia um pedido de amizade. Se a outra pessoa já tinha pedido, viram amigos na hora. */
create or replace function public.friend_request(p_user uuid)
returns text language plpgsql security definer set search_path = ''
as $$
declare uid uuid := public.social_guard(); f public.friendships;
begin
  if p_user is null or p_user = uid then raise exception 'Escolha outra pessoa.' using errcode = '22023'; end if;
  if not exists (select 1 from public.profiles where id = p_user and status = 'active') then raise exception 'Pessoa não encontrada.' using errcode = 'P0002'; end if;
  if public.is_blocked_between(uid, p_user) then raise exception 'Não é possível adicionar esta pessoa.' using errcode = '42501'; end if;
  perform public.check_rate('pedidos_amizade', 40, 3600);
  perform public.social_ensure(uid);
  perform public.social_ensure(p_user);
  select * into f from public.friendships where least(requester_id, addressee_id) = least(uid, p_user) and greatest(requester_id, addressee_id) = greatest(uid, p_user);
  if found then
    if f.status = 'accepted' then return 'friend'; end if;
    if f.addressee_id = uid then
      update public.friendships set status = 'accepted', responded_at = now() where id = f.id;
      return 'friend';
    end if;
    return 'sent';
  end if;
  insert into public.friendships (requester_id, addressee_id) values (uid, p_user);
  return 'sent';
end $$;

create or replace function public.friend_respond(p_user uuid, p_accept boolean)
returns text language plpgsql security definer set search_path = ''
as $$
declare uid uuid := public.social_guard();
begin
  if p_accept then
    update public.friendships set status = 'accepted', responded_at = now() where requester_id = p_user and addressee_id = uid and status = 'pending';
    if not found then raise exception 'Pedido não encontrado.' using errcode = 'P0002'; end if;
    return 'friend';
  end if;
  delete from public.friendships where requester_id = p_user and addressee_id = uid and status = 'pending';
  return 'none';
end $$;

/** Desfaz a amizade ou cancela um pedido (dos dois lados). */
create or replace function public.friend_remove(p_user uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Entre na sua conta.' using errcode = '42501'; end if;
  delete from public.friendships where least(requester_id, addressee_id) = least(uid, p_user) and greatest(requester_id, addressee_id) = greatest(uid, p_user);
end $$;

/** Bloqueia (ou desbloqueia) uma pessoa: desfaz a amizade e impede pedidos e conversa direta. */
create or replace function public.user_block(p_user uuid, p_block boolean default true)
returns void language plpgsql security definer set search_path = ''
as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Entre na sua conta.' using errcode = '42501'; end if;
  if p_user is null or p_user = uid then raise exception 'Escolha outra pessoa.' using errcode = '22023'; end if;
  if p_block then
    insert into public.user_blocks (blocker_id, blocked_id) values (uid, p_user) on conflict do nothing;
    perform public.friend_remove(p_user);
  else
    delete from public.user_blocks where blocker_id = uid and blocked_id = p_user;
  end if;
end $$;

/** Amigos, pedidos recebidos e enviados, e bloqueados. */
create or replace function public.social_friends()
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare uid uuid := public.social_guard();
begin
  perform public.social_ensure(uid);
  return jsonb_build_object(
    'friends', coalesce((select jsonb_agg(x order by x->>'online' desc, x->>'display_name') from (
        select jsonb_build_object('id', p.id, 'display_name', p.display_name, 'handle', s.handle,
               'online', coalesce(s.last_active_at > now() - interval '3 minutes', false), 'last_active_at', s.last_active_at, 'since', f.responded_at) x
        from public.friendships f join public.profiles p on p.id = case when f.requester_id = uid then f.addressee_id else f.requester_id end
        left join public.social_profiles s on s.user_id = p.id
        where f.status = 'accepted' and uid in (f.requester_id, f.addressee_id)) t), '[]'::jsonb),
    'received', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'display_name', p.display_name, 'handle', s.handle, 'at', f.created_at) order by f.created_at desc)
        from public.friendships f join public.profiles p on p.id = f.requester_id left join public.social_profiles s on s.user_id = p.id
        where f.addressee_id = uid and f.status = 'pending'), '[]'::jsonb),
    'sent', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'display_name', p.display_name, 'handle', s.handle, 'at', f.created_at) order by f.created_at desc)
        from public.friendships f join public.profiles p on p.id = f.addressee_id left join public.social_profiles s on s.user_id = p.id
        where f.requester_id = uid and f.status = 'pending'), '[]'::jsonb),
    'blocked', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'display_name', p.display_name, 'handle', s.handle))
        from public.user_blocks k join public.profiles p on p.id = k.blocked_id left join public.social_profiles s on s.user_id = p.id
        where k.blocker_id = uid), '[]'::jsonb));
end $$;

-- ---------------------------------------------------------------------
-- Salas de estudo
-- ---------------------------------------------------------------------
create or replace function public.room_create(p_name text, p_kind text, p_topic text default null, p_description text default null, p_max integer default 20)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare uid uuid := public.social_guard(); rid uuid;
begin
  if p_kind not in ('public', 'friends', 'private') then raise exception 'Tipo de sala inválido.' using errcode = '22023'; end if;
  perform public.check_rate('criar_salas', 10, 86400);
  insert into public.study_rooms (kind, name, topic, description, owner_id, max_members)
  values (p_kind, btrim(p_name), nullif(btrim(coalesce(p_topic, '')), ''), nullif(btrim(coalesce(p_description, '')), ''), uid, greatest(2, least(50, coalesce(p_max, 20))))
  returning id into rid;
  insert into public.room_members (room_id, user_id, role) values (rid, uid, 'owner');
  return rid;
end $$;

create or replace function public.room_update(p_room uuid, p_name text, p_kind text, p_topic text, p_description text, p_max integer)
returns void language plpgsql security definer set search_path = ''
as $$
declare uid uuid := public.social_guard();
begin
  if p_kind not in ('public', 'friends', 'private') then raise exception 'Tipo de sala inválido.' using errcode = '22023'; end if;
  update public.study_rooms set name = btrim(p_name), kind = p_kind, topic = nullif(btrim(coalesce(p_topic, '')), ''),
         description = nullif(btrim(coalesce(p_description, '')), ''), max_members = greatest(2, least(50, coalesce(p_max, 20)))
  where id = p_room and kind <> 'direct' and (owner_id = uid or public.is_admin());
  if not found then raise exception 'Só quem criou a sala pode mudar.' using errcode = '42501'; end if;
end $$;

/** Salas para entrar: públicas e de amigos, com busca por nome ou matéria. */
create or replace function public.room_search(p_q text default '')
returns table (id uuid, kind text, name text, topic text, description text, owner_name text, members integer, online integer, max_members smallint, is_member boolean, last_message_at timestamptz)
language plpgsql security definer set search_path = ''
as $$
declare uid uuid := public.social_guard(); q text := btrim(coalesce(p_q, ''));
begin
  q := replace(replace(replace(q, '\', '\\'), '%', '\%'), '_', '\_');
  return query
    select r.id, r.kind, r.name, r.topic, r.description, p.display_name,
      (select count(*)::int from public.room_members m where m.room_id = r.id),
      (select count(*)::int from public.room_members m join public.social_profiles s on s.user_id = m.user_id where m.room_id = r.id and s.last_active_at > now() - interval '3 minutes'),
      r.max_members, exists (select 1 from public.room_members m where m.room_id = r.id and m.user_id = uid), r.last_message_at
    from public.study_rooms r left join public.profiles p on p.id = r.owner_id
    where not r.archived and (r.kind = 'public' or (r.kind = 'friends' and public.are_friends(r.owner_id, uid)))
      and (r.owner_id is null or not public.is_blocked_between(uid, r.owner_id))
      and (q = '' or r.name ilike '%' || q || '%' or r.topic ilike '%' || q || '%' or r.description ilike '%' || q || '%')
    order by r.last_message_at desc nulls last, r.created_at desc
    limit 60;
end $$;

/** Entra numa sala pública, de amigos, ou privada pelo código de convite. */
create or replace function public.room_join(p_room uuid default null, p_code text default null)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare uid uuid := public.social_guard(); r public.study_rooms;
begin
  if p_code is not null and btrim(p_code) <> '' then
    perform public.check_rate('codigo_sala', 30, 3600);
    select * into r from public.study_rooms where invite_code = upper(btrim(p_code)) and kind <> 'direct';
  else
    select * into r from public.study_rooms where id = p_room;
  end if;
  if not found or r.archived then raise exception 'Sala não encontrada.' using errcode = 'P0002'; end if;
  if exists (select 1 from public.room_members where room_id = r.id and user_id = uid) then return r.id; end if;
  if r.kind = 'direct' then raise exception 'Sala não encontrada.' using errcode = 'P0002'; end if;
  if (p_code is null or btrim(p_code) = '') and not (r.kind = 'public' or (r.kind = 'friends' and public.are_friends(r.owner_id, uid))) then
    raise exception 'Esta sala é fechada. Peça o código de convite para quem criou.' using errcode = '42501';
  end if;
  if r.owner_id is not null and public.is_blocked_between(uid, r.owner_id) then raise exception 'Não é possível entrar nesta sala.' using errcode = '42501'; end if;
  if (select count(*) from public.room_members where room_id = r.id) >= r.max_members then raise exception 'A sala está cheia.' using errcode = '53400'; end if;
  insert into public.room_members (room_id, user_id) values (r.id, uid);
  return r.id;
end $$;

/** Sai da sala. Se quem criou sair, a sala passa para quem está há mais tempo; vazia, ela é encerrada. */
create or replace function public.room_leave(p_room uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare uid uuid := auth.uid(); r public.study_rooms; nxt uuid;
begin
  select * into r from public.study_rooms where id = p_room;
  if not found then return; end if;
  delete from public.room_members where room_id = p_room and user_id = uid;
  if r.kind = 'direct' then return; end if;
  if r.owner_id = uid then
    select user_id into nxt from public.room_members where room_id = p_room order by joined_at limit 1;
    if nxt is null then update public.study_rooms set archived = true, owner_id = null where id = p_room;
    else update public.study_rooms set owner_id = nxt where id = p_room; update public.room_members set role = 'owner' where room_id = p_room and user_id = nxt; end if;
  end if;
end $$;

create or replace function public.room_remove_member(p_room uuid, p_user uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare uid uuid := public.social_guard();
begin
  if not exists (select 1 from public.study_rooms where id = p_room and kind <> 'direct' and (owner_id = uid or public.is_admin())) or p_user = uid then
    raise exception 'Só quem criou a sala pode remover participantes.' using errcode = '42501';
  end if;
  delete from public.room_members where room_id = p_room and user_id = p_user;
end $$;

create or replace function public.room_close(p_room uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare uid uuid := auth.uid();
begin
  update public.study_rooms set archived = true where id = p_room and kind <> 'direct' and (owner_id = uid or public.is_admin());
  if not found then raise exception 'Só quem criou a sala pode encerrar.' using errcode = '42501'; end if;
end $$;

/** Abre (ou reabre) a conversa direta com um amigo. */
create or replace function public.direct_open(p_user uuid)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare uid uuid := public.social_guard(); k text; rid uuid; nome text;
begin
  if not public.are_friends(uid, p_user) then raise exception 'Vocês precisam ser amigos para conversar.' using errcode = '42501'; end if;
  k := least(uid, p_user)::text || ':' || greatest(uid, p_user)::text;
  select id into rid from public.study_rooms where direct_key = k;
  if rid is null then
    insert into public.study_rooms (kind, name, owner_id, max_members, direct_key) values ('direct', 'Conversa', null, 2, k)
    on conflict (direct_key) do nothing returning id into rid;
    if rid is null then select id into rid from public.study_rooms where direct_key = k; end if;
  end if;
  update public.study_rooms set archived = false where id = rid;
  insert into public.room_members (room_id, user_id) values (rid, uid), (rid, p_user) on conflict do nothing;
  return rid;
end $$;

/** Minhas salas e conversas, com a última mensagem e quantas não li. */
create or replace function public.my_rooms()
returns table (id uuid, kind text, name text, topic text, members integer, online integer, unread integer, last_message_at timestamptz, last_body text, other_id uuid, is_owner boolean)
language plpgsql security definer set search_path = ''
as $$
declare uid uuid := public.social_guard();
begin
  perform public.social_ensure(uid);
  update public.social_profiles set last_active_at = now() where user_id = uid;
  return query
    select r.id, r.kind,
      case when r.kind = 'direct' then coalesce((select p.display_name from public.room_members m join public.profiles p on p.id = m.user_id where m.room_id = r.id and m.user_id <> uid limit 1), 'Conversa') else r.name end,
      r.topic,
      (select count(*)::int from public.room_members m where m.room_id = r.id),
      (select count(*)::int from public.room_members m join public.social_profiles s on s.user_id = m.user_id where m.room_id = r.id and m.user_id <> uid and s.last_active_at > now() - interval '3 minutes'),
      (select count(*)::int from public.room_messages x where x.room_id = r.id and x.created_at > me.last_read_at and x.user_id is distinct from uid and not x.deleted),
      r.last_message_at,
      (select case when x.deleted then 'Mensagem apagada' else left(x.body, 120) end from public.room_messages x where x.room_id = r.id order by x.id desc limit 1),
      case when r.kind = 'direct' then (select m.user_id from public.room_members m where m.room_id = r.id and m.user_id <> uid limit 1) end,
      r.owner_id = uid
    from public.room_members me join public.study_rooms r on r.id = me.room_id
    where me.user_id = uid and not r.archived
    order by coalesce(r.last_message_at, me.joined_at) desc;
end $$;

/** Dados de uma sala para quem participa: participantes (com @ e online) e o código de convite. */
create or replace function public.room_detail(p_room uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare uid uuid := public.social_guard(); r public.study_rooms;
begin
  select * into r from public.study_rooms where id = p_room;
  if not found or not (public.is_room_member(p_room) or public.is_admin()) then raise exception 'Você não participa desta sala.' using errcode = '42501'; end if;
  update public.room_members set last_read_at = now() where room_id = p_room and user_id = uid;
  return jsonb_build_object(
    'id', r.id, 'kind', r.kind, 'name', r.name, 'topic', r.topic, 'description', r.description, 'max_members', r.max_members, 'archived', r.archived,
    'is_owner', r.owner_id = uid, 'owner_id', r.owner_id,
    'invite_code', case when r.kind <> 'direct' then r.invite_code end,
    'members', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'display_name', p.display_name, 'handle', s.handle, 'role', m.role,
                  'online', coalesce(s.last_active_at > now() - interval '3 minutes', false), 'friend', public.are_friends(uid, p.id)) order by m.role desc, p.display_name)
               from public.room_members m join public.profiles p on p.id = m.user_id left join public.social_profiles s on s.user_id = p.id where m.room_id = r.id), '[]'::jsonb));
end $$;

create or replace function public.room_mark_read(p_room uuid)
returns void language sql security definer set search_path = ''
as $$ update public.room_members set last_read_at = now() where room_id = p_room and user_id = auth.uid() $$;

/** Apaga uma mensagem (a própria, ou qualquer uma para quem criou a sala ou a administração). */
create or replace function public.message_delete(p_id bigint)
returns void language plpgsql security definer set search_path = ''
as $$
declare uid uuid := auth.uid();
begin
  update public.room_messages x set deleted = true, body = '[apagada]'
  where x.id = p_id and (x.user_id = uid or public.is_admin()
        or exists (select 1 from public.study_rooms r where r.id = x.room_id and r.owner_id = uid));
  if not found then raise exception 'Você não pode apagar esta mensagem.' using errcode = '42501'; end if;
end $$;

-- ---------------------------------------------------------------------
-- Denúncias (só a administração vê e resolve)
-- ---------------------------------------------------------------------
create or replace function public.social_report(p_target uuid, p_message bigint, p_reason text)
returns void language plpgsql security definer set search_path = ''
as $$
declare uid uuid := auth.uid(); m public.room_messages;
begin
  if uid is null then raise exception 'Entre na sua conta.' using errcode = '42501'; end if;
  perform public.check_rate('denuncias', 20, 86400);
  if p_message is not null then
    select * into m from public.room_messages where id = p_message;
    if not found or not public.is_room_member(m.room_id) then raise exception 'Mensagem não encontrada.' using errcode = 'P0002'; end if;
  end if;
  insert into public.social_reports (reporter_id, target_id, room_id, message_id, message_txt, reason)
  values (uid, coalesce(m.user_id, p_target), m.room_id, m.id, m.body, btrim(p_reason));
end $$;

create or replace function public.admin_social_reports()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'Área restrita à administração.' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'reason', x.reason, 'message', x.message_txt, 'created_at', x.created_at, 'status', x.status,
            'room', r.name, 'reporter', a.display_name, 'target_id', x.target_id, 'target', b.display_name) order by x.status, x.created_at desc)
          from (select * from public.social_reports order by created_at desc limit 200) x
          left join public.study_rooms r on r.id = x.room_id left join public.profiles a on a.id = x.reporter_id left join public.profiles b on b.id = x.target_id), '[]'::jsonb);
end $$;

create or replace function public.admin_resolve_report(p_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'Área restrita à administração.' using errcode = '42501'; end if;
  update public.social_reports set status = 'resolved', resolved_by = auth.uid(), resolved_at = now() where id = p_id;
end $$;

-- Permissões das funções
revoke execute on function public.social_ensure(uuid), public.room_message_guard(), public.room_message_after() from public, anon, authenticated;
revoke execute on function public.social_guard(), public.is_room_member(uuid), public.are_friends(uuid, uuid), public.is_blocked_between(uuid, uuid) from public, anon;
grant execute on function public.social_guard(), public.is_room_member(uuid), public.are_friends(uuid, uuid), public.is_blocked_between(uuid, uuid),
  public.social_me(), public.social_update(text, boolean, text), public.social_ping(), public.social_search(text),
  public.friend_request(uuid), public.friend_respond(uuid, boolean), public.friend_remove(uuid), public.user_block(uuid, boolean), public.social_friends(),
  public.room_create(text, text, text, text, integer), public.room_update(uuid, text, text, text, text, integer), public.room_search(text),
  public.room_join(uuid, text), public.room_leave(uuid), public.room_remove_member(uuid, uuid), public.room_close(uuid),
  public.direct_open(uuid), public.my_rooms(), public.room_detail(uuid), public.room_mark_read(uuid), public.message_delete(bigint),
  public.social_report(uuid, bigint, text), public.admin_social_reports(), public.admin_resolve_report(uuid) to authenticated;
revoke execute on function public.social_me(), public.social_update(text, boolean, text), public.social_ping(), public.social_search(text),
  public.friend_request(uuid), public.friend_respond(uuid, boolean), public.friend_remove(uuid), public.user_block(uuid, boolean), public.social_friends(),
  public.room_create(text, text, text, text, integer), public.room_update(uuid, text, text, text, text, integer), public.room_search(text),
  public.room_join(uuid, text), public.room_leave(uuid), public.room_remove_member(uuid, uuid), public.room_close(uuid),
  public.direct_open(uuid), public.my_rooms(), public.room_detail(uuid), public.room_mark_read(uuid), public.message_delete(bigint),
  public.social_report(uuid, bigint, text), public.admin_social_reports(), public.admin_resolve_report(uuid) from public, anon;
