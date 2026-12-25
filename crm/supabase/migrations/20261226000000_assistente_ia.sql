-- Assistentes de IA (MCP): o que a empresa deixa a IA fazer, os apps conectados e o histórico.
--
-- O app de IA entra pelo login do próprio Supabase (OAuth) e recebe um token da pessoa, que também abre a API do
-- banco. Por isso as permissões são cobradas aqui, e não só no servidor do SIGRA: todo token com "client_id" é de
-- um app, e só faz o que a empresa ligou. A pessoa entrando pelo site não tem "client_id" e não muda em nada.
--
-- Tabela nova precisa de uma regra "ia:" (liberando ou bloqueando), senão o app de IA a enxerga como a pessoa.

create table public.ai_settings (
  company_id uuid primary key references public.companies (id) on delete cascade,
  enabled boolean not null default false,
  -- {"clientes": {"ver": true, "criar": false, "alterar": false, "excluir": false}, ...}
  permissions jsonb not null default '{}'::jsonb check (jsonb_typeof(permissions) = 'object'),
  updated_at timestamptz not null default now()
);

create table public.ai_connections (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  user_id uuid not null,
  client_id uuid not null,
  -- O nome é o que o app informou sobre si mesmo; o endereço é para onde o login voltou.
  client_name text not null default '' check (char_length(client_name) <= 120),
  redirect_host text not null default '' check (char_length(redirect_host) <= 200),
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz,
  unique (user_id, client_id),
  foreign key (company_id, user_id) references public.company_members (company_id, user_id) on delete cascade
);

create index ai_connections_company on public.ai_connections (company_id, created_at desc);

create table public.ai_log (
  id bigint generated always as identity primary key,
  company_id uuid not null references public.companies (id) on delete cascade,
  user_id uuid not null,
  connection_id uuid references public.ai_connections (id) on delete set null,
  module text not null,
  op text not null check (op in ('criar', 'alterar', 'excluir')),
  item text not null default '' check (char_length(item) <= 200),
  created_at timestamptz not null default now()
);

create index ai_log_company on public.ai_log (company_id, id desc);

-- O app de IA deste pedido, ou null quando é a própria pessoa no site.
create function private.ai_client() returns uuid
language sql stable set search_path = '' as $$
  select nullif(auth.jwt() ->> 'client_id', '')::uuid;
$$;

-- As permissões da empresa, só quando a conexão está de pé e a IA ligada. Módulo desligado em
-- Configurações > Módulos vale como sem permissão. Só a tela de Tarefas tem endereço diferente da chave.
create function private.ai_permissions() returns jsonb
language sql stable security definer set search_path = '' as $$
  select s.permissions - array(
    select case screen when '/dashboard/tasks' then 'tarefas' else replace(screen, '/dashboard/', '') end
    from unnest(co.hidden_modules) as screen
    where screen <> '/dashboard/clientes'
  )
  from public.ai_connections c
  join public.company_members m on m.user_id = c.user_id and m.company_id = c.company_id
  join public.companies co on co.id = c.company_id
  join public.ai_settings s on s.company_id = c.company_id and s.enabled
  where c.user_id = (select auth.uid()) and c.client_id = private.ai_client() and c.revoked_at is null;
$$;

-- Pode fazer isto neste módulo? Sem "ver" não há mais nada.
create function private.ai_can(module text, op text) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.ai_client() is null
    or coalesce(
      (private.ai_permissions() -> module ->> 'ver')::boolean and (private.ai_permissions() -> module ->> op)::boolean,
      false
    );
$$;

-- Os tipos (cardapio, pedidos, visitas, imoveis...) liberados para uma operação, nas tabelas que guardam vários.
create function private.ai_kinds(op text) returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(p.key), '{}')
  from jsonb_each(coalesce(private.ai_permissions(), '{}'::jsonb)) p
  where coalesce((p.value ->> 'ver')::boolean and (p.value ->> op)::boolean, false);
$$;

revoke all on function private.ai_client(), private.ai_permissions(), private.ai_can(text, text), private.ai_kinds(text)
from public, anon;
grant execute on function private.ai_client(), private.ai_can(text, text), private.ai_kinds(text) to authenticated;

