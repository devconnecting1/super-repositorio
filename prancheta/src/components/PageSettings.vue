<template>
	<div class="flex flex-col gap-4">
		<BuilderInput
			type="text"
			:label="__('Page Title')"
			:modelValue="page?.page_title"
			@update:modelValue="(value: string) => save('page_title', value)" />
		<BuilderInput
			type="text"
			:label="__('Description')"
			:modelValue="page?.meta_description"
			:description="__('Shown by search engines and when the link is shared')"
			@update:modelValue="(value: string) => save('meta_description', value)" />
		<BuilderInput
			type="text"
			:label="__('Icon address')"
			:modelValue="page?.favicon"
			:description="__('Address of a small image for the browser tab')"
			@update:modelValue="(value: string) => save('favicon', value)" />
	</div>
</template>
<script setup lang="ts">
import usePageStore from "@/stores/pageStore";
import { __ } from "@/translation";
import { BuilderPage } from "@/types/doctypes";
import { useDebounceFn } from "@vueuse/core";
import { computed } from "vue";

const pageStore = usePageStore();
const page = computed(() => pageStore.activePage);

const persist = useDebounceFn((key: keyof BuilderPage, value: string) => pageStore.updateActivePage(key, value), 300);
const save = (key: keyof BuilderPage, value: string) => {
	if (!pageStore.activePage) return;
	(pageStore.activePage as unknown as Record<string, string>)[key] = value;
	persist(key, value);
};
</script>
