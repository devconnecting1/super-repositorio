// A página publicada roda num quadro isolado, que não alcança o login nem os dados do editor.
// Este trecho, posto dentro dela, abre os links em outra aba e entrega os formulários
// para quem está mostrando a página.
export const FORM_MESSAGE = "prancheta:formulario";
export const FORM_REPLY = "prancheta:resposta";

const script = (origin: string) => `(() => {
	const owner = ${JSON.stringify(origin).replace(/</g, "\\u003c")};
	let waiting = null;
	document.addEventListener("click", (event) => {
		const link = event.target.closest && event.target.closest("a[href]");
		if (!link || event.defaultPrevented) return;
		const href = link.getAttribute("href");
		if (href.startsWith("#")) {
			event.preventDefault();
			const target = document.getElementById(href.slice(1));
			if (target) target.scrollIntoView({ behavior: "smooth" });
			else if (href === "#") scrollTo({ top: 0, behavior: "smooth" });
			return;
		}
		link.setAttribute("target", "_blank");
		link.setAttribute("rel", "noopener noreferrer");
	});
	document.addEventListener("submit", (event) => {
		const form = event.target;
		if (event.defaultPrevented) return;
		if (form.getAttribute("action")) return void form.setAttribute("target", "_blank");
		event.preventDefault();
		if (waiting) return;
		const fields = {};
		for (const field of Array.from(form.elements).slice(0, 30)) {
			if (["submit", "button", "reset", "image", "file", "password", "fieldset"].includes(field.type)) continue;
			if ((field.type === "checkbox" || field.type === "radio") && !field.checked) continue;
			const name = field.name || field.id || field.getAttribute("aria-label") || field.placeholder || field.type;
			const value = String(field.value).trim().slice(0, 2000);
			if (value) fields[name.slice(0, 60)] = value;
		}
		if (!Object.keys(fields).length) return;
		waiting = form;
		parent.postMessage({ type: "${FORM_MESSAGE}", fields }, owner);
	});
	addEventListener("message", (event) => {
		if (event.origin !== owner || event.source !== parent) return;
		if (!event.data || event.data.type !== "${FORM_REPLY}" || !waiting) return;
		let note = waiting.querySelector("[data-prancheta-aviso]");
		if (!note) {
			note = document.createElement("p");
			note.setAttribute("data-prancheta-aviso", "");
			note.setAttribute("role", "status");
			note.style.cssText = "width:100%;margin:12px 0 0;font:inherit";
			waiting.append(note);
		}
		note.textContent = event.data.message;
		if (event.data.ok) waiting.reset();
		waiting = null;
	});
})();`;

export function withBridge(html: string, origin: string) {
	const tag = `<script>${script(origin)}</script>`;
	const end = html.lastIndexOf("</body>");
	return end < 0 ? html + tag : html.slice(0, end) + tag + html.slice(end);
}
