import Link from "next/link";

import { cn } from "cn";
import { format, parseISO } from "date-fns";

import { PlanCards } from "@/components/plan-cards";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { APP_CONFIG } from "@/config/app-config";
import type { SegmentId } from "@/data/segments";
import { firstDueDate, type Trial } from "@/lib/billing";
import { daysBetween, todayInBrazil } from "@/lib/brazil-date";
import { planSegment } from "@/lib/plan-segments";
import { CUSTOM_PLAN, PLANS, type PlanId } from "@/lib/plans";
import { formatCurrency } from "@/lib/utils";
import type { BillingPage, InvoiceItem } from "@/server/billing/page-data";

import { ModuleHeader } from "../../_components/module-header";
import { PaymentMethods } from "./payment-methods";
import { RefreshButton } from "./refresh-button";
import { SubscribeForm } from "./subscribe-form";

const day = (date: string) => format(parseISO(date), "dd/MM/yyyy");

function statusLabel(invoice: InvoiceItem) {
  if (invoice.status === "paga") return "Paga";
  if (invoice.status === "cancelada") return "Cancelada";
  return daysBetween(todayInBrazil(), invoice.due) < 0 ? "Atrasada" : "A pagar";
}

function StatusBadge({ invoice }: { invoice: InvoiceItem }) {
  const label = statusLabel(invoice);
  return <Badge variant={label === "Atrasada" ? "destructive" : "secondary"}>{label}</Badge>;
}

function trialNote({ daysLeft, endsAt }: Trial) {
  if (daysLeft < 0) return `Seu teste grátis terminou em ${day(endsAt)}. Assine para voltar a criar e mudar.`;
  return `Seu teste grátis vai até ${day(endsAt)}. Assinando antes, a primeira fatura vence depois dele.`;
}

interface Props {
  data: BillingPage;
  presenting?: boolean;
  /** Cada conta usa um segmento: os cartões mostram só o que ele tem. */
  segment: SegmentId;
  chosen?: PlanId;
}

export function Subscription({ data, presenting = false, segment, chosen }: Props) {
  return (
    <div className="@container flex flex-col gap-4 md:gap-6">
      <ModuleHeader
        title="Assinatura"
        description="A mensalidade do SIGRA, por Pix, boleto, crédito ou débito."
        chooseSegment={false}
      />
      <Content data={data} presenting={presenting} segment={segment} chosen={chosen} />
    </div>
  );
}

/** Com a assinatura aberta, o botão de cada cartão marca o plano no formulário. */
function chooseActions() {
  return Object.fromEntries(
    PLANS.map((plan) => [
      plan.id,
      <Button key={plan.id} asChild className="w-full">
        <Link href={`?plano=${plan.id}#assinar`} prefetch={false}>
          Escolher o {plan.name}
        </Link>
      </Button>,
    ]),
  );
}

function Content({ data, presenting = false, segment, chosen }: Props) {
  const cards = [planSegment(segment)];

  if (data.state === "demo") {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardDescription>Demonstração: nada é cobrado.</CardDescription>
          <CardTitle className="text-2xl">Planos do SIGRA</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <PlanCards segments={cards} />
          <div className="@3xl:mx-auto @3xl:w-full @3xl:max-w-lg">
            <PaymentMethods invoice={null} />
          </div>
          {!presenting && (
            <Button asChild className="self-start">
              <Link href="/auth/v2/login" prefetch={false}>
                Entrar para assinar
              </Link>
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  if (data.state === "closed") {
    return (
      <>
        <Card className="w-full">
          <CardHeader>
            <CardTitle>A assinatura ainda não está aberta</CardTitle>
            <CardDescription>
              Nada é cobrado por enquanto. Se tiver alguma dúvida,{" "}
              <a href={APP_CONFIG.whatsapp} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                fale pelo WhatsApp
              </a>
              .
            </CardDescription>
          </CardHeader>
        </Card>
        <PlanCards segments={cards} />
      </>
    );
  }

  const testNotice = data.test && (
    <p className="bg-muted/50 rounded-lg border p-3 text-sm">
      Ambiente de testes: nenhum dinheiro de verdade é cobrado.
    </p>
  );

  if (data.state === "new") {
    return (
      <>
        {testNotice}
        {data.agreed === null && <PlanCards segments={cards} actions={data.isOwner ? chooseActions() : {}} />}
        <Card id="assinar" className="w-full scroll-mt-20">
          <CardHeader>
            <CardDescription>Mensalidade</CardDescription>
            <CardTitle className="text-2xl">
              {data.agreed === null ? "Escolha o plano" : `${CUSTOM_PLAN.name}: ${formatCurrency(data.agreed)} por mês`}
            </CardTitle>
            {data.trial && <p className="text-muted-foreground text-sm">{trialNote(data.trial)}</p>}
          </CardHeader>
          <CardContent>
            {data.isOwner ? (
              <SubscribeForm
                key={chosen}
                initial={chosen}
                company={data.company}
                agreed={data.agreed}
                afterTrial={
                  data.trial && data.trial.daysLeft >= 0 ? day(firstDueDate(todayInBrazil(), data.trial)) : undefined
                }
              />
            ) : (
              <p className="text-muted-foreground text-sm">Só o dono da conta pode assinar.</p>
            )}
          </CardContent>
        </Card>
      </>
    );
  }

  return (
    <>
      {testNotice}
      <div className="flex flex-col gap-4 md:gap-6 @3xl:grid @3xl:grid-cols-2 @3xl:items-start">
        <Card className={cn("w-full", data.history.length === 0 && "@3xl:col-span-2")}>
          <CardHeader>
            <CardDescription>
              {data.plan ? `Plano ${data.plan} · ` : ""}
              {data.open ? "Fatura em aberto" : "Faturas"}
            </CardDescription>
            <CardTitle className="text-2xl">{data.open ? formatCurrency(data.open.value) : "Nada em aberto"}</CardTitle>
            {data.open && (
              <div className="flex items-center gap-2">
                <StatusBadge invoice={data.open} />
                <span className="text-muted-foreground text-sm">Vence em {day(data.open.due)}</span>
              </div>
            )}
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {data.open && <PaymentMethods invoice={data.open} />}
            <RefreshButton />
            <p className="text-muted-foreground text-xs">
              Para mudar de plano, cancelar ou corrigir dados,{" "}
              <a href={APP_CONFIG.whatsapp} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                fale pelo WhatsApp
              </a>
              .
            </p>
          </CardContent>
        </Card>

        {data.history.length > 0 && (
          <ul className="bg-card divide-y rounded-lg border">
            {data.history.map((invoice) => (
              <li key={invoice.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                <span className="tabular-nums">{day(invoice.due)}</span>
                <StatusBadge invoice={invoice} />
                <span className="tabular-nums">{formatCurrency(invoice.value)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
