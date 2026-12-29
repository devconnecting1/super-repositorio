"use client";

import { type FormEvent, useState } from "react";

import { format } from "date-fns";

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
import { parseAmount } from "@/lib/utils";

import { DEALS, type Deal, RECORDS, type RecordItem, type RecordKind } from "./data";

type Suggestions = { name?: string[]; detail?: string[] };

export interface RecordValues {
  name: string;
  detail: string;
  status: string;
  value?: number;
  deal?: Deal;
  /** "2026-01-31", só nos prazos. */
  due?: string;
  /** Só nos processos. */
  caseNumber?: string;
  court?: string;
  /** Só nos prazos. */
  processId?: string;
}

/** Como um processo aparece na lista de escolha: o cliente e o número (ou o assunto). */
function processLabel(process: RecordItem) {
  return [process.name, [process.caseNumber, process.detail].find(Boolean)].filter(Boolean).join(" · ");
}

export function RecordDialog({
  kind,
  open,
  onOpenChange,
  title,
  item,
  saved,
  saving,
  onSubmit,
  suggestions,
  processes,
  processId,
}: {
  kind: RecordKind;
  suggestions?: Suggestions;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Presente quando é uma edição. */
  item?: RecordItem;
  saved: boolean;
  saving: boolean;
  onSubmit: (item: RecordValues) => void;
  /** Nos prazos, os processos para escolher. */
  processes?: RecordItem[];
  /** Nos prazos abertos de dentro de um processo, o processo já escolhido. */
  processId?: string;
}) {
  const config = RECORDS[kind];
  const [nameError, setNameError] = useState(false);
  const submitLabel = item ? "Salvar" : "Adicionar";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    if (!text("name")) {
      setNameError(true);
      return;
    }
    const value = config.valueLabel ? parseAmount(text("value")) : Number.NaN;
    const chosen = processes?.find((process) => process.id === text("process"));
    // Prazo ligado a um processo e sem descrição leva o cliente e o assunto dele.
    const fromProcess = chosen ? [chosen.name, chosen.detail].filter(Boolean).join(" · ").slice(0, 200) : "";
    onSubmit({
      name: text("name"),
      detail: text("detail") || fromProcess,
      status: text("status"),
      value: value > 0 ? value : undefined,
      deal: config.hasDeal ? (text("deal") as Deal) : undefined,
      due: config.hasDue ? text("due") || format(new Date(), "yyyy-MM-dd") : undefined,
      caseNumber: kind === "processos" ? text("caseNumber") : undefined,
      court: kind === "processos" ? text("court") : undefined,
      processId: kind === "prazos" ? text("process") || undefined : undefined,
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
              <FieldLabel htmlFor="record-name">{config.nameLabel}</FieldLabel>
              <Input
                id="record-name"
                name="name"
                autoComplete="off"
                list="record-names"
                defaultValue={item?.name}
                aria-invalid={nameError}
              />
              <datalist id="record-names">
                {suggestions?.name?.map((option) => (
                  <option key={option} value={option} />
                ))}
              </datalist>
              {nameError && <FieldError>Preencha este campo.</FieldError>}
            </Field>
            {kind === "processos" && (
              <>
                <Field className="gap-1.5">
                  <FieldLabel htmlFor="record-case-number">Número do processo</FieldLabel>
                  <Input
                    id="record-case-number"
                    name="caseNumber"
                    autoComplete="off"
                    maxLength={40}
                    placeholder="0000000-00.0000.0.00.0000"
                    defaultValue={item?.caseNumber}
                  />
                </Field>
                <Field className="gap-1.5">
                  <FieldLabel htmlFor="record-court">Vara ou tribunal</FieldLabel>
                  <Input id="record-court" name="court" autoComplete="off" maxLength={160} defaultValue={item?.court} />
                </Field>
              </>
            )}
            {kind === "prazos" && (
              <Field className="gap-1.5">
                <FieldLabel htmlFor="record-process">Processo</FieldLabel>
                <NativeSelect id="record-process" name="process" defaultValue={item?.processId ?? processId ?? ""}>
                  <NativeSelectOption value="">Sem processo</NativeSelectOption>
                  {processes?.map((process) => (
                    <NativeSelectOption key={process.id} value={process.id}>
                      {processLabel(process)}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
            )}
            <Field className="gap-1.5">
              <FieldLabel htmlFor="record-detail">{config.detailLabel}</FieldLabel>
              <Input
                id="record-detail"
                name="detail"
                autoComplete="off"
                list="record-details"
                defaultValue={item?.detail}
              />
              <datalist id="record-details">
                {suggestions?.detail?.map((option) => (
                  <option key={option} value={option} />
                ))}
              </datalist>
            </Field>
            {config.hasDeal && (
              <Field className="gap-1.5">
                <FieldLabel htmlFor="record-deal">Tipo de negócio</FieldLabel>
                <NativeSelect id="record-deal" name="deal" defaultValue={item?.deal ?? "venda"}>
                  {DEALS.map((deal) => (
                    <NativeSelectOption key={deal.id} value={deal.id}>
                      {deal.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
            )}
            {config.valueLabel && (
              <Field className="gap-1.5">
                <FieldLabel htmlFor="record-value">{config.valueLabel}</FieldLabel>
                <Input
                  id="record-value"
                  name="value"
                  inputMode="decimal"
                  placeholder="0,00"
                  autoComplete="off"
                  defaultValue={item?.value?.toLocaleString("pt-BR", { useGrouping: false })}
                />
              </Field>
            )}
            {config.hasDue && (
              <Field className="gap-1.5">
                <FieldLabel htmlFor="record-due">Vence em</FieldLabel>
                <Input
                  id="record-due"
                  name="due"
                  type="date"
                  defaultValue={item?.due ?? format(new Date(), "yyyy-MM-dd")}
                />
              </Field>
            )}
            <Field className="gap-1.5">
              <FieldLabel htmlFor="record-status">Situação</FieldLabel>
              <NativeSelect id="record-status" name="status" defaultValue={item?.status ?? config.statuses[0]}>
                {config.statuses.map((option) => (
                  <NativeSelectOption key={option} value={option}>
                    {option}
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
