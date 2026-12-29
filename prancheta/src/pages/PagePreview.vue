<template>
	<div class="flex h-screen flex-col bg-surface-base">
		<div v-if="!isFullscreen" class="grid grid-cols-[1fr_auto_1fr] items-center border-b px-3 py-2">
			<div class="flex items-center gap-1">
				<Button
					variant="ghost"
					:icon-left="actions.back.icon"
					:label="actions.back.label"
					@click="actions.back.onClick" />
				<Button
					v-for="action in headerActions"
					:key="action.label"
					variant="ghost"
					:icon="action.icon"
					:label="action.label"
					:tooltip="action.label"
					@click="action.onClick" />
			</div>
			<div class="flex gap-1">
				<button
					type="button"
					class="w-auto cursor-pointer rounded-5 p-1 px-[8px]"
					v-for="breakpoint in deviceBreakpoints"
					:key="breakpoint.device"
					:aria-label="breakpoint.label"
					:title="breakpoint.label"
					:aria-pressed="activeBreakpoint === breakpoint.device"
					:class="{
						'bg-surface-gray-2': activeBreakpoint === breakpoint.device,
					}"
					@click.stop="() => setWidth(breakpoint.device)">
					<span
						:class="[
							breakpoint.icon,
							'h-6 w-5 text-ink-gray-4',
							{ 'text-ink-gray-9': activeBreakpoint === breakpoint.device },
						]"
						aria-hidden="true" />
				</button>
			</div>
			<div class="flex items-center justify-end gap-4">
				<Button
					variant="ghost"
					class="text-ink-gray-8"
					:icon="actions.darkMode.icon"
					:label="actions.darkMode.label"
					:tooltip="actions.darkMode.label"
					@click="actions.darkMode.onClick" />
				<ExportButton />
				<PublishButton />
			</div>
		</div>
		<div
			ref="previewContainer"
			class="relative flex flex-1 justify-center overflow-hidden bg-surface-gray-1"
			:class="{ 'px-6 pt-6': !isFullscreen }">
			<PreviewFloatingToolbar v-if="isFullscreen" :container="previewContainer" :actions="toolbarActions" />
			<div class="relative h-full bg-white" :style="{ width: frameWidth }">
				<!-- scripts da página rodam isolados: não enxergam o que a Prancheta guarda -->
				<iframe
					:key="previewKey"
					:srcdoc="previewHtml"
					sandbox="allow-scripts allow-popups allow-forms"
					v-if="previewHtml"
					class="h-full w-full border-0"
					@load="loading = false"></iframe>
				<div v-if="loading || resizing" class="absolute inset-0"></div>
				<template v-if="!isFullscreen">
					<PanelResizer
						v-for="side in resizerSides"
						:key="side"
						:side="side"
						class="!top-1/2 !h-8 -translate-y-1/2"
						:class="side === 'left' ? '!-left-4' : '!-right-4'"
						:dimension="width"
						:minDimension="minWidth"
						:maxDimension="maxWidth"
						:resizeSensitivity="2"
						ref="resizers"
						@resize="(val) => (width = val)">
						<div class="h-full w-full rounded-full bg-surface-gray-4 hover:bg-surface-gray-5"></div>
					</PanelResizer>
				</template>
			</div>
		</div>
	</div>
</template>
<script lang="ts" setup>
import { __ } from "@/translation";
import PanelResizer from "@/components/PanelResizer.vue";
import PreviewFloatingToolbar from "@/components/PreviewFloatingToolbar.vue";
import ExportButton from "@/components/ExportButton.vue";
import PublishButton from "@/components/PublishButton.vue";
import { pageHtml } from "@/local/files";
import router from "@/router";
import useBuilderStore from "@/stores/builderStore";
import usePageStore from "@/stores/pageStore";
import { Button, useKeyboardShortcut } from "frappe-ui";
import { useStorage } from "@vueuse/core";
import { computed, onActivated, ref, watch } from "vue";
import { useRoute } from "vue-router";

const route = useRoute();
const pageStore = usePageStore();
const builderStore = useBuilderStore();
const maxWidth = window.innerWidth * 0.92;
const minWidth = 400;
const previewHtml = ref("");
const previewKey = ref(0);
const width = ref(maxWidth);

// covers the iframe while it loads
const loading = ref(true);

const actions = computed(() => ({
	back: {
		icon: canGoBack.value ? "lucide-arrow-left" : "lucide-pencil",
		label: canGoBack.value ? __("Back") : __("Edit"),
		onClick: goBack,
	},
	reload: { icon: "lucide-rotate-cw", label: __("Reload"), onClick: renderPreview },
	enterFullscreen: {
		icon: "lucide-maximize-2",
		label: __("Full screen"),
		onClick: () => setFullscreen(true),
	},
	exitFullscreen: { icon: "lucide-tablet-smartphone", label: __("Show Breakpoints"), onClick: () => setFullscreen(false) },
	darkMode: {
		icon: isDark.value ? "lucide-sun" : "lucide-moon",
		label: __("Toggle Dark Mode"),
		onClick: toggleDarkMode,
	},
}));

