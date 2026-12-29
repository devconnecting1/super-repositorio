<template>
	<Popover side="bottom" align="center" :offset="20" bare v-model:open="showPopover">
		<template #trigger>
			<div class="flex cursor-pointer items-center gap-2 p-2 text-ink-gray-8">
				<div class="flex h-6 items-center text-base text-ink-gray-6" v-if="!pageStore.activePage">
					{{ __("Loading...") }}
				</div>
				<div v-else class="flex items-center gap-1">
					<span
						class="max-w-48 truncate text-base text-ink-gray-8"
						:title="pageStore?.activePage?.page_title || __('My Page')">
						{{ pageStore?.activePage?.page_title || __("My Page") }}
					</span>
				</div>
			</div>
		</template>
		<template #default>
			<div
				class="flex w-72 flex-col gap-3 rounded-4 bg-surface-base p-4 shadow-lg"
				v-if="pageStore.activePage">
				<PageOptions></PageOptions>
			</div>
		</template>
	</Popover>
</template>
<script setup lang="ts">
import { __ } from "@/translation";
import PageOptions from "@/components/PageOptions.vue";
import useBuilderStore from "@/stores/builderStore";
import usePageStore from "@/stores/pageStore";
import { Popover } from "frappe-ui";
import { ref, watch } from "vue";

const pageStore = usePageStore();
const builderStore = useBuilderStore();
const showPopover = ref(false);

watch(
	() => builderStore.isSmallScreen,
	(isSmallScreen) => {
		if (isSmallScreen) {
			showPopover.value = false;
		}
	},
);
</script>
