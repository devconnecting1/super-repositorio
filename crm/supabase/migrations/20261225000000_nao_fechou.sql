-- "Não fechou": quem desistiu sai do funil com o motivo, sem ser apagado. Reabrir limpa os dois campos.
alter table public.clients
  add column lost_on date,
  add column lost_reason text not null default '' check (char_length(lost_reason) <= 60);
