// Confere as contas de uso e limite (src/lib/limits.ts). Roda no CI: npm test. Só dados fictícios.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { test } from "node:test";

// O arquivo do app, sem os tipos, carregado como módulo: vale sem mexer no package.json do projeto.
const source = stripTypeScriptTypes(await readFile(new URL("../src/lib/limits.ts", import.meta.url), "utf8"));
const lib = `data:text/javascript,${encodeURIComponent(source)}`;
const { nearFull, percentOf, promisedBy } = await import(lib);

const GB = 1024 ** 3;
const DOWNLOADS = { essencial: 10, profissional: 20, avancado: 40, empresarial: null };

test("o aviso começa em 80%", () => {
  assert.equal(nearFull(79, 100), false);
  assert.equal(nearFull(80, 100), true);
  assert.equal(nearFull(120, 100), true);
  assert.equal(nearFull(999, null), false);
});

test("o por cento passa de 100 quando o prometido não cabe", () => {
  assert.equal(percentOf(35, 1), 3500);
  assert.equal(percentOf(0, 0), 0);
});

test("o prometido soma quem assina e quem está em teste, e deixa de fora o teste terminado", () => {
  const companies = [
    { subscribed: true, plan: "essencial", trial_ends_at: null, storage_total: 5 * GB },
    { subscribed: true, plan: "profissional", trial_ends_at: "2026-01-01", storage_total: 10 * GB },
    { subscribed: false, plan: "profissional", trial_ends_at: "2026-01-31", storage_total: 5 * GB },
    { subscribed: false, plan: null, trial_ends_at: "2026-01-09", storage_total: 5 * GB },
    { subscribed: true, plan: "empresarial", trial_ends_at: null, storage_total: null },
    { subscribed: false, plan: null, trial_ends_at: null, storage_total: null },
  ];
  assert.deepEqual(promisedBy(companies, DOWNLOADS, "2026-01-10"), {
    storage: 20 * GB,
    downloads: 30,
    unlimited: 2,
  });
});
