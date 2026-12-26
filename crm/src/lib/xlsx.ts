// Leitor de planilha .xlsx, só o necessário para mostrar uma na tela: nomes das abas, textos, números e o
// jeito de cada número (reais, porcentagem). Roda no servidor, sem dependência nova.
import { inflateRawSync } from "node:zlib";

export type NumberFormat = "brl" | "percent" | "number";

export interface NumberCell {
  value: number;
  format: NumberFormat;
  decimals: number;
}

export type Cell = string | NumberCell;

export interface Sheet {
  name: string;
  rows: Cell[][];
}

/** Erro com texto que pode ir para a tela. */
export class SheetError extends Error {}

const LIMITS = { sheets: 10, rows: 2000, columns: 50, entryBytes: 5_000_000 };
const NOT_XLSX = "Não consegui ler. Envie um arquivo .xlsx.";

/** Abre o .xlsx, que é um zip: devolve o texto de cada arquivo de dentro quando pedido. */
function openZip(file: Buffer) {
  const end = file.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (end < 0) throw new SheetError(NOT_XLSX);

  const entries = new Map<string, { method: number; size: number; offset: number }>();
  let at = file.readUInt32LE(end + 16);
  for (let index = 0; index < file.readUInt16LE(end + 10); index += 1) {
    if (file.readUInt32LE(at) !== 0x02014b50) throw new SheetError(NOT_XLSX);
    const nameLength = file.readUInt16LE(at + 28);
    const name = file.toString("utf8", at + 46, at + 46 + nameLength);
    entries.set(name, {
      method: file.readUInt16LE(at + 10),
      size: file.readUInt32LE(at + 20),
      offset: file.readUInt32LE(at + 42),
    });
    at += 46 + nameLength + file.readUInt16LE(at + 30) + file.readUInt16LE(at + 32);
  }

  return (name: string) => {
    const entry = entries.get(name);
    if (!entry) return "";
    const start = entry.offset + 30 + file.readUInt16LE(entry.offset + 26) + file.readUInt16LE(entry.offset + 28);
    const data = file.subarray(start, start + entry.size);
    const content = entry.method === 0 ? data : inflateRawSync(data, { maxOutputLength: LIMITS.entryBytes });
    // Alguns programas escrevem as marcas com prefixo (<x:row>): sem ele a leitura é a mesma.
    return content.toString("utf8").replace(/<(\/?)[A-Za-z][\w-]*:/g, "<$1");
  };
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function decode(text: string) {
  return text.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (_, entity: string) => {
    if (entity[0] !== "#") return ENTITIES[entity];
    const code = entity[1] === "x" ? Number.parseInt(entity.slice(2), 16) : Number(entity.slice(1));
    return code <= 0x10ffff ? String.fromCodePoint(code) : "";
  });
}

const attribute = (attributes: string, name: string) =>
  decode(new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(attributes)?.[1] ?? "");

/** Cada elemento com esse nome: os atributos e o que vai dentro. */
function elements(xml: string, tag: string) {
  const pattern = new RegExp(`<${tag}(?=[\\s/>])([^>]*?)(?:/>|>([\\s\\S]*?)</${tag}>)`, "g");
  return [...xml.matchAll(pattern)].map((match) => ({ attributes: match[1], inner: match[2] ?? "" }));
}

const textOf = (xml: string) =>
  elements(xml.replace(/<rPh[\s\S]*?<\/rPh>/g, ""), "t")
    .map(({ inner }) => decode(inner))
    .join("");

/** O formato de número de cada estilo de célula, na ordem em que as células apontam. */
function numberStyles(styles: string) {
  const codes = new Map(
    elements(styles, "numFmt").map(({ attributes }) => [
      Number(attribute(attributes, "numFmtId")),
      attribute(attributes, "formatCode"),
    ]),
  );
  // Os formatos prontos do Excel que interessam aqui: porcentagem (9 e 10) e moeda (5 a 8, 42 e 44).
  for (const [id, code] of [
    [3, "#,##0"],
    [4, "#,##0.00"],
    [9, "0%"],
    [10, "0.00%"],
    [5, "R$ #,##0"],
    [6, "R$ #,##0"],
    [7, "R$ #,##0.00"],
    [8, "R$ #,##0.00"],
    [42, "R$ #,##0"],
    [44, "R$ #,##0.00"],
  ] as const) {
    if (!codes.has(id)) codes.set(id, code);
  }

  const cellStyles = elements(styles, "cellXfs")[0]?.inner ?? "";
  return elements(cellStyles, "xf").map(({ attributes }) => {
    const code = (codes.get(Number(attribute(attributes, "numFmtId"))) ?? "").split(";")[0];
    let format: NumberFormat = "number";
    if (code.includes("%")) format = "percent";
    else if (code.includes("R$")) format = "brl";
    const places = /\.(0+)/.exec(code)?.[1].length;
    return { format, decimals: places ?? (code ? 0 : null) };
  });
}

