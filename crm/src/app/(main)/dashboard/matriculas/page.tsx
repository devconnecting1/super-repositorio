import type { Metadata } from "next";

import { listRecords } from "@/server/data";

import { Records } from "../_components/records/records";

export const metadata: Metadata = {
  title: "Matrículas",
  description: "Matrículas confirmadas, pendentes e canceladas.",
  alternates: { canonical: "/dashboard/matriculas" },
};

export default async function Page() {
  return <Records kind="matriculas" saved={await listRecords("matriculas")} />;
}
