-- Fotos por imóvel e vídeo de cada plano, e o uso do plano para a tela "Uso do plano". O servidor grava as fotos
-- junto com o plano, como o espaço; o vídeo sai do próprio plano.

alter table public.subscriptions add column photos_per_record integer check (photos_per_record > 0);

update public.subscriptions
set photos_per_record = case plan when 'essencial' then 5 when 'profissional' then 10 when 'avancado' then 25 end;

alter table public.records add column video_url text
  check (video_url is null or (kind = 'imoveis' and video_url ~ '^https://youtu\.be/[A-Za-z0-9_-]{11}$'));

-- Quantas fotos cada imóvel aceita: assinante, as do plano; em teste grátis, 5. null: vale só o teto do SIGRA.
create function private.photo_limit(company uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select case
    when s.asaas_subscription_id is not null then s.photos_per_record
    when c.trial_ends_at is not null then 5
  end
  from public.companies c
  left join public.subscriptions s on s.company_id = c.id
  where c.id = company;
$$;

-- O vídeo vem a partir do Profissional. Sem assinatura e sem teste, não há limite.
create function private.video_allowed(company uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select case
    when s.asaas_subscription_id is not null then coalesce(s.plan <> 'essencial', true)
    else c.trial_ends_at is null
  end
  from public.companies c
  left join public.subscriptions s on s.company_id = c.id
  where c.id = company;
$$;

-- Para a tela de fotos: os limites da empresa de quem entrou.
create function public.media_limits() returns table (photos integer, video boolean)
language sql stable security definer set search_path = '' as $$
  select private.photo_limit(m.company_id), private.video_allowed(m.company_id)
  from public.company_members m
  where m.user_id = (select auth.uid());
$$;

create function private.keep_photo_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  allowed integer := private.photo_limit(new.company_id);
begin
  if allowed is null then
    return new;
  end if;
  -- Prende o imóvel até o fim: dois envios ao mesmo tempo não passam do limite.
  perform 1 from public.records r where r.id = new.record_id for update;
  if (select count(*) from public.record_photos f where f.record_id = new.record_id) >= allowed then
    raise exception 'limite de fotos do plano';
  end if;
  return new;
end;
$$;

create trigger keep_photo_limit before insert on public.record_photos
for each row execute function private.keep_photo_limit();

create function private.keep_video_plan() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.video_url is not null and (tg_op = 'INSERT' or new.video_url is distinct from old.video_url)
     and not private.video_allowed(new.company_id) then
    raise exception 'vídeo fora do plano';
  end if;
  return new;
end;
$$;

create trigger keep_video_plan before insert or update of video_url on public.records
for each row execute function private.keep_video_plan();

-- A tela "Uso do plano": quanto a empresa de quem entrou usa. Pessoas contam os convites abertos, como o limite.
create function public.plan_usage()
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
    ((select count(*) from public.company_members p where p.company_id = m.company_id)
      + (select count(*) from public.invites i
         where i.company_id = m.company_id and i.used_at is null and i.expires_at > now()))::integer,
    (select s.seats from public.subscriptions s
     where s.company_id = m.company_id and s.asaas_subscription_id is not null),
    private.storage_used(m.company_id),
    private.storage_limit(m.company_id),
    coalesce((select max(t.n) from (
      select count(*) as n from public.record_photos f where f.company_id = m.company_id group by f.record_id
    ) t), 0)::integer,
    private.photo_limit(m.company_id),
    (select count(*) from public.records r where r.company_id = m.company_id and r.video_url is not null)::integer,
    private.video_allowed(m.company_id)
  from public.company_members m
  where m.user_id = (select auth.uid());
$$;

-- Para a tela do administrador ver quem está enchendo. Só o servidor, com a chave secreta.
create function public.companies_storage() returns table (company_id uuid, used bigint, total bigint)
language sql stable security definer set search_path = '' as $$
  select c.id, private.storage_used(c.id), private.storage_limit(c.id) from public.companies c;
$$;

revoke all on function private.photo_limit(uuid), private.video_allowed(uuid) from public, anon, authenticated;
revoke all on function private.keep_photo_limit(), private.keep_video_plan() from public, anon, authenticated;
revoke all on function public.media_limits(), public.plan_usage() from public, anon;
grant execute on function public.media_limits(), public.plan_usage() to authenticated;
revoke all on function public.companies_storage() from public, anon, authenticated;
grant execute on function public.companies_storage() to service_role;
