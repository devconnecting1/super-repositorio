// Erros do sistema: o que se guarda de um erro e o que sai antes de guardar. Vale no navegador e no servidor.

export type ErrorLevel = "erro" | "aviso";
export type ErrorSource = "navegador" | "servidor";

/** O endereço que o navegador usa para avisar que algo quebrou. */
export const REPORT_PATH = "/api/erros";
/** O commit publicado, gravado no código na hora da construção (next.config.mjs). */
export const RELEASE = process.env.SIGRA_RELEASE ?? "";

export const TRAIL_MAX = 6;
const MESSAGE_MAX = 500;
const ROUTE_MAX = 160;
const FRAMES_MAX = 5;

/** O que o navegador manda. O servidor limpa tudo antes de gravar. */
export interface BrowserReport {
  kind: "janela" | "promessa" | "tela";
  name: string;
  message: string;
  stack: string;
  path: string;
  trail: string[];
  release: string;
}

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
/** Entre aspas, só fica o que tem cara de nome de código: campo, tabela, regra ou código de erro. */
const CODE_WORD = /^([a-z_$][\w$.-]{0,60}|[A-Z0-9_]{2,40}|\[\p{L}+\])$/u;
const QUOTED = /(^|[\s([{=:,])(["'`])([^"'`\n]*)\2(?=$|[\s)\]}.,;:!?])/g;

/** Tira da mensagem o que pode identificar uma pessoa ou abrir uma conta. */
export function scrub(text: string, max = MESSAGE_MAX) {
  return (
    text
      .slice(0, 4000)
      // O banco repete a linha inteira ou o valor nestas duas frases.
      .replace(/Failing row contains \([\s\S]*\)/g, "Failing row contains ([dados])")
      .replace(/(Key \([^)]*\)=)\([\s\S]*?\)(?=\s|\.|$)/g, "$1([dado])")
      .replace(/\beyJ[\w-]+\.[\w-]+(\.[\w-]+)?/g, "[token]")
      .replace(/\bBearer\s+\S+/gi, "Bearer [token]")
      .replace(
        /(\$aact_|\bsb_(?:secret|publishable)_|\bsk_|\brk_|\bwhsec_|\bghp_|\bgithub_pat_|\bAIza|\bya29\.)[\w.$=+/-]+/g,
        "[chave]",
      )
      .replace(/\b[a-z][a-z0-9+.-]*:\/\/[^\s"'<>)]+/gi, "[link]")
      .replace(/\bwww\.[^\s"'<>)]+/gi, "[link]")
      .replace(/[^\s@"'<>()[\]:=,;/]+@[^\s@"'<>()[\]:=,;/]+\.[A-Za-z]{2,}/g, "[email]")
      .replace(UUID, "[id]")
      .replace(QUOTED, (all, before: string, quote: string, inner: string) =>
        CODE_WORD.test(inner) ? all : `${before}${quote}[texto]${quote}`,
      )
      .replace(/\b[\w-]{24,}\b/g, (word) => (/\d/.test(word) && /[a-z]/i.test(word) ? "[chave]" : word))
      // Telefone, CPF, CNPJ, cartão: sete números ou mais, mesmo separados.
      .replace(/(?:\+|\()?\d[\d .()/-]{5,}\d/g, (run) => (run.replace(/\D/g, "").length >= 7 ? "[número]" : run))
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, max)
  );
}

export function cleanName(name: string) {
  return /^[A-Za-z]\w{0,79}$/.test(name) ? name : "Erro";
}

function isCode(segment: string, before: string) {
  if (!segment || segment.startsWith("[")) return false;
  // O que vem depois destes dois é a chave de um link.
  if (before === "contato" || before === "convite") return true;
  if (/^\d+$/.test(segment) || /[@%]/.test(segment)) return true;
  return segment.length >= 16 && /\d/.test(segment);
}

/** A tela, sem busca, sem códigos e sem os grupos de pasta do Next.js. */
export function cleanRoute(path: string) {
  const parts = path.split(/[?#]/)[0].split("/");
  const clean = parts
    .filter((part) => !/^\(.*\)$/.test(part) && !part.startsWith("@"))
    .map((part, index, all) =>
      isCode(part, all[index - 1] ?? "") ? "[id]" : part.replace(/[^\w.\-[\]]/g, "").slice(0, 60),
    );
  return clean.join("/").slice(0, ROUTE_MAX);
}

/** O lugar de uma linha da pilha, no formato do Chrome ("at f (lugar)") ou do Firefox e Safari ("f@lugar"). */
function locationOf(line: string) {
  let text = line.trim();
  if (text.startsWith("at ")) {
    const open = text.indexOf(" (");
    text = text.endsWith(")") && open >= 0 ? text.slice(open + 2, -1) : text.slice(3).replace(/^async /, "");
  } else {
    const at = text.indexOf("@");
    if (at >= 0) text = text.slice(at + 1);
  }
  return /^(.+):(\d+):(\d+)$/.exec(text);
}

function cleanFile(file: string) {
  if (/-extension:|^node:|^<|^native/.test(file)) return "";
  const local = file.replace(/^[a-z-]+:\/\/[^/]*/i, "").split(/[?#]/)[0];
  const own = local.search(/\/_next\/|\.next\/|\/src\//);
  return (own >= 0 ? local.slice(own) : local)
    .replace(/^\//, "")
    .replace(/[^\w.\-/[\]()~]/g, "")
    .slice(-150);
}

/** "arquivo:linha:coluna" das primeiras linhas da pilha, sem o endereço do site nem o nome das funções. */
export function stackFrames(stack: string) {
  const frames: string[] = [];
  for (const line of stack.slice(0, 8000).split("\n")) {
    const found = locationOf(line);
    const file = found ? cleanFile(found[1]) : "";
    if (found && file) frames.push(`${file}:${found[2]}:${found[3]}`);
    if (frames.length === FRAMES_MAX) break;
  }
  return frames.join("\n");
}

/** Veio do código do SIGRA? Extensões do navegador e programas injetados na página ficam de fora. */
export function isOwnCode(frames: string) {
  return /(^|\n)(_next\/|\.next\/|src\/)/.test(frames);
}

// Barulho que não é problema do SIGRA: rede do celular, extensões e o que o Next.js usa para mudar de tela.
const NOISE = [
  /^Script error\.?$/i,
  /ResizeObserver loop/i,
  /Failed to fetch|^Load failed|NetworkError when attempting|network connection was lost/i,
  /AbortError|operation was aborted|ResponseAborted/i,
  /NEXT_(REDIRECT|NOT_FOUND|HTTP_ERROR_FALLBACK)|DYNAMIC_SERVER_USAGE|BAILOUT_TO_CLIENT_SIDE_RENDERING/,
];

export function isNoise(name: string, message: string) {
  return NOISE.some((pattern) => pattern.test(name) || pattern.test(message));
}

/** Aparelho e navegador em poucas palavras, no lugar do texto completo que o navegador manda. */
export function deviceSummary(agent: string) {
  if (!agent) return "";
  const kinds: [RegExp, string][] = [
    // Tablet Android não diz "Mobi"; o celular diz.
    [/iPad|Tablet|Android(?!.*Mobi)/i, "Tablet"],
    [/Mobi|iPhone/, "Celular"],
    [/./, "Computador"],
  ];
  const browsers: [RegExp, string][] = [
    [/Edg(e|A|iOS)?\//, "Edge"],
    [/OPR\/|Opera/, "Opera"],
    [/SamsungBrowser/, "Samsung Internet"],
    [/Firefox|FxiOS/, "Firefox"],
    [/CriOS|Chrome\//, "Chrome"],
    [/Safari\//, "Safari"],
  ];
  const systems: [RegExp, string][] = [
    [/iPhone|iPad|iPod/, "iOS"],
    [/Android/, "Android"],
    [/Windows/, "Windows"],
    [/Mac OS X/, "macOS"],
    [/Linux/, "Linux"],
  ];
  const first = (list: [RegExp, string][]) => list.find(([pattern]) => pattern.test(agent))?.[1] ?? "";
  return [first(kinds), first(browsers), first(systems)].filter(Boolean).join(" · ");
}

/** O mesmo problema com outros números continua sendo um só. */
export async function errorFingerprint(parts: string[]) {
  const text = new TextEncoder().encode(parts.map((part) => part.replace(/\d+/g, "#")).join("\n"));
  const hash = await crypto.subtle.digest("SHA-256", text);
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
