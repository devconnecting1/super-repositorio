"use server";

import { listSearchPeople } from "./data";

/** Os cadastros para a busca do topo, pedidos só quando ela abre. null quando não há conta (exemplos). */
export async function findPeople() {
  return listSearchPeople();
}
