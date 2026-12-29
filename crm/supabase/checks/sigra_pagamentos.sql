-- Conferência do SIGRA Pagamentos, num banco vazio criado pelo CI (.github/workflows/sigra-banco.yml).
-- Nunca rode no banco de produção. Tudo é desfeito no fim. Só contas e chaves fictícias.
\set ON_ERROR_STOP on
begin;

-- Duas empresas, e um colega na primeira.
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data, created_at)
values
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000a1', 'authenticated', 'authenticated',
    'marina@sigra.example', '{"name":"Marina Duarte","company":"Estúdio Ipê"}', now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000b2', 'authenticated', 'authenticated',
    'joao@sigra.example', '{"name":"João Sales","company":"Oficina Dois Irmãos"}', now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000c3', 'authenticated', 'authenticated',
    'bia@sigra.example', '{"name":"Bia Nunes","company":"Sobra"}', now());

update public.company_members
set company_id = (select company_id from public.company_members where user_id = '00000000-0000-0000-0000-0000000000a1'),
  role = 'member'
where user_id = '00000000-0000-0000-0000-0000000000c3';

create temporary table ids on commit drop as
select company_id as ipe from public.company_members where user_id = '00000000-0000-0000-0000-0000000000a1';
grant select on ids to authenticated, service_role;

-- 1. O dono cadastra a chave; o formato errado é recusado.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

do $$
begin
  insert into public.pix_keys (company_id, kind, key, holder, city)
  select ipe, 'celular', '11912345678', 'Estudio Ipe', 'RECIFE' from ids;
  raise exception 'FALHOU: aceitou celular sem +55';
exception when check_violation then null;
end $$;

insert into public.pix_keys (company_id, kind, key, holder, city)
select ipe, 'email', 'financeiro@estudioipe.example', 'Estudio Ipe', 'RECIFE' from ids;

-- 2. O colega vê, mas não troca nem apaga.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', true);
update public.pix_keys set key = 'colega@sigra.example';
delete from public.pix_keys;

do $$
begin
  assert (select key from public.pix_keys) = 'financeiro@estudioipe.example', 'o colega trocou ou apagou a chave';
end $$;

-- 3. Outra empresa não vê nem cadastra no nome alheio.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);

do $$
begin
  assert not exists (select 1 from public.pix_keys), 'outra empresa vê a chave';
  insert into public.pix_keys (company_id, kind, key, holder, city)
  select ipe, 'email', 'intruso@sigra.example', 'Intruso', 'RECIFE' from ids;
  raise exception 'FALHOU: cadastrou a chave de outra empresa';
exception when insufficient_privilege then null;
end $$;

-- 4. Um app de IA com o token do dono não vê a chave.
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","client_id":"00000000-0000-0000-0000-0000000000ff"}',
  true);

do $$
begin
  assert not exists (select 1 from public.pix_keys), 'a IA vê a chave';
end $$;

-- 5. Quem entrou não confirma pagamento.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

do $$
begin
  perform public.confirm_pix_payment((select ipe from ids));
  raise exception 'FALHOU: o cliente confirmou o próprio pagamento';
exception when insufficient_privilege then null;
end $$;

-- 6. Pedido, primeiro PIX, renovação e encerramento, pelo servidor.
reset role;
set local role service_role;

insert into public.subscriptions (company_id, value, plan, seats)
select ipe, 299, 'essencial', 1 from ids;

do $$
declare
  company uuid := (select ipe from ids);
  today date := (now() at time zone 'America/Sao_Paulo')::date;
  next_invoice record;
begin
  assert (select active_since from public.subscriptions where company_id = company) is null, 'ativa antes de pagar';
  perform public.confirm_pix_payment(company);
  assert (select active_since from public.subscriptions where company_id = company) is not null, 'não ativou';
  assert (select count(*) from public.invoices where company_id = company and status = 'paga') = 1, 'primeira paga';
  select id, due_date into next_invoice from public.invoices where company_id = company and status = 'pendente';
  assert next_invoice.due_date = (today + interval '1 month')::date, 'vencimento do mês seguinte';

  begin
    perform public.confirm_pix_payment(company);
    raise exception 'FALHOU: confirmou o primeiro pagamento duas vezes';
  exception when raise_exception then
    if sqlerrm like 'FALHOU%' then raise; end if;
  end;

  perform public.confirm_pix_payment(company, next_invoice.id);
  assert (select count(*) from public.invoices where company_id = company and status = 'paga') = 2, 'renovação';
  assert (select count(*) from public.invoices where company_id = company and status = 'pendente') = 1, 'próxima';

  begin
    perform public.confirm_pix_payment(company, next_invoice.id);
    raise exception 'FALHOU: quitou a mesma fatura duas vezes';
  exception when raise_exception then
    if sqlerrm like 'FALHOU%' then raise; end if;
  end;

  perform public.end_pix_subscription(company);
  assert (select active_since from public.subscriptions where company_id = company) is null, 'continua ativa';
  assert not exists (select 1 from public.invoices where company_id = company and status = 'pendente'), 'sobrou fatura';
end $$;

rollback;
