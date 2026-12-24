-- Fotos de cada imóvel, num bucket fechado com uma pasta por empresa e outra por imóvel.

-- A foto só pode apontar para um imóvel da mesma empresa.
alter table public.records add constraint records_id_company unique (id, company_id);

create table public.record_photos (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  record_id uuid not null,
  path text not null unique check (char_length(path) <= 200),
  -- A menor é a capa.
  position integer not null default 0,
  created_at timestamptz not null default now(),
  foreign key (record_id, company_id) references public.records (id, company_id) on delete cascade,
  check (path like company_id::text || '/' || record_id::text || '/%')
);

create index record_photos_record on public.record_photos (record_id, position, created_at);
create index record_photos_company on public.record_photos (company_id);

revoke all on public.record_photos from anon, authenticated;
grant select, insert, delete on public.record_photos to authenticated;
grant update (position) on public.record_photos to authenticated;
alter table public.record_photos enable row level security;

create policy "só a própria empresa" on public.record_photos
for all to authenticated
using (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())))
with check (company_id = (select m.company_id from public.company_members m where m.user_id = (select auth.uid())));

-- Mesmos prazos da mensalidade das outras tabelas: 7 dias só lê, 30 nem lê.
create policy "atraso: sem criar" on public.record_photos as restrictive for insert to authenticated
with check ((select private.overdue_days()) < 7);
create policy "atraso: sem mudar" on public.record_photos as restrictive for update to authenticated
using ((select private.overdue_days()) < 7) with check ((select private.overdue_days()) < 7);
create policy "atraso: sem apagar" on public.record_photos as restrictive for delete to authenticated
using ((select private.overdue_days()) < 7);
create policy "atraso: sem ver" on public.record_photos as restrictive for select to authenticated
using ((select private.overdue_days()) < 30);

-- Foto num imóvel de exemplo: ele passa a ser de verdade, para a foto não sumir junto com os exemplos.
create function private.adopt_sample_record() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.records set sample = false where id = new.record_id and company_id = new.company_id and sample;
  return new;
end;
$$;

revoke all on function private.adopt_sample_record() from public, anon, authenticated;

create trigger adopt_record after insert on public.record_photos
for each row execute function private.adopt_sample_record();

-- Até 5 MB por foto; o navegador reduz antes de enviar.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 5242880, array['image/jpeg'])
on conflict (id) do nothing;

create policy "fotos: ver as da própria empresa" on storage.objects
for select to authenticated
using (
  bucket_id = 'fotos'
  and (storage.foldername(name))[1] = (select m.company_id::text from public.company_members m where m.user_id = (select auth.uid()))
  and (select private.overdue_days()) < 30
);

create policy "fotos: enviar para a própria empresa" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'fotos'
  and (storage.foldername(name))[1] = (select m.company_id::text from public.company_members m where m.user_id = (select auth.uid()))
  and (select private.overdue_days()) < 7
);

create policy "fotos: apagar as da própria empresa" on storage.objects
for delete to authenticated
using (
  bucket_id = 'fotos'
  and (storage.foldername(name))[1] = (select m.company_id::text from public.company_members m where m.user_id = (select auth.uid()))
  and (select private.overdue_days()) < 7
);
