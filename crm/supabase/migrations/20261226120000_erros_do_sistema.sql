-- Erros do sistema: o que quebra no SIGRA, agrupado. Só o servidor grava (pela função abaixo) e só o
-- administrador lê, em /admin/erros. Nomes, telefones, e-mails e documentos saem antes de gravar (src/lib/errors.ts).

create table public.app_errors (
  id uuid primary key default gen_random_uuid(),
  -- Resumo do que identifica o mesmo problema.
  fingerprint text not null unique check (fingerprint ~ '^[0-9a-f]{64}$'),
  level text not null check (level in ('erro', 'aviso')),
  source text not null check (source in ('navegador', 'servidor')),
  name text not null default '' check (char_length(name) <= 80),
  message text not null default '' check (char_length(message) <= 500),
  -- "arquivo:linha:coluna", um por linha.
  frames text not null default '' check (char_length(frames) <= 1500),
  route text not null default '' check (char_length(route) <= 160),
  release text not null default '' check (char_length(release) <= 40),
  device text not null default '' check (char_length(device) <= 80),
  -- As últimas telas antes do erro, sem os códigos do endereço.
  trail text[] not null default '{}' check (cardinality(trail) <= 6),
  -- Falso para o que não veio do código do SIGRA (uma extensão do navegador, por exemplo): não vira Issue.
  publishable boolean not null default false,
  occurrences bigint not null default 1,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  resolved_at timestamptz,
  issue_number integer,
  -- Quando o Issue foi pedido pela primeira vez (é o que conta no limite por hora) e pela última.
  issue_claimed_at timestamptz,
  issue_synced_at timestamptz
);

create index app_errors_last_seen on public.app_errors (last_seen desc);
create index app_errors_first_seen on public.app_errors (first_seen);
create index app_errors_issue_claimed on public.app_errors (issue_claimed_at);

-- Um registro por envio do navegador, só para barrar quem manda demais. Guarda um resumo do IP, não o IP.
create table public.app_error_hits (
  id bigint generated always as identity primary key,
  ip_hash text not null check (char_length(ip_hash) = 64),
  created_at timestamptz not null default now()
);

create index app_error_hits_ip on public.app_error_hits (ip_hash, created_at);
create index app_error_hits_created on public.app_error_hits (created_at);

revoke all on public.app_errors, public.app_error_hits from anon, authenticated;
grant select, insert, update, delete on public.app_errors, public.app_error_hits to service_role;
alter table public.app_errors enable row level security;
alter table public.app_error_hits enable row level security;

-- Sem regra que libere, ninguém que entra pelo site lê; o app de IA de um cliente também fica de fora.
create policy "ia: bloquear" on public.app_errors as restrictive for all to authenticated
using ((select private.ai_client()) is null) with check ((select private.ai_client()) is null);
create policy "ia: bloquear" on public.app_error_hits as restrictive for all to authenticated
using ((select private.ai_client()) is null) with check ((select private.ai_client()) is null);

-- Guarda um erro, ou soma mais uma vez no que já existe, e diz se é hora de atualizar o Issue dele.
-- p_ip_hash só vem no envio do navegador, que não tem login: é onde valem os limites.
create function public.record_app_error(p_error jsonb, p_ip_hash text default null) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  item public.app_errors;
  is_new boolean := false;
  reopened boolean := false;
  sync boolean := false;
  new_frames text := coalesce(p_error ->> 'frames', '');
  new_trail text[] := array(select jsonb_array_elements_text(coalesce(p_error -> 'trail', '[]'::jsonb)));
