<template>
	<div class="flex items-center gap-2">
		<Tooltip :text="__('Page Settings')" :hoverDelay="600" :offset="12">
			<Button variant="ghost" @click="openSettings" :icon="SettingsGearIcon"></Button>
		</Tooltip>
		<Tooltip :text="__('Preview')" :hoverDelay="0.6" arrow-class="mb-3">
			<Button variant="ghost" :icon="PlayIcon" :label="__('Preview')" @click="openPreview"></Button>
		</Tooltip>
	</div>
</template>
<script setup lang="ts">
import { __ } from "@/translation";
import PlayIcon from "@/components/Icons/Play.vue";
import SettingsGearIcon from "@/components/Icons/SettingsGear.vue";
import useBuilderStore from "@/stores/builderStore";
import usePageStore from "@/stores/pageStore";
import { Tooltip } from "frappe-ui";

const builderStore = useBuilderStore();
const pageStore = usePageStore();

const openSettings = (e: MouseEvent) => {
	(e.currentTarget as HTMLElement)?.blur();
	builderStore.showSettingsDialog = true;
};

const openPreview = () => {
	pageStore.savePage();
	pageStore.openPreview(pageStore.selectedPage as string);
};
</script>
