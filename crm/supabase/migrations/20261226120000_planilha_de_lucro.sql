-- A planilha que o administrador envia em /admin/lucro. Aqui só existe o lugar dela: o conteúdo nunca vai para o
-- repositório. Quem lê e grava é o servidor, com a chave secreta, depois de conferir o administrador.

create table public.profit_sheets (
  id smallint primary key default 1 check (id = 1),
  file_name text not null check (char_length(file_name) between 1 and 200),
  sheets jsonb not null,
  updated_at timestamptz not null default now()
);

revoke all on public.profit_sheets from anon, authenticated;
grant select, insert, update, delete on public.profit_sheets to service_role;

alter table public.profit_sheets enable row level security;

create policy "ia: nada" on public.profit_sheets as restrictive for all to authenticated
using ((select private.ai_client()) is null) with check ((select private.ai_client()) is null);
