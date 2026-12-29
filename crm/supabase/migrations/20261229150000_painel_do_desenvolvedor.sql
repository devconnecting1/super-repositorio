-- Painel do desenvolvedor (segmento "desenvolvedor"). As funções abaixo devolvem totais e os dados das contas
-- (nome, e-mail, datas), nunca o que cada empresa cadastra, nem senhas, chaves, tokens ou códigos de convite.
-- Só o servidor, com a chave secreta, pode chamar.

alter table public.companies drop constraint companies_segment_check;
alter table public.companies add constraint companies_segment_check check (segment in (
  'loja', 'escola', 'advocacia', 'imobiliaria', 'clinica', 'salao',
  'restaurante', 'academia', 'oficina', 'assistencia', 'outro', 'desenvolvedor'
));

-- O dono continua escolhendo o segmento uma vez só, e nunca o do desenvolvedor: esse só o servidor grava.
create or replace function private.keep_segment() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' and new.segment is distinct from old.segment
    and (old.segment <> 'outro' or new.segment = 'desenvolvedor') then
    raise exception 'segmento já escolhido';
  end if;
  return new;
end;
$$;

create function public.dev_overview() returns jsonb
language sql stable security definer set search_path = '' as $$
  with today as (select (now() at time zone 'America/Sao_Paulo')::date as day),
  paying as (select value from public.subscriptions where stripe_subscription_id is not null)
  select jsonb_build_object(
    'accounts', (select count(*) from auth.users),
    'accounts_7d', (select count(*) from auth.users where created_at >= now() - interval '7 days'),
    'signed_in_7d', (select count(*) from auth.users where last_sign_in_at >= now() - interval '7 days'),
    'companies', (select count(*) from public.companies),
    'subscribers', (select count(*) from paying),
    'monthly_revenue', (select coalesce(sum(value), 0) from paying),
    'trials', (
      select count(*) from public.companies c, today
      where c.trial_ends_at >= today.day and not exists (
        select 1 from public.subscriptions s where s.company_id = c.id and s.stripe_subscription_id is not null
      )
    ),
    'late_invoices', (select count(*) from public.invoices, today where status = 'pendente' and due_date < today.day),
    'open_errors', (select count(*) from public.app_errors where resolved_at is null),
    'open_feedback', (select count(*) from public.feedback where done_at is null),
    'projects_stuck', (select count(*) from public.client_projects where status in ('aguardando_org', 'erro')),
    'database_bytes', pg_database_size(current_database()),
    'storage_bytes', (select coalesce(sum((metadata ->> 'size')::bigint), 0) from storage.objects),
    'weeks', (
      select jsonb_agg(
        jsonb_build_object(
          'start', w.start,
          'total', (
            select count(*) from auth.users u
            where (u.created_at at time zone 'America/Sao_Paulo')::date between w.start and w.start + 6
          )
        ) order by w.start
      )
      from (select today.day - (7 * n + 6) as start from today, generate_series(0, 7) as n) as w
    )
  );
$$;

create function public.dev_accounts() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(account) order by account.created_at desc), '[]'::jsonb)
  from (
    select
      u.id,
      coalesce(nullif(m.name, ''), u.raw_user_meta_data ->> 'name', '') as name,
      coalesce(u.email, '') as email,
      c.name as company,
      m.role,
      u.created_at,
      greatest(u.last_sign_in_at, (select max(s.updated_at) from auth.sessions s where s.user_id = u.id)) as last_seen,
      u.email_confirmed_at is not null as confirmed,
      exists (select 1 from auth.mfa_factors f where f.user_id = u.id and f.status = 'verified') as two_steps,
      (
        select count(*) from auth.sessions s
        where s.user_id = u.id and (s.not_after is null or s.not_after > now())
      ) as sessions
    from auth.users u
    left join public.company_members m on m.user_id = u.id
    left join public.companies c on c.id = m.company_id
    order by u.created_at desc
    limit 500
  ) as account;
$$;

