import type { Metadata } from "next";

import { Records } from "../_components/records/records";

export const metadata: Metadata = {
  title: "Prazos",
  description: "Prazos a cumprir e cumpridos, por data.",
  alternates: { canonical: "/dashboard/prazos" },
};

export default function Page() {
  return <Records kind="prazos" />;
}
