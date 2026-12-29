import MainMenu from "@/components/MainMenu.vue";
import ExportButton from "@/components/ExportButton.vue";
import PublishButton from "@/components/PublishButton.vue";
import ModeSwitcher from "@/components/ToolbarItems/ModeSwitcher.vue";
import PageTitlePopover from "@/components/ToolbarItems/PageTitlePopover.vue";
import ToolbarActions from "@/components/ToolbarItems/ToolbarActions.vue";
import { createRegistry, type RegistryItem } from "@/utils/createRegistry";
import type { Component } from "vue";

export type ToolbarRegion = "left" | "center" | "right";

export type ToolbarItem = RegistryItem & {
	region: ToolbarRegion;
	component: Component;
	props?: () => Record<string, unknown>;
};

export const toolbarItems = createRegistry<ToolbarItem>();

toolbarItems.register({ name: "menu", region: "left", component: MainMenu });
toolbarItems.register({ name: "modes", region: "left", component: ModeSwitcher });
toolbarItems.register({ name: "page", region: "center", component: PageTitlePopover });
// one item, not five: the icons share a gap-2 group inside a gap-4 region
toolbarItems.register({ name: "actions", region: "right", component: ToolbarActions });
toolbarItems.register({ name: "export", region: "right", component: ExportButton });
toolbarItems.register({ name: "publish", region: "right", component: PublishButton });