create function public.dev_companies() returns jsonb
language sql stable security definer set search_path = '' as $$
  with today as (select (now() at time zone 'America/Sao_Paulo')::date as day)
  select coalesce(jsonb_agg(to_jsonb(company) order by company.created_at desc), '[]'::jsonb)
  from (
    select
      c.id,
      c.name,
      c.segment,
      c.created_at,
      c.trial_ends_at,
      (select count(*) from public.company_members x where x.company_id = c.id) as people,
      s.stripe_subscription_id is not null as subscribed,
      s.plan,
      s.value,
      exists (
        select 1 from public.invoices i
        where i.company_id = c.id and i.status = 'pendente' and i.due_date < (select day from today)
      ) as late,
      (select count(*) from public.clients x where x.company_id = c.id)
        + (select count(*) from public.charges x where x.company_id = c.id)
        + (select count(*) from public.catalog_items x where x.company_id = c.id)
        + (select count(*) from public.tickets x where x.company_id = c.id)
        + (select count(*) from public.events x where x.company_id = c.id)
        + (select count(*) from public.records x where x.company_id = c.id)
        + (select count(*) from public.tasks x where x.company_id = c.id) as items,
      private.storage_used(c.id) as storage_bytes,
      coalesce((select a.enabled from public.ai_settings a where a.company_id = c.id), false) as ai,
      exists (select 1 from public.google_connections g where g.company_id = c.id) as google,
      exists (select 1 from public.payment_accounts p where p.company_id = c.id) as stripe,
      -- Com projeto próprio, os cadastros e arquivos saem daqui: os totais acima deixam de valer.
      exists (
        select 1 from public.client_projects p
        where p.company_id = c.id and p.status = 'pronto' and p.copied_at is not null
      ) as own_project
    from public.companies c
    left join public.subscriptions s on s.company_id = c.id
    order by c.created_at desc
    limit 500
  ) as company;
$$;

create function public.dev_revenue() returns jsonb
language sql stable security definer set search_path = '' as $$
  with today as (select (now() at time zone 'America/Sao_Paulo')::date as day),
  paying as (select company_id, plan, value from public.subscriptions where stripe_subscription_id is not null),
  trials as (
    select c.trial_ends_at from public.companies c
    where c.trial_ends_at is not null
      and not exists (select 1 from paying p where p.company_id = c.id)
  )
  select jsonb_build_object(
    'subscribers', (select count(*) from paying),
    'monthly_revenue', (select coalesce(sum(value), 0) from paying),
    'plans', (
      select coalesce(jsonb_agg(to_jsonb(p) order by p.value desc), '[]'::jsonb)
      from (select coalesce(plan, '') as plan, count(*) as companies, coalesce(sum(value), 0) as value
            from paying group by 1) as p
    ),
    'paid_30d', (
      select jsonb_build_object('count', count(*), 'value', coalesce(sum(value), 0))
      from public.invoices, today where status = 'paga' and paid_at > today.day - 30
    ),
    'open', (
      select jsonb_build_object('count', count(*), 'value', coalesce(sum(value), 0))
      from public.invoices, today where status = 'pendente' and due_date >= today.day
    ),
    'late', (
      select jsonb_build_object('count', count(*), 'value', coalesce(sum(value), 0))
      from public.invoices, today where status = 'pendente' and due_date < today.day
    ),
    'trials_active', (select count(*) from trials, today where trial_ends_at >= today.day),
    'trials_ending_7d', (select count(*) from trials, today where trial_ends_at between today.day and today.day + 7),
    'trials_expired', (select count(*) from trials, today where trial_ends_at < today.day),
    'agreed', (select count(*) from public.agreed_prices)
  );
$$;

create function public.dev_usage() returns jsonb
language sql stable security definer set search_path = '' as $$
  with items (module, company_id, created_at) as (
    select 'clientes', company_id, created_at from public.clients
    union all select 'anotacoes', company_id, created_at from public.client_notes
    union all select 'cobrancas', company_id, created_at from public.charges
    union all select kind, company_id, created_at from public.catalog_items
    union all select kind, company_id, created_at from public.tickets
    union all select kind, company_id, created_at from public.events
    union all select kind, company_id, created_at from public.records
    union all select 'tarefas', company_id, created_at from public.tasks
    union all select 'fotos', company_id, created_at from public.record_photos
    union all select 'emails', company_id, created_at from public.sent_emails
  )
  select jsonb_build_object(
    'modules', (
      select coalesce(jsonb_agg(to_jsonb(m) order by m.total desc, m.module), '[]'::jsonb)
      from (
        select module, count(*) as total,
          count(*) filter (where created_at >= now() - interval '7 days') as recent,
          count(distinct company_id) as companies
        from items group by module
      ) as m
    ),
    'segments', (
      select coalesce(jsonb_agg(to_jsonb(s) order by s.companies desc, s.segment), '[]'::jsonb)
      from (select segment, count(*) as companies from public.companies group by segment) as s
    ),
    'hidden', (
      select coalesce(jsonb_agg(to_jsonb(h) order by h.companies desc, h.url), '[]'::jsonb)
      from (
        select module.url, count(*) as companies
        from public.companies c, unnest(c.hidden_modules) as module (url)
        group by module.url
      ) as h
    )
  );
