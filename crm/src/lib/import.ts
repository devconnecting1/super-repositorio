// De linhas de planilha para cadastros: reconhece as colunas, lê os valores e separa o que não entra.
import type { TeamMember } from "@/lib/team";
import { searchable } from "@/lib/utils";

export interface ImportField {
  id: string;
  label: string;
  /** Sem esta coluna não dá para importar. */
  required?: boolean;
  /** Nomes de coluna que valem, sem acento e em minúsculas, do mais certo ao menos certo. */
  names: string[];
}

/** Coluna escolhida para cada campo, contada do zero. */
export type Mapping = Record<string, number | undefined>;

export interface Preview<T> {
  items: T[];
  /** Linhas que ficam de fora, com o motivo. */
  skipped: { line: number; reason: string }[];
  /** O que foi ajustado nas linhas que entram. */
  notes: string[];
}

export const MAX_ROWS = 2000;

/** A primeira linha com algo escrito é a dos nomes das colunas. */
export function headerIndex(rows: string[][]) {
  return rows.findIndex((row) => row.some((cell) => cell.trim()));
}

export function guessMapping(header: string[], fields: ImportField[]): Mapping {
  const titles = header.map((title) => searchable(title).replace(/\s+/g, " "));
  const mapping: Mapping = {};
  const taken = new Set<number>();
  // Primeiro os nomes iguais; depois, os que só contêm ("Telefone do cliente").
  for (const matches of [
    (title: string, name: string) => title === name,
    // "Último contato" e "Data do contato" são datas, não o contato.
    (title: string, name: string) =>
      !/ultim|data/.test(title) && ` ${title.replace(/[^a-z0-9]+/g, " ")} `.includes(` ${name} `),
  ]) {
    for (const field of fields) {
      if (mapping[field.id] !== undefined) continue;
      for (const name of field.names) {
        const column = titles.findIndex((title, index) => !taken.has(index) && matches(title, name));
        if (column >= 0) {
          mapping[field.id] = column;
          taken.add(column);
          break;
        }
      }
    }
  }
  return mapping;
}

/** "R$ 1.800,00", "285000", "285.000" e "1,2 milhão" viram número. */
export function parseMoney(text: string): number | undefined {
  let scale = 1;
  if (/milh[aãoõ]/i.test(text)) scale = 1_000_000;
  else if (/\bmil\b/i.test(text)) scale = 1000;
  let digits = text.replace(/[^\d.,]/g, "").replace(/^[.,]+|[.,]+$/g, "");
  if (digits.includes(",") && digits.includes(".")) {
    // O separador que vem por último é o dos centavos.
    digits =
      digits.lastIndexOf(",") > digits.lastIndexOf(".")
        ? digits.replace(/\./g, "").replace(",", ".")
        : digits.replace(/,/g, "");
  } else if (/^\d{1,3}(,\d{3}){2,}$/.test(digits)) digits = digits.replace(/,/g, "");
  else if (digits.includes(",")) digits = digits.replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(digits)) digits = digits.replace(/\./g, "");
  const value = Math.round(Number(digits || Number.NaN) * scale * 100) / 100;
  return value > 0 && value <= 9_999_999_999 ? value : undefined;
}

/** O Excel às vezes guarda telefone como "5,52E+12", e aí os últimos números se perdem. */
const BROKEN_PHONE = /^\d([.,]\d+)?e\+\d+$/i;

/** O telefone sem o 55, para comparar; null quando não dá para saber quem é. */
function phoneKey(phone: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.length >= 12 && digits.startsWith("55")) digits = digits.slice(2);
  return digits.length >= 8 ? `tel:${digits}` : null;
}

export function personKey(person: { name: string; phone: string }) {
  return phoneKey(person.phone) ?? `nome:${searchable(person.name)}`;
}

/** Cada linha depois dos nomes das colunas, com o número dela na planilha e o texto de cada campo. */
function dataRows(rows: string[][], mapping: Mapping) {
  const start = headerIndex(rows) + 1;
  return rows.slice(start).flatMap((row, index) => {
    if (!row.some((cell) => cell.trim())) return [];
    const get = (field: string) => {
      const column = mapping[field];
      return column === undefined ? "" : (row[column] ?? "").trim();
    };
    return [{ line: start + index + 1, get }];
  });
}

const count = (total: number, one: string, many: string) => `${total} ${total === 1 ? one : many}`;
const lines = (total: number) => count(total, "linha", "linhas");

const repeated = (name: string, saved: boolean) =>
  saved ? `${name} já tem cadastro` : `${name} aparece mais de uma vez na planilha`;

// ---------- Pessoas ----------

