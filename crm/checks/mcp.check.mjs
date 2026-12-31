// Sobe o servidor MCP de verdade, com um banco de mentira, e confere o que cada endereço oferece.
// Roda no CI: npm test. Só dados fictícios. O que o banco recusa é conferido em supabase/checks.

import { createMcpHandler } from "@modelcontextprotocol/server";
import { createJiti } from "jiti";

import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

// Carrega o TypeScript do app com os mesmos apelidos ("@/...") do projeto.
const jiti = createJiti(import.meta.url, {
  jsx: true,
  alias: { "@": fileURLToPath(new URL("../src", import.meta.url)) },
});
const { buildServer } = await jiti.import("../src/server/ai/tools.ts");
const { AI_OPS, companyModules, presetPermissions } = await jiti.import("../src/lib/ai.ts");
const { FULL_SCOPE, narrowPermissions } = await jiti.import("../src/lib/ai-connect.ts");

const COMPANY = "10000000-0000-4000-8000-000000000001";
const CLIENT = "20000000-0000-4000-8000-000000000001";
const PROCESS = "30000000-0000-4000-8000-000000000001";

const TABLES = {
  clients: [
    {
      id: CLIENT,
      name: "Camila Rocha",
      phone: "00 90000-0000",
      stage: "Novo",
      origin: "Indicação",
      detail: "Trabalhista",
      last_contact: "2026-12-01",
      lost_on: null,
      lost_reason: "",
    },
  ],
  client_notes: [{ client_id: CLIENT, kind: "anotacao", body: "Pediu retorno.", happened_on: "2026-12-02" }],
  records: [
    {
      id: PROCESS,
      kind: "processos",
      name: "Camila Rocha",
      detail: "Verbas rescisórias",
      status: "Em andamento",
      value: null,
      deal: null,
      due_date: null,
      case_number: "0000148-22.2026.5.01.0000",
      court: "2ª Vara do Trabalho de Vila Serena",
      process_id: null,
    },
  ],
  record_notes: [{ record_id: PROCESS, body: "Audiência marcada.", happened_on: "2026-12-03" }],
};

/** Só o que as ferramentas usam do cliente do Supabase: filtros, leitura e o que foi gravado. */
function fakeDatabase() {
  const writes = [];
  return {
    writes,
    from(table) {
      const filters = [];
      let written = null;
      const rows = () => (TABLES[table] ?? []).filter((row) => filters.every((match) => match(row)));
      const result = () => ({ data: written ? [{ id: written }] : rows(), error: null });
      const query = {
        eq: (column, value) => {
          filters.push((row) => row[column] === undefined || row[column] === value);
          return query;
        },
        maybeSingle: async () => ({ data: rows()[0] ?? null, error: null }),
        // biome-ignore lint/suspicious/noThenProperty: o cliente do Supabase também é aguardado direto.
        then: (done, failed) => Promise.resolve(result()).then(done, failed),
      };
      for (const name of ["select", "is", "gte", "lte", "order", "range", "limit"]) query[name] = () => query;
      for (const name of ["insert", "update", "delete"]) {
        query[name] = (row) => {
          writes.push({ table, action: name, row });
          written = "40000000-0000-4000-8000-000000000001";
          return query;
        };
      }
      return query;
    },
  };
}

const ALL = presetPermissions(companyModules("advocacia", null), AI_OPS);