-- Pessoas (clientes, alunos, pacientes, interessados) e o histórico de cada uma.
create policy "ia: ver" on public.clients as restrictive for select to authenticated
using ((select private.ai_can('clientes', 'ver')));
create policy "ia: criar" on public.clients as restrictive for insert to authenticated
with check ((select private.ai_can('clientes', 'criar')));
create policy "ia: alterar" on public.clients as restrictive for update to authenticated
using ((select private.ai_can('clientes', 'alterar'))) with check ((select private.ai_can('clientes', 'alterar')));
create policy "ia: excluir" on public.clients as restrictive for delete to authenticated
using ((select private.ai_can('clientes', 'excluir')));

create policy "ia: ver" on public.client_notes as restrictive for select to authenticated
using ((select private.ai_can('clientes', 'ver')));
-- Registrar um contato é mexer na ficha.
create policy "ia: criar" on public.client_notes as restrictive for insert to authenticated
with check ((select private.ai_can('clientes', 'alterar')));
create policy "ia: excluir" on public.client_notes as restrictive for delete to authenticated
using ((select private.ai_client()) is null);

create policy "ia: ver" on public.tasks as restrictive for select to authenticated
using ((select private.ai_can('tarefas', 'ver')));
create policy "ia: criar" on public.tasks as restrictive for insert to authenticated
with check ((select private.ai_can('tarefas', 'criar')));
create policy "ia: alterar" on public.tasks as restrictive for update to authenticated
using ((select private.ai_can('tarefas', 'alterar'))) with check ((select private.ai_can('tarefas', 'alterar')));
create policy "ia: excluir" on public.tasks as restrictive for delete to authenticated
using ((select private.ai_can('tarefas', 'excluir')));

-- Cobranças: ver, criar e dar baixa. Com boleto ou Pix do Asaas, a baixa é só pelo SIGRA, que avisa o Asaas.
create policy "ia: ver" on public.charges as restrictive for select to authenticated
using ((select private.ai_can('cobrancas', 'ver')));
create policy "ia: criar" on public.charges as restrictive for insert to authenticated
with check ((select private.ai_can('cobrancas', 'criar')));
create policy "ia: alterar" on public.charges as restrictive for update to authenticated
using ((select private.ai_client()) is null or ((select private.ai_can('cobrancas', 'alterar')) and asaas_payment_id is null))
with check ((select private.ai_can('cobrancas', 'alterar')));
create policy "ia: excluir" on public.charges as restrictive for delete to authenticated
using ((select private.ai_client()) is null);

-- Cardápio, serviços e planos; pedidos, orçamentos, ordens e chamados: a tela não apaga, a IA também não.
do $$
declare
  target text;
