import type { Metadata } from "next";

import { todayInBrazil } from "@/lib/brazil-date";
import { listTasks } from "@/server/data";

import { CompanyTasks } from "./_components/company-tasks";

export const metadata: Metadata = {
  title: "Tarefas",
  description: "As tarefas da sua empresa, com prazo e conclusão.",
  alternates: {
    canonical: "/dashboard/tasks",
  },
};

export default async function Page() {
  return <CompanyTasks tasks={(await listTasks()) ?? []} today={todayInBrazil()} />;
}
