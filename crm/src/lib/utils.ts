/** A primeira letra do primeiro e do último nome: nome completo não cabe inteiro no círculo. */
export const getInitials = (str: string): string => {
  if (typeof str !== "string" || !str.trim()) return "?";

  const words = str.trim().split(/\s+/);
  const last = words.length > 1 ? (words.at(-1)?.[0] ?? "") : "";
  return `${words[0][0]}${last}`.toUpperCase();
};

/** Sem acento e em minúsculas, para a busca achar "joao" em "João". */
export function searchable(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function formatCurrency(
  amount: number,
  opts?: {
    currency?: string;
    locale?: string;
    minimumFractionDigits?: number;
    maximumFractionDigits?: number;
    noDecimals?: boolean;
  },
) {
  const { currency = "BRL", locale = "pt-BR", minimumFractionDigits, maximumFractionDigits, noDecimals } = opts ?? {};

  const formatOptions: Intl.NumberFormatOptions = {
    style: "currency",
    currency,
    minimumFractionDigits: noDecimals ? 0 : minimumFractionDigits,
    maximumFractionDigits: noDecimals ? 0 : maximumFractionDigits,
  };

  return new Intl.NumberFormat(locale, formatOptions).format(amount);
}

/** Lê um valor digitado à brasileira: aceita "1.250,50", "1250,5" e "90". Devolve NaN se não for número. */
export const parseAmount = (text: string): number =>
  Number(text.trim().replace(/\./g, "").replace(",", ".") || Number.NaN);
