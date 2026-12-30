-- Os apps de IA passam a acompanhar os andamentos dos processos e a ler as mensagens prontas da empresa.

-- Andamentos seguem a permissão de Processos: ver com "ver", anotar com "alterar". Apagar continua só no SIGRA.
drop policy "ia: nada" on public.record_notes;

create policy "ia: ver" on public.record_notes as restrictive for select to authenticated
using ((select private.ai_can('processos', 'ver')));
create policy "ia: criar" on public.record_notes as restrictive for insert to authenticated
with check (
  (select private.ai_client()) is null
  or (
    (select private.ai_can('processos', 'alterar'))
    and exists (select 1 from public.records r where r.id = record_id and r.kind = 'processos')
  )
);
create policy "ia: excluir" on public.record_notes as restrictive for delete to authenticated
using ((select private.ai_client()) is null);

-- Histórico: o andamento anotado por um app aparece em "O que a IA fez", como o contato registrado.
create or replace function private.ai_record() returns trigger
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
  elsif tg_table_name = 'record_notes' then
    select r.name into label from public.records r where r.id = (data ->> 'record_id')::uuid;
    label := concat_ws(' · ', label, 'andamento anotado');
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
      when tg_table_name in ('client_notes', 'record_notes') then 'alterar'
      when tg_op = 'INSERT' then 'criar'
      when tg_op = 'UPDATE' then 'alterar'
      else 'excluir'
    end,
    left(label, 200)
  );
  return null;
end;
$$;

create trigger ai_record after insert on public.record_notes
for each row execute function private.ai_record('processos');

-- O app recebe também as mensagens prontas de WhatsApp que o dono escreveu, se puder ver os clientes.
create or replace function public.ai_status() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  app uuid := private.ai_client();
  found_connection record;
begin
  if app is null then
    return null;
  end if;

  select c.id, c.company_id, co.name as company, co.segment, co.team_size, co.hidden_modules, co.stages, co.origins,
    co.ready_messages, m.role, m.name, m.email, coalesce(s.enabled, false) as enabled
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
    'ready_messages', case when private.ai_can('clientes', 'ver') then found_connection.ready_messages end,
    'role', found_connection.role,
    'name', found_connection.name,
    'email', found_connection.email,
    'enabled', found_connection.enabled,
    'permissions', coalesce(private.ai_permissions(), '{}'::jsonb),
    'overdue_days', private.overdue_days()
  );
end;
$$;
