import { ref } from "vue";
import { createRouter, createWebHistory } from "vue-router";

// não há contas: tudo pertence a quem está no navegador
const sessionUser = ref("voce@prancheta.local");

const router = createRouter({
	history: createWebHistory("/"),
	routes: [
		{ path: "/", name: "home", component: () => import("@/pages/PageBuilderDashboard.vue") },
		{ path: "/page/:pageId", name: "builder", component: () => import("@/pages/PageBuilder.vue") },
		{ path: "/page/:pageId/preview", name: "preview", component: () => import("@/pages/PagePreview.vue") },
		{ path: "/:rest(.*)*", redirect: "/" },
	],
});

export { sessionUser };
export default router;
