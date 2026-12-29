// As duas chamadas que o visitante faz, sem biblioteca, para a página publicada abrir rápido.
import { SUPABASE_KEY, SUPABASE_URL } from "./config";

export type PublishedPage = { title: string; html: string };

async function rpc(name: string, params: Record<string, unknown>) {
	const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
		method: "POST",
		headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
		body: JSON.stringify(params),
	});
	const data = await response.json().catch(() => null);
	if (!response.ok) throw new Error(data?.message || `erro ${response.status}`);
	return data;
}

export async function publicPage(slug: string): Promise<PublishedPage | null> {
	const rows: PublishedPage[] = await rpc("public_page", { page_slug: slug });
	return rows[0] ?? null;
}

export async function submitForm(slug: string, fields: Record<string, string>) {
	await rpc("submit_form", { page_slug: slug, fields });
}
