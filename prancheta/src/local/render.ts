// Monta o HTML final de uma página a partir dos blocos. É a versão para o navegador
// do que o servidor original fazia em Python: estilos por tela, componentes e fontes.
import type { Doc } from "./db";
import resetCss from "./page-reset.css?raw";

export type RenderBlock = Record<string, any>;

export type RenderContext = {
	/** bloco raiz de cada componente, pelo id */
	components?: Record<string, RenderBlock>;
	tokens?: Doc[];
	fonts?: Doc[];
	title?: string;
	description?: string;
	favicon?: string;
	language?: string;
	/** força o tema claro ou escuro na visualização */
	colorScheme?: "light" | "dark";
};

const TABLET_MAX = 1023;
const MOBILE_MAX = 576;
const TEXT_ELEMENTS = new Set(["span", "h1", "p", "b", "h2", "h3", "h4", "h5", "h6", "label", "a"]);
const VOID_ELEMENTS = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const SYSTEM_FONTS = new Set(
	["arial", "helvetica", "times new roman", "times", "courier new", "courier", "verdana", "georgia", "palatino", "garamond", "tahoma", "trebuchet ms", "impact", "comic sans ms", "system-ui", "sans-serif", "serif", "monospace", "ui-sans-serif", "ui-serif", "ui-monospace", "inherit", "initial", "unset", ""],
);
const WEIGHTS: Record<string, string> = { thin: "100", extralight: "200", light: "300", normal: "400", medium: "500", semibold: "600", bold: "700", extrabold: "800", black: "900" };

export const escapeHtml = (value: unknown) =>
	String(value ?? "").replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

/** `backgroundColor` vira `background-color`; `WebkitBackgroundClip` ganha o hífen da frente. */
export function toKebab(property: string) {
	if (property.startsWith("--")) return property;
	const kebab = property.replace(/(?<!^)(?=[A-Z])/g, "-").toLowerCase();
	return /^(webkit|moz|ms|o)-/.test(kebab) ? `-${kebab}` : kebab;
}

function cssValue(property: string, value: unknown) {
	let text = String(value);
	if (property === "fontFamily") text = text.trim().replace(/^['"]|['"]$/g, "").replace(/ /g, "\\ ");
	// um "</style>" dentro de um valor fecharia a folha de estilos no meio
	return text.replace(/</g, "\\3c ").replace(/[{}]/g, "");
}

function declarations(styles: Record<string, unknown>) {
	return Object.entries(styles)
		.filter(([key, value]) => value !== null && value !== undefined && value !== "" && !key.startsWith("__") && !key.includes(":"))
		.map(([key, value]) => `${toKebab(key)}: ${cssValue(key, value)};`)
		.join(" ");
}

function rules(className: string, styles: Record<string, unknown> = {}) {
	const output: string[] = [];
	const regular = declarations(styles);
	if (regular) output.push(`.${className} { ${regular} }`);
	for (const [key, value] of Object.entries(styles)) {
		if (!key.includes(":") || value === null || value === undefined || value === "") continue;
		const [state, property] = key.split(":", 2) as [string, string];
		output.push(`.${className}:${state.replace(/[^a-z-]/gi, "")} { ${toKebab(property)}: ${cssValue(property, value)}; }`);
	}
	return output.join("\n");
}

const media = (maxWidth: number, css: string) => (css ? `@media only screen and (max-width: ${maxWidth}px) { ${css} }` : "");

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value ?? null));

/** Junta o componente com o que a página mudou nele. */
export function extendBlock(base: RenderBlock, override: RenderBlock): RenderBlock {
	const block = clone(base);
	for (const key of ["baseStyles", "mobileStyles", "tabletStyles", "attributes", "customAttributes", "clientScript"]) {
		if (block[key] || override[key]) block[key] = { ...block[key], ...override[key] };
	}
	block.classes = [...(block.classes || []), ...(override.classes || [])];
	if (override.element) block.element = override.element;
	if (override.innerHTML) block.innerHTML = override.innerHTML;
	const children: RenderBlock[] = block.children || [];
	block.children = (override.children || []).map((child: RenderBlock) => {
		const match = children.find((item) => item.blockId === child.blockId || item.blockId === child.referenceBlockId);
		return match ? extendBlock(match, child) : child;
	});
	return block;
}

