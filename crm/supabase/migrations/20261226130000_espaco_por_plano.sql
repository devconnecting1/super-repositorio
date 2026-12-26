-- Espaço para fotos e arquivos que cada plano dá. O servidor grava junto com o plano, como o número de pessoas.

alter table public.subscriptions add column storage_gb integer check (storage_gb > 0);

update public.subscriptions
set storage_gb = case plan when 'essencial' then 5 when 'profissional' then 10 when 'avancado' then 20 end;

-- Quanto a empresa já guarda, em bytes.
create function private.storage_used(company uuid) returns bigint
language sql stable security definer set search_path = '' as $$
  select coalesce(sum((o.metadata ->> 'size')::bigint), 0)::bigint
  from storage.objects o
  where o.bucket_id in ('arquivos', 'fotos') and o.name like company::text || '/%';
$$;

-- O limite, em bytes. Assinante: o do plano (null no valor combinado, sem limite). Em teste grátis: 5 GB.
-- Conta sem assinatura e sem teste continua sem limite, como no número de pessoas.
create function private.storage_limit(company uuid) returns bigint
language sql stable security definer set search_path = '' as $$
  select 1073741824::bigint * case
    when s.asaas_subscription_id is not null then s.storage_gb
    when c.trial_ends_at is not null then 5
  end
  from public.companies c
  left join public.subscriptions s on s.company_id = c.id
  where c.id = company;
$$;

-- Para as telas: o que a empresa de quem entrou usa e o que pode usar.
create function public.storage_usage() returns table (used bigint, total bigint)
language sql stable security definer set search_path = '' as $$
  select private.storage_used(m.company_id), private.storage_limit(m.company_id)
  from public.company_members m
  where m.user_id = (select auth.uid());
$$;

-- Há folga para mais um envio?
create function private.has_storage_room() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select u.used < u.total from public.storage_usage() u), true);
$$;

revoke all on function private.storage_used(uuid) from public, anon, authenticated;
revoke all on function private.storage_limit(uuid) from public, anon, authenticated;
revoke all on function private.has_storage_room() from public, anon;
grant execute on function private.has_storage_room() to authenticated;
revoke all on function public.storage_usage() from public, anon;
grant execute on function public.storage_usage() to authenticated;

-- Soma às regras que já limitam cada empresa à própria pasta: sem folga, nenhum envio novo é autorizado.
create policy "espaço do plano: enviar só com folga" on storage.objects as restrictive for insert to authenticated
with check (bucket_id not in ('arquivos', 'fotos') or (select private.has_storage_room()));
