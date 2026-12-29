-- SIGRA Pagamentos: PIX direto na conta de quem recebe, sem intermediário. Sai a Stripe.
-- Nada é apagado: as colunas da Stripe ficam, vazias, e o SIGRA deixa de usá-las.

-- A chave PIX de cada empresa, usada no QR das cobranças. A do SIGRA (mensalidade) é a da empresa do desenvolvedor.
create table public.pix_keys (
  company_id uuid primary key references public.companies (id) on delete cascade,
  kind text not null check (kind in ('cpf', 'cnpj', 'celular', 'email', 'aleatoria')),
  key text not null check (char_length(key) <= 77),
  -- O BR Code só leva ASCII.
  holder text not null check (char_length(holder) between 1 and 25 and holder ~ '^[ -~]+$'),
  city text not null check (char_length(city) between 1 and 15 and city ~ '^[ -~]+$'),
  updated_at timestamptz not null default now(),
  -- O formato que vai dentro do QR; o app confere os dígitos verificadores antes.
  constraint pix_keys_format check (
    case kind
      when 'cpf' then key ~ '^[0-9]{11}$'
      when 'cnpj' then key ~ '^[0-9A-Z]{12}[0-9]{2}$'
      when 'celular' then key ~ '^[+]55[1-9]{2}9[0-9]{8}$'
      when 'email' then key ~ '^[a-z0-9._%+-]+@[a-z0-9-]+([.][a-z0-9-]+)+$'
      else key ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    end
  )
);

revoke all on public.pix_keys from anon, authenticated;
grant select, insert, update, delete on public.pix_keys to authenticated;
grant select on public.pix_keys to service_role;
alter table public.pix_keys enable row level security;

create policy "a equipe vê a chave" on public.pix_keys for select to authenticated
using (company_id = (select private.my_company()));

-- Quem troca a chave desvia o dinheiro: só o dono da conta cadastra, troca ou apaga.
create policy "só o dono cadastra" on public.pix_keys for insert to authenticated
with check (company_id = (
  select m.company_id from public.company_members m where m.user_id = (select auth.uid()) and m.role = 'owner'
));
create policy "só o dono troca" on public.pix_keys for update to authenticated
using (company_id = (
  select m.company_id from public.company_members m where m.user_id = (select auth.uid()) and m.role = 'owner'
))
with check (company_id = (
  select m.company_id from public.company_members m where m.user_id = (select auth.uid()) and m.role = 'owner'
));
create policy "só o dono apaga" on public.pix_keys for delete to authenticated
using (company_id = (
  select m.company_id from public.company_members m where m.user_id = (select auth.uid()) and m.role = 'owner'
));

create policy "atraso: sem criar" on public.pix_keys as restrictive for insert to authenticated
with check ((select private.overdue_days()) < 7);
create policy "atraso: sem alterar" on public.pix_keys as restrictive for update to authenticated
using ((select private.overdue_days()) < 7) with check ((select private.overdue_days()) < 7);
create policy "atraso: sem apagar" on public.pix_keys as restrictive for delete to authenticated
using ((select private.overdue_days()) < 7);

create policy "ia: nada" on public.pix_keys as restrictive for all to authenticated
using ((select private.ai_client()) is null) with check ((select private.ai_client()) is null);

-- A assinatura passa a valer a partir do primeiro PIX conferido. Antes disso, a linha é só o pedido.
alter table public.subscriptions
  add column active_since timestamptz,
  add column ended_at timestamptz;

-- Cada mensalidade ganha o próprio número, sem depender de outro serviço.
alter table public.invoices rename column stripe_invoice_id to id;
alter table public.invoices alter column id set default gen_random_uuid()::text;

-- As funções que perguntavam se a empresa assina pela Stripe passam a olhar para active_since (todas só comparam
-- com "is not null").
do $$
declare
  target oid;
