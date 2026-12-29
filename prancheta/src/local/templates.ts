// Modelos de página prontos, com marcas e pessoas fictícias brasileiras.
// Os links de WhatsApp usam um número que não existe, para ninguém chamar um estranho.
import type { RenderBlock } from "./render";

type Styles = Record<string, string | number>;
type Options = {
	name?: string;
	html?: string;
	base?: Styles;
	tablet?: Styles;
	mobile?: Styles;
	attributes?: Record<string, string>;
	children?: RenderBlock[];
};

const EXAMPLE_WHATSAPP = "https://wa.me/5500000000000";

/** Cada página recebe os próprios ids de bloco. */
function builder(prefix: string) {
	let next = 0;
	const block = (element: string, options: Options = {}): RenderBlock => ({
		blockId: `${prefix}${(next++).toString(36)}`,
		element,
		blockName: options.name,
		attributes: options.attributes ?? {},
		baseStyles: options.base ?? {},
		mobileStyles: options.mobile ?? {},
		tabletStyles: options.tablet ?? {},
		innerHTML: options.html,
		children: options.children ?? [],
	});
	const text = (element: string, content: string, base: Styles, mobile?: Styles) =>
		block(element, { html: content, base: { width: "fit-content", height: "fit-content", lineHeight: "1.4", ...base }, mobile });
	const box = (name: string, base: Styles, children: RenderBlock[], extra: Options = {}) =>
		block("div", {
			name,
			...extra,
			base: { display: "flex", flexDirection: "column", flexShrink: 0, ...base },
			children,
		});
	const button = (label: string, href: string, base: Styles = {}) =>
		block("a", {
			name: "botão",
			html: label,
			attributes: { href },
			base: {
				background: "#14532d",
				borderRadius: "10px",
				color: "#ffffff",
				display: "flex",
				justifyContent: "center",
				fontSize: "16px",
				fontWeight: "600",
				lineHeight: "1.4",
				paddingBottom: "12px",
				paddingLeft: "22px",
				paddingRight: "22px",
				paddingTop: "12px",
				textDecoration: "none",
				width: "fit-content",
				...base,
			},
		});
	const body = (base: Styles, children: RenderBlock[]): RenderBlock => ({
		blockId: "root",
		element: "div",
		originalElement: "body",
		attributes: {},
		baseStyles: { display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0, flexWrap: "nowrap", ...base },
		mobileStyles: {},
		tabletStyles: {},
		children,
	});
	return { block, text, box, button, body };
}

const section = { width: "100%", maxWidth: "1080px", paddingLeft: "24px", paddingRight: "24px" };
const inColumns: Styles = { flexDirection: "row", gap: "16px", width: "100%" };
const stacked: Styles = { flexDirection: "column" };

function bio(): RenderBlock {
	const { text, box, button, block, body } = builder("bio");
	const link = (label: string, href: string, base: Styles = {}) =>
		button(label, href, { width: "100%", background: "#ffffff", color: "#14532d", borderColor: "#cfe0d5", borderStyle: "solid", borderWidth: "1px", ...base });
	return body({ background: "#f1f6f2", minHeight: "100vh", justifyContent: "center", fontFamily: "Inter" }, [
		box("cartão", { alignItems: "center", gap: "14px", width: "100%", maxWidth: "420px", paddingTop: "48px", paddingBottom: "48px", paddingLeft: "20px", paddingRight: "20px" }, [
			block("div", {
				name: "monograma",
				html: "MD",
				base: { alignItems: "center", background: "#14532d", borderRadius: "999px", color: "#ffffff", display: "flex", fontSize: "30px", fontWeight: "700", height: "96px", justifyContent: "center", width: "96px" },
			}),
			text("h1", "Marina Duarte", { color: "#0f2419", fontSize: "26px", fontWeight: "700" }),
			text("p", "Fotógrafa de família e pequenos negócios em Nova Iguaçu.", { color: "#4b6355", fontSize: "15px", textAlign: "center" }),
			box("links", { gap: "10px", width: "100%", marginTop: "10px" }, [
				link("Pedir orçamento pelo WhatsApp", EXAMPLE_WHATSAPP, { background: "#14532d", color: "#ffffff" }),
				link("Ver os últimos ensaios", "#ensaios"),
				link("Preços e prazos", "#precos"),
			]),
			text("p", "marina@estudioduarte.example", { color: "#6b8274", fontSize: "13px", marginTop: "16px" }),
		]),
	]);
}

