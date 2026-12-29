-- Uso e limites: o que cada empresa usa de cada limite do plano e o que o servidor do SIGRA aguenta.

-- O que o servidor aguenta. Uma linha só, trocada no painel do desenvolvedor: mudou de servidor, muda lá, sem mexer
-- no código. Começa com o plano grátis do Supabase. Só o servidor lê e grava.
create table public.server_limits (
  id smallint primary key default 1 check (id = 1),
  name text not null check (char_length(name) between 1 and 60),
  database_mb integer not null check (database_mb > 0),
  storage_gb integer not null check (storage_gb > 0),
  egress_gb integer not null check (egress_gb > 0),
  updated_at timestamptz not null default now()
);

insert into public.server_limits (name, database_mb, storage_gb, egress_gb) values ('Supabase grátis', 500, 1, 5);

revoke all on public.server_limits from anon, authenticated;
grant select, insert, update on public.server_limits to service_role;
alter table public.server_limits enable row level security;

create policy "ia: nada" on public.server_limits as restrictive for all to authenticated
using ((select private.ai_client()) is null) with check ((select private.ai_client()) is null);

-- O uso de uma empresa em cada limite do plano. A mesma conta serve à tela "Uso do plano" e ao painel do
-- desenvolvedor. Pessoas contam os convites abertos, como o limite. Ninguém chama direto: a empresa vem de quem
-- entrou (plan_usage) ou o pedido vem do servidor (dev_limits).
create function private.company_usage(company uuid)
returns table (
  people integer,
  seats integer,
  storage_used bigint,
  storage_total bigint,
  most_photos integer,
  photo_limit integer,
  videos integer,
  video_allowed boolean
)
language sql stable security definer set search_path = '' as $$
  select
    ((select count(*) from public.company_members p where p.company_id = company)
      + (select count(*) from public.invites i
         where i.company_id = company and i.used_at is null and i.expires_at > now()))::integer,
    (select s.seats from public.subscriptions s where s.company_id = company and s.active_since is not null),
    private.storage_used(company),
    private.storage_limit(company),
    coalesce((select max(t.n) from (
      select count(*) as n from public.record_photos f where f.company_id = company group by f.record_id
    ) t), 0)::integer,
    private.photo_limit(company),
    (select count(*) from public.records r where r.company_id = company and r.video_url is not null)::integer,
    private.video_allowed(company);
$$;

revoke all on function private.company_usage(uuid) from public, anon, authenticated;

create or replace function public.plan_usage()
returns table (
  people integer,
  seats integer,
  storage_used bigint,
  storage_total bigint,
  most_photos integer,
  photo_limit integer,
  videos integer,
  video_allowed boolean
)
language sql stable security definer set search_path = '' as $$
  select u.*
  from public.company_members m
  cross join lateral private.company_usage(m.company_id) u
  where m.user_id = (select auth.uid());
$$;

-- Painel do desenvolvedor: cada empresa cliente com o que usa de cada limite, e o total do servidor. Só contagens e
-- tamanhos, nunca o que a empresa cadastra. A conta do desenvolvedor não é cliente.
create function public.dev_limits() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'database_bytes', pg_database_size(current_database()),
    'storage_bytes', (select coalesce(sum((metadata ->> 'size')::bigint), 0) from storage.objects),
    'companies', (
      select coalesce(jsonb_agg(to_jsonb(company) order by company.created_at desc), '[]'::jsonb)
      from (
        select
          c.id,
          c.name,
          c.created_at,
          c.trial_ends_at,
          s.active_since is not null as subscribed,
          s.plan,
          -- Com projeto próprio, os cadastros e arquivos saem daqui: os números abaixo deixam de valer.
          exists (
            select 1 from public.client_projects p
            where p.company_id = c.id and p.status = 'pronto' and p.copied_at is not null
          ) as own_project,
          u.*
        from public.companies c
        left join public.subscriptions s on s.company_id = c.id
        cross join lateral private.company_usage(c.id) u
        where c.id not in (select private.developer_companies())
        order by c.created_at desc
        limit 500
      ) as company
    )
  );
$$;

revoke all on function public.dev_limits() from public, anon, authenticated;
grant execute on function public.dev_limits() to service_role;
