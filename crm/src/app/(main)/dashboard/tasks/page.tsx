import type { Metadata } from "next";

import { todayInBrazil } from "@/lib/brazil-date";
import { companyData } from "@/server/company-data";
import { getPresentation } from "@/server/session";

import { CompanyTasks } from "./_components/company-tasks";

export const metadata: Metadata = {
  title: "Tarefas",
  description: "As tarefas da sua empresa, com prazo e conclusão.",
  alternates: {
    canonical: "/dashboard/tasks",
  },
};

export default async function Page() {
  const data = await companyData();
  const demo = (await getPresentation()) !== null;
  const [tasks, clients] = await Promise.all([data.listTasks(), data.listClients()]);
  return (
    <CompanyTasks
      tasks={tasks ?? []}
      people={Object.fromEntries((clients ?? []).map((client) => [client.id, client.name]))}
      today={todayInBrazil()}
      demo={demo}
    />
  );
}
