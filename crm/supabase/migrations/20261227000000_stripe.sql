-- A mensalidade do SIGRA e as cobranças das empresas passam do Asaas para a Stripe. Quando isto foi escrito,
-- nenhuma linha em produção usava o Asaas: as colunas só mudam de nome.

alter table public.subscriptions rename column asaas_customer_id to stripe_customer_id;
alter table public.subscriptions rename column asaas_subscription_id to stripe_subscription_id;

alter table public.invoices rename column asaas_payment_id to stripe_invoice_id;
-- O boleto da Stripe fica na própria página da fatura (invoice_url).
alter table public.invoices drop column boleto_url;

-- Cada cobrança com link de pagamento é uma fatura na conta Stripe da empresa.
alter table public.charges rename column asaas_payment_id to stripe_invoice_id;
alter index public.charges_asaas_payment rename to charges_stripe_invoice;
alter table public.charges drop constraint charges_paid_via_check;
update public.charges set paid_via = 'stripe' where paid_via = 'asaas';
alter table public.charges add constraint charges_paid_via_check check (paid_via in ('manual', 'stripe'));

drop trigger keep_edited on public.charges;
create trigger keep_edited before update on public.charges
for each row when (old.sample)
execute function private.keep_edited_sample('person', 'description', 'value', 'stripe_invoice_id');

-- A Stripe assina cada aviso com um segredo, guardado cifrado junto da chave. Os avisos de vencimento pagos do
-- Asaas saem. Uma ligação antiga, sem o segredo, aparece como desligada.
alter table public.payment_accounts drop column notify;
alter table public.payment_accounts drop column webhook_token_hash;
alter table public.payment_accounts add column webhook_secret_cipher text not null default '';

alter table public.gateway_customers rename column asaas_customer_id to stripe_customer_id;
alter table public.gateway_customers drop column notify;

-- O servidor (service_role) não entra no esquema private: este gatilho barrava a baixa que ele grava nas
-- cobranças ("permission denied for schema private"). Como dono do banco, ele só lê o token do pedido.
alter function private.ai_only_columns() security definer;

-- As funções guardam o texto do SQL: as que leem as colunas renomeadas são recriadas com os nomes novos.
do $$
declare
  target oid;
begin
  for target in
    select p.oid
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'private')
      and p.prokind = 'f'
      and (p.prosrc like '%asaas\_subscription\_id%' or p.prosrc like '%asaas\_payment\_id%')
  loop
    execute replace(
      replace(pg_get_functiondef(target), 'asaas_subscription_id', 'stripe_subscription_id'),
      'asaas_payment_id', 'stripe_invoice_id'
    );
  end loop;
end;
$$;
