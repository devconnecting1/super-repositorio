// Mostra uma página publicada em /p/<endereço>.
import { publicPage, submitForm, type PublishedPage } from "./api";
import { FORM_MESSAGE, FORM_REPLY, withBridge } from "./bridge";
import { publishingEnabled } from "./config";
import { slugFromPath } from "./slug";

const root = document.getElementById("pagina")!;

function say(text: string) {
	root.textContent = text;
}

function show(slug: string, page: PublishedPage) {
	document.title = page.title;
	const frame = document.createElement("iframe");
	frame.title = page.title;
	// sem allow-same-origin: nada que a página rode alcança o que a Prancheta guarda neste endereço
	frame.setAttribute("sandbox", "allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms");
	frame.srcdoc = withBridge(page.html, location.origin);
	window.addEventListener("message", async (event) => {
		// um quadro isolado fala com a origem "null"
		if (event.origin !== "null" || event.source !== frame.contentWindow) return;
		if (event.data?.type !== FORM_MESSAGE) return;
		let reply = { ok: true, message: "Mensagem enviada. Obrigado!" };
		try {
			await submitForm(slug, event.data.fields);
		} catch (error) {
			const busy = String(error).includes("limite_de_respostas");
			reply = { ok: false, message: busy ? "Muitas mensagens agora. Tente mais tarde." : "Não deu para enviar. Tente de novo." };
		}
		frame.contentWindow?.postMessage({ type: FORM_REPLY, ...reply }, "*");
	});
	root.className = "";
	root.replaceChildren(frame);
}

async function open() {
	const slug = slugFromPath(location.pathname);
	if (!slug || !publishingEnabled) return say("Página não encontrada.");
	try {
		const page = await publicPage(slug);
		if (page) show(slug, page);
		else say("Página não encontrada.");
	} catch {
		say("Não deu para abrir a página agora. Tente de novo em instantes.");
	}
}

void open();
