import type { Metadata } from "next";

import { listRecords } from "@/server/data";

import { Records } from "../_components/records/records";

export const metadata: Metadata = {
  title: "Turmas",
  description: "Turmas com horário, professor e alunos.",
  alternates: { canonical: "/dashboard/turmas" },
};

export default async function Page() {
  return <Records kind="turmas" saved={await listRecords("turmas")} />;
}
