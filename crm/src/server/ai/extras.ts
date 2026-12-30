// O que a IA alcança além das listas: busca (usada pelo ChatGPT na pesquisa), pedidos prontos, mensagens de
// WhatsApp, "não fechou" e os andamentos dos processos. Cada um só aparece com a permissão do módulo, e o banco
// cobra as mesmas regras.
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

import { BOARDS, type BoardKind } from "@/app/(main)/dashboard/_components/board/data";
import type { Segment } from "@/data/segments";
import { AI_MODULES, type AiModuleKey, type AiOp, type AiStatus } from "@/lib/ai";
import { daySummary } from "@/lib/ai-connect";
import { rankDocs, type SearchDoc } from "@/lib/ai-search";
import { brazilDay, todayInBrazil } from "@/lib/brazil-date";
import { lostNote, lostReasons } from "@/lib/lost";
import { messagesSchema, messageText, readyMessages } from "@/lib/messages";
import type { SupabaseServer } from "@/lib/supabase/server";
import { brazilWhatsApp, whatsappLink } from "@/lib/whatsapp";

type ToolReply = { content: { type: "text"; text: string }[]; isError?: boolean };
type Write = PromiseLike<{ data: unknown; error: { code?: string; message: string } | null }>;

/** O que buildServer já tem na mão: as mesmas travas de leitura e gravação das outras ferramentas. */
export interface Toolkit {
  server: McpServer;
  supabase: SupabaseServer;
  status: AiStatus;
  segment: Segment;
  /** Endereço do SIGRA, para o app citar a tela de onde veio. */
  origin: string;
  allowed: ReadonlyMap<AiModuleKey, { label: string; ops: Set<AiOp> }>;
  can: (key: AiModuleKey, op: AiOp) => boolean;
  read: (request: () => Promise<ToolReply>) => Promise<ToolReply>;
  write: (request: () => Write, done: string) => Promise<ToolReply>;
  reply: (value: unknown) => ToolReply;
  refuse: (message: string) => ToolReply;
  allRows: <T>(
    page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
  ) => Promise<T[]>;
}

const id = z.uuid().describe("O id que veio na lista");
const day = z.iso.date().describe("AAAA-MM-DD");
const readHints = { readOnlyHint: true, openWorldHint: false };
const createHints = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };
const changeHints = { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false };

const money = (value: number) => `R$ ${value.toFixed(2).replace(".", ",")}`;
const line = (...pieces: (string | false | null | undefined)[]) => pieces.filter(Boolean).join(" · ");

const RECORD_KEYS = ["imoveis", "contratos", "matriculas", "turmas", "processos", "prazos"] as const;
const CATALOG_KEYS = ["cardapio", "servicos", "planos"] as const;
const BOARD_KEYS = ["pedidos", "orcamentos", "ordens", "chamados"] as const;
const AGENDA_KEYS = ["visitas", "atendimentos"] as const;

