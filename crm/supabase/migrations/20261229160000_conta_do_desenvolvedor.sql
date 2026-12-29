-- A conta do desenvolvedor é a de quem cuida do SIGRA, não a de um cliente: a empresa dela passa a se chamar
-- SIGRA e sai das listas e dos totais de clientes do painel. Segurança e Banco continuam contando tudo.

update public.companies set name = 'SIGRA' where segment = 'desenvolvedor';

create function private.developer_companies() returns setof uuid
language sql stable set search_path = '' as $$
  select id from public.companies where segment = 'desenvolvedor';
$$;

create function private.developer_users() returns setof uuid
language sql stable set search_path = '' as $$
  select m.user_id from public.company_members m
  where m.company_id in (select private.developer_companies());
$$;

revoke all on function private.developer_companies(), private.developer_users() from public, anon, authenticated;

create or replace function public.dev_overview() returns jsonb
language sql stable security definer set search_path = '' as $$
  with today as (select (now() at time zone 'America/Sao_Paulo')::date as day),
  paying as (
    select value from public.subscriptions
    where stripe_subscription_id is not null and company_id not in (select private.developer_companies())
  ),
  people as (
    select created_at, last_sign_in_at from auth.users where id not in (select private.developer_users())
  )
  select jsonb_build_object(
    'accounts', (select count(*) from people),
    'accounts_7d', (select count(*) from people where created_at >= now() - interval '7 days'),
    'signed_in_7d', (select count(*) from people where last_sign_in_at >= now() - interval '7 days'),
    'companies', (select count(*) from public.companies where id not in (select private.developer_companies())),
    'subscribers', (select count(*) from paying),
    'monthly_revenue', (select coalesce(sum(value), 0) from paying),
    'trials', (
      select count(*) from public.companies c, today
      where c.id not in (select private.developer_companies()) and c.trial_ends_at >= today.day and not exists (
        select 1 from public.subscriptions s where s.company_id = c.id and s.stripe_subscription_id is not null
      )
    ),
    'late_invoices', (
      select count(*) from public.invoices, today
      where status = 'pendente' and due_date < today.day and company_id not in (select private.developer_companies())
    ),
    'open_errors', (select count(*) from public.app_errors where resolved_at is null),
    'open_feedback', (select count(*) from public.feedback where done_at is null),
    'projects_stuck', (select count(*) from public.client_projects where status in ('aguardando_org', 'erro')
      and company_id not in (select private.developer_companies())),
    'database_bytes', pg_database_size(current_database()),
    'storage_bytes', (select coalesce(sum((metadata ->> 'size')::bigint), 0) from storage.objects),
    'weeks', (
      select jsonb_agg(
        jsonb_build_object(
          'start', w.start,
          'total', (
            select count(*) from people u
            where (u.created_at at time zone 'America/Sao_Paulo')::date between w.start and w.start + 6
          )
        ) order by w.start
      )
      from (select today.day - (7 * n + 6) as start from today, generate_series(0, 7) as n) as w
    )
  );
$$;

create or replace function public.dev_accounts() returns jsonb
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
    where u.id not in (select private.developer_users())
    order by u.created_at desc
    limit 500
  ) as account;
$$;

create or replace function public.dev_companies() returns jsonb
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
    where c.id not in (select private.developer_companies())
    order by c.created_at desc
    limit 500
  ) as company;
$$;

create or replace function public.dev_revenue() returns jsonb
language sql stable security definer set search_path = '' as $$
  with today as (select (now() at time zone 'America/Sao_Paulo')::date as day),
  paying as (
    select company_id, plan, value from public.subscriptions
    where stripe_subscription_id is not null and company_id not in (select private.developer_companies())
  ),
  billed as (select * from public.invoices where company_id not in (select private.developer_companies())),
  trials as (
    select c.trial_ends_at from public.companies c
    where c.id not in (select private.developer_companies()) and c.trial_ends_at is not null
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
      from billed, today where status = 'paga' and paid_at > today.day - 30
    ),
    'open', (
      select jsonb_build_object('count', count(*), 'value', coalesce(sum(value), 0))
      from billed, today where status = 'pendente' and due_date >= today.day
    ),
    'late', (
      select jsonb_build_object('count', count(*), 'value', coalesce(sum(value), 0))
      from billed, today where status = 'pendente' and due_date < today.day
    ),
    'trials_active', (select count(*) from trials, today where trial_ends_at >= today.day),
    'trials_ending_7d', (select count(*) from trials, today where trial_ends_at between today.day and today.day + 7),
    'trials_expired', (select count(*) from trials, today where trial_ends_at < today.day),
    'agreed', (select count(*) from public.agreed_prices where company_id not in (select private.developer_companies()))
  );
$$;

create or replace function public.dev_usage() returns jsonb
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
        from items where company_id not in (select private.developer_companies()) group by module
      ) as m
    ),
    'segments', (
      select coalesce(jsonb_agg(to_jsonb(s) order by s.companies desc, s.segment), '[]'::jsonb)
      from (
        select segment, count(*) as companies from public.companies where id not in (select private.developer_companies()) group by segment
      ) as s
    ),
    'hidden', (
      select coalesce(jsonb_agg(to_jsonb(h) order by h.companies desc, h.url), '[]'::jsonb)
      from (
        select module.url, count(*) as companies
        from public.companies c, unnest(c.hidden_modules) as module (url)
        where c.id not in (select private.developer_companies())
        group by module.url
      ) as h
    )
  );
$$;

create or replace function public.dev_integrations() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'ai_companies', (select count(*) from public.ai_settings where enabled and company_id not in (select private.developer_companies())),
    'ai_apps', (
      select coalesce(jsonb_agg(to_jsonb(a) order by a.total desc, a.name), '[]'::jsonb)
      from (
        select client_name as name, count(*) as total,
          count(*) filter (where revoked_at is null) as active,
          max(last_used_at) as last_used
        from public.ai_connections where company_id not in (select private.developer_companies()) group by client_name
      ) as a
    ),
    'ai_changes', (
      select coalesce(jsonb_agg(to_jsonb(o) order by o.total desc, o.op), '[]'::jsonb)
      from (
        select op, count(*) as total from public.ai_log
        where created_at >= now() - interval '30 days' and company_id not in (select private.developer_companies())
        group by op
      ) as o
    ),
    'google', (
      select coalesce(jsonb_agg(to_jsonb(g) order by g.service), '[]'::jsonb)
      from (
        select service, count(*) as total, count(*) filter (where broken_at is not null) as broken
        from public.google_connections where company_id not in (select private.developer_companies()) group by service
      ) as g
    ),
    'stripe', (
      select coalesce(jsonb_agg(to_jsonb(p) order by p.environment), '[]'::jsonb)
      from (
        select environment, count(*) as total from public.payment_accounts where company_id not in (select private.developer_companies()) group by environment
      ) as p
    ),
    'capture_links', (select count(*) from public.capture_links where active and company_id not in (select private.developer_companies())),
    'capture_30d', (
      select count(*) from public.capture_hits
      where created_at >= now() - interval '30 days' and company_id not in (select private.developer_companies())
    )
  );
$$;