export function personFields(detailLabel: string): ImportField[] {
  return [
    {
      id: "name",
      label: "Nome",
      required: true,
      names: ["nome", "nome completo", "cliente", "interessado", "lead"],
    },
    { id: "phone", label: "WhatsApp", names: ["whatsapp", "celular", "telefone", "fone", "tel", "contato"] },
    {
      id: "detail",
      label: detailLabel,
      names: [searchable(detailLabel), "procura", "o que procura", "interesse", "imovel de interesse"],
    },
    { id: "origin", label: "Origem", names: ["origem", "fonte", "canal", "como chegou", "midia"] },
    { id: "stage", label: "Etapa", names: ["etapa", "fase", "estagio", "status", "situacao"] },
    { id: "responsible", label: "Responsável", names: ["responsavel", "corretor", "atendente", "vendedor"] },
    { id: "note", label: "Anotação", names: ["anotacao", "anotacoes", "observacao", "observacoes", "obs", "notas"] },
  ];
}

export interface ImportedPerson {
  name: string;
  phone: string;
  detail: string;
  origin: string;
  stage: string;
  responsibleId?: string;
  note?: string;
}

/** Quem da equipe é "Renata", "Renata Alves" ou o e-mail dela. */
function findMember(team: TeamMember[], text: string) {
  const term = searchable(text);
  const exact = team.filter((member) => searchable(member.name) === term || member.email.toLowerCase() === term);
  if (exact.length === 1) return exact[0];
  const byFirst = team.filter((member) => searchable(member.name).split(/\s+/)[0] === term);
  return byFirst.length === 1 ? byFirst[0] : null;
}

export function readPeople(
  rows: string[][],
  mapping: Mapping,
  {
    stages,
    origins,
    team,
    existing,
  }: { stages: string[]; origins: string[]; team: TeamMember[]; existing: { name: string; phone: string }[] },
): Preview<ImportedPerson> {
  const items: ImportedPerson[] = [];
  const skipped: Preview<ImportedPerson>["skipped"] = [];
  const saved = new Set(existing.map(personKey));
  const seen = new Set<string>();
  const fixes = { stage: 0, phone: 0, responsible: 0, long: 0 };
  const cut = (text: string, max: number) => {
    if (text.length > max) fixes.long += 1;
    return text.slice(0, max);
  };

  for (const { line, get } of dataRows(rows, mapping)) {
    const name = cut(get("name"), 120);
    if (!name) {
      skipped.push({ line, reason: "sem nome" });
      continue;
    }
    let phone = get("phone");
    if (BROKEN_PHONE.test(phone)) {
      fixes.phone += 1;
      phone = "";
    }
    phone = phone.slice(0, 40);
    const key = personKey({ name, phone });
    if (saved.has(key) || seen.has(key)) {
      skipped.push({ line, reason: repeated(name, saved.has(key)) });
      continue;
    }
    seen.add(key);

    const stageText = searchable(get("stage"));
    const stage = stages.find((item) => searchable(item) === stageText);
    if (stageText && !stage) fixes.stage += 1;

    const originText = get("origin");
    const origin = origins.find((item) => searchable(item) === searchable(originText)) ?? cut(originText, 60);

    const owner = get("responsible");
    const member = owner ? findMember(team, owner) : null;
    // Sozinho na conta, não há o que escolher nem avisar.
    if (owner && !member && team.length > 1) fixes.responsible += 1;

    const note = cut(get("note"), 1000);
    items.push({
      name,
      phone,
      detail: cut(get("detail"), 200),
      origin,
      stage: stage ?? stages[0],
      ...(member && { responsibleId: member.id }),
      ...(note && { note }),
    });
  }

  const notes = [
    fixes.stage > 0 && `${lines(fixes.stage)} com etapa que não existe: entra em ${stages[0]}.`,
    fixes.responsible > 0 && `${lines(fixes.responsible)} com responsável fora da equipe: fica com você.`,
    fixes.phone > 0 && `${lines(fixes.phone)} com telefone estragado pelo Excel (tipo 5,5E+12): entra sem telefone.`,
    fixes.long > 0 && `${count(fixes.long, "texto longo foi encurtado", "textos longos foram encurtados")}.`,
  ].filter((note): note is string => !!note);

  return { items, skipped, notes };
}

// ---------- Imóveis ----------

export const PROPERTY_FIELDS: ImportField[] = [
  { id: "name", label: "Imóvel", required: true, names: ["imovel", "nome", "titulo", "anuncio", "tipo de imovel"] },
  { id: "place", label: "Bairro ou endereço", names: ["bairro", "endereco", "localizacao", "regiao", "cidade"] },
  { id: "detail", label: "Detalhes", names: ["detalhes", "descricao", "observacoes", "observacao", "obs"] },
  {
    id: "deal",
    label: "Venda ou aluguel",
    names: ["venda ou aluguel", "venda aluguel", "tipo de negocio", "negocio", "finalidade", "operacao", "tipo"],
  },
  {
    id: "value",
    label: "Preço ou aluguel",
    names: ["preco ou aluguel", "preco", "valor", "valor do imovel", "aluguel", "venda"],
  },
  { id: "status", label: "Situação", names: ["situacao", "status", "disponibilidade"] },
];

