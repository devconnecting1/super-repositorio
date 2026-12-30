import vue from "@vitejs/plugin-vue";
import frappeui from "frappe-ui/vite";
import path from "node:path";
import { defineConfig } from "vite";

const src = path.resolve(import.meta.dirname, "src");

export default defineConfig({
	define: {
		__VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false,
	},
	plugins: [
		// só os ícones e os atalhos de importação: não há servidor para configurar
		frappeui({ lucideIcons: true, frappeProxy: false, jinjaBootData: false, buildConfig: false, codeLanguages: false }),
		vue(),
	],
	build: {
		chunkSizeWarningLimit: 3000,
		target: "es2022",
		rolldownOptions: {
			// p.html mostra as páginas publicadas, sem carregar o editor
			input: {
				main: path.resolve(import.meta.dirname, "index.html"),
				publicado: path.resolve(import.meta.dirname, "p.html"),
			},
		},
	},
	resolve: {
		dedupe: ["prosemirror-model", "prosemirror-view", "prosemirror-state", "prosemirror-transform"],
		alias: {
			"@framework/ui/telemetry": path.join(src, "local/telemetry.ts"),
			"@": src,
		},
	},
	optimizeDeps: {
		include: ["highlight.js/lib/core"],
	},
});
