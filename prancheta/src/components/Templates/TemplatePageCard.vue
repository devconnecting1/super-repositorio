<template>
	<div class="group flex w-full flex-col gap-2">
		<div
			class="relative cursor-pointer overflow-hidden rounded-6 border border-outline-gray-2 bg-surface-gray-2 p-1.5 shadow-sm transition duration-150 hover:border-outline-gray-3 hover:shadow-md"
			@click="$emit('select', page)">
			<PageThumb :html="templateHtml(page.name)" class="rounded-5" />
			<div
				class="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/40 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
				<Button size="sm" variant="solid" @click.stop="$emit('select', page)">
					{{ __("Use template") }}
				</Button>
				<Button size="sm" variant="subtle" @click.stop="$emit('preview', page)">{{ __("Preview") }}</Button>
			</div>
		</div>
		<div class="flex items-center justify-between gap-2 px-[2px]">
			<p class="text-sm-medium truncate text-ink-gray-7 group-hover:text-ink-gray-9">
				{{ page.page_title || page.name }}
			</p>
		</div>
	</div>
</template>
<script setup lang="ts">
import PageThumb from "@/components/PageThumb.vue";
import { templateHtml } from "@/local/files";
import { TemplatePageSummary } from "@/types/template";

defineProps<{
	page: TemplatePageSummary;
}>();

defineEmits(["select", "preview"]);
</script>
