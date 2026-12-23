-- Mensalidade do SIGRA: o que cada empresa paga pelo sistema.
-- Não confundir com public.charges, que são as cobranças de cada empresa aos próprios clientes.

create table public.subscriptions (
  company_id uuid primary key references public.companies (id) on delete cascade,
  -- Vazios só enquanto a assinatura está sendo criada no Asaas.
  asaas_customer_id text,
  asaas_subscription_id text unique,
  value numeric(12, 2) not null check (value > 0),
  -- Para o lembrete por WhatsApp. CPF e CNPJ ficam apenas no Asaas.
  contact_phone text not null default '' check (char_length(contact_phone) <= 20),
  created_at timestamptz not null default now()
);

create table public.invoices (
  asaas_payment_id text primary key,
  company_id uuid not null references public.companies (id) on delete cascade,
  value numeric(12, 2) not null,
  due_date date not null,
  status text not null check (status in ('pendente', 'paga', 'cancelada')),
  paid_at date,
  invoice_url text not null default '',
  boleto_url text not null default '',
  updated_at timestamptz not null default now()
);

-- Códigos errados em /admin, para barrar quem fica tentando.
create table public.admin_attempts (
  id bigint generated always as identity primary key,
  ip text not null check (char_length(ip) <= 64),
  created_at timestamptz not null default now()
);

create index invoices_company on public.invoices (company_id, due_date desc);
create index admin_attempts_recent on public.admin_attempts (ip, created_at);

-- A empresa só lê a própria assinatura. Quem grava é o servidor, com a chave secreta.
revoke all on public.subscriptions, public.invoices, public.admin_attempts from anon, authenticated;
grant select on public.subscriptions, public.invoices to authenticated;
grant select, insert, update, delete on public.subscriptions, public.invoices, public.admin_attempts to service_role;
-- A tela de quem pagou mostra o nome de cada empresa.
grant select on public.companies to service_role;

alter table public.subscriptions enable row level security;
alter table public.invoices enable row level security;
alter table public.admin_attempts enable row level security;

create policy "a empresa vê a própria assinatura" on public.subscriptions
for select to authenticated
using (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())));

create policy "a empresa vê as próprias faturas" on public.invoices
for select to authenticated
using (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())));

-- Dias de atraso da fatura mais antiga em aberto de quem entrou. 0 quando está em dia.
create function private.overdue_days() returns integer
language sql stable security definer set search_path = '' as $$
  select greatest((now() at time zone 'America/Sao_Paulo')::date - min(i.due_date), 0)
  from public.invoices i
  join public.company_members m on m.company_id = i.company_id
  where m.user_id = (select auth.uid()) and i.status = 'pendente';
$$;

revoke all on function private.overdue_days() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.overdue_days() to authenticated;

-- Atraso: com 7 dias a empresa só lê; com 30, nem lê os dados. Nada é apagado e tudo volta ao pagar.
-- Os mesmos prazos estão em src/lib/billing.ts.
do $$
declare
  target text;
begin
  foreach target in array array['clients', 'charges', 'catalog_items', 'tickets', 'events', 'records'] loop
    execute format(
      'create policy "atraso: sem criar" on public.%I as restrictive for insert to authenticated
       with check ((select private.overdue_days()) < 7)', target);
    execute format(
      'create policy "atraso: sem alterar" on public.%I as restrictive for update to authenticated
       using ((select private.overdue_days()) < 7) with check ((select private.overdue_days()) < 7)', target);
    execute format(
      'create policy "atraso: sem apagar" on public.%I as restrictive for delete to authenticated
       using ((select private.overdue_days()) < 7)', target);
    execute format(
      'create policy "atraso: sem ver" on public.%I as restrictive for select to authenticated
       using ((select private.overdue_days()) < 30)', target);
  end loop;
end;
$$;
