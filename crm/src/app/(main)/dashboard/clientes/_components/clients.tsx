"use client";

import { type FormEvent, useState } from "react";

import { cn } from "cn";
import { Plus, Search } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { Segment } from "@/data/segments";
import { useSegment } from "@/lib/segment-choice.client";
import { useQuickCreate } from "@/lib/use-quick-create.client";
import { useSave } from "@/lib/use-save.client";
import { getInitials, searchable } from "@/lib/utils";
import { addClient, deleteClient, updateClient } from "@/server/data-actions";

import { ModuleHeader } from "../../_components/module-header";
import { RowActions } from "../../_components/row-actions";
import { type Client, DETAILS, sampleClients } from "./data";

export function Clients({ saved }: { saved: Client[] | null }) {
  const segment = useSegment();
  // O primeiro módulo de todo ramo é o das pessoas: clientes, alunos, pacientes ou interessados.
  const title = segment.menu[1];

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <ModuleHeader
        title={title}
        description={saved ? "Salvo na conta da sua empresa." : "Dados de exemplo: nada é salvo."}
      />
      {/* Trocar de ramo recomeça a lista com as etapas do novo. */}
      <ClientList key={segment.id} segment={segment} saved={saved} />
    </div>
  );
}

function ClientList({ segment, saved }: { segment: Segment; saved: Client[] | null }) {
  const [samples, setSamples] = useState<Client[]>(() => sampleClients(segment));
  const clients = saved ?? samples;
  const { saving, run } = useSave();
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const detailLabel = DETAILS[segment.id].label;
  useQuickCreate(() => setAdding(true));

  const term = searchable(query);
  const visible = clients.filter(
    (client) =>
      (!stage || client.stage === stage) &&
      searchable(`${client.name} ${client.detail} ${client.origin}`).includes(term),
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
            <span className="text-2xl tabular-nums">{clients.filter((client) => client.stage === item).length}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 sm:max-w-sm">
          <Search aria-hidden className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <Input
            type="search"
            aria-label="Buscar"
            placeholder="Buscar"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-8"
          />
        </div>
        <Button onClick={() => setAdding(true)}>
          <Plus aria-hidden data-icon="inline-start" />
          Novo {segment.contact}
        </Button>
        <ClientDialog
          open={adding}
          onOpenChange={setAdding}
          title={`Novo ${segment.contact}`}
          segment={segment}
          detailLabel={detailLabel}
          saved={saved !== null}
          saving={saving}
          onSubmit={(client) => {
            const finish = () => {
              setStage(null);
              setQuery("");
              setAdding(false);
            };
            if (saved) return run(() => addClient(client), finish);
            setSamples((current) => [{ ...client, id: String(current.length + 1), lastContact: "Hoje" }, ...current]);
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
            detailLabel={detailLabel}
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
          {visible.map((client) => (
            <li key={client.id} className="flex items-start gap-3 p-3">
              <Avatar>
                <AvatarFallback>{getInitials(client.name)}</AvatarFallback>
              </Avatar>
              <div className="grid min-w-0 flex-1 gap-2 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_9rem] md:items-center md:gap-4">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{client.name}</p>
                  <p className="text-muted-foreground truncate text-xs">
                    {client.phone || "Sem WhatsApp"} · {client.lastContact}
                  </p>
                </div>
                <p className="min-w-0 truncate text-sm">
                  <span className="text-muted-foreground">{detailLabel}: </span>
                  {client.detail || "Não informado"}
                </p>
                <p className="min-w-0 truncate text-sm">
                  <span className="text-muted-foreground">Origem: </span>
                  {client.origin}
                </p>
                <Badge variant="secondary" className="justify-self-start md:justify-self-end">
                  {client.stage}
                </Badge>
              </div>
              {saved && (
                <RowActions
                  label={client.name}
                  disabled={saving}
                  onEdit={() => setEditing(client)}
                  onDelete={() => run(() => deleteClient(client.id))}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

type ClientValues = Omit<Client, "id" | "lastContact" | "createdAt">;

function ClientDialog({
  open,
  onOpenChange,
  title,
  client,
  segment,
  detailLabel,
  saved,
  saving,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Presente quando é uma edição. */
  client?: Client;
  segment: Segment;
  detailLabel: string;
  saved: boolean;
  saving: boolean;
  onSubmit: (client: ClientValues) => void;
}) {
  const [nameError, setNameError] = useState(false);
  const submitLabel = client ? "Salvar" : "Adicionar";
  // Etapa e origem antigas, de outro ramo, continuam como opção para não sumirem ao salvar.
  const stages = withCurrent(segment.stages, client?.stage);
  const origins = withCurrent(
    segment.channels.map((channel) => channel.name),
    client?.origin,
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (key: string) => String(data.get(key) ?? "").trim();
    if (!value("name")) {
      setNameError(true);
      return;
    }
    setNameError(false);
    onSubmit({
      name: value("name"),
      phone: value("phone"),
      detail: value("detail"),
      stage: value("stage"),
      origin: value("origin"),
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setNameError(false);
        onOpenChange(value);
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {saved ? "Fica salvo na conta da sua empresa." : "Fica na lista até você sair da tela. Nada é salvo."}
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <FieldGroup className="gap-3">
            <Field className="gap-1.5" data-invalid={nameError}>
              <FieldLabel htmlFor="client-name">Nome</FieldLabel>
              <Input
                id="client-name"
                name="name"
                autoComplete="off"
                defaultValue={client?.name}
                aria-invalid={nameError}
              />
              {nameError && <FieldError>Digite o nome.</FieldError>}
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="client-phone">WhatsApp</FieldLabel>
              <Input
                id="client-phone"
                name="phone"
                type="tel"
                autoComplete="off"
                placeholder="(00) 00000-0000"
                defaultValue={client?.phone}
              />
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="client-detail">{detailLabel}</FieldLabel>
              <Input id="client-detail" name="detail" autoComplete="off" defaultValue={client?.detail} />
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="client-stage">Etapa</FieldLabel>
              <NativeSelect id="client-stage" name="stage" defaultValue={client?.stage ?? stages[0]}>
                {stages.map((item) => (
                  <NativeSelectOption key={item} value={item}>
                    {item}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="client-origin">Origem</FieldLabel>
              <NativeSelect id="client-origin" name="origin" defaultValue={client?.origin ?? origins[0]}>
                {origins.map((item) => (
                  <NativeSelectOption key={item} value={item}>
                    {item || "Não informada"}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="submit" disabled={saving}>
              {saving ? "Salvando..." : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function withCurrent(options: string[], current: string | undefined) {
  return current === undefined || options.includes(current) ? options : [...options, current];
}
