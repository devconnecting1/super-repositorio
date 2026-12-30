// Publicação no Supabase, do lado do editor. A biblioteca só é baixada quando
// alguém abre a janela de publicar.
import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "@/publicado/config";

export type Account = { email: string; allowed: boolean };
export type Published = { slug: string; title: string; source_page: string; updated_at: string };
export type FormResponse = { id: number; data: Record<string, string>; created_at: string };
export type Draft = { slug: string; title: string; html: string; sourcePage: string };

let client: Promise<SupabaseClient> | null = null;
const supabase = () =>
	(client ??= import("@supabase/supabase-js").then(({ createClient }) =>
		createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { storageKey: "prancheta-sessao" } }),
	));

export function friendlyError(error: Pick<PostgrestError, "code">) {
	if (error.code === "23505") return "Esse endereço já está em uso. Escolha outro.";
	if (error.code === "42501") return "Sua conta não está liberada para publicar.";
	if (error.code === "23514") return "A página passou do limite de 3 MB. Diminua as imagens.";
	return "Não deu certo. Tente de novo em instantes.";
}

function unwrap<T>({ data, error }: { data: T; error: PostgrestError | null }): T {
	if (error) throw new Error(friendlyError(error));
	return data;
}

export async function currentAccount(): Promise<Account | null> {
	const db = await supabase();
	const { data } = await db.auth.getSession();
	if (!data.session) return null;
	const row = unwrap(await db.from("publishers").select("user_id").maybeSingle());
	return { email: data.session.user.email ?? "", allowed: Boolean(row) };
}

export async function signIn(email: string, password: string) {
	const db = await supabase();
	const { error } = await db.auth.signInWithPassword({ email, password });
	if (error) throw new Error("Não deu para entrar. Confira o e-mail e a senha.");
}

export async function signOut() {
	const db = await supabase();
	await db.auth.signOut({ scope: "local" });
}

export async function listPublished(): Promise<Published[]> {
	const db = await supabase();
	const rows = unwrap(
		await db.from("pages").select("slug,title,source_page,updated_at").order("updated_at", { ascending: false }),
	);
	return rows ?? [];
}

/** `replacing` é o endereço que já está no ar e vai receber esta página. */
export async function publish({ slug, title, html, sourcePage }: Draft, replacing?: string) {
	const db = await supabase();
	const values = { slug, title: title.slice(0, 200) || "Página", html, source_page: sourcePage.slice(0, 140) };
	if (!replacing) {
		unwrap(await db.from("pages").insert(values));
		return;
	}
	const rows = unwrap(await db.from("pages").update(values).eq("slug", replacing).select("slug"));
	if (!rows?.length) throw new Error("Esse endereço não está mais no ar. Publique de novo.");
}

export async function unpublish(slug: string) {
	const db = await supabase();
	unwrap(await db.from("pages").delete().eq("slug", slug));
}

export async function listResponses(slug: string): Promise<FormResponse[]> {
	const db = await supabase();
	const rows = unwrap(
		await db
			.from("form_submissions")
			.select("id,data,created_at")
			.eq("slug", slug)
			.order("created_at", { ascending: false })
			.limit(100),
	);
	return rows ?? [];
}

export async function deleteResponse(id: number) {
	const db = await supabase();
	unwrap(await db.from("form_submissions").delete().eq("id", id));
}
