import Link from "next/link";

import { format, parseISO } from "date-fns";

import { PlanCards } from "@/components/plan-cards";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { APP_CONFIG } from "@/config/app-config";
import type { SegmentId } from "@/data/segments";
import { firstDueDate, type Trial } from "@/lib/billing";
import { daysBetween, todayInBrazil } from "@/lib/brazil-date";
import { planSegment } from "@/lib/plan-segments";
import { PLANS, type PlanId } from "@/lib/plans";
import { type StorageUsage, sizeText } from "@/lib/storage";
import { formatCurrency } from "@/lib/utils";
import type { BillingPage, InvoiceItem } from "@/server/billing/page-data";

import { SettingsActions, SettingsSection } from "../../_components/settings/settings-form";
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
  /** Só quem tem limite de espaço: assinante ou conta em teste. */
  storage?: StorageUsage | null;
}

function Storage({ used, total }: StorageUsage) {
  const percent = Math.min(100, Math.round((used / total) * 100));
  return (
    <SettingsSection title="Espaço" description="Fotos e arquivos do seu plano.">
      <div className="flex max-w-lg flex-col gap-2">
        <p className="text-sm tabular-nums">
          {sizeText(used)} de {sizeText(total)} em uso
        </p>
        <Progress value={percent} aria-label="Espaço em uso" />
      </div>
    </SettingsSection>
  );
}

export function Subscription({ data, presenting = false, segment, chosen, storage }: Props) {
  return (
    <div className="@container flex flex-col divide-y">
      {storage && <Storage {...storage} />}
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
        <Link href={`?plano=${plan.id}#assinar`} replace prefetch={false}>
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
      <>
        <div className="flex flex-col gap-4 py-5">
          <div>
            <h3 className="text-base font-medium">Planos do SIGRA</h3>
            <p className="text-muted-foreground text-sm">Demonstração: nada é cobrado.</p>
          </div>
          <PlanCards segments={cards} />
        </div>
        <SettingsSection title="Como pagar" description="Cada fatura aceita Pix, boleto ou cartão.">
          <div className="max-w-lg">
            <PaymentMethods invoice={null} />
          </div>
        </SettingsSection>
        {!presenting && (
          <SettingsActions>
            <Button asChild>
              <Link href="/auth/v2/login" prefetch={false}>
                Entrar para assinar
              </Link>
            </Button>
          </SettingsActions>
        )}
      </>
    );
  }

  if (data.state === "closed") {
    return (
      <>
        <SettingsSection title="Situação" description="A cobrança do SIGRA.">
          <p className="text-sm font-medium">A assinatura ainda não está aberta</p>
          <p className="text-muted-foreground text-sm">
            Nada é cobrado por enquanto. Se tiver alguma dúvida,{" "}
            <a href={APP_CONFIG.whatsapp} target="_blank" rel="noreferrer" className="underline underline-offset-4">
              fale pelo WhatsApp
            </a>
            .
          </p>
        </SettingsSection>
        <div className="py-5">
          <PlanCards segments={cards} />
        </div>
      </>
    );
  }

  const testNotice = data.test && (
    <div className="py-4">
      <p className="bg-muted/50 rounded-lg border p-3 text-sm">
        Ambiente de testes: nenhum dinheiro de verdade é cobrado.
      </p>
    </div>
  );

  if (data.state === "new") {
    return (
      <>
        {testNotice}
        {data.agreed === null && (
          <div className="py-5">
            <PlanCards segments={cards} actions={data.isOwner ? chooseActions() : {}} />
          </div>
        )}
        <div id="assinar" className="scroll-mt-4">
          {data.isOwner ? (
            <SubscribeForm
              key={chosen}
              initial={chosen}
              company={data.company}
              agreed={data.agreed}
              trialNote={data.trial ? trialNote(data.trial) : undefined}
              afterTrial={
                data.trial && data.trial.daysLeft >= 0 ? day(firstDueDate(todayInBrazil(), data.trial)) : undefined
              }
            />
          ) : (
            <SettingsSection title="Mensalidade" description={data.trial ? trialNote(data.trial) : undefined}>
              <p className="text-muted-foreground text-sm">Só o dono da conta pode assinar.</p>
            </SettingsSection>
          )}
        </div>
      </>
    );
  }

  return (
    <>
      {testNotice}
      <SettingsSection
        title={data.open ? "Fatura em aberto" : "Faturas"}
        description={data.plan ? `Plano ${data.plan}` : undefined}
      >
        <div className="flex max-w-lg flex-col gap-4">
          <div className="flex flex-col gap-1">
            <p className="text-2xl">{data.open ? formatCurrency(data.open.value) : "Nada em aberto"}</p>
            {data.open && (
              <div className="flex items-center gap-2">
                <StatusBadge invoice={data.open} />
                <span className="text-muted-foreground text-sm">Vence em {day(data.open.due)}</span>
              </div>
            )}
          </div>
          {data.open && <PaymentMethods invoice={data.open} />}
          <RefreshButton />
          <p className="text-muted-foreground text-xs">
            Para mudar de plano, cancelar ou corrigir dados,{" "}
            <a href={APP_CONFIG.whatsapp} target="_blank" rel="noreferrer" className="underline underline-offset-4">
              fale pelo WhatsApp
            </a>
            .
          </p>
        </div>
      </SettingsSection>

      {data.history.length > 0 && (
        <SettingsSection title="Histórico" description="As faturas da sua assinatura.">
          <ul className="divide-y rounded-lg border">
            {data.history.map((invoice) => (
              <li key={invoice.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                <span className="tabular-nums">{day(invoice.due)}</span>
                <StatusBadge invoice={invoice} />
                <span className="tabular-nums">{formatCurrency(invoice.value)}</span>
              </li>
            ))}
          </ul>
        </SettingsSection>
      )}
    </>
  );
}
