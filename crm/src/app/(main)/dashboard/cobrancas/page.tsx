import type { Metadata } from "next";

import { Charges } from "./_components/charges";

export const metadata: Metadata = {
  title: "Cobranças",
  description: "Cobranças, mensalidades e honorários: o que está a receber, atrasado e pago.",
  alternates: { canonical: "/dashboard/cobrancas" },
};

export default function Page() {
  return <Charges />;
}
