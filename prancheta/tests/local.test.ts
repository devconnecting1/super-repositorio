import { describe, expect, it } from "vitest";
import { createApi } from "../src/local/api";
import { LocalDatabase, memoryPersistence } from "../src/local/db";
import { listDocs } from "../src/local/query";
import { templateGroups } from "../src/local/templates";

async function setup() {
	const database = new LocalDatabase(memoryPersistence());
	await database.load();
	const call = createApi(database);
	const message = async (method: string, params: Record<string, unknown> = {}) => (await call(method, params)).message as any;
	const newPage = (values: Record<string, unknown> = {}) =>
		message("frappe.client.insert", { doc: { doctype: "Builder Page", ...values } });
	return { database, call, message, newPage };
}

describe("banco no navegador", () => {
	it("continua lá depois de recarregar", async () => {
		const storage = memoryPersistence();
		const first = new LocalDatabase(storage);
		await first.insert("Builder Page", "a", { page_title: "Primeira" });
		await first.rename("Builder Page", "a", "b");

		const second = new LocalDatabase(storage);
		await second.load();
		expect(second.all("Builder Page").map((doc) => [doc.name, doc.page_title])).toEqual([["b", "Primeira"]]);
	});
});

describe("listas", () => {
	const docs = [
		{ name: "1", title: "Padaria", published: 0, folder: "" },
		{ name: "2", title: "Estúdio", published: 1, folder: "Sites" },
		{ name: "3", title: "Oficina", published: 0, folder: "Sites" },
	];

	it("filtra, ordena e corta", () => {
		const rows = listDocs(docs, { filters: { folder: "Sites" }, order_by: "title asc", limit: 1, fields: ["title"] });
		expect(rows).toEqual([{ title: "Estúdio" }]);
	});

	it("aceita os filtros em lista e a busca por parte do texto", () => {
		const rows = listDocs(docs, { filters: [["title", "like", "%ina%"]], or_filters: { published: false } });
		expect(rows.map((doc) => doc.name)).toEqual(["3"]);
	});
});

describe("chamadas do editor", () => {
	it("cria página com os valores padrão e guarda os blocos como texto", async () => {
		const { message, newPage } = await setup();
		const page = await newPage();
		expect(page.page_title).toBe("Minha página");
		expect(page.route).toBe(`paginas/${page.name}`);

		await message("frappe.client.set_value", {
			doctype: "Builder Page",
			name: page.name,
			fieldname: { page_title: "Nova", draft_blocks: [{ element: "div" }] },
		});
		const saved = await message("frappe.client.get", { doctype: "Builder Page", name: page.name });
		expect(saved.page_title).toBe("Nova");
		expect(JSON.parse(saved.draft_blocks)).toEqual([{ element: "div" }]);
	});

	it("duplica, move para pasta e apaga a pasta sem apagar as páginas", async () => {
		const { database, message, newPage } = await setup();
		const page = await newPage({ page_title: "Cardápio" });
		const copy = await message("builder.api.duplicate_page", { page_name: page.name });
		expect(copy.page_title).toBe("Cardápio (cópia)");

		await message("frappe.client.insert", { doc: { doctype: "Builder Project Folder", folder_name: "Sites" } });
		await message("builder.api.update_page_folder", { pages: [page.name, copy.name], folder_name: "Sites" });
		await message("builder.api.delete_folder", { folder_name: "Sites" });
		expect(database.all("Builder Page").map((doc) => doc.project_folder)).toEqual(["", ""]);
		expect(database.all("Builder Project Folder")).toEqual([]);
	});

	it("cria uma página a partir de um modelo", async () => {
		const { database, message } = await setup();
		const name = await message("builder.api.create_page_from_template", {
			template_page: templateGroups[0]!.pages[0]!.name,
		});
		expect(JSON.parse(database.find("Builder Page", name)!.draft_blocks).length).toBeGreaterThan(0);
	});

	it("recusa o que só um servidor faria", async () => {
		const { call } = await setup();
		await expect(call("run_doc_method", { method: "publish" })).rejects.toThrow(/servidor/);
		await expect(call("builder.api.import_remote_assets")).rejects.toThrow(/servidor/);
	});
});
