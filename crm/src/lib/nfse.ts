// Regras da nota fiscal de serviço que valem no navegador e no servidor.

export const NFSE_PATH = "/dashboard/notas";

export type NfseStatus =
  "emitindo" | "agendada" | "enviada" | "emitida" | "erro" | "cancelando" | "cancelada" | "cancelamento_negado";

export interface NfseNote {
  id: string;
  chargeId: string | null;
  person: string;
  description: string;
  value: number;
  /** "2026-01-31" */
  issueDate: string;
  status: NfseStatus;
  number: string;
  pdfUrl: string;
  xmlUrl: string;
  message: string;
  test: boolean;
}

export const NFSE_STATUS_LABEL: Record<NfseStatus, string> = {
  emitindo: "Conferindo",
  agendada: "Na fila",
  enviada: "Na prefeitura",
  emitida: "Emitida",
  erro: "Não saiu",
  cancelando: "Cancelando",
  cancelada: "Cancelada",
  cancelamento_negado: "Emitida",
};

/** Ainda pode mudar sozinha: vale perguntar de novo ao Asaas. */
export const NFSE_PENDING: NfseStatus[] = ["emitindo", "agendada", "enviada", "cancelando"];

export function canCancelNote(status: NfseStatus) {
  return status === "agendada" || status === "enviada" || status === "emitida" || status === "cancelamento_negado";
}

/** Vale como nota da cobrança: enquanto existir uma assim, não se emite outra. */
export function isLiveNote(status: NfseStatus) {
  return status !== "erro" && status !== "cancelada";
}

export function cleanDocument(text: string) {
  return text.replace(/[.\-/\s]/g, "").toUpperCase();
}

function checkDigit(values: number[], weights: number[]) {
  const rest = values.reduce((total, value, index) => total + value * weights[index], 0) % 11;
  return rest < 2 ? 0 : 11 - rest;
}

const CPF_WEIGHTS = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
const CNPJ_WEIGHTS = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

/** Confere os dígitos de CPF ou CNPJ, inclusive o CNPJ com letras que existe desde 2026. */
export function isValidDocument(text: string) {
  const document = cleanDocument(text);
  const isCpf = /^\d{11}$/.test(document);
  if (!isCpf && !/^[0-9A-Z]{12}\d{2}$/.test(document)) return false;
  if (/^(.)\1+$/.test(document)) return false;

  // No CNPJ com letras, cada caractere vale o código dele menos 48.
  const values = [...document].map((char) => char.charCodeAt(0) - 48);
  const size = isCpf ? 9 : 12;
  const weights = isCpf ? CPF_WEIGHTS : CNPJ_WEIGHTS;
  return [size, size + 1].every(
    (length) => checkDigit(values.slice(0, length), weights.slice(-length)) === values[length],
  );
}
