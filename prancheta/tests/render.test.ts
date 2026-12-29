import { describe, expect, it } from "vitest";
import blockTemplates from "../src/local/block-templates.json";
import { renderPage } from "../src/local/render";
import { templateGroups } from "../src/local/templates";

const body = (children: unknown[]) => [{ element: "body", children }];

describe("página final", () => {
	it("escreve o título sem deixar virar código", () => {
		const html = renderPage(body([]), { title: "<b>Oi</b>" });
		expect(html).toContain("<title>&#60;b&#62;Oi&#60;/b&#62;</title>");
	});

	it("separa os estilos do celular e põe o corpo quando falta", () => {
		const html = renderPage([{ element: "div", baseStyles: { width: "100%" }, mobileStyles: { width: "50%" } }]);
		expect(html).toContain("<body><div");
		expect(html).toContain("width: 100%;");
		expect(html).toMatch(/max-width: 576px\)[^}]*\{ width: 50%; \}/);
	});

	it("leva as cores guardadas, com a versão escura", () => {
		const html = renderPage(body([]), { tokens: [{ name: "cor", value: "#ffffff", dark_value: "#000000" }] });
		expect(html).toContain("--cor: light-dark(#ffffff, #000000);");
	});

	it("não deixa um estilo fechar a folha de estilos", () => {
		const html = renderPage(body([{ element: "div", baseStyles: { color: "red</style><script>alert(1)</script>" } }]));
		expect(html).not.toContain("<script>alert(1)");
	});

	it("pede a fonte escolhida", () => {
		const html = renderPage(body([{ element: "p", innerHTML: "Oi", baseStyles: { fontFamily: "Poppins" } }]));
		expect(html).toContain("fonts.googleapis.com/css?family=Poppins");
	});
});

describe("modelos prontos", () => {
	const pages = templateGroups.flatMap((group) => group.pages);

	it.each(pages.map((page) => [page.name, page] as const))("%s vira uma página", (_name, page) => {
		expect(renderPage(page.blocks)).toContain("<body");
	});

	it("não citam o projeto de origem nem levam ao GitHub", () => {
		expect(JSON.stringify([pages, blockTemplates])).not.toMatch(/frappe|github/i);
	});
});
