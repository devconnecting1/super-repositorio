// Cobranças e compromissos guardam só o nome. Aqui ele encontra o cadastro em Clientes.
import { searchable } from "@/lib/utils";

/** O cadastro com este nome, ignorando acentos e maiúsculas. Com dois iguais, nenhum: melhor perguntar. */
export function findByName<T extends { name: string }>(people: T[], name: string) {
  const term = searchable(name);
  const found = people.filter((person) => searchable(person.name) === term);
  return found.length === 1 ? found[0] : null;
}
