-- Valor combinado com uma empresa (plano Empresarial). O administrador lança, pelo servidor.

create table public.agreed_prices (
  company_id uuid primary key references public.companies (id) on delete cascade,
  value numeric(12, 2) not null check (value > 0),
  updated_at timestamptz not null default now()
);

-- A empresa só lê o próprio valor. Quem grava é o servidor, com a chave secreta.
revoke all on public.agreed_prices from anon, authenticated;
grant select on public.agreed_prices to authenticated;
grant select, insert, update, delete on public.agreed_prices to service_role;

alter table public.agreed_prices enable row level security;

create policy "a empresa vê o próprio valor combinado" on public.agreed_prices
for select to authenticated
using (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())));
