<template>
	<Dropdown
		:options="[
			{
				group: 'Actions',
				hideLabel: true,
				options: [
					{
						label: __('Rename'),
						onClick: () => promptRenamePage(props.page),
						icon: 'lucide-pencil',
					},
					{
						label: __('Duplicate'),
						onClick: () => pageStore.duplicatePage(props.page),
						icon: 'lucide-copy',
					},
					{
						label: __('Download HTML'),
						onClick: () => downloadPageHtml(props.page.name),
						icon: 'lucide-download',
					},
					{
						label: __('Delete'),
						onClick: () => pageStore.deletePage(props.page),
						icon: 'lucide-trash',
					},
				],
			},
		]"
		:size="size"
		:align="align">
		<!-- The slot content becomes the dropdown trigger (reka-ui as-child).
			 `open` goes through so a trigger that only shows on hover can stay put while its menu is up. -->
		<template #default="triggerProps">
			<slot v-bind="triggerProps" />
		</template>
	</Dropdown>
</template>

<script setup lang="ts">
import { __ } from "@/translation";
import usePageStore from "@/stores/pageStore";
import { BuilderPage } from "@/types/doctypes";
import { promptRenamePage } from "@/utils/dialogs";
import { downloadPageHtml } from "@/local/files";
import { Dropdown } from "frappe-ui";

const pageStore = usePageStore();

const props = withDefaults(
	defineProps<{
		page: BuilderPage;
		size?: "xs" | "sm" | "md" | "lg";
		align?: "start" | "center" | "end";
	}>(),
	{
		size: "md",
		align: "start",
	},
);
</script>
