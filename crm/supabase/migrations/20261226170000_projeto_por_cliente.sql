-- Um projeto do Supabase para cada cliente que paga. Só o servidor lê e grava, com a chave secreta. A criação de
-- verdade só acontece com SIGRA_PROJETO_POR_CLIENTE=1 e o token de acesso do dono na Vercel.

create table public.client_projects (
  company_id uuid primary key references public.companies (id) on delete cascade,
  status text not null default 'fila'
    check (status in ('fila', 'aguardando_org', 'criando', 'configurando', 'pronto', 'erro')),
  org_name text,
  project_ref text unique,
  -- Cifrada com SIGRA_COFRE_KEY.
  db_password text,
  detail text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

revoke all on public.client_projects from anon, authenticated;
grant select, insert, update, delete on public.client_projects to service_role;
alter table public.client_projects enable row level security;
create policy "ia: nada" on public.client_projects as restrictive for all to authenticated
using ((select private.ai_client()) is null) with check ((select private.ai_client()) is null);

-- A primeira fatura paga põe a empresa na fila.
create function private.queue_client_project() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'paga' then
    insert into public.client_projects (company_id) values (new.company_id) on conflict (company_id) do nothing;
  end if;
  return new;
end;
$$;

revoke all on function private.queue_client_project() from public, anon, authenticated;

create trigger queue_client_project after insert or update of status on public.invoices
for each row execute function private.queue_client_project();
