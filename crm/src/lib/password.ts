import { z } from "zod";

// Regra para criar ou trocar a senha, igual à cobrada pelo Supabase neste projeto
// (Authentication > Sign In / Providers > Email). Mudou no painel, mude aqui.
// Só vale para senha nova: a tela de entrar não usa, para quem tem senha antiga continuar entrando.

export const PASSWORD_MIN = 8;
/** O Supabase aceita até 72 bytes (letra com acento ocupa mais de um). */
export const PASSWORD_MAX = 72;

/** Os símbolos que o Supabase conta. Espaço e letra com acento não entram. */
const SYMBOLS = "!@#$%^&*()_+-=[]{};'\\:\"|<>?,./`~";

export const PASSWORD_REQUIREMENTS = [
  { id: "length", label: `${PASSWORD_MIN} caracteres`, test: (value: string) => value.length >= PASSWORD_MIN },
  { id: "upper", label: "Maiúscula", test: (value: string) => /[A-Z]/.test(value) },
  { id: "lower", label: "Minúscula", test: (value: string) => /[a-z]/.test(value) },
  { id: "digit", label: "Número", test: (value: string) => /[0-9]/.test(value) },
  { id: "symbol", label: "Símbolo", test: (value: string) => [...value].some((char) => SYMBOLS.includes(char)) },
] as const;

const meetsRequirements = (value: string) => PASSWORD_REQUIREMENTS.every((item) => item.test(value));

export const newPassword = z
  .string()
  .refine((value) => new TextEncoder().encode(value).length <= PASSWORD_MAX, {
    message: `Use até ${PASSWORD_MAX} caracteres.`,
  })
  .refine(meetsRequirements, { message: "A senha ainda não tem tudo o que é pedido." });

/** Recusa de senha fraca vinda do Supabase, em português. */
export function weakPasswordMessage(error: object) {
  const reasons = "reasons" in error && Array.isArray(error.reasons) ? error.reasons : [];
  if (reasons.includes("pwned")) return "Esta senha já apareceu em vazamentos de outros sites. Escolha outra.";
  return `Senha fraca. Use ${PASSWORD_MIN} caracteres ou mais, com maiúscula, minúscula, número e símbolo.`;
}

export const STRENGTH_LABELS = ["Muito fraca", "Fraca", "Moderada", "Forte", "Muito forte"] as const;

export type Strength = { level: 0 | 1 | 2 | 3 | 4; tip: string };

const COMMON_WORDS = [
  "senha",
  "password",
  "admin",
  "sigra",
  "teste",
  "mudar",
  "brasil",
  "acesso",
  "bemvindo",
  "welcome",
  "letmein",
  "iloveyou",
  "master",
  "futebol",
  "flamengo",
  "corinthians",
  "palmeiras",
];

const SEQUENCES = ["abcdefghijklmnopqrstuvwxyz", "01234567890", "qwertyuiop", "asdfghjkl", "zxcvbnm"].flatMap((row) => [
  row,
  [...row].reverse().join(""),
]);

/** Trocas comuns que não enganam quem tenta adivinhar: S3nh@ continua sendo "senha". */
const SWAPS: Record<string, string> = { "@": "a", "4": "a", "3": "e", "1": "i", "0": "o", $: "s", "5": "s", "7": "t" };

const plain = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const unswap = (value: string) => [...value].map((char) => SWAPS[char] ?? char).join("");

/** Marca em `used` cada trecho de `text` igual a um dos pedaços. */
function mark(text: string, pieces: string[], used: Set<number>) {
  let found = false;
  for (const piece of pieces) {
    for (let at = text.indexOf(piece); at !== -1; at = text.indexOf(piece, at + 1)) {
      for (let index = at; index < at + piece.length; index++) used.add(index);
      found = true;
    }
  }
  return found;
}

function markMatches(text: string, pattern: RegExp, used: Set<number>) {
  let found = false;
  for (const match of text.matchAll(pattern)) {
    for (let index = match.index; index < match.index + match[0].length; index++) used.add(index);
    found = true;
  }
  return found;
}

/** Trechos fáceis de adivinhar: qual é o mais grave e quantos caracteres sobram fora deles. */
function findPatterns(password: string, personal: string[]) {
  const text = plain(password);
  const unswapped = unswap(text);
  const used = new Set<number>();
  const words = personal.flatMap((value) => plain(value).split(/[^a-z0-9]+/)).filter((part) => part.length >= 4);
  const windows = SEQUENCES.flatMap((row) => Array.from({ length: row.length - 3 }, (_, at) => row.slice(at, at + 4)));

  // A ordem importa: a primeira que aparecer vira a dica.
  const found = [
    [mark(text, words, used), "Evite o seu nome, o da empresa ou o e-mail."],
    [
      [mark(text, COMMON_WORDS, used), mark(unswapped, COMMON_WORDS, used)].includes(true),
      "Evite palavras comuns, como senha ou admin.",
    ],
    [mark(text, windows, used), "Evite sequências, como 1234 ou abcd."],
    [
      [markMatches(text, /(.)\1\1+/g, used), markMatches(text, /(.{2,})\1+/g, used)].includes(true),
      "Evite repetir o mesmo caractere ou trecho.",
    ],
    [markMatches(text, /19[5-9]\d|20[0-3]\d/g, used), "Evite anos e datas."],
  ] as const;

  const first = found.find(([matched]) => matched);
  return first ? { tip: first[1], rest: text.length - used.size } : null;
}

/**
 * Classifica a senha com rigor: sem tudo o que o Supabase pede ela não passa de "Fraca";
 * com nome, palavra comum, sequência, repetição ou ano não passa de "Moderada";
 * "Forte" pede 12 caracteres e "Muito forte", 16.
 */
export function passwordStrength(password: string, personal: string[] = []): Strength | null {
  if (!password) return null;
  const patterns = findPatterns(password, personal);
  // Quase nada além do que é fácil de adivinhar.
  const predictable = patterns !== null && patterns.rest < PASSWORD_MIN;

  if (!meetsRequirements(password)) {
    const met = PASSWORD_REQUIREMENTS.filter((item) => item.test(password)).length;
    const level = password.length < PASSWORD_MIN || met <= 2 || predictable ? 0 : 1;
    return { level, tip: "Ainda não é aceita." };
  }
  if (patterns) return { level: predictable ? 1 : 2, tip: patterns.tip };

  const distinct = new Set(password).size;
  if (password.length >= 16 && distinct >= 10) return { level: 4, tip: "" };
  if (password.length >= 12 && distinct >= 8) return { level: 3, tip: "Com 16 caracteres fica muito forte." };
  if (password.length >= 12) return { level: 2, tip: "Use caracteres mais variados para ficar forte." };
  return { level: 2, tip: "Com 12 caracteres fica forte." };
}
