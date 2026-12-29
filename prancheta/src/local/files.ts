// Baixar a página pronta e guardar/restaurar uma cópia de tudo.
import { database, ready } from "./index";
import { parseBlocks, renderPage, type RenderContext } from "./render";
import { findTemplate } from "./templates";

export function renderContext(): RenderContext {
	const components: NonNullable<RenderContext["components"]> = {};
	for (const component of database.all("Builder Component")) {
		components[component.name] = parseBlocks(component.block)[0]!;
	}
	return { components, tokens: database.all("Builder Token"), fonts: database.all("User Font") };
}

export function pageHtml(pageName: string, options: Partial<RenderContext> = {}) {
	const page = database.find("Builder Page", pageName);
	if (!page) return "";
	return renderPage(page.draft_blocks || page.blocks, {
		...renderContext(),
		title: page.page_title,
		description: page.meta_description,
		favicon: page.favicon,
		language: page.language,
		...options,
	});
}

export function templateHtml(templateName: string) {
	const template = findTemplate(templateName);
	return template ? renderPage(template.blocks, { title: template.page_title }) : "";
}

export const fileName = (title: unknown) =>
	String(title || "pagina")
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "") || "pagina";

function download(name: string, content: string, type: string) {
	const url = URL.createObjectURL(new Blob([content], { type }));
	const link = document.createElement("a");
	link.href = url;
	link.download = name;
	link.click();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadPageHtml(pageName: string) {
	await ready;
	const page = database.find("Builder Page", pageName);
	if (!page) return false;
	download(`${fileName(page.page_title)}.html`, pageHtml(pageName), "text/html");
	return true;
}

const BACKUP_DOCTYPES = ["Builder Page", "Builder Project Folder", "Builder Component", "Builder Token", "User Font", "Builder Client Script"];

export async function downloadBackup() {
	await ready;
	const documents = BACKUP_DOCTYPES.flatMap((doctype) => database.all(doctype));
	download("prancheta-copia.json", JSON.stringify({ prancheta: 1, documents }), "application/json");
}

/** Junta a cópia ao que já existe; um item com o mesmo nome é substituído. */
export async function restoreBackup(file: File) {
	await ready;
	const data = JSON.parse(await file.text());
	if (data?.prancheta !== 1 || !Array.isArray(data.documents)) throw new Error("Este arquivo não é uma cópia da Prancheta");
	let restored = 0;
	for (const doc of data.documents) {
		if (!BACKUP_DOCTYPES.includes(doc?.doctype) || typeof doc.name !== "string") continue;
		await database.insert(doc.doctype, doc.name, doc);
		restored++;
	}
	return restored;
}
