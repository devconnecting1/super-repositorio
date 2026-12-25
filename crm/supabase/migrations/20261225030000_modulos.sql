-- Os módulos que a empresa desligou no menu. Só esconde: nada é apagado e as telas continuam abrindo.
alter table public.companies
  add column hidden_modules text[] not null default '{}' check (cardinality(hidden_modules) <= 40);

-- Quem muda continua sendo só o dono, pela regra "dono altera a empresa".
grant update (hidden_modules) on public.companies to authenticated;
