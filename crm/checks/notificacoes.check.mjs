// Confere as contas do sininho (src/lib/notifications.ts). Roda no CI: npm test. Só dados fictícios.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { test } from "node:test";

// O arquivo do app, sem os tipos, carregado como módulo: vale sem mexer no package.json do projeto.
const source = stripTypeScriptTypes(await readFile(new URL("../src/lib/notifications.ts", import.meta.url), "utf8"));
const lib = `data:text/javascript,${encodeURIComponent(source)}`;
const { NOTICES_PER_GROUP, summarizeNotices } = await import(lib);

const items = (group, total) => Array.from({ length: total }, (_, index) => ({ key: `${group}-${index}`, group }));

test("o número do sininho conta só o atrasado e o de hoje", () => {
  const found = summarizeNotices([
    ...items("atrasado", 2),
    ...items("hoje", 3),
    ...items("proximos", 4),
    ...items("parado", 5),
  ]);
  assert.equal(found.count, 5);
  assert.equal(found.stale, 5);
  assert.deepEqual(
    found.groups.map((group) => group.id),
    ["atrasado", "hoje", "proximos"],
  );
});

test("cada grupo mostra poucos e diz quantos ficaram de fora, sem mexer na ordem", () => {
  const found = summarizeNotices(items("atrasado", NOTICES_PER_GROUP + 3));
  assert.equal(found.count, NOTICES_PER_GROUP + 3);
  assert.equal(found.groups.length, 1);
  assert.equal(found.groups[0].rest, 3);
  assert.equal(found.groups[0].items[0].key, "atrasado-0");
});

test("sem nada pendente, a lista vem vazia", () => {
  assert.deepEqual(summarizeNotices([]), { count: 0, groups: [], stale: 0 });
});
