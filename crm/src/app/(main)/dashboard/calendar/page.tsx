import type { Metadata } from "next";

import { modulesOf } from "@/lib/modules-of";
import { companyData } from "@/server/company-data";
import { agendaFromGoogle } from "@/server/google/agenda";
import { getSession, requireAccount } from "@/server/session";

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
  // Segmento sem tela de visitas nem de atendimentos usa o mesmo cadastro, com o assunto livre.
  const kind = visits ? "visitas" : "atendimentos";
  const named = visits || has("/dashboard/atendimentos");

  const data = await companyData();
  const [saved, tasks, deadlines, homes, clients, google] = await Promise.all([
    data.listEvents(kind),
    data.listTasks(),
    has("/dashboard/prazos") ? data.listRecords("prazos") : null,
    visits ? data.listRecords("imoveis") : null,
    data.listClients(),
    getSession().then(agendaFromGoogle),
  ]);

  return (
    <CompanyCalendar
      kind={kind}
      demo={account.presentation}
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
      google={google}
      deadlines={(deadlines ?? []).flatMap((item) =>
        item.due && item.status === "A cumprir" ? [{ id: item.id, title: item.name, due: item.due }] : [],
      )}
    />
  );
}
