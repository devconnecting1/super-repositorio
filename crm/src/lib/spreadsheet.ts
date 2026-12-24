// Lê uma planilha (.xlsx ou .csv) no próprio aparelho: o arquivo não é enviado a lugar nenhum.

/** Problema com o arquivo que a pessoa pode resolver; a mensagem vai para a tela. */
export class SpreadsheetError extends Error {}

const MAX_BYTES = 5 * 1024 * 1024;
const BROKEN = "Não consegui abrir este arquivo. Salve de novo como .xlsx ou .csv e tente outra vez.";

/** As linhas e colunas da primeira aba, com o texto de cada célula. A posição na lista é o número da linha menos 1. */
export async function readSpreadsheet(file: File): Promise<string[][]> {
  if (file.size > MAX_BYTES) throw new SpreadsheetError("O arquivo passa de 5 MB. Divida a planilha e tente de novo.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  // O .xls antigo começa com D0 CF 11 E0.
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) {
    throw new SpreadsheetError("Este é o formato antigo do Excel (.xls). Salve como .xlsx ou .csv e tente de novo.");
  }
  // Todo .xlsx é um zip, que começa com "PK".
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return readXlsx(bytes);
  return parseCsv(decodeText(bytes));
}

/** O Excel em português salva CSV em Windows-1252, a não ser que se escolha "CSV UTF-8". */
export function decodeText(bytes: Uint8Array) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

/** O separador mais comum na primeira linha, fora de aspas: ";" no Excel daqui, "," no Google Planilhas. */
function delimiterOf(text: string) {
  const counts: Record<string, number> = { ";": 0, ",": 0, "\t": 0 };
  let quoted = false;
  for (const char of text) {
    if (char === '"') quoted = !quoted;
    else if (!quoted && (char === "\n" || char === "\r")) break;
    else if (!quoted && char in counts) counts[char] += 1;
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
}

export function parseCsv(source: string): string[][] {
  // Algumas planilhas começam com "sep=;", que só diz ao Excel qual é o separador.
  const hint = /^sep=(.)\r?\n/i.exec(source);
  const text = hint ? source.slice(hint[0].length) : source;
  const delimiter = hint?.[1] ?? delimiterOf(text);

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (char === '"' && cell === "") quoted = true;
    else if (char === delimiter) {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      rows.push([...row, cell]);
      row = [];
      cell = "";
    } else cell += char;
  }
  if (cell !== "" || row.length > 0) rows.push([...row, cell]);
  return rows;
}

/** Os arquivos de dentro do zip, abertos só quando pedidos. */
function unzip(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder();

  // O índice fica no fim do arquivo, antes de um comentário de até 65.535 bytes.
  let end = bytes.length - 22;
  while (end >= 0 && end >= bytes.length - 65_557 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0 || view.getUint32(end, true) !== 0x06054b50) throw new SpreadsheetError(BROKEN);

  const entries = new Map<string, { method: number; size: number; local: number }>();
  let offset = view.getUint32(end + 16, true);
  for (let i = view.getUint16(end + 10, true); i > 0; i--) {
    if (view.getUint32(offset, true) !== 0x02014b50) throw new SpreadsheetError(BROKEN);
    const nameLength = view.getUint16(offset + 28, true);
    const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLength));
    entries.set(name, {
      method: view.getUint16(offset + 10, true),
      size: view.getUint32(offset + 20, true),
      local: view.getUint32(offset + 42, true),
    });
    offset += 46 + nameLength + view.getUint16(offset + 30, true) + view.getUint16(offset + 32, true);
  }

  async function read(name: string) {
    const entry = entries.get(name);
    if (!entry) return null;
    const start = entry.local + 30 + view.getUint16(entry.local + 26, true) + view.getUint16(entry.local + 28, true);
    const data = bytes.slice(start, start + entry.size);
    if (entry.method === 0) return decoder.decode(data);
    if (entry.method !== 8) throw new SpreadsheetError(BROKEN);
    const inflated = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Response(inflated).text();
  }

  return { names: [...entries.keys()], read };
}

// Sem olhar o prefixo ("x:row" ou "row"): cada programa escreve de um jeito.
const all = (node: Document | Element, name: string) => Array.from(node.getElementsByTagNameNS("*", name));
const parseXml = (xml: string) => new DOMParser().parseFromString(xml, "application/xml");

/** O texto de um item, juntando os pedaços com formatação diferente e pulando a pronúncia japonesa. */
const textOf = (node: Element) =>
  all(node, "t")
    .filter((part) => part.parentElement?.localName !== "rPh")
    .map((part) => part.textContent ?? "")
    .join("");

/** "B3" é a coluna 1; "AA1", a 26. */
function columnOf(reference: string) {
  let column = 0;
  for (const letter of reference.replace(/\d+$/, "")) column = column * 26 + (letter.charCodeAt(0) - 64);
  return column - 1;
}

/** Número de planilha como texto: telefone sem "E+10" e sem sobra de casas decimais. */
export function numberText(raw: string) {
  const value = Number(raw);
  if (!Number.isFinite(value)) return raw;
  return Number.isInteger(value) ? String(value) : String(Math.round(value * 100) / 100);
}

async function firstSheetPath({ names, read }: ReturnType<typeof unzip>) {
  const workbook = await read("xl/workbook.xml");
  const relations = await read("xl/_rels/workbook.xml.rels");
  if (!workbook || !relations) throw new SpreadsheetError(BROKEN);
  const sheet = all(parseXml(workbook), "sheet").find((item) => !item.getAttribute("state")?.includes("idden"));
  const id = sheet?.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id");
  const target = all(parseXml(relations), "Relationship")
    .find((item) => item.getAttribute("Id") === id)
    ?.getAttribute("Target");
  const wanted = target?.startsWith("/") ? target.slice(1) : `xl/${target}`;
  // O nome usado para abrir a aba vem do índice do próprio zip, e não do texto lido do XML.
  const path = names.find((name) => name === wanted);
  if (!target || !path) throw new SpreadsheetError(BROKEN);
  return path;
}

async function readXlsx(bytes: Uint8Array): Promise<string[][]> {
  const zip = unzip(bytes);
  const { read } = zip;
  const sheet = await read(await firstSheetPath(zip));
  if (!sheet) throw new SpreadsheetError(BROKEN);
  const strings = await read("xl/sharedStrings.xml");
  const shared = strings ? all(parseXml(strings), "si").map(textOf) : [];

  const rows: string[][] = [];
  for (const row of all(parseXml(sheet), "row")) {
    const cells: string[] = [];
    for (const cell of all(row, "c")) {
      const reference = cell.getAttribute("r");
      const column = reference ? columnOf(reference) : cells.length;
      const type = cell.getAttribute("t");
      const value = all(cell, "v")[0]?.textContent ?? "";
      let text: string;
      if (type === "s") text = shared[Number(value)] ?? "";
      else if (type === "inlineStr") text = textOf(cell);
      else if (type === "str" || type === "e") text = type === "e" ? "" : value;
      else if (type === "b") text = value === "1" ? "Sim" : "Não";
      else text = value === "" ? "" : numberText(value);
      // Célula só formatada, sem nada, não conta: há planilha com um milhão delas.
      if (text === "") continue;
      while (cells.length < column) cells.push("");
      cells[column] = text;
    }
    if (cells.length === 0) continue;
    const line = Number(row.getAttribute("r")) || rows.length + 1;
    while (rows.length < line - 1) rows.push([]);
    rows[line - 1] = cells;
  }
  return rows;
}
