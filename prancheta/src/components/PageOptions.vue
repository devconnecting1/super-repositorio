<template>
	<div>
		<div class="flex flex-row flex-wrap gap-4">
			<BuilderInput
				:label="__('Page Title')"
				type="text"
				class="w-full text-sm [&>label]:w-[60%] [&>label]:min-w-[180px]"
				:modelValue="pageStore.activePage?.page_title"
				:disabled="builderStore.readOnlyMode"
				@update:modelValue="(val: string) => updateActivePage('page_title', val)" />
		</div>
	</div>
</template>
<script setup lang="ts">
import useBuilderStore from "@/stores/builderStore";
import usepageStore from "@/stores/pageStore";
import { __ } from "@/translation";
import { BuilderPage } from "@/types/doctypes";
import { useDebounceFn } from "@vueuse/core";

const builderStore = useBuilderStore();
const pageStore = usepageStore();

const debouncedUpdateActivePage = useDebounceFn((key: keyof BuilderPage, val: any) => {
	pageStore.updateActivePage(key, val);
}, 300);

const updateActivePage = (key: keyof BuilderPage, val: string) => {
	if (pageStore.activePage) {
		pageStore.activePage[key] = val as never;
	}
	debouncedUpdateActivePage(key, val);
};
</script>