begin
  if p_ip_hash is not null then
    -- 20 envios a cada 10 minutos por aparelho, 300 no total.
    if (select count(*) from public.app_error_hits h
        where h.ip_hash = p_ip_hash and h.created_at > now() - interval '10 minutes') >= 20
      or (select count(*) from public.app_error_hits h where h.created_at > now() - interval '10 minutes') >= 300
    then
      return jsonb_build_object('saved', false);
    end if;
    insert into public.app_error_hits (ip_hash) values (p_ip_hash);
    delete from public.app_error_hits h where h.created_at < now() - interval '1 hour';
  end if;

  select * into item from public.app_errors e where e.fingerprint = p_error ->> 'fingerprint' for update;

  if item.id is null then
    -- Problemas novos vindos do navegador: 40 por hora, para ninguém encher o banco.
    if p_ip_hash is not null and (
      select count(*) from public.app_errors e
      where e.source = 'navegador' and e.first_seen > now() - interval '1 hour'
    ) >= 40 then
      return jsonb_build_object('saved', false);
    end if;
    if (select count(*) from public.app_errors) >= 1000 then
      delete from public.app_errors where id in (
        select e.id from public.app_errors e order by (e.resolved_at is null), e.last_seen limit 100
      );
    end if;

    insert into public.app_errors
      (fingerprint, level, source, name, message, frames, route, release, device, trail, publishable)
    values (
      p_error ->> 'fingerprint', p_error ->> 'level', p_error ->> 'source',
      coalesce(p_error ->> 'name', ''), coalesce(p_error ->> 'message', ''), new_frames,
      coalesce(p_error ->> 'route', ''), coalesce(p_error ->> 'release', ''), coalesce(p_error ->> 'device', ''),
      new_trail, coalesce((p_error ->> 'publishable')::boolean, false)
    )
    on conflict (fingerprint) do nothing
    returning * into item;

    is_new := item.id is not null;
    if not is_new then
      select * into item from public.app_errors e where e.fingerprint = p_error ->> 'fingerprint' for update;
    end if;
  end if;

  if not is_new then
    reopened := item.resolved_at is not null;
    update public.app_errors e set
      occurrences = e.occurrences + 1,
      last_seen = now(),
      resolved_at = null,
      frames = case when new_frames <> '' then new_frames else e.frames end,
      route = coalesce(nullif(p_error ->> 'route', ''), e.route),
      release = coalesce(p_error ->> 'release', ''),
      device = coalesce(p_error ->> 'device', ''),
      trail = new_trail,
      publishable = e.publishable or coalesce((p_error ->> 'publishable')::boolean, false)
    where e.id = item.id
    returning * into item;
  end if;

  -- O Issue é criado na primeira vez e atualizado quando o erro volta, no máximo uma vez por dia.
  if coalesce((p_error ->> 'issues')::boolean, false) and item.publishable and (
    (item.issue_number is null
      and (item.issue_synced_at is null or item.issue_synced_at < now() - interval '10 minutes'))
    or (item.issue_number is not null and (reopened or item.issue_synced_at < now() - interval '1 day'))
  ) then
    -- Issues novos: 5 por hora e 20 por dia. O que passar espera a próxima vez que acontecer.
    if item.issue_claimed_at is not null or (
      (select count(*) from public.app_errors e where e.issue_claimed_at > now() - interval '1 hour') < 5
      and (select count(*) from public.app_errors e where e.issue_claimed_at > now() - interval '1 day') < 20
    ) then
      update public.app_errors e set
        issue_claimed_at = coalesce(e.issue_claimed_at, now()),
        issue_synced_at = now()
      where e.id = item.id
      returning * into item;
      sync := true;
    end if;
  end if;

  -- De vez em quando, limpa o que é antigo.
  if random() < 0.02 then
    delete from public.app_errors e
    where e.last_seen < now() - interval '180 days' or e.resolved_at < now() - interval '90 days';
  end if;

  return jsonb_build_object('saved', true, 'sync', sync, 'reopened', reopened, 'item', to_jsonb(item));
end;
$$;

revoke all on function public.record_app_error(jsonb, text) from public, anon, authenticated;
grant execute on function public.record_app_error(jsonb, text) to service_role;
