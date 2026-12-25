-- Feedback: o que os clientes mandam pelo botão do menu. Eles só enviam; quem lê é o administrador.

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- As opções marcadas. Os mesmos códigos estão em src/lib/feedback.ts.
  topics text[] not null default '{}' check (
    topics <@ array['funcao', 'problema', 'importar', 'equipe', 'preco', 'sugestao']::text[]
    and cardinality(topics) <= 6
  ),
  message text not null default '' check (char_length(message) <= 2000),
  -- Só vem preenchido quando a pessoa pede para ser chamada.
  whatsapp text not null default '' check (whatsapp ~ '^(55[0-9]{10,11})?$'),
  done_at timestamptz,
  created_at timestamptz not null default now(),
  -- Precisa ter pelo menos uma opção marcada ou um texto.
  check (cardinality(topics) > 0 or char_length(btrim(message)) >= 3)
);

create index feedback_company on public.feedback (company_id, created_at desc);
create index feedback_user on public.feedback (user_id);

revoke all on public.feedback from anon, authenticated;
-- Quem envia, a data e o "resolvido" não vêm do navegador. Não há leitura: nem da própria empresa.
grant insert (company_id, topics, message, whatsapp) on public.feedback to authenticated;
grant select on public.feedback to service_role;
grant update (done_at) on public.feedback to service_role;
alter table public.feedback enable row level security;

create policy "cada pessoa envia pela própria empresa" on public.feedback
for insert to authenticated
with check (company_id = (select private.my_company()) and user_id = (select auth.uid()));
