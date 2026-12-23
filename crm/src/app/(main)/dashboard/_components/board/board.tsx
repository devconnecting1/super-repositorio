"use client";

import { type FormEvent, useState } from "react";

import { ArrowLeft, ArrowRight, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { formatCurrency, parseAmount } from "@/lib/utils";

import { ModuleHeader } from "../module-header";
import { BOARDS, type BoardKind, sampleTickets, type Ticket } from "./data";

/** Quadro de etapas, como o Kanban, para pedidos, orçamentos, ordens e chamados. */
export function Board({ kind }: { kind: BoardKind }) {
  const config = BOARDS[kind];
  const article = config.article === "Nova" ? "a" : "o";
  const [tickets, setTickets] = useState<Ticket[]>(() => sampleTickets(kind));

  const move = (id: number, step: number) =>
    setTickets((list) => list.map((item) => (item.id === id ? { ...item, stage: item.stage + step } : item)));

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <ModuleHeader title={config.title} description={`${config.description} Nada é salvo.`} chooseSegment={false}>
        <NewTicket
          kind={kind}
          onAdd={(ticket) =>
            setTickets((list) => {
              const id = Math.max(0, ...list.map((item) => item.id)) + 1;
              return [{ ...ticket, id, number: 1000 + id, stage: 0 }, ...list];
            })
          }
        />
      </ModuleHeader>

      <div className="grid items-start gap-3 md:grid-cols-2 xl:grid-cols-4">
        {config.stages.map((stage, stageIndex) => {
          const items = tickets.filter((ticket) => ticket.stage === stageIndex);
          return (
            <section key={stage} aria-label={stage} className="bg-muted/50 flex flex-col gap-2 rounded-lg border p-2">
              <h2 className="flex items-center justify-between px-1 text-sm font-medium">
                {stage}
                <span className="text-muted-foreground tabular-nums">{items.length}</span>
              </h2>
              {items.length === 0 && <p className="text-muted-foreground px-1 pb-1 text-xs">Vazio.</p>}
              {items.map((ticket) => (
                <article key={ticket.id} className="bg-card flex flex-col gap-2 rounded-md border p-3">
                  <div>
                    <p className="text-muted-foreground text-xs">#{ticket.number}</p>
                    <p className="text-sm font-medium">{ticket.person}</p>
                    <p className="text-muted-foreground text-xs">{ticket.description}</p>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm tabular-nums">
                      {ticket.value > 0 ? formatCurrency(ticket.value) : "A definir"}
                    </p>
                    <div className="flex gap-1">
                      <Button
                        size="icon-sm"
                        variant="outline"
                        disabled={stageIndex === 0}
                        aria-label={`Voltar ${article} ${config.noun} ${ticket.number} para a etapa anterior`}
                        onClick={() => move(ticket.id, -1)}
                      >
                        <ArrowLeft aria-hidden />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="outline"
                        disabled={stageIndex === config.stages.length - 1}
                        aria-label={`Avançar ${article} ${config.noun} ${ticket.number} para a próxima etapa`}
                        onClick={() => move(ticket.id, 1)}
                      >
                        <ArrowRight aria-hidden />
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function NewTicket({
  kind,
  onAdd,
}: {
  kind: BoardKind;
  onAdd: (ticket: Pick<Ticket, "person" | "description" | "value">) => void;
}) {
  const config = BOARDS[kind];
  const [open, setOpen] = useState(false);
  const [nameError, setNameError] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    if (!text("person")) {
      setNameError(true);
      return;
    }
    onAdd({
      person: text("person"),
      description: text("description") || "Sem descrição",
      value: parseAmount(text("value")) || 0,
    });
    setOpen(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        setNameError(false);
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <Plus aria-hidden data-icon="inline-start" />
          {config.article} {config.noun}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {config.article} {config.noun}
          </DialogTitle>
          <DialogDescription>Entra em "{config.stages[0]}". Nada é salvo.</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <FieldGroup className="gap-3">
            <Field className="gap-1.5" data-invalid={nameError}>
              <FieldLabel htmlFor="ticket-person">Nome do cliente</FieldLabel>
              <Input id="ticket-person" name="person" autoComplete="off" aria-invalid={nameError} />
              {nameError && <FieldError>Digite o nome.</FieldError>}
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="ticket-description">Descrição</FieldLabel>
              <Input id="ticket-description" name="description" autoComplete="off" />
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="ticket-value">Valor (R$), se já souber</FieldLabel>
              <Input id="ticket-value" name="value" inputMode="decimal" placeholder="0,00" autoComplete="off" />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="submit">Adicionar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
