import { notFound } from "next/navigation";

import type { Metadata } from "next";

import { companyData } from "@/server/company-data";
import { requireAccount } from "@/server/session";

import { ProcessDetail } from "./_components/process-detail";

export const metadata: Metadata = {
  title: "Processo",
  description: "Os prazos e os andamentos de um processo.",
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const account = await requireAccount();
  const found = await (await companyData()).getProcess(id);
  if (!found) notFound();

  return <ProcessDetail key={found.process.id} data={found} demo={Boolean(account.presentation)} />;
}