function columnIndex(reference: string) {
  let index = 0;
  for (const letter of /^[A-Z]*/.exec(reference)?.[0] ?? "") index = index * 26 + letter.charCodeAt(0) - 64;
  return index - 1;
}

interface Context {
  shared: string[];
  styles: ReturnType<typeof numberStyles>;
}

function readCell({ attributes, inner }: { attributes: string; inner: string }, { shared, styles }: Context): Cell {
  const type = attribute(attributes, "t");
  if (type === "inlineStr") return textOf(inner);
  const raw = elements(inner, "v")[0]?.inner;
  if (raw === undefined || raw === "") {
    // Fórmula sem o resultado salvo apareceria vazia: melhor recusar e explicar.
    if (/<f[\s/>]/.test(inner)) {
      throw new SheetError(
        "Essa planilha tem fórmulas sem o resultado salvo. Abra no Excel ou no Google Planilhas, salve e envie de novo.",
      );
    }
    return "";
  }
  if (type === "s") return shared[Number(raw)] ?? "";
  if (type === "str" || type === "e") return decode(raw);
  if (type === "b") return raw === "1" ? "Sim" : "Não";

  const value = Number(raw);
  if (!Number.isFinite(value)) return decode(raw);
  const style = styles[Number(attribute(attributes, "s") || 0)];
  return {
    value,
    format: style?.format ?? "number",
    // Sem formato definido, mostra até duas casas, só quando o número tem.
    decimals: style?.decimals ?? (Number.isInteger(value) ? 0 : 2),
  };
}

function readRows(xml: string, context: Context) {
  const rows: Cell[][] = [];
  for (const [position, row] of elements(xml, "row").entries()) {
    const number = Number(attribute(row.attributes, "r") || position + 1);
    if (number > LIMITS.rows) throw new SheetError(`Cada aba pode ter até ${LIMITS.rows} linhas.`);
    const cells: Cell[] = [];
    for (const [order, cell] of elements(row.inner, "c").entries()) {
      const reference = attribute(cell.attributes, "r");
      const column = reference ? columnIndex(reference) : order;
      if (column >= LIMITS.columns) throw new SheetError(`Cada aba pode ter até ${LIMITS.columns} colunas.`);
      cells[column] = readCell(cell, context);
    }
    rows[number - 1] = Array.from(cells, (value) => value ?? "");
  }
  return Array.from(rows, (row) => row ?? []);
}

/** Tira as linhas vazias do fim e deixa todas com a mesma largura. */
function square(rows: Cell[][]) {
  while (rows.length > 0 && rows[rows.length - 1].every((cell) => cell === "")) rows.pop();
  const width = Math.max(0, ...rows.map((row) => row.length));
  return rows.map((row) => Array.from({ length: width }, (_, column) => row[column] ?? ""));
}

function parse(file: Buffer): Sheet[] {
  const read = openZip(file);
  const workbook = read("xl/workbook.xml");
  const targets = new Map(
    elements(read("xl/_rels/workbook.xml.rels"), "Relationship").map(({ attributes }) => [
      attribute(attributes, "Id"),
      attribute(attributes, "Target"),
    ]),
  );
  const context: Context = {
    shared: elements(read("xl/sharedStrings.xml"), "si").map(({ inner }) => textOf(inner)),
    styles: numberStyles(read("xl/styles.xml")),
  };

  const listed = elements(workbook, "sheet").filter(({ attributes }) => !/state="(very)?[Hh]idden"/.test(attributes));
  if (listed.length === 0) throw new SheetError(NOT_XLSX);
  if (listed.length > LIMITS.sheets) throw new SheetError(`A planilha pode ter até ${LIMITS.sheets} abas.`);

  return listed.map(({ attributes }) => {
    const target = targets.get(attribute(attributes, "r:id") || attribute(attributes, "id")) ?? "";
    const path = target.startsWith("/") ? target.slice(1) : `xl/${target}`;
    return { name: attribute(attributes, "name"), rows: square(readRows(read(path), context)) };
  });
}

export function readXlsx(file: Buffer): Sheet[] {
  try {
    return parse(file);
  } catch (error) {
    if (error instanceof SheetError) throw error;
    throw new SheetError(NOT_XLSX);
  }
}
