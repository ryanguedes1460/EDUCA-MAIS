-- Educa Mais · instalação leve, estrutura 18 de 18 (gerado por scripts/gerar-sql-leve.mjs)
-- Rode os arquivos desta pasta na ordem dos números. Inclui: 20261224001800_tempo_de_uso.sql

-- >>>>>>>>>> 20261224001800_tempo_de_uso.sql
-- =====================================================================
-- Versão 3.4: tempo de uso (Sala de foco > Tempo de estudo)
--  * app_usage guarda cada período com o app aberto ("aberto") e cada período
--    fazendo questões ("questoes"), com a hora em que começou e terminou.
--  * Só o dono lê e grava, como nas outras tabelas pessoais.
--  * Entra na exportação dos dados pessoais e em "apagar histórico".
-- Pode rodar mais de uma vez.
-- =====================================================================
create table if not exists public.app_usage (
  id          uuid primary key,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind        text not null check (kind in ('aberto', 'questoes')),
  started_at  timestamptz not null,
  ended_at    timestamptz not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  synced_at   timestamptz not null default now(),
  check (ended_at >= started_at and ended_at <= started_at + interval '1 day')
);
create index if not exists app_usage_sync_idx on public.app_usage (user_id, synced_at);
comment on table public.app_usage is 'Períodos com o app aberto e fazendo questões. Pessoal: só o dono vê.';

drop trigger if exists sync_guard on public.app_usage;
create trigger sync_guard before insert or update on public.app_usage for each row execute function public.sync_guard();

alter table public.app_usage enable row level security;
revoke all on public.app_usage from anon;
grant select, insert, update, delete on public.app_usage to authenticated;
drop policy if exists app_usage_own on public.app_usage;
create policy app_usage_own on public.app_usage for all to authenticated
  using (user_id = (select auth.uid()) and (select public.is_active()))
  with check (user_id = (select auth.uid()) and (select public.is_active()));

create or replace function public.export_my_data()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare uid uuid := auth.uid(); out jsonb;
begin
  if uid is null then raise exception 'Faça login.' using errcode = '42501'; end if;
  select jsonb_build_object(
    'gerado_em', now(),
    'perfil', (select to_jsonb(p) from public.profiles p where p.id = uid),
    'conta', (select jsonb_build_object('email', u.email, 'criada_em', u.created_at, 'ultimo_login', u.last_sign_in_at) from auth.users u where u.id = uid),
    'preferencias', (select to_jsonb(s) from public.user_settings s where s.user_id = uid),
    'respostas', coalesce((select jsonb_agg(to_jsonb(a) order by a.answered_at) from public.answers a where a.user_id = uid), '[]'),
    'simulados', coalesce((select jsonb_agg(to_jsonb(a)) from public.exam_attempts a where a.user_id = uid), '[]'),
    'favoritos', coalesce((select jsonb_agg(to_jsonb(f)) from public.favorites f where f.user_id = uid), '[]'),
    'colecoes', coalesce((select jsonb_agg(to_jsonb(d)) from public.decks d where d.user_id = uid), '[]'),
    'flashcards', coalesce((select jsonb_agg(to_jsonb(c)) from public.flashcards c where c.user_id = uid), '[]'),
    'revisoes', coalesce((select jsonb_agg(to_jsonb(r)) from public.flashcard_reviews r where r.user_id = uid), '[]'),
    'anotacoes', coalesce((select jsonb_agg(to_jsonb(n)) from public.notes n where n.user_id = uid), '[]'),
    'cronograma', coalesce((select jsonb_agg(to_jsonb(t)) from public.plan_tasks t where t.user_id = uid), '[]'),
    'metas', coalesce((select jsonb_agg(to_jsonb(g)) from public.goals g where g.user_id = uid), '[]'),
    'sessoes_de_estudo', coalesce((select jsonb_agg(to_jsonb(s)) from public.study_sessions s where s.user_id = uid), '[]'),
    'tempo_de_uso', coalesce((select jsonb_agg(to_jsonb(t) order by t.started_at) from public.app_usage t where t.user_id = uid), '[]'),
    'acessos', coalesce((select jsonb_agg(to_jsonb(l)) from public.login_sessions l where l.user_id = uid), '[]'),
    'comentarios', coalesce((select jsonb_agg(to_jsonb(c)) from public.question_comments c where c.user_id = uid), '[]')
  ) into out;
  return out;
end $$;

-- Apaga o histórico de estudo (mantém a conta)
create or replace function public.reset_my_study_data()
returns void language plpgsql security definer set search_path = ''
as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Faça login.' using errcode = '42501'; end if;
  delete from public.answers where user_id = uid;
  delete from public.exam_attempts where user_id = uid;
  delete from public.flashcard_reviews where user_id = uid;
  delete from public.study_sessions where user_id = uid;
  delete from public.app_usage where user_id = uid;
  delete from public.flashcards where user_id = uid;
  delete from public.decks where user_id = uid;
  delete from public.notes where user_id = uid;
  delete from public.plan_tasks where user_id = uid;
  delete from public.goals where user_id = uid;
  delete from public.favorites where user_id = uid;
end $$;
