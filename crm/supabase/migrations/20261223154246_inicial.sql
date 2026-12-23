-- SIGRA: uma empresa por conta, e cada empresa só enxerga as próprias linhas (RLS).

create schema if not exists private;

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  segment text not null default 'outro' check (segment in (
    'loja', 'escola', 'advocacia', 'imobiliaria', 'clinica', 'salao',
    'restaurante', 'academia', 'oficina', 'assistencia', 'outro'
  )),
  team_size text check (team_size in ('so-eu', 'ate-5', 'ate-20', 'mais-de-20')),
  created_at timestamptz not null default now()
);

create table public.company_members (
  company_id uuid not null references public.companies (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  primary key (company_id, user_id),
  unique (user_id)
);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  phone text not null default '' check (char_length(phone) <= 40),
  stage text not null check (char_length(stage) between 1 and 40),
  origin text not null default '' check (char_length(origin) <= 60),
  detail text not null default '' check (char_length(detail) <= 200),
  last_contact date not null default ((now() at time zone 'America/Sao_Paulo')::date),
  created_at timestamptz not null default now()
);

create table public.charges (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  person text not null check (char_length(person) between 1 and 120),
  description text not null default 'Cobrança' check (char_length(description) between 1 and 200),
  value numeric(12, 2) not null check (value > 0),
  due_date date not null,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.catalog_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  kind text not null check (kind in ('cardapio', 'servicos', 'planos')),
  name text not null check (char_length(name) between 1 and 120),
  category text not null default '' check (char_length(category) <= 60),
  detail text not null default '' check (char_length(detail) <= 60),
  price numeric(12, 2) not null check (price > 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  kind text not null check (kind in ('pedidos', 'orcamentos', 'ordens', 'chamados')),
  number integer not null default 0,
  person text not null check (char_length(person) between 1 and 120),
  description text not null default 'Sem descrição' check (char_length(description) between 1 and 200),
  value numeric(12, 2) not null default 0 check (value >= 0),
  stage smallint not null default 0 check (stage between 0 and 3),
  created_at timestamptz not null default now(),
  unique (company_id, kind, number)
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  kind text not null check (kind in ('atendimentos', 'visitas')),
  subject text not null check (char_length(subject) between 1 and 80),
  person text not null check (char_length(person) between 1 and 120),
  starts_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table public.records (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  kind text not null check (kind in ('matriculas', 'turmas', 'processos', 'prazos', 'imoveis', 'contratos')),
  name text not null check (char_length(name) between 1 and 160),
  detail text not null default '' check (char_length(detail) <= 200),
  status text not null check (char_length(status) between 1 and 40),
  value numeric(14, 2) check (value >= 0),
  due_date date,
  created_at timestamptz not null default now()
);

create index clients_company on public.clients (company_id, created_at desc);
create index charges_company on public.charges (company_id, created_at desc);
create index catalog_items_company on public.catalog_items (company_id, kind);
create index events_company on public.events (company_id, kind, starts_at);
create index records_company on public.records (company_id, kind);

-- Número sequencial de pedidos, orçamentos, ordens e chamados, separado por empresa.
create function private.set_ticket_number() returns trigger
language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.company_id::text || new.kind, 0));
  select coalesce(max(t.number), 1000) + 1 into new.number
  from public.tickets t
  where t.company_id = new.company_id and t.kind = new.kind;
  return new;
end;
$$;

create trigger tickets_number before insert on public.tickets
for each row execute function private.set_ticket_number();

-- Toda conta nova ganha a própria empresa. O nome vem do cadastro; ele não dá acesso a nada.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  company uuid;
begin
  insert into public.companies (name)
  values (coalesce(nullif(left(btrim(new.raw_user_meta_data ->> 'company'), 120), ''), 'Minha empresa'))
  returning id into company;

  insert into public.company_members (company_id, user_id) values (company, new.id);
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;
revoke all on function private.set_ticket_number() from public, anon, authenticated;

create trigger on_auth_user_created after insert on auth.users
for each row execute function private.handle_new_user();

-- Sem login, nada. Com login, só o que as regras abaixo liberam.
revoke all on
  public.companies, public.company_members, public.clients, public.charges,
  public.catalog_items, public.tickets, public.events, public.records
from anon, authenticated;

grant select on public.companies, public.company_members to authenticated;
grant update (name, segment, team_size) on public.companies to authenticated;
grant select, insert, update, delete on
  public.clients, public.charges, public.catalog_items, public.tickets, public.events, public.records
to authenticated;

alter table public.companies enable row level security;
alter table public.company_members enable row level security;
alter table public.clients enable row level security;
alter table public.charges enable row level security;
alter table public.catalog_items enable row level security;
alter table public.tickets enable row level security;
alter table public.events enable row level security;
alter table public.records enable row level security;

create policy "cada pessoa vê o próprio vínculo" on public.company_members
for select to authenticated using (user_id = (select auth.uid()));

create policy "membros veem a empresa" on public.companies
for select to authenticated
using (id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())));

create policy "dono altera a empresa" on public.companies
for update to authenticated
using (id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid()) and m.role = 'owner'))
with check (id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid()) and m.role = 'owner'));

create policy "só a própria empresa" on public.clients
for all to authenticated
using (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())))
with check (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())));

create policy "só a própria empresa" on public.charges
for all to authenticated
using (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())))
with check (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())));

create policy "só a própria empresa" on public.catalog_items
for all to authenticated
using (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())))
with check (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())));

create policy "só a própria empresa" on public.tickets
for all to authenticated
using (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())))
with check (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())));

create policy "só a própria empresa" on public.events
for all to authenticated
using (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())))
with check (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())));

create policy "só a própria empresa" on public.records
for all to authenticated
using (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())))
with check (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())));
