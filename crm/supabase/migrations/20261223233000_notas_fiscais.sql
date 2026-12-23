-- Nota fiscal de serviço (NFS-e): cada empresa emite pela própria conta no Asaas.
-- Certificado, senha e dados fiscais ficam no Asaas; aqui só o que a tela precisa mostrar.

-- O que se repete em toda nota da empresa. Nada aqui é segredo.
create table public.nfse_settings (
  company_id uuid primary key references public.companies (id) on delete cascade,
  -- Um dos dois: o id da lista da prefeitura no Asaas ou o código digitado.
  service_id text not null default '' check (char_length(service_id) <= 40),
  service_code text not null default '' check (char_length(service_code) <= 30),
  service_name text not null check (char_length(service_name) between 1 and 350),
  iss_rate numeric(5, 2) not null default 0 check (iss_rate between 0 and 10),
  retain_iss boolean not null default false,
  -- Reforma tributária (IBS e CBS). A contabilidade informa os códigos.
  nbs_code text not null default '' check (char_length(nbs_code) <= 20),
  tax_situation_code text not null default '' check (char_length(tax_situation_code) <= 10),
  tax_classification_code text not null default '' check (char_length(tax_classification_code) <= 20),
  operation_indicator_code text not null default '' check (char_length(operation_indicator_code) <= 20),
  observations text not null default '' check (char_length(observations) <= 500),
  updated_at timestamptz not null default now(),
  check (service_id <> '' or service_code <> '')
);

-- Cada nota pedida. A situação vem do Asaas, por isso só o servidor grava.
-- O CPF ou CNPJ do cliente não é guardado aqui: vai direto para o Asaas.
create table public.nfse_notes (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  charge_id uuid references public.charges (id) on delete set null,
  asaas_invoice_id text unique,
  status text not null default 'emitindo' check (status in (
    'emitindo', 'agendada', 'enviada', 'emitida', 'erro', 'cancelando', 'cancelada', 'cancelamento_negado'
  )),
  person text not null check (char_length(person) between 1 and 120),
  description text not null check (char_length(description) between 1 and 500),
  value numeric(12, 2) not null check (value > 0),
  issue_date date not null,
  number text not null default '',
  validation_code text not null default '',
  pdf_url text not null default '',
  xml_url text not null default '',
  -- O motivo que o Asaas ou a prefeitura devolveram, quando há.
  message text not null default '' check (char_length(message) <= 500),
  -- Emitida com chave de teste do Asaas: não vale como nota.
  test boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index nfse_notes_company on public.nfse_notes (company_id, created_at desc);
-- Uma cobrança só tem uma nota valendo: dois toques seguidos não emitem duas.
create unique index nfse_notes_charge on public.nfse_notes (charge_id)
where charge_id is not null and status not in ('erro', 'cancelada');

revoke all on public.nfse_settings, public.nfse_notes from anon, authenticated;
grant select, insert, update on public.nfse_settings to authenticated;
grant select on public.nfse_notes to authenticated;
grant select, insert, update, delete on public.nfse_settings, public.nfse_notes to service_role;

alter table public.nfse_settings enable row level security;
alter table public.nfse_notes enable row level security;

create policy "membros veem os dados da nota" on public.nfse_settings
for select to authenticated
using (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())));

create policy "dono cria os dados da nota" on public.nfse_settings
for insert to authenticated
with check (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid()) and m.role = 'owner'));

create policy "dono altera os dados da nota" on public.nfse_settings
for update to authenticated
using (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid()) and m.role = 'owner'))
with check (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid()) and m.role = 'owner'));

create policy "a empresa vê as próprias notas" on public.nfse_notes
for select to authenticated
using (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())));

-- Mensalidade atrasada: os mesmos prazos das outras tabelas (ver *_mensalidades.sql).
create policy "atraso: sem criar" on public.nfse_settings as restrictive
for insert to authenticated with check ((select private.overdue_days()) < 7);
create policy "atraso: sem alterar" on public.nfse_settings as restrictive
for update to authenticated
using ((select private.overdue_days()) < 7) with check ((select private.overdue_days()) < 7);
create policy "atraso: sem ver" on public.nfse_settings as restrictive
for select to authenticated using ((select private.overdue_days()) < 30);
create policy "atraso: sem ver" on public.nfse_notes as restrictive
for select to authenticated using ((select private.overdue_days()) < 30);
