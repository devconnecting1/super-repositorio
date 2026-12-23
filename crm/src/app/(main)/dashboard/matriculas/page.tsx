import type { Metadata } from "next";

import { Records } from "../_components/records/records";

export const metadata: Metadata = {
  title: "Matrículas",
  description: "Matrículas confirmadas, pendentes e canceladas.",
  alternates: { canonical: "/dashboard/matriculas" },
};

export default function Page() {
  return <Records kind="matriculas" />;
}
