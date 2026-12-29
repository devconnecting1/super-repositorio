import { templateGroups } from "@/data/webPage";

/** Deixa a lista de modelos pronta antes de o seletor abrir. */
export function prefetchTemplateGallery() {
	const idle = window.requestIdleCallback ?? ((task: () => void) => setTimeout(task, 200));
	idle(() => {
		if (!templateGroups.fetched && !templateGroups.loading) templateGroups.fetch();
	});
}
