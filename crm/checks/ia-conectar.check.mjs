// Confere como um app de IA se conecta (src/lib/ai-connect.ts). Roda no CI: npm test. Só dados fictícios.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { test } from "node:test";

const source = stripTypeScriptTypes(await readFile(new URL("../src/lib/ai-connect.ts", import.meta.url), "utf8"));
const lib = `data:text/javascript,${encodeURIComponent(source)}`;
const {
  claudeCodeCommand,
  claudeInstallLink,
  connectPrompt,
  FULL_SCOPE,
  geminiCommand,
  narrowPermissions,
  parseScope,
  scopePath,
} = await import(lib);
const search = stripTypeScriptTypes(await readFile(new URL("../src/lib/ai-search.ts", import.meta.url), "utf8"));
const { rankDocs } = await import(`data:text/javascript,${encodeURIComponent(search)}`);

const KEYS = ["clientes", "tarefas", "cobrancas"];
const ADDRESS = "https://sigra.example/api/mcp";
const PERMISSIONS = {
  clientes: { ver: true, criar: true, alterar: true, excluir: true },
  tarefas: { ver: true, criar: true, alterar: false, excluir: false },
  cobrancas: { ver: false, criar: false, alterar: false },
};

test("o endereço cheio não muda", () => {
  assert.equal(scopePath(FULL_SCOPE), "");
  assert.deepEqual(parseScope([], KEYS), FULL_SCOPE);
});

test("o caminho montado é lido de volta igual, e sem '?' nem '#'", () => {
  for (const scope of [
    { readOnly: true, parts: null },
    { readOnly: false, parts: ["clientes", "tarefas"] },
    { readOnly: true, parts: ["cobrancas"] },
  ]) {
    const path = scopePath(scope);
    assert.doesNotMatch(path, /[?#&]/);
    assert.deepEqual(parseScope(path.slice(1).split("/"), KEYS), scope);
  }
});

test("endereço que o SIGRA não monta é recusado", () => {
  for (const segments of [["escrita"], ["clientes", "tarefas"], ["leitura", "nada"], ["clientes-nada"], [""]]) {
    assert.equal(parseScope(segments, KEYS), null, segments.join("/"));
  }
});

test("o endereço só diminui o que o dono liberou", () => {
  assert.equal(narrowPermissions(PERMISSIONS, FULL_SCOPE), PERMISSIONS);

  const readOnly = narrowPermissions(PERMISSIONS, { readOnly: true, parts: null });
  assert.deepEqual(readOnly, { clientes: { ver: true }, tarefas: { ver: true }, cobrancas: { ver: false } });

  const parts = narrowPermissions(PERMISSIONS, { readOnly: false, parts: ["tarefas", "cobrancas"] });
  assert.deepEqual(Object.keys(parts), ["tarefas", "cobrancas"]);
  assert.equal(parts.tarefas.alterar, false);
  assert.equal(parts.cobrancas.ver, false);

  // Uma parte que o dono não liberou continua fora.
  assert.deepEqual(narrowPermissions({}, { readOnly: false, parts: ["clientes"] }), {});
});

test("o link do Claude leva o nome e o endereço certos", () => {
  const address = `${ADDRESS}/leitura/clientes-tarefas`;
  const own = new URL(claudeInstallLink(address));
  assert.equal(`${own.origin}${own.pathname}`, "https://claude.ai/customize/connectors");
  assert.equal(own.searchParams.get("modal"), "add-custom-connector");
  assert.equal(own.searchParams.get("connectorName"), "SIGRA");
  assert.equal(own.searchParams.get("connectorUrl"), address);
  assert.equal(new URL(claudeInstallLink(address, true)).pathname, "/admin-settings/connectors");
});

test("os comandos de terminal usam o mesmo endereço", () => {
  assert.equal(claudeCodeCommand(ADDRESS), `claude mcp add --transport http sigra ${ADDRESS}`);
  assert.equal(geminiCommand(ADDRESS), `gemini mcp add --transport http sigra ${ADDRESS}`);
});

test("a busca ignora acento, põe o nome na frente e deixa de fora o que não combina", () => {
  const docs = [
    { id: "a", title: "Camila Rocha", text: "telefone 00 90000-0000" },
    { id: "b", title: "Cobrança de João", text: "mensalidade de Camila" },
    { id: "c", title: "Marcos Lima", text: "orçamento" },
  ];
  assert.deepEqual(
    rankDocs(docs, "camila").map((doc) => doc.id),
    ["a", "b"],
  );
  assert.deepEqual(
    rankDocs(docs, "ORCAMENTO").map((doc) => doc.id),
    ["c"],
  );
  assert.deepEqual(rankDocs(docs, "ninguém"), []);
  assert.equal(rankDocs(docs, "", 2).length, 2);
});

const INPUT = {
  company: "Estúdio Ipê",
  segment: "Salão de beleza",
  person: "Marina Duarte",
  stages: ["Novo", "Em conversa"],
  origins: ["Instagram"],
  modules: [
    { key: "clientes", label: "Clientes", ops: ["ver", "criar"] },
    { key: "cobrancas", label: "Cobranças", ops: ["ver"] },
  ],
  readOnly: false,
  app: "claude",
  address: "https://sigra.example/api/mcp",
};

test("o prompt instala no terminal e, nos outros apps, guia a pessoa", () => {
  const code = connectPrompt({ ...INPUT, app: "code" });
  assert.ok(code.includes("rode você mesmo no terminal: claude mcp add --transport http sigra"));
  assert.ok(connectPrompt({ ...INPUT, app: "gemini" }).includes("gemini mcp add"));
  for (const app of ["claude", "chatgpt"]) {
    const prompt = connectPrompt({ ...INPUT, app });
    assert.ok(prompt.includes("você não consegue adicionar sozinho"), app);
    assert.ok(!prompt.includes("mcp add"), app);
    assert.ok(prompt.includes("nunca deve pedir minha senha"), app);
  }
});

test("o prompt leva os dados da conta e o que está liberado", () => {
  const prompt = connectPrompt(INPUT);
  for (const piece of ["Estúdio Ipê", "Salão de beleza", "Marina Duarte", "Novo, Em conversa", "Instagram"]) {
    assert.ok(prompt.includes(piece), piece);
  }
  assert.ok(prompt.includes("- Clientes: ver, criar"));
  assert.ok(prompt.includes("cobranças vencidas"));
  assert.ok(!prompt.includes("tarefas atrasadas"));
  assert.ok(prompt.includes("espere eu dizer sim"));
});

test("só leitura e nada liberado ficam claros no prompt", () => {
  const prompt = connectPrompt({ ...INPUT, modules: [], readOnly: true, stages: [], origins: [] });
  assert.ok(prompt.includes("só de consulta"));
  assert.ok(prompt.includes("Nada por enquanto"));
  assert.ok(!prompt.includes("Etapas do funil"));
});
