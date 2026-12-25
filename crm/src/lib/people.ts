// Cobranças e compromissos guardam só o nome. Aqui ele encontra o cadastro em Clientes.
import { searchable } from "@/lib/utils";

/** O cadastro com este nome, ignorando acentos e maiúsculas. Com dois iguais, nenhum: melhor perguntar. */
export function findByName<T extends { name: string }>(people: T[], name: string) {
  const term = searchable(name);
  const found = people.filter((person) => searchable(person.name) === term);
  return found.length === 1 ? found[0] : null;
}

/** Só os algarismos, sem o 55 do país, para comparar telefones escritos de qualquer jeito. */
export function phoneDigits(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 12 && digits.startsWith("55") ? digits.slice(2) : digits;
}

/** A busca acha pelo nome (ou pelos outros textos passados) e por um pedaço do telefone. */
export function matchesPerson(person: { name: string; phone: string }, query: string, ...more: string[]) {
  const term = searchable(query);
  if (searchable([person.name, ...more].join(" ")).includes(term)) return true;

  // Telefone: só quando o que foi digitado é um número, com pelo menos 3 algarismos.
  if (!/^\+?[\d\s().-]+$/.test(term)) return false;
  const typed = term.replace(/\D/g, "");
  if (typed.length < 3) return false;
  const saved = phoneDigits(person.phone);
  // Quem digita com o código do país ("+55 21…") acha o número salvo sem ele.
  const withCountry = typed.startsWith("55") && (term.startsWith("+") || typed.length >= 12) && typed.length >= 6;
  return saved.includes(typed) || (withCountry && saved.includes(typed.slice(2)));
}
