"use client";

import { type FormEvent, useState } from "react";

import Link from "next/link";

import { cn } from "cn";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { Check, ExternalLink, FileCheck, MessageCircle, Plus, QrCode } from "lucide-react";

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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { Segment } from "@/data/segments";
import { useAccount } from "@/lib/account-context.client";
import { NFSE_PATH } from "@/lib/nfse";
import { useSegment } from "@/lib/segment-choice.client";
import { useWhatsAppGuard } from "@/lib/use-presentation.client";
import { useQuickCreate } from "@/lib/use-quick-create.client";
import { useSave } from "@/lib/use-save.client";
import { formatCurrency, getInitials, parseAmount } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";
import type { Gateway } from "@/server/cobranca/page-data";
import { addCharge, payCharge } from "@/server/data-actions";

import { ModuleHeader } from "../../_components/module-header";
import { EmitNoteButton } from "../../_components/nfse/emit-note-button";
import { BoletoDialog } from "./boleto-dialog";
import { type Charge, type ChargeStatus, chargeStatus, dueLabel, reminderText, sampleCharges } from "./data";
import { GatewayPanel } from "./gateway-panel";

const GROUPS: { status: ChargeStatus; title: string }[] = [
  { status: "Pendente", title: "A receber" },
  { status: "Atrasada", title: "Em atraso" },
  { status: "Paga", title: "Recebido" },
];

interface NewChargeInput {
  person: string;
  description: string;
  value: number;
  /** "2026-01-31" */
  due: string;
}

interface Props {
  saved: Charge[] | null;
  gateway: Gateway;
  clientNames: string[];
  /** Cobranças que já têm nota fiscal. */
  noted: { chargeId: string }[];
}

export function Charges({ saved, gateway, clientNames, noted }: Props) {
  const segment = useSegment();
  // Cada segmento chama a cobrança de um jeito.
  const title = segment.menu.find((name) => name === "Mensalidades" || name === "Honorários") ?? "Cobranças";

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <ModuleHeader
        title={title}
        description={saved ? "Salvo na conta da sua empresa." : "Dados de exemplo: nada é salvo."}
      />
      <GatewayPanel gateway={gateway} />
      <ChargeList
        key={segment.id}
        segment={segment}
        saved={saved}
        connected={gateway.state === "on"}
        clientNames={clientNames}
        noted={new Set(noted.map((note) => note.chargeId))}
      />
    </div>
  );
}

function newChargeHint(saved: boolean, connected: boolean) {
  if (!saved) return "Fica na lista até você sair da tela. Nada é cobrado nem salvo.";
  if (connected) return "Salve e depois toque em Gerar Pix e boleto. Nada é cobrado sozinho.";
  return "Fica salva na conta da sua empresa. Sem o Asaas ligado, o SIGRA não cobra ninguém.";
}

