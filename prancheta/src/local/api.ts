// Responde no navegador as chamadas que o editor fazia ao servidor.
import { LocalDatabase, randomId, type Doc } from "./db";
import { listDocs, matches, toConditions, type ListParams } from "./query";
import { findTemplate, templateGroups } from "./templates";

export class ApiError extends Error {
	constructor(
		message: string,
		readonly status = 417,
		readonly type = "ValidationError",
	) {
		super(message);
	}
}

type Params = Record<string, any>;

const PAGE = "Builder Page";
const SINGLES = new Set(["Builder Settings", "Website Settings"]);
const JSON_FIELDS = ["blocks", "draft_blocks", "block"];

/** O editor às vezes manda os blocos como objeto; o banco sempre guarda texto. */
function serialize(values: Doc) {
	const copy = { ...values };
	for (const field of JSON_FIELDS) {
		if (copy[field] !== undefined && copy[field] !== null && typeof copy[field] !== "string") {
			copy[field] = JSON.stringify(copy[field]);
		}
	}
	return copy;
}

export function createApi(database: LocalDatabase) {
	function get(doctype: string, name: string) {
		if (SINGLES.has(doctype)) return database.find(doctype, doctype) ?? { name: doctype, doctype };
		const doc = database.find(doctype, name);
		if (!doc) throw new ApiError(`Não encontrado: ${name}`, 404, "DoesNotExistError");
		return doc;
	}

	function uniqueName(doctype: string, wanted: string) {
		let name = wanted;
		for (let index = 2; database.find(doctype, name); index++) name = `${wanted} ${index}`;
		return name;
	}

	async function insert(values: Doc) {
		const { doctype, ...rest } = serialize(values);
		if (!doctype) throw new ApiError("Faltou o tipo do documento");
		if (doctype === PAGE) return insertPage(rest);
		const named: Record<string, string | undefined> = {
			"Builder Component": rest.component_id,
			"Block Template": rest.template_name,
			"User Font": rest.font_name,
			"Builder Project Folder": rest.folder_name,
		};
		const name = uniqueName(doctype, String(rest.name || named[doctype] || randomId("", 12)));
		if (doctype === "Builder Component") rest.component_id ||= name;
		if (doctype === "Builder Project Folder") rest.folder_name = name;
		return database.insert(doctype, name, rest);
	}

	async function insertPage(values: Doc) {
		const name = values.name && !database.find(PAGE, values.name) ? String(values.name) : randomId("pagina", 8);
		return database.insert(PAGE, name, {
			page_title: "Minha página",
			page_name: name,
			route: `paginas/${name}`,
			published: 0,
			staging: 0,
			is_template: 0,
			is_standard: 0,
			authenticated_access: 0,
			dynamic_route: 0,
			project_folder: "",
			client_scripts: [],
			...serialize(values),
		});
	}

	async function setValue({ doctype, name, fieldname, value }: Params) {
		const values = serialize(typeof fieldname === "string" ? { [fieldname]: value } : fieldname);
		if (SINGLES.has(doctype)) {
			return (await database.update(doctype, doctype, values)) ?? database.insert(doctype, doctype, values);
		}
		get(doctype, name);
		return database.update(doctype, name, values);
	}

	async function duplicatePage({ page_name }: Params) {
		const source = get(PAGE, page_name);
		const { name, creation, modified, route, page_name: _, ...copy } = source;
		return insertPage({ ...copy, page_title: `${source.page_title || "Minha página"} (cópia)` });
	}

	async function createFromTemplate({ template_page, project_folder }: Params) {
		const template = findTemplate(template_page);
		if (!template) throw new ApiError("Modelo não encontrado", 404, "DoesNotExistError");
		const page = await insertPage({
			page_title: template.page_title,
			draft_blocks: template.blocks,
			project_folder: project_folder || "",
		});
		return page.name;
	}

	async function importTemplateGroup({ template_group }: Params) {
		const group = templateGroups.find((item) => item.name === template_group);
		if (!group) throw new ApiError("Modelo não encontrado", 404, "DoesNotExistError");
		const folder = uniqueName("Builder Project Folder", group.title);
		await insert({ doctype: "Builder Project Folder", folder_name: folder });
		const pages: string[] = [];
		for (const page of group.pages) pages.push(await createFromTemplate({ template_page: page.name, project_folder: folder }));
		return { folder, pages };
	}

	const pagesIn = (folder: string) => database.all(PAGE).filter((page) => page.project_folder === folder);

	function componentUsage({ component_id }: Params) {
		const needle = `"extendedFromComponent":"${component_id}"`;
		const pages = database
			.all(PAGE)
			.filter((page) => String(page.draft_blocks || page.blocks || "").includes(needle))
			.map(({ name, page_name, page_title, route }) => ({ name, page_name, page_title, route }));
		return { count: pages.length, pages };
	}

	const methods: Record<string, (params: Params) => unknown> = {
		"frappe.client.has_permission": () => ({ has_permission: true }),
		"frappe.client.get": ({ doctype, name, filters }) => {
			if (name || SINGLES.has(doctype)) return get(doctype, name);
			const conditions = toConditions(filters);
			const found = database.all(doctype).find((doc) => conditions.every((condition) => matches(doc, condition)));
			return found ?? get(doctype, "");
		},
		"frappe.client.get_list": (params) => listDocs(database.all(params.doctype), params as ListParams),
		"frappe.client.get_count": (params) => listDocs(database.all(params.doctype), { filters: params.filters }).length,
		"frappe.client.insert": ({ doc }) => insert(typeof doc === "string" ? JSON.parse(doc) : doc),
		"frappe.client.set_value": setValue,
		"frappe.client.delete": async ({ doctype, name }) => {
			get(doctype, name);
			await database.remove(doctype, name);
		},
		"frappe.client.rename_doc": async ({ doctype, old_name, new_name }) => {
			if (database.find(doctype, new_name)) throw new ApiError("Já existe um item com esse nome");
			const renamed = await database.rename(doctype, old_name, new_name);
			if (doctype === "Builder Project Folder" && renamed) {
				await database.update(doctype, new_name, { folder_name: new_name });
				for (const page of pagesIn(old_name)) await database.update(PAGE, page.name, { project_folder: new_name });
			}
			return new_name;
		},
		"builder.api.delete_folder": async ({ folder_name }) => {
			for (const page of pagesIn(folder_name)) await database.update(PAGE, page.name, { project_folder: "" });
			await database.remove("Builder Project Folder", folder_name);
		},
		"builder.api.update_page_folder": async ({ pages, folder_name }) => {
			const names: string[] = typeof pages === "string" ? JSON.parse(pages) : pages;
			for (const name of names) await database.update(PAGE, name, { project_folder: folder_name || "" });
		},
		"builder.api.duplicate_page": duplicatePage,
		"builder.api.get_template_groups": () =>
			templateGroups.map(({ pages, ...group }) => ({
				...group,
				pages: pages.map(({ blocks, ...page }) => ({ ...page, template_group: group.name })),
			})),
		"builder.api.create_page_from_template": createFromTemplate,
		"builder.api.import_template_group": importTemplateGroup,
		"builder.api.get_component_data": () => ({}),
		"builder.api.sync_component": () => null,
		"builder.api.get_codemirror_completions": () => [],
		"builder.api.is_site_read_only": () => false,
		"builder.api.get_system_timezone": () => Intl.DateTimeFormat().resolvedOptions().timeZone,
		"builder.api.convert_to_webp": ({ image_url }) => image_url,
		"builder.builder.doctype.builder_settings.builder_settings.get_component_usage_count": componentUsage,
		"builder.ai.api.ai_setup_state": () => ({ configured: false }),
		"builder.ai.api.get_ai_models": () => [],
		// ninguém de fora acompanha a tela: o aviso é aceito e descartado
		"builder.ai.screen.share_screen": () => null,
		"frappe.desk.form.load.get_user_info_for_viewers": () => ({}),
	};

	// métodos de página que o editor chama; o resto (publicar, versões) não existe sem servidor
	const pageMethods: Record<string, unknown> = {
		get_page_data: {},
		get_outdated_component_pins: [],
		get_current_component_version: null,
	};

	/** Recebe o nome do método e os parâmetros; devolve o corpo que o servidor devolveria. */
	return async function call(method: string, params: Params = {}) {
		if (method === "run_doc_method") {
			if (!(params.method in pageMethods)) throw new ApiError("Isso precisa de um servidor e não existe na Prancheta");
			return { message: pageMethods[params.method], docs: [] };
		}
		const handler = methods[method];
		if (!handler) throw new ApiError("Isso precisa de um servidor e não existe na Prancheta", 404);
		const message = await handler(params);
		return { message: message === undefined ? null : structuredClone(message) };
	};
}

export type Api = ReturnType<typeof createApi>;
