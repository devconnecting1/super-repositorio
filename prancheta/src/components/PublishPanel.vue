<template>
	<div class="flex flex-col gap-4 text-p-sm text-ink-gray-7">
		<p v-if="account === undefined && !error">Carregando…</p>

		<form v-else-if="account === null" class="flex flex-col gap-3" @submit.prevent="enter">
			<p>Entre para publicar. Só contas liberadas pelo dono do site publicam, e não há cadastro aberto.</p>
			<FormControl v-model="email" type="email" label="E-mail" autocomplete="username" required />
			<FormControl v-model="password" type="password" label="Senha" autocomplete="current-password" required />
			<Button type="submit" variant="solid" label="Entrar" :loading="working" />
		</form>

		<template v-else-if="account">
			<div class="flex items-center justify-between gap-3">
				<span class="truncate">{{ account.email }}</span>
				<Button variant="ghost" label="Sair" @click="leave" />
			</div>

			<p v-if="!account.allowed">Sua conta entrou, mas ainda não foi liberada para publicar.</p>

			<template v-else>
				<form class="flex flex-col gap-3" @submit.prevent="send">
					<FormControl v-model="address" type="text" label="Endereço da página" maxlength="60" required />
					<p class="break-all text-ink-gray-5">{{ link(slug || "seu-endereco") }}</p>
					<Button
						type="submit"
						variant="solid"
						:label="action"
						:loading="working"
						:disabled="!slug" />
				</form>

				<div v-if="live" class="flex flex-wrap items-center gap-2">
					<a class="underline" :href="link(live.slug)" target="_blank" rel="noopener">Abrir a página no ar</a>
					<Button variant="subtle" label="Copiar link" @click="copy(link(live.slug))" />
					<Button variant="subtle" label="Tirar do ar" @click="remove(live.slug)" />
				</div>

				<section v-if="live" class="flex flex-col gap-2">
					<h3 class="text-base font-medium text-ink-gray-9">Respostas do formulário</h3>
					<p v-if="!responses.length">Nenhuma resposta ainda.</p>
					<ul v-else class="flex max-h-60 flex-col gap-2 overflow-auto">
						<li
							v-for="response in responses"
							:key="response.id"
							class="flex items-start justify-between gap-3 rounded-5 bg-surface-gray-1 p-2">
							<dl class="min-w-0 break-words">
								<div v-for="(value, name) in response.data" :key="name">
									<dt class="inline font-medium">{{ name }}:</dt>
									<dd class="inline">{{ " " + value }}</dd>
								</div>
								<div class="text-xs text-ink-gray-5">{{ when(response.created_at) }}</div>
							</dl>
							<Button variant="ghost" icon="lucide-trash-2" label="Apagar resposta" @click="forget(response.id)" />
						</li>
					</ul>
				</section>

				<section v-if="others.length" class="flex flex-col gap-2">
					<h3 class="text-base font-medium text-ink-gray-9">Outros endereços no ar</h3>
					<ul class="flex flex-col gap-1">
						<li v-for="item in others" :key="item.slug" class="flex items-center justify-between gap-3">
							<a class="truncate underline" :href="link(item.slug)" target="_blank" rel="noopener">/p/{{ item.slug }}</a>
							<Button variant="ghost" label="Tirar do ar" @click="remove(item.slug)" />
						</li>
					</ul>
				</section>
			</template>
		</template>

		<p v-if="error" role="alert" class="text-ink-red-4">{{ error }}</p>
	</div>
</template>
<script setup lang="ts">
import { ready } from "@/local";
import { pageHtml } from "@/local/files";
import { slugFromText, SLUG } from "@/publicado/slug";
import * as remote from "@/publicar/pages";
import usePageStore from "@/stores/pageStore";
import { confirm } from "@/utils/helpers";
import { Button, FormControl, toast } from "frappe-ui";
import { computed, onMounted, ref } from "vue";

const props = defineProps<{ pageId: string }>();
const pageStore = usePageStore();

const account = ref<remote.Account | null | undefined>(undefined);
const email = ref("");
const password = ref("");
const address = ref("");
const published = ref<remote.Published[]>([]);
const responses = ref<remote.FormResponse[]>([]);
const working = ref(false);
const error = ref("");

const slug = computed(() => {
	const value = slugFromText(address.value);
	return SLUG.test(value) ? value : "";
});
const live = computed(() => published.value.find((item) => item.source_page === props.pageId));
const action = computed(() => {
	if (!live.value) return "Publicar";
	return slug.value && slug.value !== live.value.slug ? "Mudar o endereço e atualizar" : "Atualizar a página no ar";
});
const others = computed(() => published.value.filter((item) => item !== live.value));

const link = (value: string) => `${location.origin}/p/${value}`;
const when = (date: string) => new Date(date).toLocaleString("pt-BR");

async function run(action: () => Promise<void>) {
	error.value = "";
	working.value = true;
	try {
		await action();
	} catch (problem) {
		error.value = problem instanceof Error ? problem.message : "Não deu certo. Tente de novo.";
	} finally {
		working.value = false;
	}
}

async function load() {
	account.value = await remote.currentAccount();
	if (!account.value?.allowed) return;
	published.value = await remote.listPublished();
	responses.value = live.value ? await remote.listResponses(live.value.slug) : [];
}

onMounted(() =>
	run(async () => {
		await load();
		await ready;
		const title = pageStore.activePage?.page_title;
		address.value = live.value?.slug ?? slugFromText(String(title || ""));
	}),
);

const enter = () =>
	run(async () => {
		await remote.signIn(email.value.trim(), password.value);
		password.value = "";
		await load();
		if (live.value) address.value = live.value.slug;
	});

const leave = () =>
	run(async () => {
		await remote.signOut();
		account.value = null;
		published.value = [];
		responses.value = [];
	});

async function send() {
	const target = slug.value;
	if (!target) return;
	// o endereço pode já ser seu, de outra página ou publicado em outro aparelho
	const taken = published.value.find((item) => item.slug === target && item !== live.value);
	if (taken && !(await confirm(`O endereço /p/${target} já está no ar com "${taken.title}". Substituir?`))) return;
	await run(async () => {
		await pageStore.waitTillPageIsSaved();
		await ready;
		const title = String(pageStore.activePage?.page_title || "");
		await remote.publish(
			{ slug: target, title, html: pageHtml(props.pageId), sourcePage: props.pageId },
			taken?.slug ?? live.value?.slug,
		);
		address.value = target;
		await load();
		toast.success("Página no ar");
	});
}

const remove = async (value: string) => {
	if (!(await confirm(`Tirar /p/${value} do ar? As respostas do formulário desse endereço também são apagadas.`))) return;
	await run(async () => {
		await remote.unpublish(value);
		await load();
	});
};

const forget = async (id: number) => {
	if (!(await confirm("Apagar esta resposta?"))) return;
	await run(async () => {
		await remote.deleteResponse(id);
		responses.value = responses.value.filter((response) => response.id !== id);
	});
};

async function copy(text: string) {
	try {
		await navigator.clipboard.writeText(text);
		toast.success("Link copiado");
	} catch {
		toast.error("Não deu para copiar. Abra a página e copie o endereço.");
	}
}
</script>