/** Os cadastros de um módulo como documentos de busca. Com "only", só aquele. */
async function loadDocs({ supabase, allRows }: Toolkit, key: AiModuleKey, only?: string): Promise<SearchDoc[]> {
  // O mesmo recorte em todas as tabelas: um cadastro só, ou todos em ordem.
  const pick = <Q extends { eq: (column: "id", value: string) => Q }>(query: Q) =>
    only ? query.eq("id", only) : query;
  const doc = (rowId: string, title: string, text: string): SearchDoc => ({ id: `${key}:${rowId}`, title, text });

  if (key === "clientes") {
    const rows = await allRows((from, to) =>
      pick(supabase.from("clients").select("*")).order("created_at", { ascending: false }).order("id").range(from, to),
    );
    return rows.map((row) =>
      doc(
        row.id,
        row.name,
        line(
          row.phone && `telefone ${row.phone}`,
          `etapa ${row.stage}`,
          row.origin && `origem ${row.origin}`,
          row.detail,
          `último contato ${row.last_contact}`,
          row.lost_on && `não fechou: ${row.lost_reason}`,
        ),
      ),
    );
  }
  if (key === "tarefas") {
    const rows = await allRows((from, to) =>
      pick(supabase.from("tasks").select("*")).order("created_at", { ascending: false }).order("id").range(from, to),
    );
    return rows.map((row) =>
      doc(row.id, row.title, line(row.done_at ? "feita" : "aberta", row.due_date && `prazo ${row.due_date}`)),
    );
  }
  if (key === "cobrancas") {
    const rows = await allRows((from, to) =>
      pick(supabase.from("charges").select("*")).order("due_date").order("id").range(from, to),
    );
    return rows.map((row) =>
      doc(
        row.id,
        `Cobrança de ${row.person}`,
        line(
          row.description,
          money(row.value),
          `vence ${row.due_date}`,
          row.paid_at ? `paga em ${brazilDay(row.paid_at)}` : "em aberto",
        ),
      ),
    );
  }
  if ((RECORD_KEYS as readonly string[]).includes(key)) {
    const rows = await allRows((from, to) =>
      pick(
        supabase
          .from("records")
          .select("*")
          .eq("kind", key as (typeof RECORD_KEYS)[number]),
      )
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to),
    );
    return rows.map((row) =>
      doc(
        row.id,
        row.name,
        line(
          row.detail,
          row.status,
          row.value !== null && money(row.value),
          row.deal,
          row.due_date && `prazo ${row.due_date}`,
          row.case_number && `número ${row.case_number}`,
          row.court,
        ),
      ),
    );
  }
  if ((CATALOG_KEYS as readonly string[]).includes(key)) {
    const rows = await allRows((from, to) =>
      pick(
        supabase
          .from("catalog_items")
          .select("*")
          .eq("kind", key as (typeof CATALOG_KEYS)[number]),
      )
        .order("name")
        .order("id")
        .range(from, to),
    );
    return rows.map((row) =>
      doc(row.id, row.name, line(row.category, row.detail, money(row.price), row.active ? "" : "pausado")),
    );
  }
  if ((BOARD_KEYS as readonly string[]).includes(key)) {
    const config = BOARDS[key as BoardKind];
    const rows = await allRows((from, to) =>
      pick(
        supabase
          .from("tickets")
          .select("*")
          .eq("kind", key as BoardKind),
      )
        .order("number", { ascending: false })
        .order("id")
        .range(from, to),
    );
    return rows.map((row) =>
      doc(
        row.id,
        `${config.noun} ${row.number}: ${row.person}`,
        line(row.description, money(row.value), config.stages[row.stage], `aberto em ${brazilDay(row.created_at)}`),
      ),
    );
  }
  if ((AGENDA_KEYS as readonly string[]).includes(key)) {
    const rows = await allRows((from, to) =>
      pick(
        supabase
          .from("events")
          .select("*")
          .eq("kind", key as (typeof AGENDA_KEYS)[number]),
      )
        .order("starts_at", { ascending: false })
        .order("id")
        .range(from, to),
    );
    return rows.map((row) =>
      doc(row.id, `${row.subject}: ${row.person}`, `em ${brazilDay(row.starts_at)} (${row.starts_at})`),
    );
  }
  return [];
}

/** O endereço da tela do módulo, que o app cita como fonte. */
const screenUrl = (origin: string, key: AiModuleKey) => `${origin}${AI_MODULES[key].url}`;

/** "search" e "fetch": o formato que o ChatGPT pede para a pesquisa aprofundada e que os outros apps também usam. */
function registerSearch(kit: Toolkit) {
  const { server, supabase, allowed, origin, read, reply, refuse } = kit;
  if (allowed.size === 0) return;
  const hit = z.object({ id: z.string(), title: z.string(), url: z.string() });

  server.registerTool(
    "search",
    {
      title: "Procurar no SIGRA",
      description: "Procura por nome, telefone ou assunto em tudo o que está liberado. Depois use fetch com o id.",
      inputSchema: z.object({ query: z.string().trim().max(200) }),
      outputSchema: z.object({ results: z.array(hit) }),
      annotations: readHints,
    },
    async ({ query }) =>
      read(async () => {
        const docs = (await Promise.all([...allowed.keys()].map((key) => loadDocs(kit, key)))).flat();
        const results = rankDocs(docs, query).map((doc) => {
          const key = doc.id.split(":")[0] as AiModuleKey;
          const label = allowed.get(key)?.label ?? key;
          return { id: doc.id, title: `${doc.title} (${label})`, url: screenUrl(origin, key) };
        });
        return { ...reply({ results }), structuredContent: { results } };
      }),
  );

  server.registerTool(
    "fetch",
    {
      title: "Abrir um resultado da procura",
      description: "Traz o cadastro inteiro de um id que veio de search, com o histórico quando houver.",
      inputSchema: z.object({ id: z.string().max(80) }),
      outputSchema: z.object({ id: z.string(), title: z.string(), text: z.string(), url: z.string() }),
      annotations: readHints,
    },
    async (input) =>
      read(async () => {
        const [key = "", rowId = ""] = input.id.split(":");
        const module = allowed.get(key as AiModuleKey);
        if (!module || !z.uuid().safeParse(rowId).success) return refuse("Não encontrei esse cadastro.");
        const [found] = await loadDocs(kit, key as AiModuleKey, rowId);
        if (!found) return refuse("Não encontrei esse cadastro.");
        const history: string[] = [];
        if (key === "clientes") {
          const notes = await supabase
            .from("client_notes")
            .select("kind, body, happened_on")
            .eq("client_id", rowId)
            .order("happened_on", { ascending: false })
            .limit(50);
          history.push(...(notes.data ?? []).map((note) => line(note.happened_on, note.kind, note.body)));
        }
        if (key === "processos") {
          const notes = await supabase
            .from("record_notes")
            .select("body, happened_on")
            .eq("record_id", rowId)
            .order("happened_on", { ascending: false })
            .limit(50);
          history.push(...(notes.data ?? []).map((note) => line(note.happened_on, note.body)));
        }
        const result = {
          id: found.id,
          title: `${found.title} (${module.label})`,
          text: [found.text, ...(history.length ? ["Histórico:", ...history] : [])].join("\n"),
          url: screenUrl(origin, key as AiModuleKey),
        };
        return { ...reply(result), structuredContent: result };
      }),
  );
}

