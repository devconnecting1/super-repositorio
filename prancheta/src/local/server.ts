// Intercepta as chamadas a /api/method e responde com o banco local.
import { ApiError, type Api } from "./api";
import { fileToDataUrl } from "./images";

const PREFIX = "/api/method/";

export function methodFromUrl(url: string, origin: string) {
	const parsed = new URL(url, origin);
	if (parsed.origin !== origin || !parsed.pathname.startsWith(PREFIX)) return null;
	return { method: decodeURIComponent(parsed.pathname.slice(PREFIX.length)), query: parsed.searchParams };
}

function parseValue(value: string) {
	if (!/^[[{]/.test(value)) return value;
	try {
		return JSON.parse(value);
	} catch {
		return value;
	}
}

async function readParams(query: URLSearchParams, body: unknown) {
	const params: Record<string, unknown> = {};
	for (const [key, value] of query) if (value !== "undefined") params[key] = parseValue(value);
	if (typeof body === "string" && body) Object.assign(params, JSON.parse(body));
	return params;
}

const json = (status: number, body: unknown) =>
	new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

export async function respond(api: Api, method: string, params: Record<string, unknown>) {
	try {
		return json(200, await api(method, params));
	} catch (error) {
		const known = error instanceof ApiError;
		if (!known) console.error(error);
		const message = known ? error.message : "Não deu para salvar no navegador";
		return json(known ? error.status : 500, {
			exc_type: known ? error.type : "ValidationError",
			_server_messages: JSON.stringify([JSON.stringify({ message })]),
		});
	}
}

/** O envio de arquivos usa XMLHttpRequest; aqui o arquivo vira um endereço `data:`. */
function uploadShim(Native: typeof XMLHttpRequest) {
	return class extends Native {
		#local = false;

		override open(method: string, url: string | URL, async = true, username?: string | null, password?: string | null) {
			this.#local = Boolean(methodFromUrl(String(url), location.origin));
			if (!this.#local) super.open(method, url, async, username, password);
		}

		override setRequestHeader(name: string, value: string) {
			if (!this.#local) super.setRequestHeader(name, value);
		}

		override send(body?: Document | XMLHttpRequestBodyInit | null) {
			if (!this.#local) return super.send(body);
			const file = body instanceof FormData ? body.get("file") : null;
			const finish = (status: number, payload: unknown) => {
				for (const [key, value] of Object.entries({ readyState: 4, status, responseText: JSON.stringify(payload) })) {
					Object.defineProperty(this, key, { value, configurable: true });
				}
				this.onreadystatechange?.(new Event("readystatechange"));
				this.dispatchEvent(new Event("load"));
			};
			this.upload.dispatchEvent(new ProgressEvent("loadstart"));
			if (!(file instanceof File)) return finish(417, { message: "Escolha um arquivo" });
			fileToDataUrl(file).then(
				(file_url) => finish(200, { message: { file_url, file_name: file.name, name: file.name } }),
				(error: Error) => finish(417, { message: error.message }),
			);
		}
	};
}

export function installLocalServer(api: Promise<Api>) {
	const nativeFetch = window.fetch.bind(window);
	window.fetch = async (input, init) => {
		const url = input instanceof Request ? input.url : String(input);
		const call = methodFromUrl(url, location.origin);
		if (!call) return nativeFetch(input, init);
		return respond(await api, call.method, await readParams(call.query, init?.body));
	};
	window.XMLHttpRequest = uploadShim(window.XMLHttpRequest);
}
