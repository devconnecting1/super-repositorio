// O pedaço do endereço depois de /p/. A mesma regra está na migração do Supabase.
export const SLUG = /^[a-z0-9]([a-z0-9-]{0,58}[a-z0-9])?$/;

export const slugFromText = (text: string) =>
	text
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+/, "")
		.slice(0, 60)
		.replace(/-+$/, "");

export function slugFromPath(pathname: string) {
	const slug = /^\/p\/([^/]+)\/?$/.exec(pathname)?.[1] ?? "";
	return SLUG.test(slug) ? slug : null;
}
