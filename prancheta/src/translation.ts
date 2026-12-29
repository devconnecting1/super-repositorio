import type { App } from "vue";
import { ptBR } from "./local/ptBR";

type Replacement = string | number | null | undefined;

// o dicionário vem junto no pacote, então __() funciona desde a primeira linha, sem servidor
export function __(source: string, replacements: Replacement[] = [], context?: string) {
	const translated = (context && ptBR[`${source}:${context}`]) || ptBR[source] || source;
	return translated.replace(/\{(\d+)\}/g, (match, index) => String(replacements[index] ?? match));
}

export default {
	install(app: App) {
		app.config.globalProperties.__ = __;
		window.__ = __;
	},
};

declare global {
	interface Window {
		__: typeof __;
	}
}

declare module "vue" {
	interface ComponentCustomProperties {
		__: typeof __;
	}
}
