"use client";

import { useState } from "react";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { cn } from "cn";
import { Download, Plus, Search, Upload } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { SAMPLE_NAMES } from "@/data/sample-names";
import type { Segment } from "@/data/segments";
import { useAccount } from "@/lib/account-context.client";
import { todayInBrazil } from "@/lib/brazil-date";
import type { CaptureLink } from "@/lib/capture";
import { peopleSheet } from "@/lib/export";
import { situation } from "@/lib/follow-up";
import { peopleTemplate, personFields, readPeople } from "@/lib/import";
import { matchesPerson } from "@/lib/people";
import { useSegment } from "@/lib/segment-choice.client";
import { shortResponsibleName, type TeamMember } from "@/lib/team";
import { useQuickCreate } from "@/lib/use-quick-create.client";
import { useSave } from "@/lib/use-save.client";
import { getInitials, searchable } from "@/lib/utils";
import { addClient, deleteClient, importClients, updateClient } from "@/server/data-actions";

import { ImportDialog } from "../../_components/import/import-dialog";
import { ModuleHeader } from "../../_components/module-header";
import { RowActions } from "../../_components/row-actions";
import { WhatsAppMenu } from "../../_components/whatsapp-menu";
import { ClientDialog } from "./client-dialog";
import { ClientLinkDialog } from "./client-link-dialog";
import { type Client, DETAILS, sampleClients } from "./data";
import { FollowUpBadge } from "./follow-up-badge";

interface Props {
  saved: Client[] | null;
  team: TeamMember[];
  capture: CaptureLink | null;
}

export function Clients({ saved, team, capture }: Props) {
  const segment = useSegment();
  // O primeiro módulo de todo segmento é o das pessoas: clientes, alunos, pacientes ou interessados.
  const title = segment.menu[1];

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <ModuleHeader
        title={title}
        description={saved ? "Salvo na conta da sua empresa." : "Dados de exemplo: nada é salvo."}
      >
        {saved && <ClientLinkDialog link={capture} plural={title.toLowerCase()} stage={segment.stages[0]} />}
      </ModuleHeader>
      {/* Trocar de segmento recomeça a lista com as etapas do novo. */}
      <ClientList key={segment.id} segment={segment} saved={saved} team={team} />
    </div>
  );
}

