-- Educa Mais · instalação leve, estrutura 16 de 18 (gerado por scripts/gerar-sql-leve.mjs)
-- Rode os arquivos desta pasta na ordem dos números. Inclui: 20261215001600_planos_assinaturas.sql

-- >>>>>>>>>> 20261215001600_planos_assinaturas.sql
-- =====================================================================
-- Planos e assinaturas (fase 1 da cobrança)
-- * plans: catálogo de planos com preço, duração e recursos liberados
-- * subscriptions + subscription_members: quem tem qual plano e até quando
--   (Duo e Família: um pagador e até 2 ou 4 pessoas)
-- * payments: pedidos de pagamento por Pix. Hoje a administração confirma no
--   painel depois de ver o Pix na conta; com a API do Inter (conta PJ) a
--   confirmação passa a ser automática, pela mesma função.
-- O preço é sempre calculado aqui no banco, nunca vem do aparelho.
-- =====================================================================

create table public.plans (
  id             text primary key check (id ~ '^[a-z][a-z0-9_]{1,30}$'),
  name           text not null check (char_length(name) between 2 and 60),
  audience       text not null default '' check (char_length(audience) <= 120),
  description    text not null default '' check (char_length(description) <= 600),
  features       text[] not null default '{}',              -- recursos liberados: questoes, simulados, cnh, vestibular
  seats          int not null default 1 check (seats between 1 and 10),
  short_label    text not null default 'Mensal' check (char_length(short_label) <= 40),
  short_days     int not null default 30 check (short_days between 1 and 400),
  short_cents    int not null check (short_cents >= 0),
  long_label     text not null default 'Anual' check (char_length(long_label) <= 40),
  long_days      int not null default 365 check (long_days between 1 and 800),
  long_cents     int not null check (long_cents >= 0),
  highlight      boolean not null default false,
  self_service   boolean not null default true,              -- false = só pela administração (escolas)
  active         boolean not null default true,
  position       int not null default 0,
  updated_at     timestamptz not null default now()
);

insert into public.plans (id, name, audience, description, features, seats, short_label, short_days, short_cents, long_label, long_days, long_cents, highlight, self_service, position) values
  ('escola', 'Escola', 'Fundamental e médio', 'Questões e simulados sem limite, trilhas e revisão por série.', '{questoes,simulados}', 1, 'Mensal', 30, 1490, 'Anual', 365, 11900, false, true, 10),
  ('cnh', 'Passe CNH', 'Prova teórica do DETRAN', 'Todas as questões e simulados da Formação de Condutores, sem limite.', '{cnh}', 1, '30 dias', 30, 1490, '90 dias', 90, 2990, false, true, 20),
  ('enem', 'ENEM', 'Vestibulandos', 'Questões e simulados sem limite, nota estimada, revisão dos erros e plano até a prova.', '{questoes,simulados}', 1, 'Mensal', 30, 2490, 'Anual', 365, 19900, true, true, 30),
  ('concursos', 'Concursos', 'Concurseiros', 'Questões e simulados sem limite por banca e cargo.', '{questoes,simulados}', 1, 'Mensal', 30, 2990, 'Anual', 365, 24900, false, true, 40),
  ('vestibular', 'Meu Vestibular', 'Uma universidade específica', 'Tudo do ENEM e o banco montado para o vestibular escolhido (em construção).', '{questoes,simulados,vestibular}', 1, 'Mensal', 30, 3490, 'Anual', 365, 28900, false, true, 50),
  ('duo', 'Duo', '2 pessoas', 'Duas contas, cada uma com questões, simulados e CNH sem limite.', '{questoes,simulados,cnh}', 2, 'Mensal', 30, 3490, 'Anual', 365, 28900, false, true, 60),
  ('familia', 'Família', 'Até 4 pessoas', 'Até quatro contas da casa, cada uma com questões, simulados e CNH sem limite.', '{questoes,simulados,cnh}', 4, 'Mensal', 30, 4490, 'Anual', 365, 39900, false, true, 70),
  ('instituicao', 'Escolas e cursinhos', 'Instituições', 'Licenças por aluno, contratadas com a equipe Educa Mais.', '{questoes,simulados,cnh}', 1, 'Mensal', 30, 0, 'Anual', 365, 0, false, false, 80);

