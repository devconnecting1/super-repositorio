-- Advocacia: número e vara do processo, o prazo ligado a ele e os andamentos anotados à mão.

alter table public.records
  add column case_number text check (char_length(case_number) <= 40),
  add column court text check (char_length(court) <= 160),
  add column process_id uuid;

-- O prazo e o andamento só apontam para um processo da mesma empresa: a chave vai com a empresa junto.
alter table public.records add constraint records_id_company unique (id, company_id);
alter table public.records add constraint records_process foreign key (process_id, company_id)
  references public.records (id, company_id) on delete set null (process_id);
alter table public.records add constraint records_process_kind check (process_id is null or kind = 'prazos');
create index records_process on public.records (process_id) where process_id is not null;

create table public.record_notes (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  record_id uuid not null,
  body text not null check (char_length(body) between 1 and 1000),
  happened_on date not null default ((now() at time zone 'America/Sao_Paulo')::date),
  created_at timestamptz not null default now(),
  foreign key (record_id, company_id) references public.records (id, company_id) on delete cascade
);

create index record_notes_record on public.record_notes (record_id, happened_on desc);
create index record_notes_company on public.record_notes (company_id);

revoke all on public.record_notes from anon, authenticated;
grant select, insert, delete on public.record_notes to authenticated;
alter table public.record_notes enable row level security;

create policy "só a própria empresa" on public.record_notes
for all to authenticated
using (company_id = (select private.my_company()))
with check (company_id = (select private.my_company()));

-- Mesmos prazos da mensalidade das outras tabelas: 7 dias só lê, 30 nem lê.
create policy "atraso: sem criar" on public.record_notes as restrictive for insert to authenticated
with check ((select private.overdue_days()) < 7);
create policy "atraso: sem apagar" on public.record_notes as restrictive for delete to authenticated
using ((select private.overdue_days()) < 7);
create policy "atraso: sem ver" on public.record_notes as restrictive for select to authenticated
using ((select private.overdue_days()) < 30);

-- Os apps de IA ainda não têm uma tela para os andamentos, então não enxergam nem gravam nenhum.
create policy "ia: nada" on public.record_notes as restrictive for all to authenticated
using ((select private.ai_client()) is null) with check ((select private.ai_client()) is null);