const deviceBreakpoints = [
	{
		icon: "lucide-monitor",
		device: "desktop",
		label: "Computador",
		width: 1400,
	},
	{
		icon: "lucide-tablet",
		device: "tablet",
		label: "Tablet",
		width: 800,
	},
	{
		icon: "lucide-smartphone",
		device: "mobile",
		label: "Celular",
		width: 420,
	},
];

const previewContainer = ref<HTMLElement | null>(null);

// not lastFullscreen: a preview from the editor never opens in full screen
const isFullscreen = ref(false);
// for a preview opened by its own link
const lastFullscreen = useStorage("previewFullscreen", false);
const setFullscreen = (fullscreen: boolean) => {
	isFullscreen.value = fullscreen;
	lastFullscreen.value = fullscreen;
};

// the opener of a preview from the editor can be the detached tab
const goBack = () => {
	if (!cameFromEditor.value && pageStore.focusEditorTab()) return;
	router.push({ name: "builder", params: { pageId: route.params.pageId || "new" } });
};

const cameFromEditor = ref(false);
const hasEditorTab = ref(false);

const canGoBack = computed(() => cameFromEditor.value || hasEditorTab.value);
const frameWidth = computed(() => (isFullscreen.value ? "100%" : `${width.value}px`));

const resizerSides = ["left", "right"] as const;
const resizers = ref<InstanceType<typeof PanelResizer>[]>([]);

const resizing = computed(() => resizers.value.some((resizer) => resizer.dragActive));

const activeBreakpoint = computed(() => {
	const tabletBreakpoint = deviceBreakpoints.find((b) => b.device === "tablet");
	const mobileBreakpoint = deviceBreakpoints.find((b) => b.device === "mobile");
	if (width.value <= (mobileBreakpoint?.width || minWidth)) {
		return "mobile";
	}
	if (width.value <= (tabletBreakpoint?.width || maxWidth)) {
		return "tablet";
	}
	return "desktop";
});

// Toggle the previewed PAGE's dark mode (shared with the canvas via
// canvasDarkMode), not the Builder editor's UI theme.
const isDark = computed(() => builderStore.canvasDarkMode);

const toggleDarkMode = () => {
	builderStore.canvasDarkMode = !builderStore.canvasDarkMode;
};

useKeyboardShortcut({
	combo: "Escape",
	description: __("Back to Builder"),
	group: __("Navigation"),
	handler: () => {
		if (isFullscreen.value) setFullscreen(false);
		else if (router.currentRoute.value.name === "preview") history.back();
	},
	enabled: () => router.currentRoute.value.name === "preview",
});

useKeyboardShortcut({
	combo: "Mod+P",
	description: __("Back to Builder"),
	group: __("Navigation"),
	handler: goBack,
	enabled: () => router.currentRoute.value.name === "preview",
});

watch(isDark, () => renderPreview());

const setWidth = (device: string) => {
	const breakpoint = deviceBreakpoints.find((b) => b.device === device);
	if (breakpoint) {
		if (breakpoint.device === "desktop") {
			width.value = maxWidth;
		} else {
			width.value = breakpoint.width;
		}
	}
};

// só desenha depois que o que estava sendo editado foi salvo
const renderPreview = async () => {
	loading.value = true;
	await pageStore.waitTillPageIsSaved();
	previewHtml.value = pageHtml(route.params.pageId as string, { colorScheme: isDark.value ? "dark" : "light" });
	previewKey.value++;
};

const headerActions = computed(() => [actions.value.enterFullscreen]);

const toolbarActions = computed(() => [
	actions.value.back,
	actions.value.reload,
	actions.value.exitFullscreen,
	actions.value.darkMode,
]);

onActivated(() => {
	const pageId = route.params.pageId as string;
	const previousPath = window.history.state?.back;

	cameFromEditor.value = typeof previousPath === "string" && router.resolve(previousPath).name === "builder";
	hasEditorTab.value = Boolean(pageStore.getEditorTab());
	isFullscreen.value = cameFromEditor.value ? false : lastFullscreen.value;
	// a detached or bookmarked preview has no editor to load the page first
	if (pageStore.activePage?.name !== pageId) {
		pageStore.loadRouteVariables(pageId);
		pageStore.setActivePage(pageId);
	}
	
	renderPreview();
});
</script>
