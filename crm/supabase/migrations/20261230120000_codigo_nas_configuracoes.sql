-- Na conta do desenvolvedor, as Configurações só gravam depois do código de administrador. Quem confere o código é
-- o servidor, que anota aqui o login liberado por um minuto. Sem essa anotação o banco recusa, mesmo que o pedido
-- não passe pelas telas do SIGRA. Para as contas de clientes nada muda.

create table private.developer_unlocks (
  session_id uuid primary key references auth.sessions (id) on delete cascade,
  expires_at timestamptz not null
);

revoke all on private.developer_unlocks from public, anon, authenticated;
alter table private.developer_unlocks enable row level security;

-- Só o servidor, com a chave secreta, libera um login.
create function public.unlock_developer_settings(target_session uuid) returns void
language sql volatile security definer set search_path = '' as $$
  insert into private.developer_unlocks (session_id, expires_at)
  select s.id, now() + interval '1 minute' from auth.sessions s where s.id = target_session
  on conflict (session_id) do update set expires_at = excluded.expires_at;
$$;

revoke all on function public.unlock_developer_settings(uuid) from public, anon, authenticated;
grant execute on function public.unlock_developer_settings(uuid) to service_role;

-- Verdadeiro só para o dono da conta do desenvolvedor com o login sem liberação.
create function private.settings_locked() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.company_members m
    join public.companies c on c.id = m.company_id
    where m.user_id = (select auth.uid()) and m.role = 'owner' and c.segment = 'desenvolvedor'
  ) and not exists (
    select 1 from private.developer_unlocks u
    where u.session_id = nullif((select auth.jwt()) ->> 'session_id', '')::uuid and u.expires_at > now()
  );
$$;

revoke all on function private.settings_locked() from public, anon;
grant execute on function private.settings_locked() to authenticated;

-- O que as Configurações gravam com o login da pessoa. Tabela nova gravada por lá precisa entrar nesta lista.
do $$
declare
  target text;
begin
  foreach target in array array['companies', 'pix_keys', 'invites', 'ai_settings', 'ai_connections']
  loop
    execute format(
      'create policy "código: sem criar" on public.%I as restrictive for insert to authenticated
         with check (not (select private.settings_locked()))', target);
    execute format(
      'create policy "código: sem alterar" on public.%I as restrictive for update to authenticated
         using (not (select private.settings_locked())) with check (not (select private.settings_locked()))', target);
    execute format(
      'create policy "código: sem apagar" on public.%I as restrictive for delete to authenticated
         using (not (select private.settings_locked()))', target);
  end loop;
end;
$$;
