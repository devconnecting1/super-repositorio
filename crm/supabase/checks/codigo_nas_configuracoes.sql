-- Conferência do código de administrador nas Configurações, num banco vazio criado pelo CI
-- (.github/workflows/sigra-banco.yml). Nunca rode no banco de produção. Tudo é desfeito no fim. Só dados fictícios.
\set ON_ERROR_STOP on
begin;

insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data, created_at)
values
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000a1', 'authenticated', 'authenticated',
    'marina@sigra.example', '{"name":"Marina Duarte","company":"SIGRA"}', now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000b2', 'authenticated', 'authenticated',
    'joao@sigra.example', '{"name":"João Sales","company":"Oficina Dois Irmãos"}', now());

insert into auth.sessions (id, user_id, created_at, updated_at)
values
  ('10000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a1', now(), now()),
  ('20000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a1', now(), now()),
  ('30000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000b2', now(), now());

create temporary table ids on commit drop as
select
  (select company_id from public.company_members where user_id = '00000000-0000-0000-0000-0000000000a1') as dev,
  (select company_id from public.company_members where user_id = '00000000-0000-0000-0000-0000000000b2') as client;
grant select on ids to authenticated, service_role;

-- A primeira conta é a do desenvolvedor.
update public.companies set segment = 'desenvolvedor' where id = (select dev from ids);

-- 1. Sem o código, o dono da conta do desenvolvedor não grava nada das Configurações nem se libera sozinho.
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","session_id":"10000000-0000-0000-0000-0000000000a1"}',
  true);

update public.companies set name = 'Trocado sem o código';

do $$
begin
  assert (select name from public.companies) = 'SIGRA', 'mudou a empresa sem o código';

  begin
    insert into public.pix_keys (company_id, kind, key, holder, city)
    select dev, 'email', 'intruso@sigra.example', 'Intruso', 'RECIFE' from ids;
    raise exception 'FALHOU: cadastrou a chave PIX sem o código';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.invites (company_id, token_hash, name) select dev, repeat('a', 64), 'Intruso' from ids;
    raise exception 'FALHOU: criou convite sem o código';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.ai_settings (company_id, enabled) select dev, true from ids;
    raise exception 'FALHOU: ligou a IA sem o código';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.ai_connections (company_id, user_id, client_id, client_name, redirect_host)
    select dev, '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000ff', 'App', 'claude.ai'
    from ids;
    raise exception 'FALHOU: conectou um app de IA sem o código';
  exception when insufficient_privilege then null;
  end;

  begin
    perform public.unlock_developer_settings('10000000-0000-0000-0000-0000000000a1');
    raise exception 'FALHOU: o próprio login se liberou';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into private.developer_unlocks values ('10000000-0000-0000-0000-0000000000a1', now() + interval '1 day');
    raise exception 'FALHOU: o próprio login se anotou como liberado';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 2. A conta de cliente continua igual, sem código nenhum.
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated","session_id":"30000000-0000-0000-0000-0000000000b2"}',
  true);

update public.companies set name = 'Oficina Irmãos Sales';
insert into public.pix_keys (company_id, kind, key, holder, city)
select client, 'email', 'financeiro@oficina.example', 'Oficina', 'RECIFE' from ids;
insert into public.ai_settings (company_id, enabled) select client, true from ids;

do $$
begin
  assert (select name from public.companies) = 'Oficina Irmãos Sales', 'o cliente não mudou a própria empresa';
  assert (select count(*) from public.pix_keys) = 1, 'o cliente não cadastrou a própria chave';
end $$;

-- 3. Com o código conferido pelo servidor, aquele login grava.
reset role;
set local role service_role;
select public.unlock_developer_settings('10000000-0000-0000-0000-0000000000a1');
reset role;

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","session_id":"10000000-0000-0000-0000-0000000000a1"}',
  true);

update public.companies set name = 'SIGRA CRM';
insert into public.pix_keys (company_id, kind, key, holder, city)
select dev, 'email', 'financeiro@sigra.example', 'SIGRA', 'RECIFE' from ids;
insert into public.invites (company_id, token_hash, name) select dev, repeat('b', 64), 'Marina' from ids;
insert into public.ai_settings (company_id, enabled) select dev, true from ids;

do $$
begin
  assert (select name from public.companies) = 'SIGRA CRM', 'não mudou a empresa com o código';
  assert (select key from public.pix_keys) = 'financeiro@sigra.example', 'não cadastrou a chave com o código';
end $$;

-- 4. Outro login da mesma conta continua trancado: não troca nem apaga.
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","session_id":"20000000-0000-0000-0000-0000000000a1"}',
  true);

update public.pix_keys set key = 'outro@sigra.example';
delete from public.pix_keys;
delete from public.invites;
update public.ai_settings set enabled = false;

do $$
begin
  assert (select key from public.pix_keys) = 'financeiro@sigra.example', 'outro login trocou ou apagou a chave';
  assert (select count(*) from public.invites) = 1, 'outro login apagou o convite';
  assert (select enabled from public.ai_settings), 'outro login desligou a IA';
end $$;

-- 5. Passado o minuto, o login liberado volta a ficar trancado.
reset role;
update private.developer_unlocks set expires_at = now() - interval '1 second';

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","session_id":"10000000-0000-0000-0000-0000000000a1"}',
  true);

update public.pix_keys set key = 'depois@sigra.example';

do $$
begin
  assert (select key from public.pix_keys) = 'financeiro@sigra.example', 'a liberação não venceu';
end $$;

rollback;
