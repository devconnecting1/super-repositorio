import type { Metadata } from "next";

import { Calendar } from "./_components/calendar";

export const metadata: Metadata = {
  title: "Calendário",
  description: "Conheça um calendário para organizar eventos, horários e tarefas do dia.",
  alternates: {
    canonical: "/dashboard/calendar",
  },
};

export default function Page() {
  return <Calendar />;
}
