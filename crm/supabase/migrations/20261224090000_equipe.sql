-- Um acesso por corretor: a equipe da empresa, os convites do dono e o responsável por cada pessoa.

-- Nome e e-mail de quem é da equipe, para a lista e o campo "Responsável". O painel não lê auth.users.
alter table public.company_members
  add column name text not null default '' check (char_length(name) <= 60),
  add column email text not null default '' check (char_length(email) <= 320);

update public.company_members m
set name = left(btrim(coalesce(u.raw_user_meta_data ->> 'name', '')), 60), email = coalesce(u.email, '')
from auth.users u
where u.id = m.user_id;

-- A empresa de quem entrou. Serve à regra abaixo: uma regra de company_members não pode consultar a própria tabela.
create function private.my_company() returns uuid
language sql stable security definer set search_path = '' as $$
  select m.company_id from public.company_members m where m.user_id = (select auth.uid());
$$;

revoke all on function private.my_company() from public, anon;
grant execute on function private.my_company() to authenticated;

-- Antes cada pessoa via só o próprio vínculo. Agora a equipe se vê; continua sem poder gravar nada aqui.
drop policy "cada pessoa vê o próprio vínculo" on public.company_members;
create policy "a equipe se vê" on public.company_members
for select to authenticated using (company_id = (select private.my_company()));

-- Convite: um link que serve uma vez, por 7 dias. Só o resumo do código fica guardado.
create table public.invites (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  token_hash text not null unique check (char_length(token_hash) = 64),
  name text not null check (char_length(name) between 1 and 60),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  used_at timestamptz
);

create index invites_company on public.invites (company_id, created_at desc);

revoke all on public.invites from anon, authenticated;
grant select, delete on public.invites to authenticated;
-- A validade e o uso não vêm do navegador.
grant insert (company_id, token_hash, name) on public.invites to authenticated;
-- A tela do convite, aberta sem login, é lida pelo servidor.
grant select on public.invites to service_role;
alter table public.invites enable row level security;

create policy "o dono cuida dos convites" on public.invites
for all to authenticated
using (company_id = (
  select m.company_id from public.company_members m where m.user_id = (select auth.uid()) and m.role = 'owner'
))
with check (company_id = (
  select m.company_id from public.company_members m where m.user_id = (select auth.uid()) and m.role = 'owner'
));

create policy "atraso: sem criar" on public.invites as restrictive for insert to authenticated
with check ((select private.overdue_days()) < 7);

-- Quem chega por convite entra na empresa de quem convidou; os outros continuam ganhando a própria empresa.
create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  company uuid;
  invite text := new.raw_user_meta_data ->> 'invite';
  person text := left(btrim(coalesce(new.raw_user_meta_data ->> 'name', '')), 60);
begin
  if invite is not null then
    update public.invites i set used_at = now()
    where i.token_hash = encode(sha256(convert_to(invite, 'UTF8')), 'hex') and i.used_at is null and i.expires_at > now()
    returning i.company_id into company;
    -- Convite vencido ou já usado não cria nada: nem conta, nem empresa.
    if company is null then
      raise exception 'convite inválido';
    end if;
    insert into public.company_members (company_id, user_id, role, name, email)
    values (company, new.id, 'member', person, coalesce(new.email, ''));
    return new;
  end if;

  insert into public.companies (name)
  values (coalesce(nullif(left(btrim(new.raw_user_meta_data ->> 'company'), 120), ''), 'Minha empresa'))
  returning id into company;

  insert into public.company_members (company_id, user_id, name, email)
  values (company, new.id, person, coalesce(new.email, ''));
  return new;
end;
$$;

-- Nome e e-mail trocados na conta aparecem na equipe.
create function private.sync_member() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.company_members
  set name = left(btrim(coalesce(new.raw_user_meta_data ->> 'name', '')), 60), email = coalesce(new.email, '')
  where user_id = new.id;
  return new;
end;
$$;

revoke all on function private.sync_member() from public, anon, authenticated;

create trigger on_auth_user_changed after update of raw_user_meta_data, email on auth.users
for each row
when (old.raw_user_meta_data is distinct from new.raw_user_meta_data or old.email is distinct from new.email)
execute function private.sync_member();

-- Responsável por cada pessoa. Sempre alguém da mesma empresa; quem sai deixa o campo vazio.
alter table public.clients add column responsible_id uuid;
alter table public.clients add constraint clients_responsible foreign key (company_id, responsible_id)
  references public.company_members (company_id, user_id) on delete set null (responsible_id);
create index clients_responsible on public.clients (responsible_id) where responsible_id is not null;

-- Quem já estava cadastrado fica com o dono da conta.
update public.clients c
set responsible_id = m.user_id
from public.company_members m
where m.company_id = c.company_id and m.role = 'owner';

-- Cadastro novo fica com quem cadastrou, a não ser que a tela escolha outra pessoa.
alter table public.clients alter column responsible_id set default auth.uid();
