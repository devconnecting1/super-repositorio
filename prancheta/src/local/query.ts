// Filtros, ordenação e paginação no formato que o editor manda para o servidor.
import type { Doc } from "./db";

type Condition = [field: string, operator: string, value: unknown];

export function toConditions(filters: unknown): Condition[] {
	if (!filters) return [];
	if (typeof filters === "string") return toConditions(JSON.parse(filters));
	if (Array.isArray(filters)) {
		return filters.map((filter: unknown[]) => filter.slice(-3) as Condition);
	}
	return Object.entries(filters as Record<string, unknown>).map(([field, value]) =>
		Array.isArray(value) ? [field, String(value[0]), value[1]] : [field, "=", value],
	);
}

const isSet = (value: unknown) => value !== undefined && value !== null && value !== "";
// o servidor guarda caixas de marcar como 0/1; o editor manda true/false ou 0/1
const comparable = (value: unknown) => (typeof value === "boolean" ? Number(value) : (value ?? ""));

function likePattern(pattern: string) {
	const source = pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*");
	return new RegExp(`^${source}$`, "i");
}

export function matches(doc: Doc, [field, operator, expected]: Condition): boolean {
	const value = doc[field];
	const left = comparable(value);
	const right = comparable(expected);
	switch (operator.toLowerCase()) {
		case "=":
			return String(left) === String(right) || (right === 0 && !isSet(value));
		case "!=":
			return !matches(doc, [field, "=", expected]);
		case "like":
			return likePattern(String(right)).test(String(left));
		case "not like":
			return !likePattern(String(right)).test(String(left));
		case "in":
			return (expected as unknown[]).map((item) => String(comparable(item))).includes(String(left));
		case "not in":
			return !matches(doc, [field, "in", expected]);
		case "is":
			return String(expected).toLowerCase() === "set" ? isSet(value) : !isSet(value);
		case ">":
			return left > right;
		case "<":
			return left < right;
		case ">=":
			return left >= right;
		case "<=":
			return left <= right;
		default:
			return true;
	}
}

export function sortDocs(docs: Doc[], orderBy?: string) {
	if (!orderBy) return docs;
	const keys = orderBy.split(",").map((part) => {
		const [field, direction = "asc"] = part.trim().replace(/`[^`]*`\./g, "").replace(/`/g, "").split(/\s+/);
		return { field: field!, sign: direction.toLowerCase() === "desc" ? -1 : 1 };
	});
	return [...docs].sort((a, b) => {
		for (const { field, sign } of keys) {
			const left = a[field] ?? "";
			const right = b[field] ?? "";
			const result =
				typeof left === "number" && typeof right === "number"
					? left - right
					: String(left).localeCompare(String(right), "pt-BR", { numeric: true });
			if (result) return result * sign;
		}
		return 0;
	});
}

export type ListParams = {
	fields?: string[] | string;
	filters?: unknown;
	or_filters?: unknown;
	order_by?: string;
	start?: number;
	limit_start?: number;
	limit?: number;
	limit_page_length?: number;
	page_length?: number;
	group_by?: string;
};

export function listDocs(docs: Doc[], params: ListParams) {
	const all = toConditions(params.filters);
	const any = toConditions(params.or_filters);
	let rows = docs.filter(
		(doc) => all.every((condition) => matches(doc, condition)) && (!any.length || any.some((c) => matches(doc, c))),
	);
	rows = sortDocs(rows, params.order_by);
	if (params.group_by) {
		const seen = new Set<unknown>();
		rows = rows.filter((doc) => !seen.has(doc[params.group_by!]) && seen.add(doc[params.group_by!]));
	}
	const start = Number(params.limit_start ?? params.start ?? 0);
	const length = Number(params.limit_page_length ?? params.limit ?? params.page_length ?? 0);
	rows = rows.slice(start, length > 0 ? start + length : undefined);

	const fields = typeof params.fields === "string" ? [params.fields] : params.fields;
	if (!fields?.length || fields.includes("*")) return rows;
	return rows.map((doc) => Object.fromEntries(fields.map((field) => [field, doc[field]])));
}
