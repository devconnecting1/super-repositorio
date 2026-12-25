-- Link de captação: um endereço público por empresa, onde o contato deixa o nome e o WhatsApp.

create table public.capture_links (
  company_id uuid primary key references public.companies (id) on delete cascade,
  -- Quem tem o endereço consegue enviar. Trocar o código desliga o endereço antigo.
  token text not null unique default replace(gen_random_uuid()::text, '-', '') check (token ~ '^[0-9a-f]{32}$'),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

revoke all on public.capture_links from anon, authenticated;
grant select, delete on public.capture_links to authenticated;
-- O código é criado no banco; do navegador só vêm ligar, desligar e apagar.
grant insert (company_id), update (active) on public.capture_links to authenticated;
grant select on public.capture_links to service_role;
alter table public.capture_links enable row level security;

create policy "a equipe vê o link" on public.capture_links
for select to authenticated using (company_id = (select private.my_company()));

create policy "o dono cria o link" on public.capture_links
for insert to authenticated
with check (company_id = (
  select m.company_id from public.company_members m where m.user_id = (select auth.uid()) and m.role = 'owner'
));

create policy "o dono liga e desliga o link" on public.capture_links
for update to authenticated
using (company_id = (
  select m.company_id from public.company_members m where m.user_id = (select auth.uid()) and m.role = 'owner'
))
with check (company_id = (
  select m.company_id from public.company_members m where m.user_id = (select auth.uid()) and m.role = 'owner'
));

create policy "o dono troca o link" on public.capture_links
for delete to authenticated
using (company_id = (
  select m.company_id from public.company_members m where m.user_id = (select auth.uid()) and m.role = 'owner'
));

-- Um registro por envio, só para barrar quem manda demais. Guarda um resumo do IP, não o IP.
create table public.capture_hits (
  id bigint generated always as identity primary key,
  company_id uuid not null references public.companies (id) on delete cascade,
  ip_hash text not null check (char_length(ip_hash) = 64),
  created_at timestamptz not null default now()
);

create index capture_hits_company on public.capture_hits (company_id, created_at);

revoke all on public.capture_hits from anon, authenticated;
grant select, insert, delete on public.capture_hits to service_role;
alter table public.capture_hits enable row level security;

-- O envio não tem login: quem grava é o servidor, com a chave secreta.
grant insert on public.clients, public.client_notes, public.tasks to service_role;
grant select on public.tasks to service_role;
