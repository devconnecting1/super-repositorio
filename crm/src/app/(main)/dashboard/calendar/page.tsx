import type { Metadata } from "next";

import { modulesOf } from "@/lib/modules-of";
import { listClients, listEvents, listRecords, listTasks } from "@/server/data";
import { requireAccount } from "@/server/session";

import { AGENDAS } from "../_components/module-agenda/data";
import { CompanyCalendar } from "./_components/company-calendar";

export const metadata: Metadata = {
  title: "Agenda",
  description: "Compromissos, tarefas e prazos da empresa num só calendário.",
  alternates: {
    canonical: "/dashboard/calendar",
  },
};

export default async function Page() {
  const account = await requireAccount();
  const has = modulesOf(account.segment, account.teamSize);
  const visits = has("/dashboard/visitas");
  // Ramo sem tela de visitas nem de atendimentos usa o mesmo cadastro, com o assunto livre.
  const kind = visits ? "visitas" : "atendimentos";
  const named = visits || has("/dashboard/atendimentos");

  const [saved, tasks, deadlines, homes, clients] = await Promise.all([
    listEvents(kind),
    listTasks(),
    has("/dashboard/prazos") ? listRecords("prazos") : null,
    visits ? listRecords("imoveis") : null,
    listClients(),
  ]);

  return (
    <CompanyCalendar
      kind={kind}
      add={named ? AGENDAS[kind].add : "Novo compromisso"}
      what={named ? AGENDAS[kind].what : "Assunto"}
      options={named && !visits ? AGENDAS.atendimentos.subjects : undefined}
      suggestions={{
        subjects: (homes ?? [])
          .filter((home) => home.status === "Disponível" || home.status === "Reservado")
          .map((home) => home.name),
        people: (clients ?? []).map((client) => client.name),
      }}
      saved={saved ?? []}
      tasks={tasks ?? []}
      deadlines={(deadlines ?? []).flatMap((item) =>
        item.due && item.status === "A cumprir" ? [{ id: item.id, title: item.name, due: item.due }] : [],
      )}
    />
  );
}