function studio(): RenderBlock {
	const { text, box, button, body } = builder("est");
	const service = (title: string, description: string) =>
		box("serviço", { flexShrink: 1, minWidth: 0, background: "#ffffff", borderRadius: "14px", gap: "8px", paddingTop: "24px", paddingBottom: "24px", paddingLeft: "22px", paddingRight: "22px", width: "100%" }, [
			text("h3", title, { color: "#171717", fontSize: "19px", fontWeight: "600" }),
			text("p", description, { color: "#525252", fontSize: "15px" }),
		]);
	return body({ background: "#fafaf7", fontFamily: "Inter" }, [
		box("menu", { ...section, flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: "22px", paddingBottom: "22px" }, [
			text("p", "Estúdio Ipê", { color: "#14532d", fontSize: "19px", fontWeight: "700" }),
			button("Falar com a gente", EXAMPLE_WHATSAPP, { fontSize: "14px", paddingTop: "8px", paddingBottom: "8px", paddingLeft: "14px", paddingRight: "14px" }),
		]),
		box("abertura", { ...section, alignItems: "center", gap: "18px", paddingTop: "96px", paddingBottom: "96px" }, [
			text("h1", "Marcas e páginas para quem vende no bairro", { color: "#0f2419", fontSize: "52px", fontWeight: "800", lineHeight: "1.1", textAlign: "center", maxWidth: "760px" }, { fontSize: "34px" }),
			text("p", "Criamos o logotipo, o cardápio e a página do seu negócio, prontos para mandar no WhatsApp.", { color: "#4b5563", fontSize: "18px", textAlign: "center", maxWidth: "560px" }),
			button("Pedir um orçamento", EXAMPLE_WHATSAPP, { marginTop: "8px" }),
		]),
		box("serviços", { background: "#eef3ee", alignItems: "center", width: "100%", paddingTop: "64px", paddingBottom: "64px" }, [
			box("colunas", { ...section, ...inColumns }, [
				service("Identidade", "Nome, cores e logotipo que funcionam na fachada e no celular."),
				service("Cardápio e catálogo", "Seus produtos organizados, com preço e foto, fáceis de atualizar."),
				service("Página na internet", "Um endereço para o cliente ver o trabalho e chamar você."),
			], { mobile: stacked }),
		]),
		box("depoimento", { ...section, alignItems: "center", gap: "12px", paddingTop: "72px", paddingBottom: "72px" }, [
			text("p", "“Os pedidos aumentaram porque agora o cliente acha o cardápio sozinho.”", { color: "#0f2419", fontSize: "24px", textAlign: "center", maxWidth: "640px" }, { fontSize: "20px" }),
			text("p", "Rafael Nogueira, Padaria Sol Nascente", { color: "#6b7280", fontSize: "14px" }),
		]),
		box("rodapé", { background: "#14532d", alignItems: "center", width: "100%", paddingTop: "28px", paddingBottom: "28px" }, [
			text("p", "© Estúdio Ipê · contato@estudioipe.example", { color: "#dcfce7", fontSize: "13px" }),
		]),
	]);
}

function menu(): RenderBlock {
	const { text, box, button, body } = builder("pad");
	const item = (name: string, description: string, price: string) =>
		box("item", { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: "16px", width: "100%", borderBottomColor: "#ecdcc3", borderBottomStyle: "solid", borderBottomWidth: "1px", paddingTop: "16px", paddingBottom: "16px" }, [
			box("descrição", { gap: "2px" }, [
				text("h3", name, { color: "#3b2410", fontSize: "17px", fontWeight: "600" }),
				text("p", description, { color: "#8a6a48", fontSize: "14px" }),
			]),
			text("p", price, { color: "#92400e", fontSize: "17px", fontWeight: "700", whiteSpace: "nowrap" }),
		]);
	return body({ background: "#fdf8ef", fontFamily: "Inter" }, [
		box("capa", { background: "#92400e", alignItems: "center", gap: "8px", width: "100%", paddingTop: "56px", paddingBottom: "56px", paddingLeft: "24px", paddingRight: "24px" }, [
			text("h1", "Padaria Sol Nascente", { color: "#fff7ed", fontSize: "38px", fontWeight: "800", textAlign: "center" }, { fontSize: "30px" }),
			text("p", "Pão quente das 6h às 20h, de segunda a sábado", { color: "#fed7aa", fontSize: "15px", textAlign: "center" }),
		]),
		box("cardápio", { width: "100%", maxWidth: "620px", paddingTop: "32px", paddingBottom: "32px", paddingLeft: "24px", paddingRight: "24px" }, [
			item("Pão francês", "Saindo do forno a cada hora", "R$ 0,90"),
			item("Pão de queijo", "Porção com 6", "R$ 12,00"),
			item("Bolo de fubá", "Inteiro, com goiabada", "R$ 28,00"),
			item("Café coado", "Copo de 200 ml", "R$ 5,00"),
			item("Cesta de café da manhã", "Encomenda com um dia de antecedência", "R$ 89,00"),
		]),
		button("Pedir pelo WhatsApp", EXAMPLE_WHATSAPP, { background: "#92400e", marginBottom: "48px" }),
	]);
}