begin
  foreach target in array array['catalog_items', 'tickets', 'events', 'records'] loop
    execute format(
      'create policy "ia: ver" on public.%I as restrictive for select to authenticated
       using ((select private.ai_client()) is null or kind = any ((select private.ai_kinds(''ver''))::text[]))', target);
    execute format(
      'create policy "ia: criar" on public.%I as restrictive for insert to authenticated
       with check ((select private.ai_client()) is null or kind = any ((select private.ai_kinds(''criar''))::text[]))', target);
    execute format(
      'create policy "ia: alterar" on public.%I as restrictive for update to authenticated
       using ((select private.ai_client()) is null or kind = any ((select private.ai_kinds(''alterar''))::text[]))
       with check ((select private.ai_client()) is null or kind = any ((select private.ai_kinds(''alterar''))::text[]))', target);
  end loop;
end;
$$;

create policy "ia: excluir" on public.catalog_items as restrictive for delete to authenticated
using ((select private.ai_client()) is null);
create policy "ia: excluir" on public.tickets as restrictive for delete to authenticated
using ((select private.ai_client()) is null);
create policy "ia: excluir" on public.events as restrictive for delete to authenticated
using ((select private.ai_client()) is null or kind = any ((select private.ai_kinds('excluir'))::text[]));
-- Imóvel com foto só é apagado no SIGRA, que apaga também os arquivos.
create policy "ia: excluir" on public.records as restrictive for delete to authenticated
using (
  (select private.ai_client()) is null
  or (
    kind = any ((select private.ai_kinds('excluir'))::text[])
    and not exists (select 1 from public.record_photos f where f.record_id = records.id)
  )
);

-- As linhas das fotos só servem para a regra acima: a IA não envia, muda nem apaga foto.
create policy "ia: ver" on public.record_photos as restrictive for select to authenticated
using ((select private.ai_can('imoveis', 'ver')));
create policy "ia: criar" on public.record_photos as restrictive for insert to authenticated
with check ((select private.ai_client()) is null);
create policy "ia: alterar" on public.record_photos as restrictive for update to authenticated
using ((select private.ai_client()) is null);
create policy "ia: excluir" on public.record_photos as restrictive for delete to authenticated
using ((select private.ai_client()) is null);

-- O app lê só o próprio vínculo, que as regras das outras tabelas usam para saber a empresa.
create policy "ia: só o próprio vínculo" on public.company_members as restrictive for select to authenticated
using ((select private.ai_client()) is null or user_id = (select auth.uid()));

-- Todo o resto fica fora do alcance de um app: empresa, assinatura, chaves, notas, Google, convites, arquivos.
do $$
declare
  target text;
begin
  foreach target in array array[
    'companies', 'subscriptions', 'invoices', 'agreed_prices', 'payment_accounts', 'gateway_customers',
    'nfse_settings', 'nfse_notes', 'google_connections', 'sent_emails', 'invites', 'account_deletions',
    'admin_attempts', 'feedback', 'capture_links', 'capture_hits', 'ai_settings', 'ai_connections', 'ai_log'
  ] loop
    execute format(
      'create policy "ia: nada" on public.%I as restrictive for all to authenticated
       using ((select private.ai_client()) is null) with check ((select private.ai_client()) is null)', target);
  end loop;
end;
$$;

create policy "ia: nada" on storage.objects as restrictive for all to authenticated
using ((select private.ai_client()) is null) with check ((select private.ai_client()) is null);

-- Onde a tela só muda um campo (etapa, horário, feito, baixa), a IA também só muda ele.
create function private.ai_only_columns() returns trigger
language plpgsql set search_path = '' as $$
begin
  if private.ai_client() is not null and pg_trigger_depth() = 1
    and (to_jsonb(new) - tg_argv::text[] - 'sample') is distinct from (to_jsonb(old) - tg_argv::text[] - 'sample')
  then
    raise exception 'a IA não muda este campo' using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on function private.ai_only_columns() from public, anon, authenticated;

create trigger ai_guard before update on public.charges
for each row execute function private.ai_only_columns('paid_at');
create trigger ai_guard before update on public.tickets
for each row execute function private.ai_only_columns('stage');
create trigger ai_guard before update on public.events
for each row execute function private.ai_only_columns('starts_at');
create trigger ai_guard before update on public.tasks
for each row execute function private.ai_only_columns('done_at');

-- Histórico: o próprio banco anota o que um app mudou, mesmo que ele não passe pelo servidor do SIGRA.
create function private.ai_record() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  app uuid := private.ai_client();
  data jsonb;
  label text;
begin
  -- Só o que o app pediu diretamente; o que um gatilho ou uma exclusão em cascata muda junto não repete.
  if app is null or pg_trigger_depth() > 1 then
    return null;
  end if;
  if tg_op = 'DELETE' then
    data := to_jsonb(old);
  else
    data := to_jsonb(new);
  end if;

  if tg_table_name = 'client_notes' then
    select c.name into label from public.clients c where c.id = (data ->> 'client_id')::uuid;
    label := concat_ws(' · ', label, 'contato registrado');
  else
    label := concat_ws(' · ', data ->> 'name', data ->> 'title', data ->> 'subject', data ->> 'person',
      case when tg_table_name in ('charges', 'tickets') then data ->> 'description' end);
  end if;

  insert into public.ai_log (company_id, user_id, connection_id, module, op, item)
  values (
    (data ->> 'company_id')::uuid,
    auth.uid(),
    (select c.id from public.ai_connections c where c.user_id = auth.uid() and c.client_id = app),
    coalesce(tg_argv[0], data ->> 'kind'),
    case
      when tg_table_name = 'client_notes' then 'alterar'
      when tg_op = 'INSERT' then 'criar'
      when tg_op = 'UPDATE' then 'alterar'
      else 'excluir'
    end,
    left(label, 200)
  );
  return null;
end;
$$;

revoke all on function private.ai_record() from public, anon, authenticated;

create trigger ai_record after insert or update or delete on public.clients
for each row execute function private.ai_record('clientes');
create trigger ai_record after insert on public.client_notes
for each row execute function private.ai_record('clientes');
create trigger ai_record after insert or update or delete on public.tasks
for each row execute function private.ai_record('tarefas');
create trigger ai_record after insert or update or delete on public.charges
for each row execute function private.ai_record('cobrancas');
create trigger ai_record after insert or update or delete on public.catalog_items
for each row execute function private.ai_record();
create trigger ai_record after insert or update or delete on public.tickets
for each row execute function private.ai_record();
create trigger ai_record after insert or update or delete on public.events
for each row execute function private.ai_record();
create trigger ai_record after insert or update or delete on public.records
for each row execute function private.ai_record();

-- O que o servidor MCP precisa saber do app que está pedindo. Null: não há conexão de pé.
create function public.ai_status() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  app uuid := private.ai_client();
  found_connection record;
begin
  if app is null then
    return null;
  end if;

  select c.id, c.company_id, co.name as company, co.segment, co.team_size, co.hidden_modules, co.stages, co.origins,
    m.role, m.name, m.email, coalesce(s.enabled, false) as enabled
  into found_connection
  from public.ai_connections c
  join public.company_members m on m.user_id = c.user_id and m.company_id = c.company_id
  join public.companies co on co.id = c.company_id
  left join public.ai_settings s on s.company_id = c.company_id
  where c.user_id = auth.uid() and c.client_id = app and c.revoked_at is null;

  if not found then
    return null;
  end if;

  update public.ai_connections set last_used_at = now()
  where id = found_connection.id and (last_used_at is null or last_used_at < now() - interval '1 minute');

  return jsonb_build_object(
    'company_id', found_connection.company_id,
    'company', found_connection.company,
    'segment', found_connection.segment,
    'team_size', found_connection.team_size,
    'hidden_modules', to_jsonb(found_connection.hidden_modules),
    'stages', found_connection.stages,
    'origins', found_connection.origins,
    'role', found_connection.role,
    'name', found_connection.name,
    'email', found_connection.email,
    'enabled', found_connection.enabled,
    'permissions', coalesce(private.ai_permissions(), '{}'::jsonb),
    'overdue_days', private.overdue_days()
  );
end;
$$;

revoke all on function public.ai_status() from public, anon;
grant execute on function public.ai_status() to authenticated;

revoke all on public.ai_settings, public.ai_connections, public.ai_log from anon, authenticated;
grant select, insert, update on public.ai_settings to authenticated;
grant select, insert on public.ai_connections to authenticated;
grant update (client_name, redirect_host, created_at, revoked_at) on public.ai_connections to authenticated;
grant select on public.ai_log to authenticated;

alter table public.ai_settings enable row level security;
alter table public.ai_connections enable row level security;
alter table public.ai_log enable row level security;

create policy "a equipe vê o que a IA pode" on public.ai_settings for select to authenticated
using (company_id = (select private.my_company()));
create policy "o dono liga a IA" on public.ai_settings for insert to authenticated
with check (company_id = (
  select m.company_id from public.company_members m where m.user_id = (select auth.uid()) and m.role = 'owner'
));
create policy "o dono muda a IA" on public.ai_settings for update to authenticated
using (company_id = (
  select m.company_id from public.company_members m where m.user_id = (select auth.uid()) and m.role = 'owner'
))
with check (company_id = (
  select m.company_id from public.company_members m where m.user_id = (select auth.uid()) and m.role = 'owner'
));

create policy "as próprias conexões; o dono vê todas" on public.ai_connections for select to authenticated
using (
  user_id = (select auth.uid())
  or company_id = (
    select m.company_id from public.company_members m where m.user_id = (select auth.uid()) and m.role = 'owner'
  )
);
create policy "cada um conecta a própria IA" on public.ai_connections for insert to authenticated
with check (user_id = (select auth.uid()) and company_id = (select private.my_company()));
create policy "desligar: a própria pessoa ou o dono" on public.ai_connections for update to authenticated
using (
  user_id = (select auth.uid())
  or company_id = (
    select m.company_id from public.company_members m where m.user_id = (select auth.uid()) and m.role = 'owner'
  )
)
-- Religar é só de quem conectou: o dono desliga a conexão dos outros, mas não a reativa.
with check (company_id = (select private.my_company()) and (revoked_at is not null or user_id = (select auth.uid())));

create policy "o dono vê tudo; cada um, o que a própria IA fez" on public.ai_log for select to authenticated
using (
  company_id = (select private.my_company())
  and (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.company_members m where m.user_id = (select auth.uid()) and m.role = 'owner'
    )
  )
);
