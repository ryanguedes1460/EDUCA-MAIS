-- Educa Mais · instalação leve, estrutura 17 de 18 (gerado por scripts/gerar-sql-leve.mjs)
-- Rode os arquivos desta pasta na ordem dos números. Inclui: 20261224001700_meu_vestibular.sql

-- >>>>>>>>>> 20261224001700_meu_vestibular.sql
-- =====================================================================
-- Meu Vestibular (área do plano pago)
-- * vestibular_profiles: até 5 faculdades e a quantidade de questões por dia
-- * vestibular_cards: flashcards exclusivos. O servidor só entrega a quem tem
--   o recurso "vestibular" no plano (professores e administração também veem).
-- O texto dos cartões NÃO fica neste repositório, que é público: ele é instalado
-- à parte (veja docs/MEU_VESTIBULAR.md).
-- =====================================================================

create table public.vestibular_profiles (
  user_id       uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  faculdades    text[] not null check (cardinality(faculdades) between 1 and 5),
  questoes_dia  int not null default 20 check (questoes_dia in (10, 20, 30, 40)),
  dificuldades  text[] not null default '{}' check (cardinality(dificuldades) <= 12),
  updated_at    timestamptz not null default now()
);

create table public.vestibular_cards (
  code        text primary key check (code ~ '^MV-[A-Z]{3}-[0-9]{3}$'),
  subject     text not null check (char_length(subject) between 2 and 40),
  front       text not null check (char_length(btrim(front)) between 1 and 1000),
  back        text not null check (char_length(btrim(back)) between 1 and 3000),
  updated_at  timestamptz not null default now()
);

alter table public.vestibular_profiles enable row level security;
alter table public.vestibular_cards enable row level security;
revoke all on public.vestibular_profiles, public.vestibular_cards from anon, authenticated;
grant select, insert, update, delete on public.vestibular_profiles to authenticated;
grant select on public.vestibular_cards to authenticated;

-- Quem deixou de assinar continua podendo ver e apagar as próprias escolhas, mas não mudar.
create policy vestibular_profiles_read on public.vestibular_profiles for select to authenticated using (user_id = (select auth.uid()));
create policy vestibular_profiles_insert on public.vestibular_profiles for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.plan_allows('vestibular')));
create policy vestibular_profiles_update on public.vestibular_profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and (select public.plan_allows('vestibular')));
create policy vestibular_profiles_delete on public.vestibular_profiles for delete to authenticated using (user_id = (select auth.uid()));
create policy vestibular_cards_read on public.vestibular_cards for select to authenticated using ((select public.plan_allows('vestibular')));

update public.plans set
  audience = 'Até 5 faculdades à sua escolha',
  description = 'Tudo do ENEM e mais: questões todo dia no estilo das suas 5 faculdades, treino intensivo nos pontos fracos, simulado por faculdade e flashcards exclusivos.',
  updated_at = now()
where id = 'vestibular';