create table public.subscriptions (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references public.profiles (id) on delete cascade,
  plan_id     text not null references public.plans (id),
  status      text not null default 'active' check (status in ('active', 'canceled')),
  starts_at   timestamptz not null default now(),
  ends_at     timestamptz not null,
  origin      text not null default 'pix' check (origin in ('pix', 'pix_inter', 'cortesia', 'escola')),
  note        text check (char_length(note) <= 300),
  created_by  uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index subscriptions_owner_idx on public.subscriptions (owner_id, ends_at desc);

create table public.subscription_members (
  subscription_id uuid not null references public.subscriptions (id) on delete cascade,
  user_id         uuid not null references public.profiles (id) on delete cascade,
  added_at        timestamptz not null default now(),
  primary key (subscription_id, user_id)
);
create index subscription_members_user_idx on public.subscription_members (user_id);

create table public.payments (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  plan_id         text not null references public.plans (id),
  period          text not null check (period in ('short', 'long')),
  days            int not null,
  amount_cents    int not null check (amount_cents > 0),
  txid            text not null unique check (txid ~ '^[A-Z0-9]{8,25}$'),
  method          text not null default 'pix' check (method in ('pix', 'pix_inter')),
  status          text not null default 'waiting' check (status in ('waiting', 'paid', 'canceled')),
  subscription_id uuid references public.subscriptions (id) on delete set null,
  created_at      timestamptz not null default now(),
  paid_at         timestamptz,
  confirmed_by    uuid references public.profiles (id) on delete set null,
  note            text check (char_length(note) <= 300)
);
create index payments_status_idx on public.payments (status, created_at desc);
create index payments_user_idx on public.payments (user_id, created_at desc);

-- Regras de leitura: cada um vê o próprio; a administração vê tudo. Escrita só pelas funções abaixo.
alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.subscription_members enable row level security;
alter table public.payments enable row level security;
grant select on public.plans to anon, authenticated;
grant select on public.subscriptions, public.subscription_members, public.payments to authenticated;
create policy plans_read on public.plans for select to anon, authenticated using (active or (select public.has_permission('settings.manage')));
-- Dono da assinatura, lido sem passar pelas regras (evita uma regra chamar a outra em círculo)
create or replace function public.subscription_owner(p_sub uuid)
returns uuid language sql stable security definer set search_path = ''
as $$ select owner_id from public.subscriptions where id = p_sub $$;
create policy subs_read on public.subscriptions for select to authenticated
  using (owner_id = (select auth.uid()) or (select public.has_permission('users.manage'))
         or id in (select m.subscription_id from public.subscription_members m where m.user_id = (select auth.uid())));
create policy subs_members_read on public.subscription_members for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_permission('users.manage'))
         or public.subscription_owner(subscription_id) = (select auth.uid()));
create policy payments_read on public.payments for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_permission('users.manage')));

-- Configurações de cobrança (não públicas: o aparelho recebe a chave só ao pedir um pagamento)
insert into public.app_settings (key, value, description, is_public) values
  ('pagamento.pix_chave', '""'::jsonb, 'Chave Pix que recebe as assinaturas (CPF, CNPJ, e-mail, telefone com +55 ou chave aleatória).', false),
  ('pagamento.pix_nome', '"EDUCA MAIS"'::jsonb, 'Nome do recebedor que aparece no Pix (até 25 letras, sem acento).', false),
  ('pagamento.pix_cidade', '"IMPERATRIZ"'::jsonb, 'Cidade do recebedor no Pix (até 15 letras, sem acento).', false),
  ('planos.limites_gratis', '{"questoes_dia": 20, "simulados_mes": 1, "cnh_questoes_dia": 20, "cnh_simulados_semana": 1}'::jsonb, 'Limites do plano grátis.', true)
on conflict (key) do nothing;

/** Assinatura ativa que cobre a pessoa (como pagadora ou como membro de Duo/Família). */
create or replace function public.active_subscription(p_user uuid)
returns public.subscriptions language sql stable security definer set search_path = ''
as $$
  select s.* from public.subscriptions s
  where s.status = 'active' and s.ends_at > now() and s.starts_at <= now()
    and (s.owner_id = p_user or exists (select 1 from public.subscription_members m where m.subscription_id = s.id and m.user_id = p_user))
  order by s.ends_at desc limit 1