function connection({ scope = FULL_SCOPE, permissions = ALL, enabled = true, segment = "advocacia" } = {}) {
  const database = fakeDatabase();
  const status = {
    company_id: COMPANY,
    company: "Duarte Advocacia",
    segment,
    team_size: null,
    hidden_modules: [],
    role: "owner",
    name: "Marina Duarte",
    email: "marina@sigra.example",
    enabled,
    permissions: narrowPermissions(permissions, scope),
    overdue_days: 0,
  };
  const context = { supabase: database, userId: "u", status, scope, origin: "https://sigra.example" };
  const handler = createMcpHandler(() => buildServer(context), { legacy: "stateless" });

  async function call(method, params = {}) {
    const response = await handler.fetch(
      new Request("https://sigra.example/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      }),
    );
    const raw = await response.text();
    const events = raw.split("\n").filter((line) => line.startsWith("data:"));
    const message = JSON.parse(events.length > 0 ? events.at(-1).slice(5) : raw);
    assert.equal(message.error, undefined, JSON.stringify(message.error));
    return message.result;
  }

  return {
    database,
    call,
    tools: async () => (await call("tools/list")).tools,
    names: async () => (await call("tools/list")).tools.map((tool) => tool.name),
    run: (name, args) => call("tools/call", { name, arguments: args }),
  };
}

test("com tudo liberado, a advocacia recebe a busca, o WhatsApp e os andamentos", async () => {
  const names = await connection().names();
  for (const name of [
    "minhas_permissoes",
    "search",
    "fetch",
    "listar_clientes",
    "excluir_cliente",
    "mensagens_prontas",
    "link_whatsapp",
    "marcar_nao_fechou",
    "listar_andamentos",
    "registrar_andamento",
  ]) {
    assert.ok(names.includes(name), name);
  }
});

test("só leitura não oferece nenhuma ferramenta que grava", async () => {
  const tools = await connection({ scope: { readOnly: true, parts: null } }).tools();
  assert.ok(tools.length > 5);
  for (const tool of tools) assert.equal(tool.annotations?.readOnlyHint, true, tool.name);
});

test("um endereço só com tarefas não mostra clientes nem processos", async () => {
  const names = await connection({ scope: { readOnly: false, parts: ["tarefas"] } }).names();
  assert.ok(names.includes("listar_tarefas"));
  for (const name of ["listar_clientes", "link_whatsapp", "listar_processos", "listar_andamentos"]) {
    assert.ok(!names.includes(name), name);
  }
});

test("com a IA desligada só sobra o aviso de permissões", async () => {
  assert.deepEqual(await connection({ enabled: false }).names(), ["minhas_permissoes"]);
});

test("a busca acha a pessoa e o processo, e o fetch traz o histórico", async () => {
  const { run } = connection();
  const found = await run("search", { query: "camila" });
  const ids = found.structuredContent.results.map((hit) => hit.id);
  assert.ok(ids.includes(`clientes:${CLIENT}`));
  assert.ok(ids.includes(`processos:${PROCESS}`));
  assert.ok(found.structuredContent.results.every((hit) => hit.url.startsWith("https://sigra.example/dashboard/")));

  const opened = await run("fetch", { id: `processos:${PROCESS}` });
  assert.match(opened.structuredContent.text, /Audiência marcada/);
  assert.match(opened.structuredContent.text, /0000148-22/);
});

test("fetch não abre o que o endereço deixou de fora", async () => {
  const { run } = connection({ scope: { readOnly: true, parts: ["tarefas"] } });
  const refused = await run("fetch", { id: `clientes:${CLIENT}` });
  assert.equal(refused.isError, true);
});

test("o link do WhatsApp leva a mensagem, sem enviar nada", async () => {
  const { run, database } = connection();
  const made = await run("link_whatsapp", { cliente_id: CLIENT, modelo_id: "retomar" });
  const answer = JSON.parse(made.content[0].text);
  assert.ok(answer.link.startsWith("https://wa.me/?text="), answer.link);
  assert.match(answer.mensagem, /^Oi, Camila!/);
  assert.deepEqual(database.writes, []);
});

test("anotar um andamento grava no processo da própria empresa", async () => {
  const { run, database } = connection();
  const saved = await run("registrar_andamento", { processo_id: PROCESS, texto: "Petição protocolada." });
  assert.notEqual(saved.isError, true);
  assert.equal(database.writes.length, 1);
  assert.equal(database.writes[0].table, "record_notes");
  assert.equal(database.writes[0].row.company_id, COMPANY);
});

test("os pedidos prontos aparecem para o app", async () => {
  const { call } = connection();
  const names = (await call("prompts/list")).prompts.map((prompt) => prompt.name);
  assert.deepEqual(names, ["resumo_do_dia", "quem_retornar", "cobrar_atrasados"]);
});

test("a conta do desenvolvedor recebe todos os módulos e os atalhos marcam cada um", () => {
  const modules = companyModules("desenvolvedor", "so-eu");
  assert.ok(modules.length >= 15);
  assert.ok(modules.some(({ key, label }) => key === "clientes" && label === "Clientes"));
  assert.equal(new Set(modules.map(({ key }) => key)).size, modules.length);
  const all = presetPermissions(modules, AI_OPS);
  assert.ok(modules.every(({ key }) => all[key].ver === true));
  const none = presetPermissions(modules, []);
  assert.ok(modules.every(({ key }) => all[key] && !Object.values(none[key]).includes(true)));
});

test("o cliente continua só com os módulos do segmento dele", () => {
  const keys = companyModules("advocacia", "so-eu").map(({ key }) => key);
  assert.ok(keys.includes("processos"));
  assert.ok(!keys.includes("cardapio"));
});

test("com tudo liberado, a conta do desenvolvedor sobe as ferramentas de todos os módulos", async () => {
  const permissions = presetPermissions(companyModules("desenvolvedor", null), AI_OPS);
  const names = await connection({ segment: "desenvolvedor", permissions }).names();
  for (const name of ["listar_clientes", "criar_cobranca", "criar_prazo", "criar_item_cardapio", "mover_chamado"]) {
    assert.ok(names.includes(name), name);
  }
});
