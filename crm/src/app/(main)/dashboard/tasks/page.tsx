import type { Metadata } from "next";

import { tasks } from "./_components/data";
import { Tasks } from "./_components/tasks";

export const metadata: Metadata = {
  title: "Gerenciador de tarefas com shadcn/ui",
  description: "Conheça um gerenciador para buscar, filtrar, organizar e acompanhar o trabalho num só lugar.",
  alternates: {
    canonical: "/dashboard/tasks",
  },
};

export default function Page() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-3xl tracking-tight">Que bom ter você de volta!</h2>
        <p className="text-muted-foreground">Aqui está a lista de tarefas do mês.</p>
      </div>
      <Tasks data={tasks} />
    </div>
  );
}
