<template>
	<Button
		:variant="publishingEnabled ? 'subtle' : 'solid'"
		:size="size"
		:loading="working"
		:disabled="!pageId"
		:icon-left="iconOnly ? undefined : 'lucide-download'"
		:icon="iconOnly ? 'lucide-download' : undefined"
		:label="__('Download HTML')"
		:tooltip="__('Download the finished page as an HTML file')"
		@click="exportPage" />
</template>
<script setup lang="ts">
import { downloadPageHtml } from "@/local/files";
import { publishingEnabled } from "@/publicado/config";
import usePageStore from "@/stores/pageStore";
import { __ } from "@/translation";
import { toast } from "frappe-ui";
import { computed, ref } from "vue";
import { useRoute } from "vue-router";

defineProps<{ size?: "sm" | "md"; iconOnly?: boolean }>();

const route = useRoute();
const pageStore = usePageStore();
const pageId = computed(() => (route.params.pageId as string) || pageStore.selectedPage);
const working = ref(false);

const exportPage = async () => {
	working.value = true;
	try {
		// espera o que ainda está sendo salvo, para o arquivo sair completo
		await pageStore.waitTillPageIsSaved();
		if (!(await downloadPageHtml(pageId.value as string))) toast.error(__("Page not found"));
	} finally {
		working.value = false;
	}
};
</script>
