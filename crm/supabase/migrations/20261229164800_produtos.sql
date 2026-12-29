-- Qual produto SIGRA a empresa escolheu no cadastro: CRM, Caixa de Entrada ou os dois.
-- Quem já tinha conta continua só com o CRM. Só o dono muda (a regra de linha da tabela já cobra isso).
alter table public.companies
  add column products text[] not null default array['crm']
    check (products <@ array['crm', 'caixa'] and cardinality(products) between 1 and 2);

grant update (products) on public.companies to authenticated;
