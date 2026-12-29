-- Conferência do painel do desenvolvedor, num banco vazio criado pelo CI (.github/workflows/sigra-banco.yml).
-- Nunca rode no banco de produção. Tudo é desfeito no fim.
\set ON_ERROR_STOP on
begin;

-- Duas contas de mentira: o gatilho do cadastro cria a empresa de cada uma.
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data, created_at, last_sign_in_at)
values
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000a1', 'authenticated', 'authenticated',
    'marina@sigra.example', '{"name":"Marina Duarte","company":"Estúdio Ipê"}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000b2', 'authenticated', 'authenticated',
    'joao@sigra.example', '{"name":"João Sales","company":"Oficina Dois Irmãos"}', now(), null);

insert into public.clients (company_id, name, stage)
select company_id, 'Cadastro que não pode aparecer', 'Novo' from public.company_members
where user_id in ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b2');

-- 1. O dono não vira desenvolvedor por conta própria, mas continua escolhendo um segmento comum uma vez.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

do $$
begin
  update public.companies set segment = 'desenvolvedor';
  raise exception 'FALHOU: o dono conseguiu virar desenvolvedor';
exception when others then
  if sqlerrm <> 'segmento já escolhido' then raise; end if;
end $$;

update public.companies set segment = 'loja';

do $$
begin
  if (select segment from public.companies) <> 'loja' then
    raise exception 'FALHOU: o dono não conseguiu escolher o segmento';
  end if;
  update public.companies set segment = 'desenvolvedor';
  raise exception 'FALHOU: o dono saiu de um segmento comum para desenvolvedor';
exception when others then
  if sqlerrm <> 'segmento já escolhido' then raise; end if;
end $$;

-- 2. Nem quem entrou nem quem não entrou chama as funções do painel.
do $$
declare
  name text;
begin
  foreach name in array array[
    'dev_overview', 'dev_accounts', 'dev_companies', 'dev_revenue', 'dev_usage', 'dev_integrations', 'dev_database',
    'dev_security'
  ] loop
    begin
      execute format('select public.%I()', name);
      raise exception 'FALHOU: uma conta comum chamou %', name;
    exception when insufficient_privilege then null;
    end;
  end loop;
end $$;

reset role;
set local role anon;

do $$
begin
  perform public.dev_accounts();
  raise exception 'FALHOU: sem login, chamou dev_accounts';
exception when insufficient_privilege then null;
end $$;

-- 3. O servidor, com a chave secreta, troca o segmento e lê os totais.
reset role;
set local role service_role;

update public.companies set segment = 'desenvolvedor' where name = 'Estúdio Ipê';

do $$
declare
  overview jsonb := public.dev_overview();
  accounts jsonb := public.dev_accounts();
  companies jsonb := public.dev_companies();
  usage jsonb := public.dev_usage();
  data jsonb := public.dev_database();
begin
  -- A conta do desenvolvedor (Estúdio Ipê, aqui) não é cliente: fica fora das listas e dos totais.
  assert (overview ->> 'accounts')::int = 1, 'contas';
  assert (overview ->> 'companies')::int = 1, 'empresas';
  assert jsonb_array_length(overview -> 'weeks') = 8, 'semanas';
  assert (overview -> 'weeks' -> 7 ->> 'total')::int = 1, 'contas da semana';
  assert jsonb_array_length(accounts) = 1, 'lista de contas';
  assert accounts::text like '%joao@sigra.example%', 'e-mail na lista';
  assert accounts::text not like '%marina@sigra.example%', 'conta do desenvolvedor na lista';
  assert jsonb_array_length(companies) = 1, 'lista de empresas';
  assert companies::text not like '%Estúdio Ipê%', 'empresa do desenvolvedor na lista';
  assert companies::text like '%"items": 1%', 'total de cadastros';
  assert usage -> 'modules' -> 0 ->> 'module' = 'clientes', 'uso por módulo';
  assert (usage -> 'modules' -> 0 ->> 'total')::int = 1, 'cadastros do desenvolvedor fora do uso';
  assert jsonb_array_length(data -> 'tables') > 10, 'tabelas';
  assert jsonb_array_length(data -> 'migrations') > 10, 'migrações';
  -- O painel conta os cadastros, mas não os lê.
  assert concat(overview, accounts, companies, usage, data) not like '%Cadastro que não pode aparecer%', 'conteúdo';
  perform public.dev_revenue(), public.dev_integrations(), public.dev_security();
end $$;

rollback;
