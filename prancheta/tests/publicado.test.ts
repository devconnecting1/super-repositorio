import { describe, expect, it } from "vitest";
import { withBridge } from "../src/publicado/bridge";
import { slugFromPath, slugFromText } from "../src/publicado/slug";
import { canvasAttributes, canvasTag } from "../src/utils/safeHtml";

describe("endereço", () => {
	it("sai do nome da página", () => {
		expect(slugFromText("  Estúdio Ipê: Página nova! ")).toBe("estudio-ipe-pagina-nova");
		expect(slugFromText("a".repeat(80))).toHaveLength(60);
		expect(slugFromText("!!!")).toBe("");
	});

	it("só é lido de /p/", () => {
		expect(slugFromPath("/p/estudio-ipe")).toBe("estudio-ipe");
		expect(slugFromPath("/p/estudio-ipe/")).toBe("estudio-ipe");
		for (const path of ["/p/", "/p/A", "/p/a/b", "/page/estudio-ipe"]) expect(slugFromPath(path)).toBeNull();
	});
});

describe("trecho da página publicada", () => {
	it("entra antes do fim do corpo e é um script válido", () => {
		const html = withBridge("<body><p></body></p></body>", "https://exemplo.example/</script>");
		expect(html.endsWith("</script></body>")).toBe(true);
		expect(html.match(/<\/script>/g)).toHaveLength(1);
		const code = html.slice(html.indexOf("<script>") + 8, html.lastIndexOf("</script>"));
		expect(() => new Function(code)).not.toThrow();
	});
});

describe("desenho do editor", () => {
	it("não deixa atributo que roda código", () => {
		const attributes = canvasAttributes({
			class: "a",
			href: " java\tscript:alert(1)",
			src: "data:image/png;base64,AA",
			action: "/contato",
			onerror: "alert(1)",
			onClick: "alert(1)",
			srcdoc: "<script></script>",
			innerHTML: "<img>",
			".innerHTML": "<img>",
		});
		expect(attributes).toEqual({ class: "a", src: "data:image/png;base64,AA", action: "/contato" });
	});

	it("troca as marcas que rodam código", () => {
		expect(canvasTag("SCRIPT")).toBe("div");
		expect(canvasTag("section")).toBe("section");
	});
});
