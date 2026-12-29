-- Conferência de uso e limites, num banco vazio criado pelo CI (.github/workflows/sigra-banco.yml).
-- Nunca rode no banco de produção. Tudo é desfeito no fim.
\set ON_ERROR_STOP on
begin;

-- Três contas de mentira: duas empresas clientes e a de quem cuida do SIGRA.
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data, created_at)
values
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000a1', 'authenticated', 'authenticated',
    'marina@sigra.example', '{"name":"Marina Duarte","company":"Estúdio Ipê"}', now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000b2', 'authenticated', 'authenticated',
    'joao@sigra.example', '{"name":"João Sales","company":"Oficina Dois Irmãos"}', now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000c3', 'authenticated', 'authenticated',
    'contato@sigra.example', '{"name":"Equipe SIGRA","company":"SIGRA"}', now());

create temporary table ids on commit drop as
select m.user_id, m.company_id from public.company_members m
where m.user_id in (
  '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b2',
  '00000000-0000-0000-0000-0000000000c3'
);
grant select on ids to authenticated, service_role;

update public.companies set segment = 'desenvolvedor' where name = 'SIGRA';

insert into public.subscriptions (company_id, value, plan, seats, storage_gb, photos_per_record, active_since)
select company_id, 299, 'essencial', 1, 5, 5, now() from ids where user_id = '00000000-0000-0000-0000-0000000000a1';
insert into public.subscriptions (company_id, value, plan, seats, storage_gb, photos_per_record, active_since)
select company_id, 449, 'profissional', 3, 10, 10, now() from ids where user_id = '00000000-0000-0000-0000-0000000000b2';

insert into public.invites (company_id, token_hash, name)
select company_id, repeat('a', 64), 'Convidado' from ids where user_id = '00000000-0000-0000-0000-0000000000b2';

insert into storage.objects (bucket_id, name, metadata)
select 'arquivos', company_id::text || '/contrato.pdf', '{"size": 1000}'::jsonb
from ids where user_id = '00000000-0000-0000-0000-0000000000a1'
union all
select 'arquivos', company_id::text || '/planilha.xlsx', '{"size": 5000}'::jsonb
from ids where user_id = '00000000-0000-0000-0000-0000000000b2'
union all
select 'fotos', company_id::text || '/capa.jpg', '{"size": 7000}'::jsonb
from ids where user_id = '00000000-0000-0000-0000-0000000000b2';

insert into public.records (id, company_id, kind, name, status, video_url)
select '00000000-0000-0000-0000-00000000d0a1'::uuid, company_id, 'imoveis', 'Casa da Rua das Acácias', 'Disponível', null
from ids where user_id = '00000000-0000-0000-0000-0000000000a1'
union all
select '00000000-0000-0000-0000-00000000d0b2'::uuid, company_id, 'imoveis', 'Apartamento do Centro', 'Disponível',
  'https://youtu.be/abcdefghijk'
from ids where user_id = '00000000-0000-0000-0000-0000000000b2';

insert into public.record_photos (company_id, record_id, path)
select i.company_id, r.id, i.company_id::text || '/' || r.id::text || '/' || n || '.jpg'
from ids i
join public.records r on r.company_id = i.company_id
cross join generate_series(1, 2) as n;

-- 1. Cada empresa vê o próprio uso, e só o dela.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

do $$
declare
  usage record;
begin
  select * into strict usage from public.plan_usage();
  assert usage.people = 1, 'pessoas da primeira empresa';
  assert usage.seats = 1, 'vagas da primeira empresa';
  assert usage.storage_used = 1000, 'espaço usado pela primeira empresa';
  assert usage.storage_total = 5 * 1073741824::bigint, 'espaço do plano da primeira empresa';
  assert usage.most_photos = 2, 'fotos da primeira empresa';
  assert usage.photo_limit = 5, 'limite de fotos da primeira empresa';
  assert usage.videos = 0, 'vídeos da primeira empresa';
  assert not usage.video_allowed, 'o Essencial não tem vídeo';
  assert (select s.used from public.storage_usage() s) = 1000, 'envio conta só o próprio espaço';
end $$;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);

do $$
declare
  usage record;
begin
  select * into strict usage from public.plan_usage();
  assert usage.people = 2, 'membro e convite aberto';
  assert usage.seats = 3, 'vagas da segunda empresa';
  assert usage.storage_used = 12000, 'espaço usado pela segunda empresa';
  assert usage.storage_total = 10 * 1073741824::bigint, 'espaço do plano da segunda empresa';
  assert usage.videos = 1, 'vídeos da segunda empresa';
  assert usage.video_allowed, 'o Profissional tem vídeo';
end $$;

-- 2. Uma conta comum não lê o uso das outras nem os limites do servidor.
do $$
declare
  other uuid := (select company_id from ids where user_id = '00000000-0000-0000-0000-0000000000a1');
begin
  begin
    perform public.dev_limits();
    raise exception 'FALHOU: uma conta comum chamou dev_limits';
  exception when insufficient_privilege then null;
  end;
  begin
    perform private.company_usage(other);
    raise exception 'FALHOU: uma conta comum leu o uso de outra empresa';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.server_limits;
    raise exception 'FALHOU: uma conta comum leu os limites do servidor';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.server_limits set storage_gb = 999;
    raise exception 'FALHOU: uma conta comum mudou os limites do servidor';
  exception when insufficient_privilege then null;
  end;
  assert (select count(*) from public.subscriptions) = 1, 'só a própria assinatura';
end $$;

reset role;
set local role anon;

do $$
begin
  begin
    perform public.plan_usage();
    raise exception 'FALHOU: sem login, chamou plan_usage';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.dev_limits();
    raise exception 'FALHOU: sem login, chamou dev_limits';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 3. O servidor, com a chave secreta, vê todas as empresas clientes e troca os limites do servidor.
reset role;
set local role service_role;

do $$
declare
  report jsonb := public.dev_limits();
  ipe jsonb;
  oficina jsonb;
begin
  assert jsonb_array_length(report -> 'companies') = 2, 'só as empresas clientes';
  assert report::text not like '%"SIGRA"%', 'a conta do desenvolvedor não é cliente';
  select t.item into strict ipe from jsonb_array_elements(report -> 'companies') as t(item)
  where t.item ->> 'name' = 'Estúdio Ipê';
  select t.item into strict oficina from jsonb_array_elements(report -> 'companies') as t(item)
  where t.item ->> 'name' = 'Oficina Dois Irmãos';
  assert (ipe ->> 'storage_used')::bigint = 1000, 'espaço da primeira no painel';
  assert (oficina ->> 'storage_used')::bigint = 12000, 'espaço da segunda no painel';
  assert ipe ->> 'plan' = 'essencial', 'plano da primeira';
  assert (ipe ->> 'subscribed')::boolean, 'quem assina';
  assert (oficina ->> 'people')::int = 2, 'pessoas da segunda no painel';
  assert (report ->> 'storage_bytes')::bigint = 13000, 'total de arquivos do servidor';
  assert (report ->> 'database_bytes')::bigint > 0, 'tamanho do banco';

  assert (select name from public.server_limits) = 'Supabase grátis', 'começa no plano grátis';
  assert (select database_mb from public.server_limits) = 500, 'banco do plano grátis';
  update public.server_limits set name = 'Servidor próprio', storage_gb = 100, updated_at = now();
  assert (select storage_gb from public.server_limits) = 100, 'o servidor troca os limites';
end $$;

rollback;
