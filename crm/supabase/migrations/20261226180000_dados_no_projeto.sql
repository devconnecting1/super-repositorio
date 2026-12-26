-- O que o SIGRA precisa para usar o projeto de cada cliente: as chaves dele (as secretas, cifradas com
-- SIGRA_COFRE_KEY) e o momento em que os dados terminaram de ser copiados. Sem `copied_at`, a empresa continua no
-- projeto central.

alter table public.client_projects
  add column publishable_key text,
  add column secret_key text,
  -- A chave com que o SIGRA assina os crachás que só aquele projeto aceita.
  add column signing_key text,
  add column signing_key_id text,
  add column copied_at timestamptz;
