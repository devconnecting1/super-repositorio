import type { Metadata } from "next";

import { ModuleAgenda } from "../_components/module-agenda/module-agenda";

export const metadata: Metadata = {
  title: "Atendimentos",
  description: "Consultas, retornos e exames marcados na agenda.",
  alternates: { canonical: "/dashboard/atendimentos" },
};

export default function Page() {
  return <ModuleAgenda kind="atendimentos" />;
}