$$;

/** O plano tem este recurso? Professores e administração têm tudo. Use em regras de segurança. */
create or replace function public.plan_allows(p_feature text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select public.has_permission('admin.access') or public.has_permission('teacher.area')
    or exists (select 1 from public.plans p where p.id = (public.active_subscription(auth.uid())).plan_id and p_feature = any (p.features))
$$;

/** Plano da pessoa logada, com limites do grátis e membros (para Duo/Família). */
create or replace function public.my_plan()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare s public.subscriptions; p public.plans; lim jsonb; membros jsonb;
begin
  if auth.uid() is null then return null; end if;
  select value into lim from public.app_settings where key = 'planos.limites_gratis';
  s := public.active_subscription(auth.uid());
  if s.id is null then
    return jsonb_build_object('plan_id', 'gratis', 'name', 'Grátis', 'features',
      case when public.has_permission('admin.access') or public.has_permission('teacher.area') then '["questoes","simulados","cnh","vestibular"]'::jsonb else '[]'::jsonb end,
      'limits', coalesce(lim, '{}'::jsonb));
  end if;
  select * into p from public.plans where id = s.plan_id;
  select coalesce(jsonb_agg(jsonb_build_object('user_id', m.user_id, 'name', pr.display_name) order by m.added_at), '[]'::jsonb) into membros
    from public.subscription_members m join public.profiles pr on pr.id = m.user_id where m.subscription_id = s.id;
  return jsonb_build_object('plan_id', p.id, 'name', p.name, 'features', to_jsonb(p.features), 'limits', coalesce(lim, '{}'::jsonb),
    'subscription_id', s.id, 'ends_at', s.ends_at, 'origin', s.origin, 'owner', s.owner_id = auth.uid(), 'seats', p.seats, 'members', membros);
end $$;

/** Cria um pedido de pagamento por Pix e devolve o que o aparelho precisa para montar o QR Code. */
create or replace function public.request_payment(p_plan text, p_period text)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare p public.plans; pay public.payments; chave text; abertos int;
begin
  if auth.uid() is null then raise exception 'Entre na sua conta para assinar.' using errcode = '42501'; end if;
  select * into p from public.plans where id = p_plan and active and self_service;
  if p.id is null then raise exception 'Plano indisponível.' using errcode = '22023'; end if;
  if p_period not in ('short', 'long') then raise exception 'Período inválido.' using errcode = '22023'; end if;
  select value #>> '{}' into chave from public.app_settings where key = 'pagamento.pix_chave';
  if coalesce(chave, '') = '' then raise exception 'O pagamento por Pix ainda não foi configurado. Tente mais tarde.' using errcode = 'P0001'; end if;
  select count(*) into abertos from public.payments where user_id = auth.uid() and status = 'waiting' and created_at > now() - interval '1 day';
  if abertos >= 5 then raise exception 'Você já tem pedidos de pagamento em aberto. Use um deles ou espere a confirmação.' using errcode = 'P0001'; end if;
  insert into public.payments (user_id, plan_id, period, days, amount_cents, txid)
  values (auth.uid(), p.id, p_period, case when p_period = 'short' then p.short_days else p.long_days end,
          case when p_period = 'short' then p.short_cents else p.long_cents end,
          'EM' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 18)))
  returning * into pay;
  return jsonb_build_object('id', pay.id, 'txid', pay.txid, 'amount_cents', pay.amount_cents, 'days', pay.days, 'plan', p.name,
    'pix_chave', chave,
    'pix_nome', (select value #>> '{}' from public.app_settings where key = 'pagamento.pix_nome'),
    'pix_cidade', (select value #>> '{}' from public.app_settings where key = 'pagamento.pix_cidade'));
end $$;

/** Mostra de novo o Pix de um pedido em aberto da própria pessoa. */
create or replace function public.payment_pix(p_id uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('id', pay.id, 'txid', pay.txid, 'amount_cents', pay.amount_cents, 'days', pay.days, 'plan', pl.name,
    'pix_chave', (select value #>> '{}' from public.app_settings where key = 'pagamento.pix_chave'),
    'pix_nome', (select value #>> '{}' from public.app_settings where key = 'pagamento.pix_nome'),
    'pix_cidade', (select value #>> '{}' from public.app_settings where key = 'pagamento.pix_cidade'))
  from public.payments pay join public.plans pl on pl.id = pay.plan_id
  where pay.id = p_id and pay.user_id = auth.uid() and pay.status = 'waiting'
$$;

/** A pessoa desiste de um pedido ainda não pago. */
create or replace function public.cancel_my_payment(p_id uuid)
returns void language sql volatile security definer set search_path = ''
as $$
  update public.payments set status = 'canceled' where id = p_id and user_id = auth.uid() and status = 'waiting'
$$;

/** Ativa ou prolonga o plano depois de um pagamento confirmado (manual ou automático). */
create or replace function public.apply_payment(p_id uuid, p_method text default 'pix')
returns uuid language plpgsql volatile security definer set search_path = ''
as $$
declare pay public.payments; s public.subscriptions; inicio timestamptz;
begin
  select * into pay from public.payments where id = p_id for update;
  if pay.id is null or pay.status <> 'waiting' then raise exception 'Pagamento não encontrado ou já tratado.' using errcode = 'P0001'; end if;
  -- Mesmo plano ainda ativo, da mesma pessoa: soma os dias no fim. Senão, começa agora.
  select * into s from public.subscriptions where owner_id = pay.user_id and plan_id = pay.plan_id and status = 'active' and ends_at > now() order by ends_at desc limit 1;
  if s.id is not null then
    update public.subscriptions set ends_at = ends_at + make_interval(days => pay.days), updated_at = now() where id = s.id;
  else
    inicio := now();
    insert into public.subscriptions (owner_id, plan_id, ends_at, origin, created_by)
    values (pay.user_id, pay.plan_id, inicio + make_interval(days => pay.days), case when p_method = 'pix_inter' then 'pix_inter' else 'pix' end, auth.uid())
    returning * into s;
  end if;
  update public.payments set status = 'paid', paid_at = now(), confirmed_by = auth.uid(), subscription_id = s.id, method = p_method where id = pay.id;
  return s.id;
end $$;
revoke all on function public.apply_payment(uuid, text) from public, anon, authenticated;

/** Administração: confirma um Pix que caiu na conta. */
create or replace function public.admin_confirm_payment(p_id uuid)
returns uuid language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform public.require_permission('users.manage');
  return public.apply_payment(p_id, 'pix');
end $$;

/** Administração: cancela um pedido que não foi pago. */
create or replace function public.admin_cancel_payment(p_id uuid, p_note text default null)
returns void language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform public.require_permission('users.manage');
  update public.payments set status = 'canceled', note = left(p_note, 300), confirmed_by = auth.uid() where id = p_id and status = 'waiting';
end $$;

/** Administração: lista pedidos de pagamento com nome e e-mail. */
create or replace function public.admin_payments(p_status text default 'waiting', p_limit int default 100)
returns table (id uuid, user_id uuid, display_name text, email text, plan_id text, plan_name text, period text, days int,
               amount_cents int, txid text, status text, created_at timestamptz, paid_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.require_permission('users.manage');
  return query select pay.id, pay.user_id, pr.display_name, u.email::text, pay.plan_id, pl.name, pay.period, pay.days,
      pay.amount_cents, pay.txid, pay.status, pay.created_at, pay.paid_at
    from public.payments pay join public.profiles pr on pr.id = pay.user_id join auth.users u on u.id = pay.user_id
    join public.plans pl on pl.id = pay.plan_id
    where p_status is null or p_status = '' or pay.status = p_status
    order by pay.created_at desc limit least(greatest(p_limit, 1), 500);
end $$;

/** Administração: assinaturas com dono, plano e validade. */
create or replace function public.admin_subscriptions(p_only_active boolean default true)
returns table (id uuid, owner_id uuid, display_name text, email text, plan_id text, plan_name text, status text,
               starts_at timestamptz, ends_at timestamptz, origin text, note text, members int)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.require_permission('users.manage');
  return query select s.id, s.owner_id, pr.display_name, u.email::text, s.plan_id, pl.name, s.status, s.starts_at, s.ends_at, s.origin, s.note,
      (select count(*)::int from public.subscription_members m where m.subscription_id = s.id)
    from public.subscriptions s join public.profiles pr on pr.id = s.owner_id join auth.users u on u.id = s.owner_id
    join public.plans pl on pl.id = s.plan_id
    where not p_only_active or (s.status = 'active' and s.ends_at > now())
    order by s.ends_at desc limit 500;
end $$;

/** Administração: dá um plano de cortesia (bolsa, parceiro, escola) para uma conta pelo e-mail. */
create or replace function public.admin_grant_plan(p_email text, p_plan text, p_days int, p_note text default null)
returns uuid language plpgsql volatile security definer set search_path = ''
as $$
declare uid uuid; sid uuid;
begin
  perform public.require_permission('users.manage');
  select id into uid from auth.users where lower(email) = lower(trim(p_email));
  if uid is null then raise exception 'Não existe conta com esse e-mail.' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.plans where id = p_plan) then raise exception 'Plano inválido.' using errcode = '22023'; end if;
  if p_days not between 1 and 800 then raise exception 'Dias inválidos.' using errcode = '22023'; end if;
  insert into public.subscriptions (owner_id, plan_id, ends_at, origin, note, created_by)
  values (uid, p_plan, now() + make_interval(days => p_days), case when p_plan = 'instituicao' then 'escola' else 'cortesia' end, left(p_note, 300), auth.uid())
  returning id into sid;
  return sid;
end $$;

/** Administração: encerra uma assinatura agora. */
create or replace function public.admin_end_subscription(p_id uuid)
returns void language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform public.require_permission('users.manage');
  update public.subscriptions set status = 'canceled', ends_at = least(ends_at, now()), updated_at = now() where id = p_id;
end $$;

/** Duo e Família: o pagador adiciona alguém pelo e-mail da conta. */
create or replace function public.add_plan_member(p_email text)
returns void language plpgsql volatile security definer set search_path = ''
as $$
declare s public.subscriptions; vagas int; uid uuid;
begin
  select * into s from public.subscriptions where owner_id = auth.uid() and status = 'active' and ends_at > now()
    and (select seats from public.plans where id = plan_id) > 1 order by ends_at desc limit 1;
  if s.id is null then raise exception 'Só quem paga um plano Duo ou Família pode adicionar pessoas.' using errcode = '42501'; end if;
  select seats - 1 into vagas from public.plans where id = s.plan_id;   -- o pagador ocupa uma vaga
  if (select count(*) from public.subscription_members where subscription_id = s.id) >= vagas then
    raise exception 'O plano já está com todas as vagas ocupadas.' using errcode = 'P0001'; end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email));
  if uid is null then raise exception 'Não existe conta com esse e-mail. Peça para a pessoa se cadastrar primeiro.' using errcode = 'P0001'; end if;
  if uid = auth.uid() then raise exception 'Você já faz parte do plano.' using errcode = 'P0001'; end if;
  insert into public.subscription_members (subscription_id, user_id) values (s.id, uid) on conflict do nothing;
end $$;

/** Duo e Família: o pagador tira alguém, ou a pessoa sai sozinha. */
create or replace function public.remove_plan_member(p_user uuid)
returns void language sql volatile security definer set search_path = ''
as $$
  delete from public.subscription_members m using public.subscriptions s
  where m.subscription_id = s.id and m.user_id = p_user and (s.owner_id = auth.uid() or p_user = auth.uid())
$$;

revoke all on function public.active_subscription(uuid) from public, anon, authenticated;
revoke all on function public.subscription_owner(uuid) from public, anon;
grant execute on function public.subscription_owner(uuid) to authenticated;
grant execute on function public.plan_allows(text), public.my_plan(), public.request_payment(text, text), public.payment_pix(uuid), public.cancel_my_payment(uuid),
  public.admin_confirm_payment(uuid), public.admin_cancel_payment(uuid, text), public.admin_payments(text, int),
  public.admin_subscriptions(boolean), public.admin_grant_plan(text, text, int, text), public.admin_end_subscription(uuid),
  public.add_plan_member(text), public.remove_plan_member(uuid) to authenticated;
