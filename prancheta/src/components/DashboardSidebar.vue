<template>
	<!-- collapsed by hand only; unset, it collapses by itself on a narrow screen -->
	<Sidebar
		class="group border-r border-outline-gray-1"
		:collapsed="isCollapsed || null"
		@update:collapsed="(collapsed) => (isCollapsed = !!collapsed)">
		<SidebarHeader title="Prancheta" logo="/logo.svg" :menuItems="appMenuItems" class="px-1.5" />

		<ScrollArea class="min-h-0 flex-1" viewport-class="px-2 pt-0.5 pb-2">
			<nav class="space-y-0.5">
				<SidebarItem
					:label="__('All Pages')"
					:active="!builderStore.activeFolder"
					@click="setFolderActive('')">
					<template #prefix><FilesIcon class="size-4" /></template>
				</SidebarItem>
				<SidebarItem :label="__('Export a Copy')" icon="lucide-hard-drive-download" @click="downloadBackup" />
				<SidebarItem :label="__('Import a Copy')" icon="lucide-hard-drive-upload" @click="backupInput?.click()" />
				<SidebarItem :label="__('Contact on WhatsApp')" icon="lucide-message-circle" @click="openWhatsApp" />
				<input ref="backupInput" type="file" accept="application/json" class="hidden" @change="importBackup" />
			</nav>

			<div class="mt-5 flex h-7 items-center justify-between">
				<SidebarLabel divider class="flex-1">{{ __("Folders") }}</SidebarLabel>
				<Button
					variant="ghost"
					size="sm"
					icon="lucide-plus text-ink-gray-5"
					:label="__('New folder')"
					class="group-data-[state=collapsed]:hidden"
					@click="promptCreateFolder()" />
			</div>

			<p
				v-if="!builderProjectFolder.data?.length"
				class="mt-0.5 flex h-7 items-center pl-2 text-sm text-ink-gray-5 group-data-[state=collapsed]:hidden">
				{{ __("No folders yet") }}
			</p>
			<nav class="mt-0.5 space-y-0.5">
				<SidebarItem
					v-for="project in builderProjectFolder.data"
					:key="project.folder_name"
					icon="lucide-folder"
					:label="project.folder_name"
					:active="isFolderActive(project.folder_name)"
					@click="setFolderActive(project.folder_name)">
					<EditableSpan
						v-model="project.folder_name"
						:editable="renamingFolder === project.folder_name"
						:onChange="
							async (newName) => {
								await renameFolder(newName, project);
								renamingFolder = '';
							}
						"
						@blur="renamingFolder = ''"
						class="w-full truncate text-sm">
						{{ project.folder_name }}
					</EditableSpan>
					<template #suffix>
						<Button
							v-if="isFolderActive(project.folder_name) && project.is_standard"
							variant="ghost"
							size="sm"
							icon="lucide-info"
							disabled
							:tooltip="__('System generated folder cannot be edited or deleted')"
							class="cursor-pointer" />
						<Dropdown
							v-else-if="isFolderActive(project.folder_name)"
							align="end"
							:options="[
								{
									label: __('Rename'),
									onClick: () => {
										renamingFolder = project.folder_name;
									},
									icon: 'lucide-edit',
								},
								{
									label: __('Delete Folder'),
									onClick: () => deleteFolder(project.folder_name),
									icon: 'lucide-trash',
								},
							]">
							<template v-slot="{ open }">
								<Button icon="lucide-more-horizontal" size="sm" variant="ghost" @click="open" />
							</template>
						</Dropdown>
					</template>
				</SidebarItem>
			</nav>
		</ScrollArea>

		<div class="mt-auto">
			<div class="p-2">
				<SidebarCollapseToggle />
			</div>
		</div>
	</Sidebar>
</template>
<script lang="ts" setup>
import { __ } from "@/translation";
import EditableSpan from "@/components/EditableSpan.vue";
import FilesIcon from "@/components/Icons/Files.vue";
import { useDashboardState } from "@/composables/useDashboardState";
import builderProjectFolder from "@/data/builderProjectFolder";
import { whatsappUrl } from "@/local/contact";
import { downloadBackup, restoreBackup } from "@/local/files";
import useBuilderStore from "@/stores/builderStore";
import { BuilderProjectFolder } from "@/types/doctypes";
import { promptCreateFolder } from "@/utils/dialogs";
import { confirm } from "@/utils/helpers";
import { useDark, useStorage, useToggle } from "@vueuse/core";
import {
	createResource,
	Dropdown,
	ScrollArea,
	Sidebar,
	SidebarHeader,
	SidebarCollapseToggle,
	SidebarHeaderProps,
	SidebarItem,
	SidebarLabel,
	toast,
} from "frappe-ui";
import { computed, ref } from "vue";

const isCollapsed = useStorage("dashboardSidebarCollapsed", false);
const isDark = useDark({
	attribute: "data-theme",
});
const toggleDark = useToggle(isDark);
const builderStore = useBuilderStore();
const { showTemplatesDialog } = useDashboardState();
const renamingFolder = ref("");

const openWhatsApp = () => window.open(whatsappUrl, "_blank", "noopener");

const backupInput = ref<HTMLInputElement | null>(null);
const importBackup = async (event: Event) => {
	const input = event.target as HTMLInputElement;
	const file = input.files?.[0];
	input.value = "";
	if (!file) return;
	try {
		await restoreBackup(file);
		// recarrega para todas as listas lerem o que chegou
		window.location.reload();
	} catch (error) {
		toast.error(error instanceof Error ? error.message : __("Could not read this file"));
	}
};

const appMenuItems = computed<SidebarHeaderProps["menuItems"]>(() => [
	{
		group: "Prancheta",
		hideLabel: true,
		options: [
			{
				label: __("New Page"),
				onClick: () => (showTemplatesDialog.value = true),
				icon: "lucide-plus",
			},
			{
				label: __("Toggle Theme"),
				onClick: () => toggleDark(),
				icon: isDark.value ? "lucide-sun" : "lucide-moon",
			},
			{
				label: __("Contact on WhatsApp"),
				onClick: openWhatsApp,
				icon: "lucide-message-circle",
			},
		],
	},
]);

const isFolderActive = (folderName: string) => {
	return builderStore.activeFolder === folderName;
};
const setFolderActive = (folderName: string) => {
	builderStore.activeFolder = folderName;
};

const renameFolder = async (newFolderName: string, targetFolder: BuilderProjectFolder) => {
	if (!newFolderName) return;
	return createResource({
		url: "frappe.client.rename_doc",
	})
		.submit({
			doctype: "Builder Project Folder",
			old_name: targetFolder.folder_name,
			new_name: newFolderName,
		})
		.then(() => {
			builderProjectFolder.data = (builderProjectFolder.data ?? []).map((folder: BuilderProjectFolder) => {
				if (folder.folder_name === builderStore.activeFolder) {
					folder.folder_name = newFolderName;
				}
				return folder;
			});
			setFolderActive(newFolderName);
		});
};

const deleteFolder = async (folderName: string) => {
	const confirmed = await confirm(
		__(
			'Are you sure you want to delete this folder? All the pages under this folder will be visible under "All Pages"',
		),
	);
	if (!confirmed) return;
	await createResource({
		url: "builder.api.delete_folder",
		method: "POST",
		params: {
			folder_name: folderName,
		},
		auto: true,
	});
	builderProjectFolder.data = (builderProjectFolder.data ?? []).filter(
		(folder: BuilderProjectFolder) => folder.folder_name !== folderName,
	);
	setFolderActive("");
};
</script>
