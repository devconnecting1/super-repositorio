<template>
	<router-link :to="{ name: 'builder', params: { pageId: page.page_name } }" class="group block h-fit w-full">
		<div
			class="group relative flex w-full justify-between overflow-hidden rounded-8 p-3 hover:cursor-pointer hover:bg-surface-gray-1"
			:class="{
				'bg-surface-gray-2': selected,
			}">
			<div class="flex w-[85%] gap-4">
				<PageThumb :html="html" class="!w-36 flex-shrink-0 rounded-6 shadow-md" />
				<div class="flex flex-1 items-start justify-between overflow-hidden">
					<span class="flex h-full w-full flex-col justify-between text-base">
						<div>
							<div class="flex items-center gap-1">
								<p class="truncate font-medium text-ink-gray-9" :title="page.page_title || page.page_name">
									{{ page.page_title || page.page_name }}
								</p>
							</div>
							<div class="mt-1 flex items-center gap-2 text-ink-gray-6">
								<p class="min-w-0 truncate text-sm" :title="page.route">
									{{ page.route }}
								</p>
							</div>
						</div>
						<UseTimeAgo v-slot="{ timeAgo }" :time="timestamp" :messages="timeAgoMessages">
							<PageStatusLine
								:time="sortedByCreation ? __('Created {0}', [timeAgo]) : __('Edited {0}', [timeAgo])" />
						</UseTimeAgo>
					</span>
				</div>
			</div>
			<div class="flex gap-2">
				<PageActionsDropdown :page="page" size="sm" align="end" v-slot="{ open }">
					<span
						class="lucide-more-horizontal h-4 w-4 font-bold text-ink-gray-6 opacity-0 focus-visible:opacity-100 group-hover:opacity-100"
						:class="{ '!opacity-100': selected || open }"
						aria-hidden="true"
						@click.stop />
				</PageActionsDropdown>
			</div>
		</div>
		<div class="mx-4 border-b border-outline-gray-1 group-last:hidden"></div>
	</router-link>
</template>
<script setup lang="ts">
import { __ } from "@/translation";
import PageActionsDropdown from "@/components/PageActionsDropdown.vue";
import { useDashboardState } from "@/composables/useDashboardState";
import PageStatusLine from "@/components/PageStatusLine.vue";
import PageThumb from "@/components/PageThumb.vue";
import { pageHtml } from "@/local/files";
import { BuilderPage } from "@/types/doctypes";
import { timeAgoMessages } from "@/utils/timeAgo";
import { UseTimeAgo } from "@vueuse/components";
import { computed } from "vue";

const props = defineProps<{
	page: BuilderPage;
	selected: boolean;
}>();

const { orderBy } = useDashboardState();
const sortedByCreation = computed(() => orderBy.value === "creation");
const html = computed(() => (props.page.modified ? pageHtml(props.page.name) : ""));
const timestamp = computed(() => (sortedByCreation.value ? props.page.creation : props.page.modified));
</script>
