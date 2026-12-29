<template>
	<div>
		<router-view v-slot="{ Component }">
			<keep-alive>
				<component :is="Component" />
			</keep-alive>
		</router-view>
		<UseDark attribute="data-theme"></UseDark>
		<FrappeUIProvider />
	</div>
</template>
<script setup lang="ts">
import useBuilderStore from "@/stores/builderStore";
import usePageStore from "@/stores/pageStore";
import { __ } from "@/translation";
import { UseDark } from "@vueuse/components";
import { useTitle } from "@vueuse/core";
import { FrappeUIProvider, toast } from "frappe-ui";
import { computed, onMounted, provide, ref } from "vue";
import { useRoute } from "vue-router";
import { persistent } from "@/local";
import { sessionUser } from "./router";

// do not remove this
const builderStore = useBuilderStore();
const pageStore = usePageStore();
const route = useRoute();

provide("sessionUser", sessionUser);
provide("pageCanvas", ref(null));

const title = computed(() => {
	return pageStore.activePage && route.name !== "home"
		? `${pageStore.activePage.page_title || __("Untitled")} | Prancheta`
		: "Prancheta";
});

useTitle(title);

onMounted(() => {
	if (!persistent) {
		toast.warning(__("This browser is not saving data. Your pages will be lost when you close the tab."), {
			duration: 10000,
		});
	}
});
</script>
