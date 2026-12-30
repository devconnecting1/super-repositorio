// Toda tela e toda gravação das Configurações conferem o código de administrador da conta do desenvolvedor.
// Roda no CI: npm test.
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";

const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), "utf8");
const SLOT = "app/(main)/dashboard/@configuracoes";

/** Onde cada gravação das Configurações confere o código. */
const ACTIONS = {
  "account-actions": ["changePassword", "signOutOthers", "endDevice", "deleteAccount"],
  "ai-actions": ["saveAiSettings", "disconnectAi", "decideConsent"],
  "billing-actions": ["subscribe"],
  "data-actions": ["saveProducts", "saveCompany", "saveDisplayName"],
  "google-actions": ["disconnectGoogle"],
  "message-actions": ["saveReadyMessages"],
  "module-actions": ["saveHiddenModules"],
  "pipeline-actions": ["savePipeline"],
  // As duas passam por ownerContext, conferida abaixo.
  "pix-actions": [],
  "team-actions": ["createInvite", "cancelInvite", "removeMember"],
};

const CHECK = /await (isSettingsLocked|unlockSettings)\(\)/;

/** O corpo da função, até o fim dela. */
function body(source, name) {
  const start = source.search(new RegExp(`(export )?async function ${name}\\(`));
  assert.ok(start >= 0, `não achei a função ${name}`);
  return source.slice(start, source.indexOf("\n}", start));
}

test("cada tela das Configurações confere o código antes de ler qualquer coisa", async () => {
  const entries = await readdir(new URL(`../src/${SLOT}`, import.meta.url), { withFileTypes: true });
  const screens = entries.filter((entry) => entry.isDirectory() && !entry.name.startsWith("[")).map(({ name }) => name);
  assert.ok(screens.length > 0);

  for (const name of screens) {
    const source = await read(`${SLOT}/${name}/page.tsx`);
    if (name.startsWith("(.)")) {
      assert.equal(source.trim(), `export { default } from "../${name.slice(3)}/page";`, `${name}: só pode repetir`);
    } else {
      assert.match(source, /\) \{\n {2}if \(await isSettingsLocked\(\)\) return <SettingsLock \/>;\n/, name);
    }
  }
});

test("cada gravação das Configurações confere o código", async () => {
  for (const [file, names] of Object.entries(ACTIONS)) {
    const source = await read(`server/${file}.ts`);
    for (const name of names) assert.match(body(source, name), CHECK, `${file}: ${name}`);
  }

  const pix = await read("server/pix-actions.ts");
  assert.match(body(pix, "ownerContext"), CHECK);
  for (const name of ["savePixKey", "removePixKey"]) assert.match(body(pix, name), /await ownerContext\(\)/, name);
});