begin
  for target in
    select p.oid
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'private')
      and p.prokind = 'f'
      and p.prosrc like '%stripe\_subscription\_id%'
  loop
    execute replace(pg_get_functiondef(target), 'stripe_subscription_id', 'active_since');
  end loop;
end;
$$;

-- O PIX chegou na conta do SIGRA: quem administra confere no banco e confirma. Sem fatura (`invoice` nulo) é o
-- primeiro pagamento, que ativa a assinatura; com fatura, quita aquela. Nos dois casos já nasce a do mês seguinte.
create function public.confirm_pix_payment(target uuid, invoice text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'America/Sao_Paulo')::date;
  contract record;
  starts date;
begin
  -- A linha travada faz dois cliques não virarem dois meses pagos.
  select s.value, s.active_since, s.ended_at into contract
  from public.subscriptions s where s.company_id = target for update;
  if not found then
    raise exception 'sem pedido de assinatura';
  end if;

  if invoice is null then
    if contract.active_since is not null or contract.ended_at is not null then
      raise exception 'não há pedido em aberto';
    end if;
    -- O mês pago começa hoje ou, no teste grátis, depois dele.
    select greatest(today, coalesce(c.trial_ends_at + 1, today)) into starts
    from public.companies c where c.id = target;
    insert into public.invoices (company_id, value, due_date, status, paid_at)
    values (target, contract.value, today, 'paga', today);
    update public.subscriptions set active_since = now() where company_id = target;
  else
    update public.invoices i set status = 'paga', paid_at = today, updated_at = now()
    where i.id = invoice and i.company_id = target and i.status = 'pendente'
    returning i.due_date into starts;
    if not found then
      raise exception 'fatura não está em aberto';
    end if;
  end if;

  -- A próxima só nasce em assinatura ativa e sem outra em aberto.
  insert into public.invoices (company_id, value, due_date, status)
  select s.company_id, s.value, (starts + interval '1 month')::date, 'pendente'
  from public.subscriptions s
  where s.company_id = target and s.active_since is not null
    and not exists (select 1 from public.invoices i where i.company_id = target and i.status = 'pendente');
end;
$$;

-- Encerra a assinatura (ou descarta o pedido): não há novas cobranças. O que já venceu continua devido.
create function public.end_pix_subscription(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.invoices set status = 'cancelada', updated_at = now()
  where company_id = target and status = 'pendente' and due_date >= (now() at time zone 'America/Sao_Paulo')::date;
  update public.subscriptions set active_since = null, ended_at = now() where company_id = target;
end;
$$;

revoke all on function public.confirm_pix_payment(uuid, text), public.end_pix_subscription(uuid)
from public, anon, authenticated;
grant execute on function public.confirm_pix_payment(uuid, text), public.end_pix_subscription(uuid) to service_role;

-- O painel do desenvolvedor mostra quem cadastrou chave PIX, no lugar de quem ligou a Stripe.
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
      s.active_since is not null as subscribed,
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
      exists (select 1 from public.pix_keys p where p.company_id = c.id) as pix,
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

create or replace function public.dev_integrations() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'ai_companies', (
      select count(*) from public.ai_settings
      where enabled and company_id not in (select private.developer_companies())
    ),
    'ai_apps', (
      select coalesce(jsonb_agg(to_jsonb(a) order by a.total desc, a.name), '[]'::jsonb)
      from (
        select client_name as name, count(*) as total,
          count(*) filter (where revoked_at is null) as active,
          max(last_used_at) as last_used
        from public.ai_connections where company_id not in (select private.developer_companies())
        group by client_name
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
        from public.google_connections where company_id not in (select private.developer_companies())
        group by service
      ) as g
    ),
    'pix', (select count(*) from public.pix_keys where company_id not in (select private.developer_companies())),
    'capture_links', (
      select count(*) from public.capture_links
      where active and company_id not in (select private.developer_companies())
    ),
    'capture_30d', (
      select count(*) from public.capture_hits
      where created_at >= now() - interval '30 days' and company_id not in (select private.developer_companies())
    )
  );
$$;
