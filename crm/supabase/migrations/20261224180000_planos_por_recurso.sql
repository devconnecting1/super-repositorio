-- O plano de quem assina e quantas pessoas ele permite. Só o servidor grava; a empresa só lê.

alter table public.subscriptions
  add column plan text check (plan in ('essencial', 'profissional', 'avancado', 'empresarial')),
  add column seats integer check (seats > 0);

-- Quem já tinha assinado: o plano sai do valor combinado ou do preço.
update public.subscriptions s set plan = 'empresarial'
where exists (select 1 from public.agreed_prices a where a.company_id = s.company_id);
-- Os preços antigos não tinham limite de pessoas: quem contratou assim continua sem.
update public.subscriptions set plan = 'essencial' where plan is null and value = 199;
update public.subscriptions set plan = 'profissional' where plan is null and value = 399;

-- O convite não entra quando o plano da empresa já está cheio.
create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  company uuid;
  invite text := new.raw_user_meta_data ->> 'invite';
  person text := left(btrim(coalesce(new.raw_user_meta_data ->> 'name', '')), 60);
  allowed integer;
begin
  if invite is not null then
    update public.invites i set used_at = now()
    where i.token_hash = encode(sha256(convert_to(invite, 'UTF8')), 'hex') and i.used_at is null and i.expires_at > now()
    returning i.company_id into company;
    -- Convite vencido ou já usado não cria nada: nem conta, nem empresa.
    if company is null then
      raise exception 'convite inválido';
    end if;
    -- A linha da assinatura fica presa até o fim: dois convites ao mesmo tempo não passam do limite.
    select s.seats into allowed from public.subscriptions s
    where s.company_id = company and s.asaas_subscription_id is not null
    for update;
    if allowed is not null and (select count(*) from public.company_members m where m.company_id = company) >= allowed then
      raise exception 'plano sem vaga';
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

-- Cada conta usa um segmento. O dono escolhe uma vez, a partir de "outro"; depois, só o servidor troca.
create function private.keep_segment() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' and old.segment <> 'outro' and new.segment is distinct from old.segment then
    raise exception 'segmento já escolhido';
  end if;
  return new;
end;
$$;

create trigger keep_segment before update of segment on public.companies
for each row execute function private.keep_segment();

grant update (segment) on public.companies to service_role;
