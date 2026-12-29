-- Conferência dos aparelhos conectados, num banco vazio criado pelo CI (.github/workflows/sigra-banco.yml).
-- Nunca rode no banco de produção. Tudo é desfeito no fim.
\set ON_ERROR_STOP on
begin;

-- Duas contas de mentira: Marina com dois aparelhos e um app de IA, João com um aparelho.
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data, created_at, last_sign_in_at)
values
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000a1', 'authenticated', 'authenticated',
    'marina@sigra.example', '{"name":"Marina Duarte","company":"Estúdio Ipê"}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000b2', 'authenticated', 'authenticated',
    'joao@sigra.example', '{"name":"João Sales","company":"Sales Serviços"}', now(), now());

insert into auth.sessions (id, user_id, created_at, updated_at, user_agent, ip)
values
  ('10000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a1', now(), now(), 'node', '192.0.2.1'),
  ('20000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a1', now(), now(), 'node', '192.0.2.1'),
  ('30000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000b2', now(), now(), 'node', '192.0.2.1');

-- 1. O servidor anota o aparelho; sessão de outra pessoa não é anotada.
set local role service_role;
select public.record_session_device('10000000-0000-0000-0000-0000000000a1',
  '00000000-0000-0000-0000-0000000000a1', 'Mozilla/5.0 (Windows NT 10.0) Chrome/140.0', '203.0.113.7');
select public.record_session_device('30000000-0000-0000-0000-0000000000b2',
  '00000000-0000-0000-0000-0000000000a1', 'Intromissão', '198.51.100.9');
reset role;

do $$
begin
  if (select count(*) from public.session_devices) <> 1 then
    raise exception 'FALHOU: anotou o aparelho numa sessão que não é da pessoa';
  end if;
end $$;

-- 2. Marina vê só os próprios aparelhos, com o atual marcado e sem o IP do servidor.
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","session_id":"10000000-0000-0000-0000-0000000000a1"}',
  true);

do $$
begin
  if (select count(*) from public.list_my_sessions()) <> 2 then
    raise exception 'FALHOU: a lista não tem exatamente os dois aparelhos da Marina';
  end if;
  if not exists (select 1 from public.list_my_sessions()
    where current and id = '10000000-0000-0000-0000-0000000000a1' and ip = '203.0.113.7') then
    raise exception 'FALHOU: o aparelho atual não veio marcado com o IP dele';
  end if;
  if not exists (select 1 from public.list_my_sessions()
    where id = '20000000-0000-0000-0000-0000000000a1' and user_agent is null and ip is null) then
    raise exception 'FALHOU: o navegador ou o IP do servidor apareceu como se fosse da pessoa';
  end if;
end $$;

-- 3. Não encerra o aparelho de outra pessoa nem o que está em uso.
do $$
begin
  if public.end_my_session('30000000-0000-0000-0000-0000000000b2') then
    raise exception 'FALHOU: encerrou o aparelho de outra pessoa';
  end if;
  if public.end_my_session('10000000-0000-0000-0000-0000000000a1') then
    raise exception 'FALHOU: encerrou o aparelho em uso';
  end if;
end $$;

-- 4. Ninguém conectado grava aparelho pela API, nem lê a tabela.
do $$
begin
  perform public.record_session_device('10000000-0000-0000-0000-0000000000a1',
    '00000000-0000-0000-0000-0000000000a1', 'Disfarce', null);
  raise exception 'FALHOU: a pessoa gravou o próprio aparelho';
exception when insufficient_privilege then null;
end $$;

do $$
begin
  perform count(*) from public.session_devices;
  raise exception 'FALHOU: a tabela de aparelhos ficou aberta';
exception when insufficient_privilege then null;
end $$;

-- 5. Um app de IA não vê nem encerra nada.
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","session_id":"10000000-0000-0000-0000-0000000000a1","client_id":"40000000-0000-0000-0000-0000000000c1"}',
  true);

do $$
begin
  if (select count(*) from public.list_my_sessions()) <> 0 then
    raise exception 'FALHOU: o app de IA viu os aparelhos';
  end if;
  if public.end_my_session('20000000-0000-0000-0000-0000000000a1') then
    raise exception 'FALHOU: o app de IA encerrou um aparelho';
  end if;
end $$;

-- 6. Sem conta, nem chama.
set local role anon;
do $$
begin
  perform public.list_my_sessions();
  raise exception 'FALHOU: sem conta deu para listar';
exception when insufficient_privilege then null;
end $$;

-- 7. Encerrar o outro aparelho funciona, e o encerrado não consegue mais ver nem encerrar.
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","session_id":"10000000-0000-0000-0000-0000000000a1"}',
  true);

do $$
begin
  if not public.end_my_session('20000000-0000-0000-0000-0000000000a1') then
    raise exception 'FALHOU: não encerrou o próprio aparelho';
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","session_id":"20000000-0000-0000-0000-0000000000a1"}',
  true);

do $$
begin
  if (select count(*) from public.list_my_sessions()) <> 0 then
    raise exception 'FALHOU: o aparelho encerrado ainda viu a lista';
  end if;
  if public.end_my_session('10000000-0000-0000-0000-0000000000a1') then
    raise exception 'FALHOU: o aparelho encerrado derrubou outro';
  end if;
end $$;

reset role;

do $$
begin
  if (select count(*) from auth.sessions) <> 2 then
    raise exception 'FALHOU: sobrou ou faltou sessão no fim';
  end if;
end $$;

rollback;
