import type { Metadata } from "next";

import { listCharges } from "@/server/data";

import { Charges } from "./_components/charges";

export const metadata: Metadata = {
  title: "Cobranças",
  description: "Cobranças, mensalidades e honorários: o que está a receber, atrasado e pago.",
  alternates: { canonical: "/dashboard/cobrancas" },
};

export default async function Page() {
  return <Charges saved={await listCharges()} />;
}