function ChargeList({
  segment,
  saved,
  connected,
  clientNames,
  noted,
}: {
  segment: Segment;
  saved: Charge[] | null;
  connected: boolean;
  clientNames: string[];
  noted: Set<string>;
}) {
  const [boletoFor, setBoletoFor] = useState<Charge | null>(null);
  const [samples, setSamples] = useState<Charge[]>(() => sampleCharges(segment.id));
  const charges = saved ?? samples;
  const { saving, run } = useSave();
  const [status, setStatus] = useState<ChargeStatus | null>(null);

  const visible = charges.filter((charge) => !status || chargeStatus(charge) === status);

  return (
    <>
      <div className="grid gap-2 sm:grid-cols-3">
        {GROUPS.map((group) => {
          const items = charges.filter((charge) => chargeStatus(charge) === group.status);
          return (
            <button
              key={group.status}
              type="button"
              aria-pressed={status === group.status}
              onClick={() => setStatus((current) => (current === group.status ? null : group.status))}
              className={cn(
                "bg-card hover:bg-muted/50 focus-visible:ring-ring/50 flex items-center justify-between gap-2 rounded-lg border p-3 text-left outline-none focus-visible:ring-3 sm:block",
                status === group.status && "border-primary bg-muted",
              )}
            >
              <span className="text-muted-foreground block text-xs">
                {group.title} ({items.length})
              </span>
              <span className="text-xl tabular-nums sm:text-2xl">
                {formatCurrency(items.reduce((total, charge) => total + charge.value, 0))}
              </span>
            </button>
          );
        })}
      </div>

      <NewCharge
        segment={segment}
        saved={saved !== null}
        saving={saving}
        connected={connected}
        clientNames={clientNames}
        onAdd={(charge, done) => {
          const finish = () => {
            setStatus(null);
            done();
          };
          if (saved) return run(() => addCharge(charge), finish);
          const { due, ...rest } = charge;
          const dueInDays = differenceInCalendarDays(parseISO(due), new Date());
          setSamples((current) => [{ ...rest, dueInDays, id: String(current.length + 1), paid: false }, ...current]);
          finish();
        }}
      />

      {visible.length === 0 ? (
        <p className="text-muted-foreground rounded-lg border p-6 text-center text-sm">
          {charges.length === 0 ? "A lista está vazia. Comece pelo botão acima." : "Nada por aqui."}
        </p>
      ) : (
        <ul className="bg-card divide-y rounded-lg border">
          {visible.map((charge) => {
            const current = chargeStatus(charge);
            return (
              <li key={charge.id} className="flex items-start gap-3 p-3">
                <Avatar>
                  <AvatarFallback>{getInitials(charge.person)}</AvatarFallback>
                </Avatar>
                <div className="grid min-w-0 flex-1 gap-1 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_7rem] md:items-center md:gap-4">
                  <div className="min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-sm font-medium">{charge.person}</p>
                      <p className="shrink-0 text-sm tabular-nums md:hidden">{formatCurrency(charge.value)}</p>
                    </div>
                    <p className="text-muted-foreground truncate text-xs">{charge.description}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={current === "Atrasada" ? "destructive" : "secondary"}
                      // O vermelho do tema não alcança o contraste mínimo em texto pequeno.
                      className={cn(current === "Atrasada" && "text-red-700 dark:text-red-400")}
                    >
                      {current}
                    </Badge>
                    <span className="text-muted-foreground text-xs">{dueLabel(charge)}</span>
                  </div>
                  <p className="hidden text-right text-sm tabular-nums md:block">{formatCurrency(charge.value)}</p>
                  <ChargeActions
                    charge={charge}
                    connected={connected}
                    noted={noted.has(charge.id)}
                    demo={!saved}
                    onBoleto={() => setBoletoFor(charge)}
                  />
                </div>
                <Button
                  size="icon-sm"
                  variant="outline"
                  disabled={charge.paid || saving}
                  aria-label={`Marcar como paga a cobrança de ${charge.person}`}
                  title="Marcar como paga"
                  onClick={() => {
                    if (saved) return run(() => payCharge(charge.id));
                    setSamples((list) => list.map((item) => (item.id === charge.id ? { ...item, paid: true } : item)));
                  }}
                >
                  <Check aria-hidden />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-muted-foreground text-xs">
        {connected
          ? "Boleto pago recebe baixa sozinho. Recebeu por fora? Toque no ✓."
          : "Toque no ✓ quando o pagamento chegar."}
      </p>
      <BoletoDialog charge={boletoFor} onClose={() => setBoletoFor(null)} />
    </>
  );
}

function ChargeActions({
  charge,
  connected,
  noted,
  demo,
  onBoleto,
}: {
  charge: Charge;
  connected: boolean;
  noted: boolean;
  demo: boolean;
  onBoleto: () => void;
}) {
  const account = useAccount();
  const guard = useWhatsAppGuard();

  return (
    <div className="flex flex-wrap items-center gap-2 md:col-span-3">
      {charge.paymentUrl && (
        <Button asChild size="xs" variant="outline">
          <a href={charge.paymentUrl} target="_blank" rel="noreferrer">
            <ExternalLink aria-hidden data-icon="inline-start" />
            Abrir boleto
          </a>
        </Button>
      )}
      {!charge.paid && !charge.paymentUrl && connected && (
        <Button size="xs" variant="outline" onClick={onBoleto}>
          <QrCode aria-hidden data-icon="inline-start" />
          Gerar Pix e boleto
        </Button>
      )}
      {!charge.paid && (
        <Button asChild size="xs" variant="outline">
          {/* O número só entra quando vem do cadastro da empresa; exemplo abre sem contato. */}
          <a
            href={whatsappLink(reminderText(charge, account?.company ?? null, new Date()), charge.phone)}
            target="_blank"
            rel="noreferrer"
            onClick={guard}
            suppressHydrationWarning
          >
            <MessageCircle aria-hidden data-icon="inline-start" />
            Lembrar no WhatsApp
          </a>
        </Button>
      )}
      {noted ? (
        <Button asChild size="xs" variant="secondary">
          <Link href={NFSE_PATH} prefetch={false}>
            <FileCheck aria-hidden data-icon="inline-start" />
            Ver nota
          </Link>
        </Button>
      ) : (
        <EmitNoteButton charge={charge} demo={demo} />
      )}
    </div>
  );
}

function NewCharge({
  segment,
  saved,
  saving,
  connected,
  clientNames,
  onAdd,
}: {
  segment: Segment;
  saved: boolean;
  saving: boolean;
  connected: boolean;
  clientNames: string[];
  onAdd: (charge: NewChargeInput, done: () => void) => void;
}) {
  const [open, setOpen] = useState(false);
  const [errors, setErrors] = useState<{ person?: boolean; value?: boolean }>({});
  useQuickCreate(() => setOpen(true));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    const value = parseAmount(text("value"));
    const invalid = { person: !text("person"), value: !(value > 0) };
    setErrors(invalid);
    if (invalid.person || invalid.value) return;

    onAdd(
      {
        person: text("person"),
        description: text("description") || "Cobrança",
        value,
        due: text("due") || format(new Date(), "yyyy-MM-dd"),
      },
      () => setOpen(false),
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        setErrors({});
      }}
    >
      <DialogTrigger asChild>
        <Button className="self-start">
          <Plus aria-hidden data-icon="inline-start" />
          Nova cobrança
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nova cobrança</DialogTitle>
          <DialogDescription>{newChargeHint(saved, connected)}</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <FieldGroup className="gap-3">
            <Field className="gap-1.5" data-invalid={errors.person}>
              <FieldLabel htmlFor="charge-person">Nome do {segment.contact}</FieldLabel>
              <Input
                id="charge-person"
                name="person"
                autoComplete="off"
                list="charge-people"
                aria-invalid={errors.person}
              />
              {/* Escolher um cadastro liga a cobrança ao telefone e ao Asaas dele. */}
              <datalist id="charge-people">
                {[...new Set(clientNames)].map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
              {errors.person && <FieldError>Digite o nome.</FieldError>}
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="charge-description">Referente a</FieldLabel>
              <Input id="charge-description" name="description" autoComplete="off" />
            </Field>
            <Field className="gap-1.5" data-invalid={errors.value}>
              <FieldLabel htmlFor="charge-value">Valor (R$)</FieldLabel>
              <Input
                id="charge-value"
                name="value"
                inputMode="decimal"
                placeholder="0,00"
                autoComplete="off"
                aria-invalid={errors.value}
              />
              {errors.value && <FieldError>Digite um valor maior que zero.</FieldError>}
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="charge-due">Vencimento</FieldLabel>
              <Input id="charge-due" name="due" type="date" defaultValue={format(new Date(), "yyyy-MM-dd")} />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="submit" disabled={saving}>
              {saving ? "Salvando..." : "Adicionar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
