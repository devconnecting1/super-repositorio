// SIGRA Pagamentos: o QR e o "PIX copia e cola" de um QR estático, no formato BR Code do Banco Central
// (Manual de Padrões para Iniciação do Pix). O dinheiro cai direto na conta de quem recebe, sem intermediário.
// Sem importações: o teste do CI (checks/pix.check.mjs) carrega só este arquivo no Node.

export const PIX_KEY_KINDS = [
  { id: "aleatoria", name: "Chave aleatória", example: "123e4567-e89b-42d3-a456-426655440000" },
  { id: "celular", name: "Celular", example: "11 91234-5678" },
  { id: "email", name: "E-mail", example: "financeiro@estudioipe.example" },
  { id: "cnpj", name: "CNPJ", example: "00.000.000/0000-00" },
  { id: "cpf", name: "CPF", example: "000.000.000-00" },
] as const;

export type PixKeyKind = (typeof PIX_KEY_KINDS)[number]["id"];

export interface PixAccount {
  kind: PixKeyKind;
  /** Já no formato que o BR Code leva (ver normalizeKey). */
  key: string;
  /** Nome de quem recebe, até 25 letras. O banco de quem paga mostra o nome da conta, não este. */
  holder: string;
  /** Até 15 letras. */
  city: string;
}

export const PIX_HOLDER_MAX = 25;
export const PIX_CITY_MAX = 15;

/** A chave dos exemplos: não existe em banco nenhum. */
export const SAMPLE_PIX: PixAccount = {
  kind: "email",
  key: "financeiro@estudioipe.example",
  holder: "Estudio Ipe",
  city: "RECIFE",
};

export const pixKeyName = (kind: PixKeyKind) => PIX_KEY_KINDS.find((item) => item.id === kind)?.name ?? "Chave PIX";

/** O dígito verificador por módulo 11, como no CPF e no CNPJ. */
function checkDigit(values: number[], weights: number[]) {
  const rest = values.reduce((total, value, index) => total + value * weights[index], 0) % 11;
  return rest < 2 ? 0 : 11 - rest;
}

function isCpf(digits: string) {
  if (!/^\d{11}$/.test(digits) || /^(\d)\1{10}$/.test(digits)) return false;
  const values = [...digits].map(Number);
  const weights = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
  return (
    checkDigit(values.slice(0, 9), weights.slice(1)) === values[9] &&
    checkDigit(values.slice(0, 10), weights) === values[10]
  );
}

/** Aceita o CNPJ com letras, que a Receita passa a emitir: cada posição vale o código ASCII menos 48. */
function isCnpj(text: string) {
  if (!/^[0-9A-Z]{12}\d{2}$/.test(text) || /^(.)\1{13}$/.test(text)) return false;
  const values = [...text].map((char) => char.charCodeAt(0) - 48);
  const weights = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  return (
    checkDigit(values.slice(0, 12), weights.slice(1)) === values[12] &&
    checkDigit(values.slice(0, 13), weights) === values[13]
  );
}

const EMAIL = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/;
const RANDOM_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Deixa a chave no formato que o BR Code leva. null quando o que foi digitado não é uma chave desse tipo. */
export function normalizeKey(kind: PixKeyKind, typed: string): string | null {
  const text = typed.trim();
  if (kind === "cpf") {
    const digits = text.replace(/[\s.-]/g, "");
    return isCpf(digits) ? digits : null;
  }
  if (kind === "cnpj") {
    const code = text.toUpperCase().replace(/[\s./-]/g, "");
    return isCnpj(code) ? code : null;
  }
  if (kind === "celular") {
    const raw = text.replace(/[\s().-]/g, "");
    const digits = raw.startsWith("+55")
      ? raw.slice(3)
      : raw.length === 13 && raw.startsWith("55")
        ? raw.slice(2)
        : raw;
    return /^[1-9]{2}9\d{8}$/.test(digits) ? `+55${digits}` : null;
  }
  const lower = text.toLowerCase();
  if (kind === "email") return lower.length <= 77 && EMAIL.test(lower) ? lower : null;
  return RANDOM_KEY.test(lower) ? lower : null;
}

/** Nome e cidade do BR Code só com ASCII: tira os acentos e o que sobrar, e corta no tamanho do campo. */
export function pixText(text: string, max: number) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9 .&-]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max)
    .trim();
}

/** O identificador que aparece no extrato de quem recebe, quando o banco mostra: até 25 letras e números. */
export const pixTxid = (prefix: string, id: string) => `${prefix}${id.replace(/[^A-Za-z0-9]/g, "")}`.slice(0, 25);

/** Um campo do BR Code: número, tamanho com dois dígitos e o valor. */
const field = (id: string, value: string) => `${id}${String(value.length).padStart(2, "0")}${value}`;

/** CRC16/CCITT-FALSE (polinômio 0x1021, começando em 0xFFFF), como o manual pede. */
function crc16(text: string) {
  let crc = 0xffff;
  for (let index = 0; index < text.length; index++) {
    crc ^= text.charCodeAt(index) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/** O código que vira o QR e o copia e cola. Sem valor, quem paga digita quanto. */
export function pixCode(account: PixAccount, amount?: number, txid = "***") {
  const body = [
    field("00", "01"),
    field("26", field("00", "br.gov.bcb.pix") + field("01", account.key)),
    field("52", "0000"),
    field("53", "986"),
    amount === undefined ? "" : field("54", amount.toFixed(2)),
    field("58", "BR"),
    field("59", account.holder),
    field("60", account.city),
    field("62", field("05", txid)),
    "6304",
  ].join("");
  return body + crc16(body);
}
