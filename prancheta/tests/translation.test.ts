import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ptBR } from "../src/local/ptBR";

const sources = (dir: string): string[] =>
	readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const file = path.join(dir, entry.name);
		if (entry.isDirectory()) return sources(file);
		return /\.(ts|vue)$/.test(entry.name) && !entry.name.endsWith(".test.ts") ? [file] : [];
	});

const call = /(?<![\w$.])__\(\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g;
const texts = new Set(
	sources(path.resolve(import.meta.dirname, "../src")).flatMap((file) =>
		[...readFileSync(file, "utf8").matchAll(call)].map((match) =>
			match[1]!.slice(1, -1).replace(/\\n/g, "\n").replace(/\\(["'\\])/g, "$1"),
		),
	),
);
const placeholders = (text: string) => [...text.matchAll(/\{\d+\}/g)].map((match) => match[0]).sort();

describe("português", () => {
	it("cobre todo texto que a interface pede", () => {
		expect([...texts].filter((text) => !(text in ptBR))).toEqual([]);
	});

	it("não perde os valores que entram no meio da frase", () => {
		const broken = Object.entries(ptBR).filter(
			([source, translated]) => placeholders(source).join() !== placeholders(translated).join(),
		);
		expect(broken).toEqual([]);
	});
});
