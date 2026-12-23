import type { Metadata } from "next";

import { NFSE_PATH } from "@/lib/nfse";
import { getNfsePage } from "@/server/nfse/page-data";

import { Notes } from "./_components/notes";

export const metadata: Metadata = {
  title: "Notas fiscais",
  description: "Nota fiscal de serviço emitida a partir das cobranças, pela conta Asaas da empresa.",
  alternates: { canonical: NFSE_PATH },
};

export default async function Page() {
  return <Notes data={await getNfsePage()} />;
}
