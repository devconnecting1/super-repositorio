import { notFound } from "next/navigation";

import type { Metadata } from "next";

import { modulesOf } from "@/lib/modules-of";
import { companyData } from "@/server/company-data";
import { requireAccount } from "@/server/session";
import { listTeam } from "@/server/team";

import { AGENDAS } from "../../_components/module-agenda/data";
import { Ficha } from "./_components/ficha";

export const metadata: Metadata = {
  title: "Ficha",
  description: "O histórico e o próximo passo de cada pessoa da empresa.",
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const account = await requireAccount();
  const has = modulesOf(account.segment, account.teamSize, [], account.products);
  const visits = has("/dashboard/visitas");
  // O mesmo cadastro de compromissos da Agenda: visitas, atendimentos ou assunto livre.
  const kind = visits ? "visitas" : "atendimentos";
  const named = visits || has("/dashboard/atendimentos");

  const data = await companyData();
  const [ficha, homes, team] = await Promise.all([
    data.getFicha(id),
    visits ? data.listRecords("imoveis") : null,
    listTeam(),
  ]);
  if (!ficha) notFound();

  return (
    <Ficha
      key={ficha.person.id}
      data={ficha}
      segmentId={account.segment}
      team={team}
      demo={Boolean(account.presentation)}
      agenda={{
        kind,
        add: named ? AGENDAS[kind].add : "Novo compromisso",
        what: named ? AGENDAS[kind].what : "Assunto",
        options: named && !visits ? AGENDAS.atendimentos.subjects : undefined,
        subjects: (homes ?? [])
          .filter((home) => home.status === "Disponível" || home.status === "Reservado")
          .map((home) => home.name),
      }}
    />
  );
}