$$;

create function public.dev_integrations() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'ai_companies', (select count(*) from public.ai_settings where enabled),
    'ai_apps', (
      select coalesce(jsonb_agg(to_jsonb(a) order by a.total desc, a.name), '[]'::jsonb)
      from (
        select client_name as name, count(*) as total,
          count(*) filter (where revoked_at is null) as active,
          max(last_used_at) as last_used
        from public.ai_connections group by client_name
      ) as a
    ),
    'ai_changes', (
      select coalesce(jsonb_agg(to_jsonb(o) order by o.total desc, o.op), '[]'::jsonb)
      from (
        select op, count(*) as total from public.ai_log
        where created_at >= now() - interval '30 days' group by op
      ) as o
    ),
    'google', (
      select coalesce(jsonb_agg(to_jsonb(g) order by g.service), '[]'::jsonb)
      from (
        select service, count(*) as total, count(*) filter (where broken_at is not null) as broken
        from public.google_connections group by service
      ) as g
    ),
    'stripe', (
      select coalesce(jsonb_agg(to_jsonb(p) order by p.environment), '[]'::jsonb)
      from (select environment, count(*) as total from public.payment_accounts group by environment) as p
    ),
    'capture_links', (select count(*) from public.capture_links where active),
    'capture_30d', (select count(*) from public.capture_hits where created_at >= now() - interval '30 days')
  );
$$;

create function public.dev_database() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  item record;
  total bigint;
  tables jsonb := '[]'::jsonb;
  migrations jsonb := '[]'::jsonb;
begin
  for item in
    select c.oid, c.relname from pg_catalog.pg_class c
    where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
  loop
    execute format('select count(*) from public.%I', item.relname) into total;
    tables := tables
      || jsonb_build_object('name', item.relname, 'rows', total, 'bytes', pg_total_relation_size(item.oid));
  end loop;

  if to_regclass('supabase_migrations.schema_migrations') is not null then
    execute 'select coalesce(jsonb_agg(jsonb_build_object(''version'', version, ''name'', name)
      order by version desc), ''[]''::jsonb) from supabase_migrations.schema_migrations'
      into migrations;
  end if;

  return jsonb_build_object(
    'version', current_setting('server_version'),
    'database_bytes', pg_database_size(current_database()),
    'tables', tables,
    'buckets', (
      select coalesce(jsonb_agg(to_jsonb(b) order by b.name), '[]'::jsonb)
      from (
        select k.name, k.public, count(o.id) as objects,
          coalesce(sum((o.metadata ->> 'size')::bigint), 0) as bytes
        from storage.buckets k left join storage.objects o on o.bucket_id = k.id
        group by k.id, k.name, k.public
      ) as b
    ),
    'migrations', migrations
  );
end;
$$;

create function public.dev_security() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'wrong_codes_24h', (select count(*) from public.admin_attempts where created_at >= now() - interval '24 hours'),
    'wrong_codes_7d', (select count(*) from public.admin_attempts where created_at >= now() - interval '7 days'),
    'last_wrong_code', (select max(created_at) from public.admin_attempts),
    'deleted_30d', (select count(*) from public.account_deletions where deleted_at >= now() - interval '30 days'),
    'deleted_total', (select count(*) from public.account_deletions),
    'unconfirmed', (select count(*) from auth.users where email_confirmed_at is null),
    'two_steps', (select count(distinct user_id) from auth.mfa_factors where status = 'verified'),
    'sessions_24h', (select count(distinct user_id) from auth.sessions where updated_at >= now() - interval '24 hours'),
    'open_invites', (select count(*) from public.invites where used_at is null and expires_at > now())
  );
$$;

revoke all on function
  public.dev_overview(), public.dev_accounts(), public.dev_companies(), public.dev_revenue(), public.dev_usage(),
  public.dev_integrations(), public.dev_database(), public.dev_security()
from public, anon, authenticated;
grant execute on function
  public.dev_overview(), public.dev_accounts(), public.dev_companies(), public.dev_revenue(), public.dev_usage(),
  public.dev_integrations(), public.dev_database(), public.dev_security()
to service_role;

-- A empresa da conta do desenvolvedor sai de Imobiliária e passa para o segmento dele, pelo id da empresa
-- (o e-mail não entra no código). Em outro banco, sem essa empresa, nada muda.
update public.companies set segment = 'desenvolvedor' where id = 'dcc2606e-ed5b-4bb3-a01b-1db89c7c4450';
