import type { Metadata } from "next";

import { listRecords } from "@/server/data";

import { Records } from "../_components/records/records";

export const metadata: Metadata = {
  title: "Prazos",
  description: "Prazos a cumprir e cumpridos, por data.",
  alternates: { canonical: "/dashboard/prazos" },
};

export default async function Page() {
  return <Records kind="prazos" saved={await listRecords("prazos")} />;
}