/** Pedidos prontos que aparecem dentro do app (no Claude, no botão de mais do conector). */
function registerPrompts({ server, allowed, can }: Toolkit) {
  const ask = (name: string, title: string, text: string) =>
    server.registerPrompt(name, { title, description: title }, () => ({
      messages: [{ role: "user" as const, content: { type: "text" as const, text } }],
    }));

  if (allowed.size === 0) return;
  const modules = [...allowed].map(([key, { label }]) => ({ key, label, ops: [] }));
  ask(
    "resumo_do_dia",
    "Resumo do meu dia no SIGRA",
    `Me dê o resumo do meu dia no SIGRA com: ${daySummary(modules).join("; ")}. Termine com as 3 próximas ações que você recomenda e o porquê de cada uma.`,
  );
  if (can("clientes", "ver")) {
    ask(
      "quem_retornar",
      "Quem preciso chamar de volta",
      "No SIGRA, ache quem está há mais tempo sem contato, tirando quem não fechou. Para os 5 primeiros, prepare a mensagem com as mensagens_prontas e o link_whatsapp. Não envie nada: eu reviso e envio.",
    );
  }
  if (can("cobrancas", "ver")) {
    ask(
      "cobrar_atrasados",
      "Cobrar quem está atrasado",
      "No SIGRA, liste as cobranças vencidas, das mais antigas para as mais novas, com o total. Para quem tem cadastro, prepare um lembrete gentil e o link do WhatsApp. Não envie nada: eu reviso e envio.",
    );
  }
}

/** Mensagens prontas da empresa e o link que abre o WhatsApp já escrito. Quem envia é sempre a pessoa. */
function registerWhatsApp({ server, supabase, status, segment, can, read, reply, refuse }: Toolkit) {
  if (!can("clientes", "ver")) return;
  const own = messagesSchema.safeParse(status.ready_messages).data ?? null;
  const messages = readyMessages(segment.id, own);

  server.registerTool(
    "mensagens_prontas",
    {
      title: "Mensagens prontas de WhatsApp",
      description: "Os textos que a empresa usa. A saudação com o nome da pessoa entra sozinha no link_whatsapp.",
      inputSchema: z.object({}),
      annotations: readHints,
    },
    async () =>
      read(async () => reply(messages.map(({ id: key, title, body }) => ({ id: key, titulo: title, texto: body })))),
  );

  server.registerTool(
    "link_whatsapp",
    {
      title: "Preparar uma mensagem de WhatsApp",
      description:
        "Monta o link que abre o WhatsApp com a mensagem escrita. Não envia nada: passe o link para a pessoa revisar e enviar.",
      inputSchema: z.object({
        cliente_id: id,
        modelo_id: z.string().max(40).optional().describe("Um id de mensagens_prontas"),
        texto: z.string().trim().min(1).max(1000).optional().describe("Texto próprio, no lugar do modelo"),
      }),
      annotations: readHints,
    },
    async (input) =>
      read(async () => {
        const found = await supabase.from("clients").select("name, phone").eq("id", input.cliente_id).maybeSingle();
        if (found.error) throw new Error(found.error.message);
        if (!found.data) return refuse("Não encontrei esse cadastro.");
        const model = messages.find((message) => message.id === input.modelo_id);
        const text = input.texto ?? (model && messageText(model, found.data.name, status.company));
        if (!text) return refuse("Diga o modelo_id ou o texto.");
        return reply({
          pessoa: found.data.name,
          mensagem: text,
          link: whatsappLink(text, found.data.phone),
          ...(!brazilWhatsApp(found.data.phone) && {
            aviso: "O telefone não parece válido: o WhatsApp vai pedir para escolher o contato.",
          }),
        });
      }),
  );
}

