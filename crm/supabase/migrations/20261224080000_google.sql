-- Conexão de cada pessoa com a própria conta Google (Agenda e Gmail) e o registro dos e-mails que saíram
-- pelo SIGRA.

-- Uma linha por pessoa e serviço. O token fica cifrado (SIGRA_COFRE_KEY) e só o servidor lê.
create table public.google_connections (
  user_id uuid not null references auth.users (id) on delete cascade,
  service text not null check (service in ('agenda', 'gmail')),
  company_id uuid not null references public.companies (id) on delete cascade,
  google_sub text not null check (char_length(google_sub) between 1 and 255),
  google_email text not null check (char_length(google_email) between 3 and 320),
  refresh_token_cipher text not null,
  connected_at timestamptz not null default now(),
  -- Preenchido quando o Google recusa o token: a tela pede para conectar de novo.
  broken_at timestamptz,
  primary key (user_id, service),
  -- Quem sai da empresa perde a ligação, e a agenda dela deixa de receber os compromissos.
  foreign key (company_id, user_id) references public.company_members (company_id, user_id) on delete cascade
);

create index google_connections_company on public.google_connections (company_id, service);
create index google_connections_account on public.google_connections (google_sub);

create table public.sent_emails (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  from_email text not null check (char_length(from_email) <= 320),
  to_email text not null check (char_length(to_email) between 3 and 320),
  subject text not null check (char_length(subject) between 1 and 200),
  body text not null check (char_length(body) between 1 and 10000),
  created_at timestamptz not null default now()
);

create index sent_emails_company on public.sent_emails (company_id, created_at desc);

-- Quem entrou só lê, e nunca o token. Quem grava é o servidor, com a chave secreta: assim o registro
-- mostra apenas o que saiu de verdade.
revoke all on public.google_connections, public.sent_emails from anon, authenticated;
grant select (user_id, service, company_id, google_email, connected_at, broken_at)
on public.google_connections to authenticated;
grant select on public.sent_emails to authenticated;
grant select, insert, update, delete on public.google_connections, public.sent_emails to service_role;

alter table public.google_connections enable row level security;
alter table public.sent_emails enable row level security;

create policy "cada pessoa vê a própria conexão" on public.google_connections
for select to authenticated using (user_id = (select auth.uid()));

create policy "a empresa vê os próprios e-mails enviados" on public.sent_emails
for select to authenticated
using (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())));

-- Mensalidade atrasada: o mesmo prazo de leitura das outras tabelas (ver *_mensalidades.sql).
create policy "atraso: sem ver" on public.sent_emails as restrictive
for select to authenticated using ((select private.overdue_days()) < 30);
