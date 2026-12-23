import type { Metadata } from "next";

import { MyName } from "@/components/me";

import { CalendarPanel } from "./_components/calendar-panel";
import { FocusCard } from "./_components/focus-card";
import { ProjectsSection } from "./_components/projects-section";
import { QuickActions } from "./_components/quick-actions";
import { QuoteCard } from "./_components/quote-card";
import { RecentNotesCard } from "./_components/recent-notes-card";
import { SummaryCards } from "./_components/summary-cards";
import { TasksSection } from "./_components/tasks-section";
import { WeeklySummaryCard } from "./_components/weekly-summary-card";

export const metadata: Metadata = {
  title: "Painel de produtividade",
  description: "Conheça um painel com tarefas, projetos, tempo de foco, notas, agenda e progresso da semana.",
  alternates: {
    canonical: "/dashboard/productivity",
  },
};

export default function Page() {
  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <section className="lg:col-span-9">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-foreground text-3xl leading-none tracking-tight">
              Bom dia, <MyName part="first" />.
            </h1>
            <p className="text-muted-foreground text-lg leading-none">Vamos fazer o dia render.</p>
          </div>
          <SummaryCards />
          <TasksSection />
          <ProjectsSection />
          <QuickActions />
          <QuoteCard />
        </div>
      </section>

      <section className="flex flex-col gap-6 lg:col-span-3">
        <CalendarPanel />
        <FocusCard />
        <RecentNotesCard />
        <WeeklySummaryCard />
      </section>
    </div>
  );
}