function services(): RenderBlock {
	const { text, box, button, body } = builder("ofi");
	const step = (number: string, title: string, description: string) =>
		box("passo", { flexShrink: 1, minWidth: 0, borderColor: "#dbe4ee", borderStyle: "solid", borderWidth: "1px", borderRadius: "14px", gap: "8px", width: "100%", paddingTop: "22px", paddingBottom: "22px", paddingLeft: "20px", paddingRight: "20px" }, [
			text("p", number, { color: "#1d4ed8", fontSize: "14px", fontWeight: "700" }),
			text("h3", title, { color: "#0f172a", fontSize: "18px", fontWeight: "600" }),
			text("p", description, { color: "#475569", fontSize: "15px" }),
		]);
	return body({ background: "#ffffff", fontFamily: "Inter" }, [
		box("abertura", { background: "#0f172a", alignItems: "center", gap: "16px", width: "100%", paddingTop: "88px", paddingBottom: "88px", paddingLeft: "24px", paddingRight: "24px" }, [
			text("p", "Jequitibá Assistência Técnica", { color: "#93c5fd", fontSize: "14px", fontWeight: "600" }),
			text("h1", "Seu computador funcionando sem você sair de casa", { color: "#f8fafc", fontSize: "44px", fontWeight: "800", lineHeight: "1.15", textAlign: "center", maxWidth: "720px" }, { fontSize: "30px" }),
			button("Chamar no WhatsApp", EXAMPLE_WHATSAPP, { background: "#2563eb", marginTop: "8px" }),
		]),
		box("como funciona", { ...section, alignItems: "center", gap: "24px", paddingTop: "64px", paddingBottom: "64px" }, [
			text("h2", "Como funciona", { color: "#0f172a", fontSize: "28px", fontWeight: "700" }),
			box("colunas", inColumns, [
				step("1", "Você conta o problema", "Uma mensagem com o que está acontecendo já basta para começar."),
				step("2", "A gente combina o valor", "Você sabe quanto vai pagar antes de qualquer serviço."),
				step("3", "Atendimento remoto ou na sua casa", "O que der para resolver pela internet é resolvido no mesmo dia."),
			], { mobile: stacked, tablet: stacked }),
		]),
	]);
}

type PageTemplate = { name: string; page_title: string; blocks: RenderBlock[] };
export type TemplateGroup = { name: string; title: string; description: string; categories: string[]; pages: PageTemplate[] };

const group = (name: string, title: string, description: string, category: string, root: RenderBlock): TemplateGroup => ({
	name,
	title,
	description,
	categories: [category],
	pages: [{ name: `${name}-inicio`, page_title: title, blocks: [root] }],
});

export const templateGroups: TemplateGroup[] = [
	group("link-da-bio", "Link da bio", "Uma coluna com seus links, para o perfil das redes sociais.", "Pessoal", bio()),
	group("estudio", "Página de estúdio", "Abertura, serviços, depoimento e rodapé.", "Negócios", studio()),
	group("cardapio", "Cardápio", "Lista de produtos com preço e pedido pelo WhatsApp.", "Negócios", menu()),
	group("assistencia", "Prestador de serviço", "Chamada principal e o passo a passo do atendimento.", "Serviços", services()),
];

export const findTemplate = (name: string) =>
	templateGroups.flatMap((item) => item.pages).find((page) => page.name === name);
