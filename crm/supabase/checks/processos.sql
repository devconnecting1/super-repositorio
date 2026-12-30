-- Conferência dos processos da advocacia, num banco vazio criado pelo CI (.github/workflows/sigra-banco.yml).
-- Nunca rode no banco de produção. Tudo é desfeito no fim.
\set ON_ERROR_STOP on
begin;

-- Duas contas de mentira: o gatilho do cadastro cria a empresa de cada uma.
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data, created_at, last_sign_in_at)
values
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000a1', 'authenticated', 'authenticated',
    'marina@sigra.example', '{"name":"Marina Duarte","company":"Duarte Advocacia"}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000b2', 'authenticated', 'authenticated',
    'joao@sigra.example', '{"name":"João Sales","company":"Sales Advocacia"}', now(), now());

-- 1. Cada escritório cadastra o processo, o prazo ligado a ele e o andamento.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

insert into public.records (id, company_id, kind, name, status, case_number, court)
select '10000000-0000-0000-0000-0000000000a1', company_id, 'processos', 'Camila Rocha', 'Em andamento',
  '0000148-22.2026.5.01.0000', '2ª Vara do Trabalho de Vila Serena'
from public.company_members where user_id = '00000000-0000-0000-0000-0000000000a1';

insert into public.records (id, company_id, kind, name, status, due_date, process_id)
select '20000000-0000-0000-0000-0000000000a1', company_id, 'prazos', 'Contestação', 'A cumprir', current_date,
  '10000000-0000-0000-0000-0000000000a1'
from public.company_members where user_id = '00000000-0000-0000-0000-0000000000a1';

insert into public.record_notes (company_id, record_id, body)
select company_id, '10000000-0000-0000-0000-0000000000a1', 'Audiência marcada.'
from public.company_members where user_id = '00000000-0000-0000-0000-0000000000a1';

-- 2. Só um prazo pode apontar para um processo.
do $$
begin
  insert into public.records (company_id, kind, name, status, process_id)
  select company_id, 'imoveis', 'Apartamento', 'Disponível', '10000000-0000-0000-0000-0000000000a1'
  from public.company_members where user_id = '00000000-0000-0000-0000-0000000000a1';
  raise exception 'FALHOU: um imóvel apontou para um processo';
exception when check_violation then null;
end $$;

-- 3. O outro escritório não vê o processo nem o andamento, e não liga nada ao processo alheio.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);

do $$
begin
  if (select count(*) from public.records) <> 0 or (select count(*) from public.record_notes) <> 0 then
    raise exception 'FALHOU: um escritório viu os dados do outro';
  end if;
end $$;

do $$
begin
  insert into public.records (company_id, kind, name, status, process_id)
  select company_id, 'prazos', 'Recurso', 'A cumprir', '10000000-0000-0000-0000-0000000000a1'
  from public.company_members where user_id = '00000000-0000-0000-0000-0000000000b2';
  raise exception 'FALHOU: um prazo apontou para o processo de outro escritório';
exception when foreign_key_violation then null;
end $$;

do $$
begin
  insert into public.record_notes (company_id, record_id, body)
  select company_id, '10000000-0000-0000-0000-0000000000a1', 'Intromissão'
  from public.company_members where user_id = '00000000-0000-0000-0000-0000000000b2';
  raise exception 'FALHOU: um andamento entrou no processo de outro escritório';
exception when foreign_key_violation then null;
end $$;

-- 4. Um app de IA sem conexão liberada não vê nem grava andamentos.
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","client_id":"30000000-0000-0000-0000-0000000000c1"}',
  true);

do $$
begin
  if (select count(*) from public.record_notes) <> 0 then
    raise exception 'FALHOU: o app de IA sem permissão viu os andamentos';
  end if;
end $$;

do $$
begin
  insert into public.record_notes (company_id, record_id, body)
  select company_id, '10000000-0000-0000-0000-0000000000a1', 'Anotado por um app'
  from public.company_members where user_id = '00000000-0000-0000-0000-0000000000a1';
  raise exception 'FALHOU: o app de IA sem permissão gravou um andamento';
exception when insufficient_privilege then null;
end $$;

-- 4b. Com Processos liberado para ver e alterar, o app vê, anota (só em processo) e não apaga.
reset role;
insert into public.ai_settings (company_id, enabled, permissions)
select company_id, true, '{"processos":{"ver":true,"criar":false,"alterar":true,"excluir":false}}'::jsonb
from public.company_members where user_id = '00000000-0000-0000-0000-0000000000a1';
insert into public.ai_connections (company_id, user_id, client_id, client_name)
select company_id, user_id, '30000000-0000-0000-0000-0000000000c1', 'App de teste'
from public.company_members where user_id = '00000000-0000-0000-0000-0000000000a1';
set local role authenticated;

do $$
begin
  if (select count(*) from public.record_notes) <> 1 then
    raise exception 'FALHOU: o app de IA com permissão não viu o andamento';
  end if;
  if public.ai_status() -> 'ready_messages' is null then
    raise exception 'FALHOU: o estado da IA não traz o campo das mensagens';
  end if;
end $$;

insert into public.record_notes (company_id, record_id, body)
select company_id, '10000000-0000-0000-0000-0000000000a1', 'Petição protocolada.'
from public.company_members where user_id = '00000000-0000-0000-0000-0000000000a1';

do $$
begin
  insert into public.record_notes (company_id, record_id, body)
  select company_id, '20000000-0000-0000-0000-0000000000a1', 'Anotado num prazo'
  from public.company_members where user_id = '00000000-0000-0000-0000-0000000000a1';
  raise exception 'FALHOU: o app de IA anotou andamento fora de um processo';
exception when insufficient_privilege then null;
end $$;

delete from public.record_notes;

do $$
begin
  if (select count(*) from public.record_notes) <> 2 then
    raise exception 'FALHOU: o app de IA apagou andamentos';
  end if;
end $$;

reset role;
do $$
begin
  if (select count(*) from public.ai_log where module = 'processos' and op = 'alterar') <> 1 then
    raise exception 'FALHOU: o andamento do app não entrou no histórico';
  end if;
end $$;
set local role authenticated;

-- 5. Excluir o processo mantém o prazo, solto, e leva os andamentos junto.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
delete from public.records where id = '10000000-0000-0000-0000-0000000000a1';

do $$
begin
  if (select process_id from public.records where id = '20000000-0000-0000-0000-0000000000a1') is not null then
    raise exception 'FALHOU: o prazo continuou apontando para o processo apagado';
  end if;
  if (select count(*) from public.record_notes) <> 0 then
    raise exception 'FALHOU: os andamentos sobraram';
  end if;
end $$;

reset role;
rollback;
