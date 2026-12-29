// primeiro: instala o "servidor" local antes que qualquer módulo faça uma chamada
import "./setupFrappeUIResource";
import { createApp } from "vue";

import { Button, FormControl, FrappeUI } from "frappe-ui";
import { createPinia } from "pinia";
import "./index.css";
import router from "./router";
import translationPlugin from "./translation";

import App from "@/App.vue";
import Input from "@/components/Controls/Input.vue";
import { ready } from "@/local";

const app = createApp(App);
const pinia = createPinia();

// pinia first: installing the router starts the first navigation, and a route
// chunk looks up stores as it loads
app.use(pinia);

ready.then(() => {
	app.use(router);
	app.use(FrappeUI);
	app.use(translationPlugin);

	app.config.globalProperties.window = window;

	app.component("Button", Button);
	app.component("FormControl", FormControl);
	app.component("BuilderInput", Input);

	app.mount("#app");
});

declare global {
	interface Window {
		is_developer_mode?: boolean;
		builder_version: string;
	}
}
