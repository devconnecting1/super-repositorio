// O que as telas de resumo (Início, Funil, Agenda, Tarefas, Finanças, Arquivos e Análises) mostram.
import { demoData } from "@/lib/demo-data";

import * as saved from "./data";
import { getPresentation } from "./session";

/** Os cadastros da empresa ou, no modo apresentação, os exemplos do segmento escolhido. */
export async function companyData() {
  const presenting = await getPresentation();
  return presenting ? demoData(presenting) : saved;
}
