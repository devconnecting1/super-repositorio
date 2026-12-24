-- Teste grátis de 14 dias, sem cartão. Quem marca a data é o servidor, ao criar a conta, e só com a cobrança
-- ligada (ASAAS_API_KEY). Empresa sem data continua como antes, com acesso livre.

alter table public.companies
  add column trial_ends_at date,
  add column samples_seeded_at timestamptz,
  add column samples_removed_at timestamptz;

grant update (trial_ends_at, samples_seeded_at, samples_removed_at) on public.companies to service_role;
grant select on public.company_members to service_role;

-- Cadastros de exemplo do teste, para apagar todos de uma vez.
do $$
declare
  target text;
begin
  foreach target in array array['clients', 'records', 'catalog_items', 'tickets', 'events', 'charges', 'tasks'] loop
    execute format('alter table public.%I add column sample boolean not null default false', target);
  end loop;
end;
$$;

-- Em cobranças a gravação é liberada coluna por coluna.
grant insert (sample) on public.charges to authenticated;

-- O exemplo que alguém transformou em cadastro de verdade (trocou o nome, o telefone, o valor...) deixa de
-- ser exemplo. Mudar só a etapa ou a situação não conta.
create function private.keep_edited_sample() returns trigger
language plpgsql set search_path = '' as $$
declare
  field text;
begin
  foreach field in array tg_argv loop
    if (to_jsonb(new) -> field) is distinct from (to_jsonb(old) -> field) then
      new.sample := false;
    end if;
  end loop;
  return new;
end;
$$;

create trigger keep_edited before update on public.clients
for each row when (old.sample) execute function private.keep_edited_sample('name', 'phone', 'detail');
create trigger keep_edited before update on public.records
for each row when (old.sample) execute function private.keep_edited_sample('name', 'detail', 'value');
create trigger keep_edited before update on public.catalog_items
for each row when (old.sample) execute function private.keep_edited_sample('name', 'price');
create trigger keep_edited before update on public.tickets
for each row when (old.sample) execute function private.keep_edited_sample('person', 'description', 'value');
create trigger keep_edited before update on public.events
for each row when (old.sample) execute function private.keep_edited_sample('person', 'subject', 'starts_at');
-- Com boleto ou Pix criado no Asaas, a cobrança também fica: apagar aqui deixaria o boleto aberto lá.
create trigger keep_edited before update on public.charges
for each row when (old.sample)
execute function private.keep_edited_sample('person', 'description', 'value', 'asaas_payment_id');
create trigger keep_edited before update on public.tasks
for each row when (old.sample) execute function private.keep_edited_sample('title');

-- Anotação ou próximo passo escrito numa pessoa de exemplo: ela passa a ser de verdade, para o que foi
-- escrito não sumir junto com os exemplos.
create function private.adopt_sample_client() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.clients set sample = false where id = new.client_id and company_id = new.company_id and sample;
  return new;
end;
$$;

revoke all on function private.keep_edited_sample() from public, anon, authenticated;
revoke all on function private.adopt_sample_client() from public, anon, authenticated;

create trigger adopt_client after insert on public.tasks
for each row when (new.client_id is not null and not new.sample) execute function private.adopt_sample_client();
create trigger adopt_client after insert on public.client_notes
for each row execute function private.adopt_sample_client();

-- O teste terminou sem assinatura?
create function private.trial_over() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.company_members m
    join public.companies c on c.id = m.company_id
    where m.user_id = (select auth.uid())
      and c.trial_ends_at < (now() at time zone 'America/Sao_Paulo')::date
      and not exists (
        select 1 from public.subscriptions s where s.company_id = c.id and s.asaas_subscription_id is not null
      )
  );
$$;

revoke all on function private.trial_over() from public, anon;
grant execute on function private.trial_over() to authenticated;

-- Teste terminado vale como 7 dias de atraso em todas as regras: a empresa só lê. Nunca chega aos 30,
-- então não deixa de ver nada, e nada é apagado.
create or replace function private.overdue_days() returns integer
language sql stable security definer set search_path = '' as $$
  select greatest(
    (
      select (now() at time zone 'America/Sao_Paulo')::date - min(i.due_date)
      from public.invoices i
      join public.company_members m on m.company_id = i.company_id
      where m.user_id = (select auth.uid()) and i.status = 'pendente'
    ),
    case when private.trial_over() then 7 end,
    0
  );
$$;