/** "Não fechou" e a volta para o funil, como na tela. */
function registerLost({ server, supabase, status, segment, can, write }: Toolkit) {
  if (!can("clientes", "alterar")) return;
  const note = (clientId: string, body: string) =>
    supabase.from("client_notes").insert({
      company_id: status.company_id,
      client_id: clientId,
      kind: "anotacao",
      body,
      happened_on: todayInBrazil(),
    });

  server.registerTool(
    "marcar_nao_fechou",
    {
      title: "Marcar que não fechou",
      description: "Tira a pessoa do funil, com o motivo anotado. Nada é apagado.",
      inputSchema: z.object({
        cliente_id: id,
        motivo: z.enum(lostReasons(segment.id) as [string, ...string[]]),
        detalhe: z.string().trim().max(500).optional(),
      }),
      annotations: changeHints,
    },
    async (input) =>
      write(async () => {
        const changed = await supabase
          .from("clients")
          .update({ lost_on: todayInBrazil(), lost_reason: input.motivo })
          .eq("id", input.cliente_id)
          .select("id");
        if (changed.error || !changed.data?.length) return changed;
        const saved = await note(input.cliente_id, lostNote(input.motivo, input.detalhe ?? ""));
        return saved.error ? saved : changed;
      }, "Marcado como não fechou."),
  );

  server.registerTool(
    "reabrir_contato",
    {
      title: "Voltar uma pessoa para o funil",
      description: 'Desfaz o "não fechou"; a pessoa volta para a etapa em que estava.',
      inputSchema: z.object({ cliente_id: id }),
      annotations: changeHints,
    },
    async (input) =>
      write(async () => {
        const changed = await supabase
          .from("clients")
          .update({ lost_on: null, lost_reason: "" })
          .eq("id", input.cliente_id)
          .select("id");
        if (changed.error || !changed.data?.length) return changed;
        const saved = await note(input.cliente_id, "Voltou para o funil.");
        return saved.error ? saved : changed;
      }, "Voltou para o funil."),
  );
}

/** Os andamentos anotados à mão em cada processo. */
function registerProcessNotes({ server, supabase, status, can, read, write, reply, refuse }: Toolkit) {
  if (!can("processos", "ver")) return;
  server.registerTool(
    "listar_andamentos",
    {
      title: "Ver os andamentos de um processo",
      description: "O que foi anotado no processo, do mais novo para o mais antigo.",
      inputSchema: z.object({ processo_id: id }),
      annotations: readHints,
    },
    async (input) =>
      read(async () => {
        const notes = await supabase
          .from("record_notes")
          .select("body, happened_on")
          .eq("record_id", input.processo_id)
          .order("happened_on", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(100);
        if (notes.error) throw new Error(notes.error.message);
        return reply((notes.data ?? []).map((note) => ({ dia: note.happened_on, texto: note.body })));
      }),
  );

  if (!can("processos", "alterar")) return;
  server.registerTool(
    "registrar_andamento",
    {
      title: "Anotar um andamento",
      description: "Anota no processo o que aconteceu. Não consulta o tribunal.",
      inputSchema: z.object({
        processo_id: id,
        texto: z.string().trim().min(1).max(1000),
        dia: day.optional().describe("AAAA-MM-DD; padrão hoje"),
      }),
      annotations: createHints,
    },
    async (input) => {
      const found = await supabase
        .from("records")
        .select("id")
        .eq("id", input.processo_id)
        .eq("kind", "processos")
        .maybeSingle();
      if (!found.data) return refuse("Não encontrei esse processo.");
      return write(
        () =>
          supabase
            .from("record_notes")
            .insert({
              company_id: status.company_id,
              record_id: input.processo_id,
              body: input.texto,
              happened_on: input.dia ?? todayInBrazil(),
            })
            .select("id"),
        "Andamento anotado.",
      );
    },
  );
}

export function registerExtras(kit: Toolkit) {
  registerSearch(kit);
  registerPrompts(kit);
  registerWhatsApp(kit);
  registerLost(kit);
  registerProcessNotes(kit);
}
