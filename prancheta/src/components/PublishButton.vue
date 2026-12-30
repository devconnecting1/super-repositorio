<template>
	<template v-if="publishingEnabled">
		<Button
			variant="solid"
			icon-left="lucide-globe"
			label="Publicar"
			:disabled="!pageId"
			tooltip="Colocar a página no ar em um endereço"
			@click="open = true" />
		<Dialog v-model:open="open" title="Publicar página" size="lg">
			<PublishPanel v-if="open && pageId" :page-id="pageId" />
		</Dialog>
	</template>
</template>
<script setup lang="ts">
import PublishPanel from "@/components/PublishPanel.vue";
import { publishingEnabled } from "@/publicado/config";
import usePageStore from "@/stores/pageStore";
import { Button, Dialog } from "frappe-ui";
import { computed, ref } from "vue";
import { useRoute } from "vue-router";

const route = useRoute();
const pageStore = usePageStore();
const pageId = computed(() => (route.params.pageId as string) || pageStore.selectedPage || "");
const open = ref(false);
</script>
