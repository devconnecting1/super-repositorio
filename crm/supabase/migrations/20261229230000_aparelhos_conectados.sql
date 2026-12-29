-- Aparelhos conectados (Configurações > Segurança).
--
-- O login passa pelo servidor do SIGRA, então em auth.sessions o navegador e o IP são os dele ("node"), não os da
-- pessoa. Por isso o servidor anota aqui o que chegou no pedido dela. Só o servidor grava: quem está conectado não
-- consegue trocar o próprio "aparelho" pela API.

create table public.session_devices (
  session_id uuid primary key references auth.sessions (id) on delete cascade,
  user_agent text not null default '' check (char_length(user_agent) <= 400),
  ip inet,
  seen_at timestamptz not null default now()
);

revoke all on public.session_devices from anon, authenticated;
alter table public.session_devices enable row level security;
create policy "ia: nada" on public.session_devices as restrictive for all to authenticated
using ((select private.ai_client()) is null) with check ((select private.ai_client()) is null);

-- A sessão precisa ser mesmo daquela pessoa.
create function public.record_session_device(target_session uuid, target_user uuid, agent text, address inet)
returns void
language sql volatile security definer set search_path = '' as $$
  insert into public.session_devices (session_id, user_agent, ip)
  select s.id, left(coalesce(agent, ''), 400), address
  from auth.sessions s
  where s.id = target_session and s.user_id = target_user
  on conflict (session_id) do update set user_agent = excluded.user_agent, ip = excluded.ip, seen_at = now();
$$;

revoke all on function public.record_session_device(uuid, uuid, text, inet) from public, anon, authenticated;
grant execute on function public.record_session_device(uuid, uuid, text, inet) to service_role;

-- A sessão de quem está pedindo, só se ainda estiver aberta. Um aparelho já encerrado segue com o token por até
-- uma hora, e com ele não pode ver nem encerrar as outras sessões.
create function private.open_session() returns uuid
language sql stable security definer set search_path = '' as $$
  select s.id from auth.sessions s
  where s.id = nullif(auth.jwt() ->> 'session_id', '')::uuid
    and s.user_id = auth.uid()
    and (s.not_after is null or s.not_after > now())
    and private.ai_client() is null;
$$;

revoke all on function private.open_session() from public, anon, authenticated;

-- Os aparelhos de quem está conectado. Apps de IA ficam de fora: eles são geridos em Assistentes de IA.
create function public.list_my_sessions()
returns table (id uuid, current boolean, created_at timestamptz, last_seen timestamptz, user_agent text, ip text)
language sql stable security definer set search_path = '' as $$
  select
    s.id,
    s.id = me.id,
    s.created_at,
    greatest(s.created_at, s.refreshed_at at time zone 'UTC', d.seen_at),
    -- "node" é o nosso servidor: sem anotação, o aparelho é desconhecido, e o IP dele não é mostrado.
    coalesce(d.user_agent, nullif(s.user_agent, 'node')),
    host(coalesce(d.ip, case when s.user_agent is distinct from 'node' then s.ip end))
  from (select private.open_session() as id) as me
  join auth.sessions s on me.id is not null and s.user_id = auth.uid()
  left join public.session_devices d on d.session_id = s.id
  where s.oauth_client_id is null and (s.not_after is null or s.not_after > now())
  order by 2 desc, 4 desc
  limit 50;
$$;

revoke all on function public.list_my_sessions() from public, anon;
grant execute on function public.list_my_sessions() to authenticated;

-- Encerra um aparelho: só da própria pessoa, e nunca o que está em uso.
create function public.end_my_session(target uuid) returns boolean
language sql volatile security definer set search_path = '' as $$
  with me as (select private.open_session() as id),
  gone as (
    delete from auth.sessions s using me
    where me.id is not null and s.id = target and s.id <> me.id and s.user_id = auth.uid()
      and s.oauth_client_id is null
    returning s.id
  )
  select exists (select 1 from gone);
$$;

revoke all on function public.end_my_session(uuid) from public, anon;
grant execute on function public.end_my_session(uuid) to authenticated;
