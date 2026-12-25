-- Mensagens prontas de WhatsApp escritas pelo dono. Vazio (null) usa as que o SIGRA traz para o segmento.
alter table public.companies
  add column ready_messages jsonb check (
    ready_messages is null
    or (jsonb_typeof(ready_messages) = 'array' and pg_column_size(ready_messages) <= 16384)
  );

-- Quem muda continua sendo só o dono, pela regra "dono altera a empresa".
grant update (ready_messages) on public.companies to authenticated;
