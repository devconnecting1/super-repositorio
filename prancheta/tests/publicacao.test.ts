// As regras de acesso da migração, num Postgres que roda dentro do teste.
import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

// o mínimo do Supabase que a migração usa, com as permissões largas que ele dá por padrão
const SUPABASE = `
create role anon;
create role authenticated;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$
	select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant usage on schema auth to anon, authenticated;
grant usage on schema public to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
`;

const OWNER = "00000000-0000-0000-0000-000000000001";
const PUBLISHER = "00000000-0000-0000-0000-000000000002";
const STRANGER = "00000000-0000-0000-0000-000000000003";

let db: PGlite;

async function as(user: string | null, sql: string, params: unknown[] = []) {
	await db.query("select set_config('request.jwt.claim.sub', $1, false)", [user ?? ""]);
	await db.exec(`set role ${user ? "authenticated" : "anon"}`);
	try {
		return (await db.query<Record<string, any>>(sql, params)).rows;
	} finally {
		await db.exec("reset role");
	}
}

const addPage = (user: string, slug: string) =>
	as(user, "insert into public.pages (slug, source_page, title, html) values ($1, 'p1', 'Título', '<p>oi</p>')", [slug]);
const publicPage = (slug: string) => as(null, "select * from public.public_page($1)", [slug]);
const send = (slug: string, fields: object = { nome: "Marina Duarte" }) =>
	as(null, "select public.submit_form($1, $2::jsonb)", [slug, JSON.stringify(fields)]);

beforeAll(async () => {
	db = new PGlite();
	await db.exec(SUPABASE);
	const folder = path.resolve(import.meta.dirname, "../supabase/migrations");
	for (const file of readdirSync(folder).sort()) await db.exec(readFileSync(path.join(folder, file), "utf8"));
	await db.query("insert into auth.users (id) values ($1), ($2), ($3)", [OWNER, PUBLISHER, STRANGER]);
	await db.query("insert into public.publishers (user_id) values ($1), ($2)", [OWNER, PUBLISHER]);
	await addPage(OWNER, "estudio-ipe");
}, 60_000);

describe("quem publica", () => {
	it("visitante não lê nem grava nas tabelas", async () => {
		for (const table of ["pages", "form_submissions", "publishers"]) {
			await expect(as(null, `select * from public.${table}`)).rejects.toThrow(/permission denied/);
		}
		await expect(
			as(null, "insert into public.pages (slug, source_page, title, html) values ('x', 'p', 't', 'h')"),
		).rejects.toThrow(/permission denied/);
	});

	it("conta não liberada não publica nem se libera", async () => {
		await expect(addPage(STRANGER, "intruso")).rejects.toThrow(/row-level security/);
		await expect(as(STRANGER, "insert into public.publishers (user_id) values ($1)", [STRANGER])).rejects.toThrow(
			/permission denied/,
		);
	});

	it("ninguém mexe na página dos outros", async () => {
		for (const other of [PUBLISHER, STRANGER]) {
			expect(await as(other, "select * from public.pages")).toEqual([]);
			expect(await as(other, "update public.pages set html = 'x' where slug = 'estudio-ipe' returning slug")).toEqual([]);
			expect(await as(other, "delete from public.pages where slug = 'estudio-ipe' returning slug")).toEqual([]);
		}
		await expect(addPage(PUBLISHER, "estudio-ipe")).rejects.toThrow(/duplicate key/);
		await expect(
			as(PUBLISHER, "insert into public.pages (slug, owner_id, source_page, title, html) values ('y', $1, 'p', 't', 'h')", [
				OWNER,
			]),
		).rejects.toThrow(/row-level security/);
	});

	it("o endereço só aceita letras, números e hífen", async () => {
		for (const slug of ["Maiúsculo", "com/barra", "-inicio", "a".repeat(61)]) {
			await expect(addPage(OWNER, slug)).rejects.toThrow(/check constraint/);
		}
	});

	it("visitante abre a página pelo endereço", async () => {
		expect(await publicPage("estudio-ipe")).toEqual([{ title: "Título", html: "<p>oi</p>" }]);
		expect(await publicPage("nao-existe")).toEqual([]);
	});
});

describe("respostas do formulário", () => {
	it("só o dono da página lê e apaga", async () => {
		await send("estudio-ipe");
		const rows = await as(OWNER, "select data from public.form_submissions where slug = 'estudio-ipe'");
		expect(rows).toEqual([{ data: { nome: "Marina Duarte" } }]);
		expect(await as(STRANGER, "select * from public.form_submissions")).toEqual([]);
		expect(await as(STRANGER, "delete from public.form_submissions returning id")).toEqual([]);
		await expect(
			as(STRANGER, "insert into public.form_submissions (slug, data) values ('estudio-ipe', '{}')"),
		).rejects.toThrow(/permission denied/);
	});

	it("recusa página inexistente, texto grande demais e excesso de envios", async () => {
		await expect(send("nao-existe")).rejects.toThrow(/pagina_nao_encontrada/);
		await expect(send("estudio-ipe", { texto: "a".repeat(9000) })).rejects.toThrow(/check constraint/);
		await addPage(OWNER, "lotada");
		for (let i = 0; i < 30; i++) await send("lotada");
		await expect(send("lotada")).rejects.toThrow(/limite_de_respostas/);
	});

	it("tirar a liberação tira as páginas do ar", async () => {
		await addPage(PUBLISHER, "temporaria");
		await db.query("delete from public.publishers where user_id = $1", [PUBLISHER]);
		expect(await publicPage("temporaria")).toEqual([]);
		await expect(send("temporaria")).rejects.toThrow(/pagina_nao_encontrada/);
	});
});
