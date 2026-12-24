-- Telas da imobiliária com dados de verdade: tarefas, tipo de negócio e arquivos, tudo separado por empresa.

-- Imóveis e contratos: venda ou aluguel por mês, para as finanças não somarem um com o outro.
alter table public.records add column deal text check (deal in ('venda', 'aluguel'));

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  due_date date,
  done_at timestamptz,
  created_at timestamptz not null default now()
);

create index tasks_company on public.tasks (company_id, created_at desc);

revoke all on public.tasks from anon, authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
alter table public.tasks enable row level security;

create policy "só a própria empresa" on public.tasks
for all to authenticated
using (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())))
with check (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())));

-- Mesmos prazos da mensalidade das outras tabelas: 7 dias só lê, 30 nem lê.
create policy "atraso: sem criar" on public.tasks as restrictive for insert to authenticated
with check ((select private.overdue_days()) < 7);
create policy "atraso: sem alterar" on public.tasks as restrictive for update to authenticated
using ((select private.overdue_days()) < 7) with check ((select private.overdue_days()) < 7);
create policy "atraso: sem apagar" on public.tasks as restrictive for delete to authenticated
using ((select private.overdue_days()) < 7);
create policy "atraso: sem ver" on public.tasks as restrictive for select to authenticated
using ((select private.overdue_days()) < 30);

-- Arquivos: um bucket fechado, com uma pasta por empresa (o nome da pasta é o código da empresa).
insert into storage.buckets (id, name, public, file_size_limit)
values ('arquivos', 'arquivos', false, 20971520)
on conflict (id) do nothing;

create policy "arquivos: ver os da própria empresa" on storage.objects
for select to authenticated
using (
  bucket_id = 'arquivos'
  and (storage.foldername(name))[1] = (select m.company_id::text from public.company_members m where m.user_id = (select auth.uid()))
  and (select private.overdue_days()) < 30
);

create policy "arquivos: enviar para a própria empresa" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'arquivos'
  and (storage.foldername(name))[1] = (select m.company_id::text from public.company_members m where m.user_id = (select auth.uid()))
  and (select private.overdue_days()) < 7
);

create policy "arquivos: apagar os da própria empresa" on storage.objects
for delete to authenticated
using (
  bucket_id = 'arquivos'
  and (storage.foldername(name))[1] = (select m.company_id::text from public.company_members m where m.user_id = (select auth.uid()))
  and (select private.overdue_days()) < 7
);