export interface ImportedProperty {
  name: string;
  detail: string;
  status: string;
  value?: number;
  deal: "venda" | "aluguel";
}

const STATUS_WORDS: [word: RegExp, status: string][] = [
  [/dispon|livre|a venda|para alugar/, "Disponível"],
  [/reserv/, "Reservado"],
  [/alugad|locad/, "Alugado"],
  [/vendid/, "Vendido"],
];

export function propertyKey(item: { name: string; detail: string; value?: number; deal?: string }) {
  return [searchable(item.name), searchable(item.detail), item.deal ?? "", item.value ?? ""].join("|");
}

export function readProperties(
  rows: string[][],
  mapping: Mapping,
  { existing }: { existing: { name: string; detail: string; value?: number; deal?: string }[] },
): Preview<ImportedProperty> {
  const items: ImportedProperty[] = [];
  const skipped: Preview<ImportedProperty>["skipped"] = [];
  const saved = new Set(existing.map(propertyKey));
  const seen = new Set<string>();
  const fixes = { value: 0, status: 0, long: 0 };
  const cut = (text: string, max: number) => {
    if (text.length > max) fixes.long += 1;
    return text.slice(0, max);
  };
  // Uma coluna de preço chamada "Aluguel" já diz o tipo.
  const priceTitle = searchable(rows[headerIndex(rows)]?.[mapping.value ?? -1] ?? "");
  const rentColumn = priceTitle.includes("alug") && !/preco|venda/.test(priceTitle);

  for (const { line, get } of dataRows(rows, mapping)) {
    const name = cut(get("name"), 160);
    if (!name) {
      skipped.push({ line, reason: "sem o nome do imóvel" });
      continue;
    }
    const detail = cut([get("place"), get("detail")].filter(Boolean).join(" · "), 200);

    const valueText = get("value");
    const value = parseMoney(valueText);
    if (valueText && value === undefined) fixes.value += 1;

    // A coluna de tipo manda; sem ela, o próprio texto costuma dizer ("para alugar", "locação").
    const column = searchable(get("deal"));
    const told = /alug|locac|locad|vend|compra/.test(column);
    const dealText = told ? column : searchable(`${name} ${detail} ${valueText}`);
    const deal = /alug|locac|locad|\/ ?mes/.test(dealText) || (!told && rentColumn) ? "aluguel" : "venda";

    const statusText = searchable(get("status"));
    const status = STATUS_WORDS.find(([word]) => word.test(statusText))?.[1];
    if (statusText && !status) fixes.status += 1;

    const item = { name, detail, status: status ?? "Disponível", value, deal } as const;
    const key = propertyKey(item);
    if (saved.has(key) || seen.has(key)) {
      skipped.push({ line, reason: repeated(name, saved.has(key)) });
      continue;
    }
    seen.add(key);
    items.push(item);
  }

  const notes = [
    items.length > 0 &&
      `${items.filter((item) => item.deal === "venda").length} para venda, ${items.filter((item) => item.deal === "aluguel").length} para aluguel.`,
    fixes.value > 0 && `${lines(fixes.value)} com preço que não entendi: entra sem preço.`,
    fixes.status > 0 && `${lines(fixes.status)} com situação desconhecida: entra como Disponível.`,
    fixes.long > 0 && `${count(fixes.long, "texto longo foi encurtado", "textos longos foram encurtados")}.`,
  ].filter((note): note is string => !!note);

  return { items, skipped, notes };
}

// ---------- Modelos ----------

/** Planilha de exemplo com nomes fictícios. O ";" e a marca no começo fazem o Excel daqui abrir certo. */
export function template(rows: string[][]) {
  const cell = (text: string) => (/[;"\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text);
  return `\uFEFF${rows.map((row) => row.map(cell).join(";")).join("\r\n")}\r\n`;
}

export function peopleTemplate(detailLabel: string, stages: string[], origins: string[], details: string[]) {
  return template([
    ["Nome", "WhatsApp", detailLabel, "Origem", "Etapa", "Responsável", "Anotação"],
    ["Camila Rocha", "(00) 90000-0001", details[0] ?? "", origins[0] ?? "", stages[0], "", "Prefere contato à tarde"],
    ["Bruno Teixeira", "(00) 90000-0002", details[1] ?? "", origins[1] ?? "", stages[1] ?? stages[0], "", ""],
  ]);
}

export const PROPERTY_TEMPLATE = [
  ["Imóvel", "Bairro", "Detalhes", "Venda ou aluguel", "Preço ou aluguel", "Situação"],
  ["Apartamento de 2 quartos", "Vila Serena", "60 m², 1 vaga", "Venda", "285000", "Disponível"],
  ["Casa com quintal", "Jardim das Acácias", "3 quartos", "Aluguel", "1800", "Disponível"],
];
