"use client";

import { useState } from "react";

import Link from "next/link";

import { cn } from "cn";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { SegmentId } from "@/data/segments";
import { useAccount } from "@/lib/account-context.client";
import { todayInBrazil } from "@/lib/brazil-date";
import { situation } from "@/lib/follow-up";
import { companySegment } from "@/lib/pipeline";
import { useSave } from "@/lib/use-save.client";
import { markLost, moveClient } from "@/server/data-actions";

import { LostDialog, type LostValues } from "../../_components/lost-dialog";
import { EmptyList, PageTitle, StatCard } from "../../_components/stats";
import { WhatsAppMenu } from "../../_components/whatsapp-menu";
import type { Client } from "../../clientes/_components/data";
import { FollowUpBadge } from "../../clientes/_components/follow-up-badge";

/** A opção da lista de etapas que abre a pergunta do motivo. */
const LOST = "nao-fechou";

/** As pessoas em colunas, pela etapa em que estão. Mudar a etapa salva na conta. */
export function CompanyFunnel({
  segmentId,
  clients: saved,
  demo = false,
}: {
  segmentId: SegmentId;
  clients: Client[];
  /** Modo apresentação: a etapa muda só na tela. */
  demo?: boolean;
}) {
  const segment = companySegment(segmentId, useAccount());
  const { saving, run } = useSave();
  const [samples, setSamples] = useState(saved);
  const [losing, setLosing] = useState<Client | null>(null);
  const everyone = demo ? samples : saved;
  // Quem não fechou sai das colunas; continua em Clientes, no filtro "Não fecharam".
  const clients = everyone.filter((client) => !client.lostOn);
  const lost = everyone.length - clients.length;
  const last = segment.stages.at(-1);
  // Na advocacia a última etapa já se chama "Em andamento": sem repetir o "Em".
  const lastLabel = last && /^em /i.test(last) ? last : `Em ${last}`;
  // Etapas de um segmento anterior ficam numa coluna à parte, para ninguém sumir.
  const others = clients.filter((client) => !segment.stages.includes(client.stage));
  const columns = [
    ...segment.stages.map((stage) => ({ stage, people: clients.filter((client) => client.stage === stage) })),
    ...(others.length > 0 ? [{ stage: "Outras etapas", people: others }] : []),
  ];
  const finished = clients.filter((client) => client.stage === last).length;
  // Sobre todo mundo que passou pelo funil, contando quem não fechou.
  const conversion = everyone.length > 0 ? Math.round((finished / everyone.length) * 100) : 0;

  function lose(person: Client, { reason, detail, closeSteps }: LostValues) {
    if (!demo) {
      return run(
        () => markLost({ id: person.id, reason, detail, closeSteps }),
        () => setLosing(null),
      );
    }
    const lostOn = todayInBrazil();
    setSamples((list) => list.map((item) => (item.id === person.id ? { ...item, lostOn, lostReason: reason } : item)));
    setLosing(null);
  }

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageTitle
        title={segment.funnel ?? "Funil de vendas"}
        description={`Do primeiro contato até ${last && /^em /i.test(last) ? "ficar " : ""}${last?.toLowerCase()}.`}
      >
        <Button asChild>
          <Link href="/dashboard/clientes?novo=1" prefetch={false}>
            <Plus aria-hidden data-icon="inline-start" />
            Novo {segment.contact}
          </Link>
        </Button>
      </PageTitle>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="No funil" value={String(clients.length)} />
        <StatCard label={lastLabel} value={String(finished)} />
        <StatCard label="Aproveitamento" value={`${conversion}%`} />
        <StatCard
          label="Não fecharam"
          value={String(lost)}
          href={demo ? undefined : "/dashboard/clientes?ver=nao-fecharam"}
        />
      </div>

      {everyone.length === 0 ? (
        <EmptyList>O funil está vazio. Cadastre o primeiro {segment.contact} pelo botão acima.</EmptyList>
      ) : (
        <div className={cn("grid gap-3 md:grid-cols-2", columns.length > 4 ? "xl:grid-cols-5" : "xl:grid-cols-4")}>
          {columns.map(({ stage, people }) => (
            <section key={stage} className="bg-muted/40 flex flex-col gap-2 rounded-lg border p-2">
              <h2 className="flex items-center justify-between px-1 text-sm font-medium">
                {stage}
                <span className="text-muted-foreground tabular-nums">{people.length}</span>
              </h2>
              {people.length === 0 && <p className="text-muted-foreground px-1 pb-1 text-xs">Ninguém aqui.</p>}
              <ul className="flex flex-col gap-2">
                {people.map((client) => (
                  <li key={client.id} className="bg-card flex flex-col gap-2 rounded-md border p-3">
                    <div className="min-w-0">
                      <Link
                        href={`/dashboard/clientes/${client.id}`}
                        prefetch={false}
                        className="block truncate text-sm font-medium hover:underline"
                      >
                        {client.name}
                      </Link>
                      <p className="text-muted-foreground truncate text-xs">
                        {[client.detail, client.origin].filter(Boolean).join(" · ") || "Sem detalhes"}
                      </p>
                      <FollowUpBadge situation={situation(client, last, todayInBrazil())} className="mt-1" />
                    </div>
                    <div className="flex items-center gap-2">
                      <NativeSelect
                        size="sm"
                        className="min-w-0 flex-1"
                        aria-label={`Etapa de ${client.name}`}
                        value={client.stage}
                        disabled={saving}
                        onChange={(event) => {
                          const next = event.target.value;
                          if (next === LOST) return setLosing(client);
                          if (demo) {
                            return setSamples((list) =>
                              list.map((item) => (item.id === client.id ? { ...item, stage: next } : item)),
                            );
                          }
                          run(() => moveClient({ id: client.id, stage: next }));
                        }}
                      >
                        {!segment.stages.includes(client.stage) && (
                          <NativeSelectOption value={client.stage}>{client.stage}</NativeSelectOption>
                        )}
                        {segment.stages.map((item) => (
                          <NativeSelectOption key={item} value={item}>
                            {item}
                          </NativeSelectOption>
                        ))}
                        {client.stage !== last && <NativeSelectOption value={LOST}>Não fechou…</NativeSelectOption>}
                      </NativeSelect>
                      <WhatsAppMenu name={client.name} phone={client.phone} segmentId={segment.id} iconOnly />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {losing && (
        <LostDialog
          name={losing.name}
          segmentId={segment.id}
          hasSteps={Boolean(losing.next)}
          saving={saving}
          demo={demo}
          onOpenChange={(open) => !open && setLosing(null)}
          onConfirm={(values) => lose(losing, values)}
        />
      )}
    </div>
  );
}
