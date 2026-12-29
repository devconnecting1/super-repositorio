-- Publicação de páginas e respostas de formulário da Prancheta.
-- Só quem está em `publishers` publica. Essa tabela não tem política de escrita:
-- só o painel do Supabase (ou SQL como dono) libera alguém.

create table public.publishers (
	user_id uuid primary key references auth.users (id) on delete cascade,
	created_at timestamptz not null default now()
);

create table public.pages (
	slug text primary key check (slug ~ '^[a-z0-9]([a-z0-9-]{0,58}[a-z0-9])?$'),
	owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
	source_page text not null check (char_length(source_page) between 1 and 140),
	title text not null check (char_length(title) between 1 and 200),
	html text not null check (octet_length(html) <= 3000000),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create index pages_owner_id_idx on public.pages (owner_id);

create table public.form_submissions (
	id bigint generated always as identity primary key,
	slug text not null references public.pages (slug) on delete cascade on update cascade,
	data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 8000),
	created_at timestamptz not null default now()
);

create index form_submissions_slug_created_idx on public.form_submissions (slug, created_at desc);

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = ''
as $$
begin
	new.updated_at := now();
	return new;
end;
$$;

create trigger pages_touch_updated_at before update on public.pages
for each row execute function public.touch_updated_at();

alter table public.publishers enable row level security;
alter table public.pages enable row level security;
alter table public.form_submissions enable row level security;

revoke all on public.publishers, public.pages, public.form_submissions from anon, authenticated;
grant select on public.publishers to authenticated;
grant select, insert, update, delete on public.pages to authenticated;
grant select, delete on public.form_submissions to authenticated;

create policy "cada um vê a própria liberação" on public.publishers
	for select to authenticated using (user_id = (select auth.uid()));

create policy "dono vê as próprias páginas" on public.pages
	for select to authenticated using (owner_id = (select auth.uid()));

create policy "conta liberada publica" on public.pages
	for insert to authenticated with check (
		owner_id = (select auth.uid())
		and exists (select 1 from public.publishers p where p.user_id = (select auth.uid()))
	);

create policy "conta liberada atualiza" on public.pages
	for update to authenticated
	using (owner_id = (select auth.uid()))
	with check (
		owner_id = (select auth.uid())
		and exists (select 1 from public.publishers p where p.user_id = (select auth.uid()))
	);

create policy "dono tira do ar" on public.pages
	for delete to authenticated using (owner_id = (select auth.uid()));

create policy "dono lê as respostas" on public.form_submissions
	for select to authenticated using (
		exists (select 1 from public.pages p where p.slug = form_submissions.slug and p.owner_id = (select auth.uid()))
	);

create policy "dono apaga as respostas" on public.form_submissions
	for delete to authenticated using (
		exists (select 1 from public.pages p where p.slug = form_submissions.slug and p.owner_id = (select auth.uid()))
	);

-- O visitante lê uma página pelo endereço, sem poder listar as outras.
-- Tirar alguém de `publishers` também tira as páginas dele do ar.
create function public.public_page(page_slug text)
returns table (title text, html text)
language sql stable security definer set search_path = ''
as $$
	select p.title, p.html
	from public.pages p
	join public.publishers w on w.user_id = p.owner_id
	where p.slug = page_slug;
$$;

-- Resposta de formulário de uma página no ar, com limite de tamanho e de quantidade.
create function public.submit_form(page_slug text, fields jsonb)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
	if not exists (select 1 from public.public_page(page_slug)) then
		raise exception 'pagina_nao_encontrada';
	end if;
	-- um envio por vez em cada página, para o limite valer
	perform pg_advisory_xact_lock(hashtext(page_slug));
	if (select count(*) from public.form_submissions s where s.slug = page_slug and s.created_at > now() - interval '1 hour') >= 30
		or (select count(*) from public.form_submissions s where s.slug = page_slug) >= 1000 then
		raise exception 'limite_de_respostas';
	end if;
	insert into public.form_submissions (slug, data) values (page_slug, fields);
end;
$$;

revoke all on function public.public_page(text), public.submit_form(text, jsonb) from public;
grant execute on function public.public_page(text), public.submit_form(text, jsonb) to anon, authenticated;
revoke all on function public.touch_updated_at() from public, anon, authenticated;
