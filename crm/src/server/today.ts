// O que está pendente hoje na empresa. O Início e o sininho do topo leem daqui: dizem o mesmo e, na mesma
// página, o banco é consultado uma vez só.
import { cache } from "react";

import { todayInBrazil } from "@/lib/brazil-date";
import { modulesOf } from "@/lib/modules-of";
import { companySegment } from "@/lib/pipeline";
import { todayItems } from "@/lib/today";
import { companyData } from "@/server/company-data";
import { requireAccount } from "@/server/session";

export const loadDay = cache(async () => {
  const account = await requireAccount();
  const segment = companySegment(account.segment, account);
  // inSegment é o que o ramo tem; has, o que a empresa deixou ligado. Módulo desligado não aparece aqui.
  const inSegment = modulesOf(account.segment, account.teamSize);
  const has = modulesOf(account.segment, account.teamSize, account.hiddenModules, account.products);
  const agenda: "visitas" | "atendimentos" = inSegment("/dashboard/visitas") ? "visitas" : "atendimentos";
  const agendaOn = !inSegment(`/dashboard/${agenda}`) || has(`/dashboard/${agenda}`);

  const data = await companyData();
  const [clients, events, tasks, charges, deadlines] = await Promise.all([
    data.listPeople(),
    agendaOn ? data.listEvents(agenda) : null,
    data.listTasks(),
    has("/dashboard/cobrancas") ? data.listCharges() : null,
    has("/dashboard/prazos") ? data.listRecords("prazos") : null,
  ]);

  const today = todayInBrazil();
  const people = clients ?? [];
  const todo = todayItems({
    people,
    // Sem o módulo Tarefas, fica só o próximo passo de cada pessoa, que é da ficha dela.
    tasks: (tasks ?? []).filter((task) => has("/dashboard/tasks") || task.clientId),
    events: events ?? [],
    agenda,
    charges: charges ?? [],
    finalStage: segment.stages.at(-1),
    today,
    deadlines: deadlines ?? [],
  });

  return {
    segment,
    has,
    agenda,
    agendaOn,
    agendaPath: has(`/dashboard/${agenda}`) ? `/dashboard/${agenda}` : "/dashboard/calendar",
    today,
    people,
    events,
    tasks,
    charges,
    deadlines,
    todo,
  };
});
