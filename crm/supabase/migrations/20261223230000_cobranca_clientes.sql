-- Cobrança dos clientes de cada empresa (Pix e boleto) pela conta Asaas da própria empresa.
-- Não confundir com a mensalidade do SIGRA (subscriptions e invoices).

-- A conta Asaas que a empresa ligou. A chave fica cifrada (SIGRA_COFRE_KEY) e só o servidor lê.
create table public.payment_accounts (
  company_id uuid primary key references public.companies (id) on delete cascade,
  environment text not null check (environment in ('producao', 'testes')),
  account_name text not null default '' check (char_length(account_name) <= 160),
  notify text not null default 'email' check (notify in ('nenhum', 'email', 'whatsapp')),
  api_key_cipher text not null,
  webhook_id text not null default '',
  -- SHA-256 do token que o Asaas manda em cada aviso.
  webhook_token_hash text not null,
  connected_at timestamptz not null default now()
);

-- Cliente da empresa que já existe no Asaas dela. O CPF ou CNPJ fica só no Asaas.
create table public.gateway_customers (
  company_id uuid not null references public.companies (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  asaas_customer_id text not null,
  -- Aviso configurado pelo SIGRA; 'externo' é um cadastro que a empresa já tinha, que o SIGRA não mexe.
  notify text not null check (notify in ('nenhum', 'email', 'whatsapp', 'externo')),
  created_at timestamptz not null default now(),
  primary key (company_id, client_id)
);

alter table public.charges
  add column asaas_payment_id text,
  add column payment_url text not null default '',
  add column gateway_status text check (gateway_status in ('aberta', 'paga', 'estornada')),
  -- Marca que um boleto está sendo criado, para dois cliques não criarem dois.
  add column gateway_claimed_at timestamptz,
  add column paid_via text check (paid_via in ('manual', 'asaas'));

create unique index charges_asaas_payment on public.charges (company_id, asaas_payment_id)
where asaas_payment_id is not null;

-- Quem entrou não escreve nas colunas do Asaas: só o servidor. Assim ninguém troca o link de pagamento.
revoke insert, update on public.charges from authenticated;
grant insert (id, company_id, person, description, value, due_date, paid_at, created_at)
on public.charges to authenticated;
grant update (person, description, value, due_date, paid_at) on public.charges to authenticated;

revoke all on public.payment_accounts, public.gateway_customers from anon, authenticated;
-- A tela vê a situação da conta, nunca a chave.
grant select (company_id, environment, account_name, notify, connected_at) on public.payment_accounts to authenticated;
grant select, insert, update, delete on public.payment_accounts, public.gateway_customers to service_role;
grant select, update on public.charges to service_role;
grant select on public.clients to service_role;

alter table public.payment_accounts enable row level security;
alter table public.gateway_customers enable row level security;

create policy "a empresa vê a própria conta de cobrança" on public.payment_accounts
for select to authenticated
using (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())));
