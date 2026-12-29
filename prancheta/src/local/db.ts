// Banco de documentos guardado no próprio navegador (IndexedDB), no lugar do servidor.

export type Doc = Record<string, any>;

export interface Persistence {
	load(): Promise<{ doctype: string; name: string; doc: Doc }[]>;
	save(doctype: string, name: string, doc: Doc): Promise<void>;
	remove(doctype: string, name: string): Promise<void>;
}

/** Sem IndexedDB (testes, navegador que bloqueia o armazenamento), os dados duram só a aba. */
export function memoryPersistence(): Persistence {
	const rows = new Map<string, { doctype: string; name: string; doc: Doc }>();
	const key = (doctype: string, name: string) => `${doctype}\u0000${name}`;
	return {
		load: async () => [...rows.values()].map((row) => structuredClone(row)),
		save: async (doctype, name, doc) => void rows.set(key(doctype, name), { doctype, name, doc: structuredClone(doc) }),
		remove: async (doctype, name) => void rows.delete(key(doctype, name)),
	};
}

const DATABASE = "prancheta";
const STORE = "documentos";

export function indexedDbPersistence(): Persistence {
	let opening: Promise<IDBDatabase> | undefined;
	const open = () =>
		(opening ??= new Promise<IDBDatabase>((resolve, reject) => {
			const request = indexedDB.open(DATABASE, 1);
			request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: ["doctype", "name"] });
			request.onsuccess = () => resolve(request.result);
			request.onerror = () => reject(request.error);
		}));

	async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
		const database = await open();
		return new Promise<T>((resolve, reject) => {
			const transaction = database.transaction(STORE, mode);
			const request = action(transaction.objectStore(STORE));
			transaction.oncomplete = () => resolve(request.result);
			transaction.onerror = () => reject(transaction.error);
			transaction.onabort = () => reject(transaction.error);
		});
	}

	return {
		load: () => run("readonly", (store) => store.getAll() as IDBRequest<{ doctype: string; name: string; doc: Doc }[]>),
		save: async (doctype, name, doc) => void (await run("readwrite", (store) => store.put({ doctype, name, doc }))),
		remove: async (doctype, name) => void (await run("readwrite", (store) => store.delete([doctype, name]))),
	};
}

export function randomId(prefix = "", length = 10) {
	const bytes = crypto.getRandomValues(new Uint8Array(length));
	const id = Array.from(bytes, (byte) => (byte % 36).toString(36)).join("");
	return prefix ? `${prefix}-${id}` : id;
}

const pad = (value: number, size = 2) => String(value).padStart(size, "0");

/** O formato de data do servidor original: o editor compara esses textos. */
export function now(date = new Date()) {
	return (
		`${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
		`${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}000`
	);
}

export const USER = "voce@prancheta.local";

export class LocalDatabase {
	private tables = new Map<string, Map<string, Doc>>();

	constructor(private persistence: Persistence) {}

	async load() {
		for (const { doctype, name, doc } of await this.persistence.load()) this.table(doctype).set(name, doc);
	}

	private table(doctype: string) {
		let table = this.tables.get(doctype);
		if (!table) this.tables.set(doctype, (table = new Map()));
		return table;
	}

	all(doctype: string): Doc[] {
		return [...this.table(doctype).values()];
	}

	find(doctype: string, name: string): Doc | undefined {
		return this.table(doctype).get(name);
	}

	async insert(doctype: string, name: string, values: Doc): Promise<Doc> {
		const timestamp = now();
		const doc = { creation: timestamp, modified: timestamp, owner: USER, modified_by: USER, ...values, name, doctype };
		this.table(doctype).set(name, doc);
		await this.persistence.save(doctype, name, doc);
		return doc;
	}

	async update(doctype: string, name: string, values: Doc): Promise<Doc | undefined> {
		const current = this.find(doctype, name);
		if (!current) return undefined;
		const doc = { ...current, ...values, name, doctype, modified: now(), modified_by: USER };
		this.table(doctype).set(name, doc);
		await this.persistence.save(doctype, name, doc);
		return doc;
	}

	async remove(doctype: string, name: string) {
		this.table(doctype).delete(name);
		await this.persistence.remove(doctype, name);
	}

	async rename(doctype: string, oldName: string, newName: string) {
		const current = this.find(doctype, oldName);
		if (!current || oldName === newName) return current;
		await this.remove(doctype, oldName);
		const doc = { ...current, name: newName, modified: now() };
		this.table(doctype).set(newName, doc);
		await this.persistence.save(doctype, newName, doc);
		return doc;
	}
}
