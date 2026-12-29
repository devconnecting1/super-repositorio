// O editor mora no mesmo endereço do login de publicação, então o HTML dos blocos
// (colado, importado ou vindo de uma cópia) não pode rodar código dentro dele.
// Isto vale só para o desenho do editor: a página exportada ou publicada fica como está.
import DOMPurify from "dompurify";

export function canvasHtml(html: string) {
	return DOMPurify.sanitize(html, {
		ADD_TAGS: ["iframe", "use"],
		ADD_ATTR: ["allow", "allowfullscreen", "frameborder", "scrolling", "target"],
		// mantém o <style> que vem no começo do bloco
		FORCE_BODY: true,
	});
}

const BLOCKED_NAME = /^(on|\.|\^)|^(innerhtml|outerhtml|srcdoc)$/i;
const ADDRESS_NAME = /^(href|src|action|formaction|xlink:href)$/i;
const ADDRESS_PROTOCOLS = ["http:", "https:", "mailto:", "tel:", "data:", "blob:"];
const BLOCKED_TAGS = new Set(["script", "base", "meta", "object", "embed"]);

function safeAddress(value: string) {
	try {
		// o mesmo leitor de endereços do navegador, que ignora espaços e quebras no esquema
		return ADDRESS_PROTOCOLS.includes(new URL(value, "https://exemplo.invalid").protocol);
	} catch {
		return false;
	}
}

export function canvasAttributes<T extends Record<string, unknown>>(attributes: T) {
	return Object.fromEntries(
		Object.entries(attributes).filter(([name, value]) => {
			if (BLOCKED_NAME.test(name)) return false;
			return !ADDRESS_NAME.test(name) || value == null || safeAddress(String(value));
		}),
	) as T;
}

export const canvasTag = (tag: string) => (BLOCKED_TAGS.has(tag.toLowerCase()) ? "div" : tag);

/** Lê o HTML num documento à parte, onde nada carrega nem roda. */
export const inertBody = (html: string) => new DOMParser().parseFromString(html, "text/html").body;