type State = {
	context: RenderContext;
	css: { base: string[]; tablet: string[]; mobile: string[] };
	fonts: Map<string, Set<string>>;
	scripts: Map<string, string>;
	nextId: number;
	depth: number;
};

function fontName(value: unknown, context: RenderContext): string {
	let font = String(value ?? "");
	const token = /^\s*var\(\s*--([^),\s]+)/.exec(font);
	if (token) font = String(context.tokens?.find((item) => item.name === token[1])?.value ?? "");
	return font.split(",")[0]!.trim().replace(/^['"]|['"]$/g, "");
}

function registerFont(state: State, family: string, weight: unknown) {
	if (SYSTEM_FONTS.has(family.toLowerCase())) return;
	const weights = state.fonts.get(family) ?? new Set(["400"]);
	const value = String(weight ?? "").toLowerCase();
	const numeric = WEIGHTS[value] ?? (/^[1-9]00$/.test(value) ? value : undefined);
	if (numeric) weights.add(numeric);
	state.fonts.set(family, weights);
}

function collectFonts(state: State, block: RenderBlock, inherited: string) {
	const layers = [block.baseStyles, block.mobileStyles, block.tabletStyles].filter(Boolean);
	const own = layers.map((styles) => styles.fontFamily).find(Boolean);
	const family = own ? fontName(own, state.context) : inherited;
	if (family) {
		for (const styles of layers) registerFont(state, family, styles.fontWeight);
	}
	for (const match of String(block.innerHTML ?? "").matchAll(/font-family:\s*([^;"]+)/g)) {
		registerFont(state, fontName(match[1], state.context), "400");
	}
	return family;
}

function attributeText(attributes: Record<string, unknown>) {
	return Object.entries(attributes)
		.filter(([key, value]) => /^[^\s"'<>/=]+$/.test(key) && value !== undefined && value !== null && value !== false)
		.map(([key, value]) => (value === true ? ` ${key}` : ` ${key}="${escapeHtml(value)}"`))
		.join("");
}

function resolve(block: RenderBlock, context: RenderContext): RenderBlock {
	const id = block.extendedFromComponent;
	const component = id ? context.components?.[id] : undefined;
	return component ? extendBlock(component, block) : block;
}

function renderBlock(source: RenderBlock, state: State, inheritedFont: string): string {
	// um componente que se usa dentro dele mesmo não pode travar a aba
	if (state.depth > 60) return "";
	const block = resolve(source, state.context);
	const original = block.originalElement || block.element || "div";
	const element = original === "p" || original === "__raw_html__" ? "div" : /^[a-z][a-z0-9-]*$/i.test(original) ? original : "div";

	const classes: string[] = [...(Array.isArray(block.classes) ? block.classes : String(block.classes || "").split(",").filter(Boolean))];
	if (TEXT_ELEMENTS.has(original)) classes.unshift("__text_block__");
	const { baseStyles, tabletStyles, mobileStyles } = block;
	const styled = [baseStyles, tabletStyles, mobileStyles].some((styles) => styles && Object.keys(styles).length);
	if (styled) {
		const className = `pr-${(state.nextId++).toString(36)}`;
		classes.unshift(className);
		state.css.base.push(rules(className, baseStyles));
		state.css.tablet.push(rules(className, tabletStyles));
		state.css.mobile.push(rules(className, mobileStyles));
	}
	const font = collectFonts(state, block, inheritedFont);

	const attributes: Record<string, unknown> = { ...block.attributes, ...block.customAttributes };
	const darkSrc = attributes.darkSrc as string | undefined;
	delete attributes.darkSrc;
	if (element === "img" && darkSrc && !attributes.src) attributes.src = darkSrc;
	if (classes.length) attributes.class = classes.join(" ");

	const script = block.clientScript?.js ?? block.blockClientScript;
	const style = block.clientScript?.css;
	let scriptTag = "";
	if (script) {
		const uid = `u${(state.nextId++).toString(36)}`;
		attributes["data-block-uid"] = uid;
		let name = state.scripts.get(script);
		if (!name) state.scripts.set(script, (name = `bloco_${state.scripts.size + 1}`));
		scriptTag = `<script>${name}.call(document.querySelector('[data-block-uid="${uid}"]'), {}, {});</script>`;
	}
	if (style) scriptTag += `<style>@scope { ${String(style).replace(/<\/style/gi, "<\\/style")} }</style>`;

	const open = `<${element}${attributeText(attributes)}>`;
	if (VOID_ELEMENTS.has(element)) {
		if (element === "img" && darkSrc && darkSrc !== attributes.src) {
			return `<picture style="display: contents;"><source srcset="${escapeHtml(darkSrc)}" media="(prefers-color-scheme: dark)">${open}</picture>`;
		}
		return open;
	}

	state.depth++;
	const children = (block.children || []).map((child: RenderBlock) => renderBlock(child, state, font)).join("");
	state.depth--;
	return `${open}${block.innerHTML ?? ""}${children}${scriptTag}</${element}>`;
}

export function parseBlocks(blocks: unknown): RenderBlock[] {
	const value = typeof blocks === "string" ? JSON.parse(blocks || "[]") : (blocks ?? []);
	return Array.isArray(value) ? value : [value];
}

function tokenCss(tokens: Doc[] = []) {
	const lines = tokens
		.filter((token) => token.value)
		.map((token) => {
			const value = token.dark_value && token.dark_value !== token.value ? `light-dark(${token.value}, ${token.dark_value})` : token.value;
			return `--${token.name}: ${cssValue("", value)};`;
		});
	return lines.length ? `:root { ${lines.join(" ")} }` : "";
}

function fontLinks(state: State) {
	const custom = state.context.fonts ?? [];
	const customCss: string[] = [];
	const links: string[] = [];
	for (const [family, weights] of state.fonts) {
		const own = custom.find((font) => font.font_name === family);
		if (own?.font_file) {
			customCss.push(`@font-face { font-family: "${cssValue("", family)}"; src: url("${cssValue("", own.font_file)}"); font-display: swap; }`);
			continue;
		}
		const name = encodeURIComponent(family).replace(/%20/g, "+");
		links.push(`<link rel="stylesheet" href="https://fonts.googleapis.com/css?family=${name}:${[...weights].sort().join(",")}&display=swap">`);
	}
	return { links: links.join("\n"), css: customCss.join("\n") };
}

export function renderPage(blocks: unknown, context: RenderContext = {}): string {
	const roots = parseBlocks(blocks);
	const state: State = {
		context,
		css: { base: [], tablet: [], mobile: [] },
		fonts: new Map(),
		scripts: new Map(),
		nextId: 1,
		depth: 0,
	};
	// o corpo do texto usa Inter quando o bloco não escolhe fonte
	registerFont(state, "Inter", "400");
	let content = roots.map((block) => renderBlock(block, state, "")).join("");
	if (!/^<body[\s>]/.test(content)) content = `<body>${content}</body>`;

	const globalScript = [...state.scripts]
		.map(([code, name]) => `async function ${name}(component_data, props) {${code.replace(/<\/script/gi, "<\\/script")}\n}`)
		.join("\n");
	if (globalScript) content = content.replace(/^<body[^>]*>/, (body) => `${body}<script>${globalScript}</script>`);

	const fonts = fontLinks(state);
	const rootStyles = roots[0]?.baseStyles || {};
	const background = rootStyles.background || rootStyles.backgroundImage || rootStyles.backgroundColor;
	const scheme = context.colorScheme;
	const css = [
		":root { color-scheme: light dark; background: white; color: black; }",
		':root[data-prefers-color-scheme="light"], :root[data-theme="light"] { color-scheme: light; }',
		':root[data-prefers-color-scheme="dark"], :root[data-theme="dark"] { color-scheme: dark; }',
		tokenCss(context.tokens),
		fonts.css,
		...state.css.base,
		media(TABLET_MAX, state.css.tablet.filter(Boolean).join("\n")),
		media(MOBILE_MAX, state.css.mobile.filter(Boolean).join("\n")),
		background ? `html, body { background: ${cssValue("background", background)}; }` : "",
	]
		.filter(Boolean)
		.join("\n");

	return `<!DOCTYPE html>
<html lang="${escapeHtml(context.language || "pt-BR")}"${scheme ? ` data-prefers-color-scheme="${scheme}"` : ""}>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(context.title || "Minha página")}</title>
${context.description ? `<meta name="description" content="${escapeHtml(context.description)}">` : ""}
${context.favicon ? `<link rel="icon" href="${escapeHtml(context.favicon)}">` : ""}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${fonts.links}
<style>${resetCss}</style>
<style>
${css}
</style>
</head>
${content}
</html>
`;
}
