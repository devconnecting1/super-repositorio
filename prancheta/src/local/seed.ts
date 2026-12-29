// O que já vem pronto na primeira visita: blocos, ajustes e uma página de exemplo.
import blockTemplates from "./block-templates.json";
import type { LocalDatabase } from "./db";
import { templateGroups } from "./templates";

/** Suba este número quando os blocos prontos mudarem, para quem já visitou receber os novos. */
export const SEED_VERSION = 1;

export async function seed(database: LocalDatabase) {
	const state = database.find("Builder Settings", "Builder Settings");
	if (state?.seed_version === SEED_VERSION) return;

	for (const template of blockTemplates) {
		await database.insert("Block Template", template.name, { ...template, preview: "" });
	}

	if (!state) {
		await database.insert("Builder Settings", "Builder Settings", {
			// scripts de bloco só rodam na visualização, nunca na tela de edição
			execute_block_scripts_in_editor: "Don't Execute",
			restrict_click_handlers: 1,
			seed_version: SEED_VERSION,
		});
		await database.insert("Website Settings", "Website Settings", {});
		const example = templateGroups.find((group) => group.name === "estudio")!.pages[0]!;
		await database.insert("Builder Page", "pagina-exemplo", {
			page_title: "Exemplo: Estúdio Ipê",
			page_name: "pagina-exemplo",
			route: "paginas/pagina-exemplo",
			draft_blocks: JSON.stringify(example.blocks),
			published: 0,
			staging: 0,
			is_template: 0,
			is_standard: 0,
			authenticated_access: 0,
			dynamic_route: 0,
			project_folder: "",
			client_scripts: [],
		});
	} else {
		await database.update("Builder Settings", "Builder Settings", { seed_version: SEED_VERSION });
	}
}
