// Espaço para fotos e arquivos de cada plano. Quem segura o limite é o banco (migração espaco_por_plano); aqui ficam
// a frase para quem envia e o texto das telas.

const GB = 1024 ** 3;
const MB = 1024 ** 2;

export interface StorageUsage {
  /** Em bytes. */
  used: number;
  /** Em bytes. */
  total: number;
}

export function sizeText(bytes: number) {
  const [value, unit] = bytes >= GB ? [bytes / GB, "GB"] : [bytes / MB, "MB"];
  return `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ${unit}`;
}

/** A frase para recusar um envio que não cabe no espaço do plano, ou null quando cabe. */
export function storageRefusal(usage: StorageUsage | null, size: number) {
  if (!usage || usage.used + size <= usage.total) return null;
  return `O espaço do plano é de ${sizeText(usage.total)} e não cabe este envio. Apague fotos ou arquivos, ou mude de plano pelo WhatsApp.`;
}
