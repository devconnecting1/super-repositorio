-- Exclusão definitiva da conta, pedida pela própria pessoa em Configurações > Segurança.
-- O servidor encerra a assinatura e apaga os arquivos antes; o banco apaga o resto numa transação só.

-- Comprovante de que a exclusão foi pedida: quando, por quem (dono ou convidado) e um resumo do e-mail,
-- que não mostra o endereço. Para conferir um caso: sha256 do e-mail em minúsculas.
create table public.account_deletions (
  id bigint generated always as identity primary key,
  company_id uuid not null,
  role text not null check (role in ('owner', 'member')),
  email_hash text not null check (char_length(email_hash) = 64),
  deleted_at timestamptz not null default now()
);

-- Sem regra de acesso: ninguém lê nem grava pelo site.
revoke all on public.account_deletions from anon, authenticated;
alter table public.account_deletions enable row level security;

-- Só o servidor, com a chave secreta, pode chamar. Ele confere a senha antes.
create function public.delete_account(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  company uuid;
  member_role text;
  people uuid[];
begin
  select m.company_id, m.role into company, member_role
  from public.company_members m where m.user_id = target;
  if company is null then
    raise exception 'conta sem empresa';
  end if;

  insert into public.account_deletions (company_id, role, email_hash)
  select company, member_role, encode(sha256(convert_to(lower(coalesce(u.email, '')), 'UTF8')), 'hex')
  from auth.users u where u.id = target;

  if member_role = 'owner' then
    -- Os acessos criados por convite só existem nesta empresa: saem junto.
    select array_agg(m.user_id) into people from public.company_members m where m.company_id = company;
    -- Apagar a empresa leva os cadastros, a equipe, os convites e as ligações (on delete cascade).
    delete from public.companies c where c.id = company;
    delete from auth.users u where u.id = any (people);
  else
    update public.clients c
    set responsible_id = (
      select m.user_id from public.company_members m where m.company_id = company and m.role = 'owner' limit 1
    )
    where c.company_id = company and c.responsible_id = target;
    delete from auth.users u where u.id = target;
  end if;
end;
$$;

revoke all on function public.delete_account(uuid) from public, anon, authenticated;
grant execute on function public.delete_account(uuid) to service_role;
