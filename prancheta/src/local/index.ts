// Ponto de entrada do "servidor" local.
import { createApi, type Api } from "./api";
import { indexedDbPersistence, LocalDatabase, memoryPersistence } from "./db";
import { seed } from "./seed";
import { installLocalServer } from "./server";

export let database: LocalDatabase;
/** falso quando o navegador não deixa guardar nada: tudo some ao fechar a aba */
export let persistent = true;

async function start(): Promise<Api> {
	try {
		database = new LocalDatabase(indexedDbPersistence());
		await database.load();
	} catch (error) {
		console.warn("Sem armazenamento no navegador", error);
		persistent = false;
		database = new LocalDatabase(memoryPersistence());
	}
	await seed(database);
	// pede ao navegador para não apagar as páginas quando faltar espaço
	navigator.storage?.persist?.().catch(() => false);
	return createApi(database);
}

export const ready = start();

installLocalServer(ready);
