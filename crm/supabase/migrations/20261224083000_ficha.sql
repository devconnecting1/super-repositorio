-- Ficha da pessoa (interessado, cliente, aluno...): histórico de contatos e próximo passo ligado a ela.

-- O histórico e as tarefas só podem apontar para uma pessoa da mesma empresa.
alter table public.clients add constraint clients_id_company unique (id, company_id);

-- O próximo passo é uma tarefa ligada à pessoa: aparece também em Tarefas e na Agenda.
alter table public.tasks add column client_id uuid;
alter table public.tasks add constraint tasks_client foreign key (client_id, company_id)
  references public.clients (id, company_id) on delete set null (client_id);
create index tasks_client on public.tasks (client_id) where client_id is not null;

create table public.client_notes (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  client_id uuid not null,
  kind text not null check (kind in ('whatsapp', 'ligacao', 'pessoalmente', 'email', 'anotacao')),
  body text not null default '' check (char_length(body) <= 1000),
  happened_on date not null default ((now() at time zone 'America/Sao_Paulo')::date),
  created_at timestamptz not null default now(),
  foreign key (client_id, company_id) references public.clients (id, company_id) on delete cascade,
  -- Uma anotação sem texto não diz nada; um contato pode ser registrado só com o tipo e o dia.
  check (kind <> 'anotacao' or char_length(body) > 0)
);

create index client_notes_client on public.client_notes (client_id, happened_on desc);
create index client_notes_company on public.client_notes (company_id);

revoke all on public.client_notes from anon, authenticated;
grant select, insert, delete on public.client_notes to authenticated;
alter table public.client_notes enable row level security;

create policy "só a própria empresa" on public.client_notes
for all to authenticated
using (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())))
with check (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())));

-- Mesmos prazos da mensalidade das outras tabelas: 7 dias só lê, 30 nem lê.
create policy "atraso: sem criar" on public.client_notes as restrictive for insert to authenticated
with check ((select private.overdue_days()) < 7);
create policy "atraso: sem apagar" on public.client_notes as restrictive for delete to authenticated
using ((select private.overdue_days()) < 7);
create policy "atraso: sem ver" on public.client_notes as restrictive for select to authenticated
using ((select private.overdue_days()) < 30);

-- "Último contato" passa a acompanhar o histórico. Anotação interna não é contato.
create function private.refresh_last_contact() returns trigger
language plpgsql set search_path = '' as $$
declare
  target uuid;
begin
  if tg_op = 'DELETE' then
    target := old.client_id;
  else
    target := new.client_id;
  end if;

  update public.clients c
  set last_contact = greatest(
    (c.created_at at time zone 'America/Sao_Paulo')::date,
    (select max(n.happened_on) from public.client_notes n where n.client_id = c.id and n.kind <> 'anotacao')
  )
  where c.id = target;
  return null;
end;
$$;

revoke all on function private.refresh_last_contact() from public, anon, authenticated;

create trigger client_notes_last_contact after insert or delete on public.client_notes
for each row execute function private.refresh_last_contact();