function ClientList({ segment, saved, team }: { segment: Segment; saved: Client[] | null; team: TeamMember[] }) {
  const account = useAccount();
  const me = account?.userId;
  // A lista inteira num arquivo só o dono baixa.
  const canExport = account?.role === "owner";
  // Empresa de uma pessoa só não precisa de responsável na tela.
  const shared = team.length > 1;
  // "" mostra todos; "nenhum", quem está sem responsável.
  const [responsible, setResponsible] = useState("");
  const [samples, setSamples] = useState<Client[]>(() => sampleClients(segment));
  const clients = saved ?? samples;
  const { saving, run } = useSave();
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState<string | null>(null);
  const [onlyPending, setOnlyPending] = useState(false);
  // O Funil abre a lista já neste filtro.
  const [onlyLost, setOnlyLost] = useState(useSearchParams().get("ver") === "nao-fecharam");
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const detailLabel = DETAILS[segment.id].label;
  const plural = segment.menu[1].toLowerCase();
  const origins = segment.channels.map((channel) => channel.name);
  const today = todayInBrazil();
  useQuickCreate(() => setAdding(true));

  /** Leva todo mundo, sem os filtros da tela, inclusive quem não fechou. */
  function exportSheet() {
    const sheet = peopleSheet(clients, { detailLabel, team });
    const url = URL.createObjectURL(new Blob([sheet], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${searchable(plural)}-${today}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const statusOf = (client: Client) => situation(client, segment.stages.at(-1), today);
  const pending = (client: Client) => ["late", "stale"].includes(statusOf(client).kind);
  const pendingCount = clients.filter(pending).length;
  const active = clients.filter((client) => !client.lostOn);
  const lostCount = clients.length - active.length;

  const term = searchable(query);
  const visible = clients.filter(
    (client) =>
      // Quem não fechou só aparece no filtro dele ou quando alguém procura pelo nome.
      (onlyLost ? Boolean(client.lostOn) : !client.lostOn || term !== "") &&
      (!stage || client.stage === stage) &&
      (!onlyPending || pending(client)) &&
      (!shared || !responsible || (client.responsibleId ?? "nenhum") === responsible) &&
      matchesPerson(client, query, client.detail, client.origin),
  );

  return (
    <>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {segment.stages.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={stage === item}
            onClick={() => setStage((current) => (current === item ? null : item))}
            className={cn(
              "bg-card hover:bg-muted/50 focus-visible:ring-ring/50 rounded-lg border p-3 text-left outline-none focus-visible:ring-3",
              stage === item && "border-primary bg-muted",
            )}
          >
            <span className="text-muted-foreground block text-xs">{item}</span>
            <span className="text-2xl tabular-nums">{active.filter((client) => client.stage === item).length}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* Com o filtro de responsável, a busca ocupa a linha inteira no celular. */}
        <div className={cn("relative min-w-52 flex-1 sm:max-w-sm", shared && "max-sm:basis-full")}>
          <Search aria-hidden className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <Input
            type="search"
            aria-label="Buscar por nome ou telefone"
            placeholder="Nome ou telefone"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-8"
          />
        </div>
        {shared && (
          <NativeSelect
            aria-label="Responsável"
            value={responsible}
            onChange={(event) => setResponsible(event.target.value)}
          >
            <NativeSelectOption value="">Todos os responsáveis</NativeSelectOption>
            {team.map((member) => (
              <NativeSelectOption key={member.id} value={member.id}>
                {member.id === me ? "Só os meus" : member.name}
              </NativeSelectOption>
            ))}
            <NativeSelectOption value="nenhum">Sem responsável</NativeSelectOption>
          </NativeSelect>
        )}
        {(pendingCount > 0 || onlyPending) && (
          <Button
            variant={onlyPending ? "default" : "outline"}
            aria-pressed={onlyPending}
            onClick={() => {
              setOnlyPending((current) => !current);
              setOnlyLost(false);
            }}
          >
            Atrasados e parados
            <span className="tabular-nums">{pendingCount}</span>
          </Button>
        )}
        {(lostCount > 0 || onlyLost) && (
          <Button
            variant={onlyLost ? "default" : "outline"}
            aria-pressed={onlyLost}
            onClick={() => {
              setOnlyLost((current) => !current);
              setOnlyPending(false);
              setStage(null);
            }}
          >
            Não fecharam
            <span className="tabular-nums">{lostCount}</span>
          </Button>
        )}
        <Button onClick={() => setAdding(true)}>
          <Plus aria-hidden data-icon="inline-start" />
          Novo {segment.contact}
        </Button>
        {saved && (
          <>
            <Button variant="outline" onClick={() => setImporting(true)}>
              <Upload aria-hidden data-icon="inline-start" />
              Importar planilha
            </Button>
            <ImportDialog
              open={importing}
              onOpenChange={setImporting}
              noun={[segment.contact, plural]}
              fields={personFields(detailLabel)}
              template={{
                fileName: `modelo-${searchable(plural)}.csv`,
                content: peopleTemplate(detailLabel, segment.stages, origins, DETAILS[segment.id].values),
              }}
              preview={(rows, mapping) =>
                readPeople(rows, mapping, { stages: segment.stages, origins, team, existing: saved })
              }
              describe={(person) => ({
                title: person.name,
                detail: [
                  person.phone || "Sem WhatsApp",
                  person.detail,
                  person.stage,
                  shared && shortResponsibleName(team, person.responsibleId ?? me),
                ]
                  .filter(Boolean)
                  .join(" · "),
              })}
              send={importClients}
              onImported={() => {
                setStage(null);
                setResponsible("");
                setOnlyPending(false);
                setOnlyLost(false);
                setQuery("");
              }}
            />
          </>
        )}
        {canExport && clients.length > 0 && (
          <Button variant="outline" onClick={exportSheet}>
            <Download aria-hidden data-icon="inline-start" />
            Exportar planilha
          </Button>
        )}
        <ClientDialog
          open={adding}
          onOpenChange={setAdding}
          title={`Novo ${segment.contact}`}
          segment={segment}
          team={team}
          saved={saved !== null}
          saving={saving}
          onSubmit={(client) => {
            const finish = () => {
              setStage(null);
              setResponsible("");
              setOnlyPending(false);
              setOnlyLost(false);
              setQuery("");
              setAdding(false);
            };
            if (saved) return run(() => addClient(client), finish);
            const { nextStep, nextDue, responsibleId, ...person } = client;
            const added: Client = {
              ...person,
              responsibleId: responsibleId ?? undefined,
              id: String(clients.length + 1),
              lastContact: "Hoje",
              lastContactDay: today,
              next: nextStep ? { title: nextStep, due: nextDue } : undefined,
            };
            setSamples((current) => [added, ...current]);
            finish();
          }}
        />
        {editing && (
          <ClientDialog
            key={editing.id}
            open
            onOpenChange={(open) => !open && setEditing(null)}
            title={`Editar ${segment.contact}`}
            client={editing}
            segment={segment}
            team={team}
            saved
            saving={saving}
            onSubmit={(client) =>
              run(
                () => updateClient({ ...client, id: editing.id }),
                () => setEditing(null),
              )
            }
          />
        )}
      </div>

      {visible.length === 0 ? (
        <p className="text-muted-foreground rounded-lg border p-6 text-center text-sm">
          {clients.length === 0 ? "A lista está vazia. Comece pelo botão acima." : "Ninguém encontrado."}
        </p>
      ) : (
        <ul className="bg-card divide-y rounded-lg border">
          {visible.map((client) => {
            // Um cadastro novo da demonstração só existe nesta tela: não tem ficha para abrir.
            const hasFicha = saved !== null || Number(client.id) <= SAMPLE_NAMES.length;
            const content = (
              <>
                <Avatar>
                  <AvatarFallback>{getInitials(client.name)}</AvatarFallback>
                </Avatar>
                <div className="grid min-w-0 flex-1 gap-2 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_9rem] md:items-center md:gap-4">
                  <div className="min-w-0">
                    <p className={cn("truncate text-sm font-medium", hasFicha && "group-hover:underline")}>
                      {client.name}
                    </p>
                    <p className="text-muted-foreground truncate text-xs">
                      {client.phone || "Sem WhatsApp"} · {client.lastContact}
                    </p>
                    <FollowUpBadge situation={statusOf(client)} className="mt-1" />
                  </div>
                  <p className="min-w-0 truncate text-sm">
                    <span className="text-muted-foreground">{detailLabel}: </span>
                    {client.detail || "Não informado"}
                  </p>
                  <div className="min-w-0 text-sm">
                    <p className="truncate">
                      <span className="text-muted-foreground">Origem: </span>
                      {client.origin || "Não informada"}
                    </p>
                    {shared && (
                      <p className="truncate">
                        <span className="text-muted-foreground">Responsável: </span>
                        {shortResponsibleName(team, client.responsibleId)}
                      </p>
                    )}
                  </div>
                  <Badge variant="secondary" className="justify-self-start md:justify-self-end">
                    {client.stage}
                  </Badge>
                </div>
              </>
            );
            return (
              <li key={client.id} className="flex items-start gap-3 p-3">
                {hasFicha ? (
                  <Link
                    href={`/dashboard/clientes/${client.id}`}
                    prefetch={false}
                    className="group focus-visible:ring-ring/50 flex min-w-0 flex-1 items-start gap-3 rounded-md outline-none focus-visible:ring-3"
                  >
                    {content}
                  </Link>
                ) : (
                  <div className="flex min-w-0 flex-1 items-start gap-3">{content}</div>
                )}
                <WhatsAppMenu name={client.name} phone={client.phone} segmentId={segment.id} iconOnly />
                {saved && (
                  <RowActions
                    label={client.name}
                    disabled={saving}
                    onEdit={() => setEditing(client)}
                    onDelete={() => run(() => deleteClient(client.id))}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
