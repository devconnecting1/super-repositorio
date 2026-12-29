import Link from "next/link";

import { addDays, addMonths, format, parseISO } from "date-fns";

import { PixCode } from "@/components/pix-code";
import { PlanCards } from "@/components/plan-cards";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { APP_CONFIG } from "@/config/app-config";
import type { SegmentId } from "@/data/segments";
import type { Trial } from "@/lib/billing";
import { daysBetween, todayInBrazil } from "@/lib/brazil-date";
import { planSegment } from "@/lib/plan-segments";
import { CUSTOM_PLAN, findPlan, PLANS, type PlanId } from "@/lib/plans";
import { formatCurrency } from "@/lib/utils";
import type { BillingPage, InvoiceItem, PixCharge } from "@/server/billing/page-data";

import { SettingsActions, SettingsSection } from "../../_components/settings/settings-form";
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
  return `Seu teste grátis vai até ${day(endsAt)}. Pagando antes, o mês pago só começa depois dele.`;
}

/** Quando vence a segunda mensalidade de quem paga hoje: um mês depois do começo, que é o fim do teste. */
function secondDue({ endsAt }: Trial) {
  const today = todayInBrazil();
  const afterTrial = format(addDays(parseISO(endsAt), 1), "yyyy-MM-dd");
  return format(addMonths(parseISO(afterTrial > today ? afterTrial : today), 1), "dd/MM/yyyy");
}

/** O PIX de uma mensalidade, com o aviso pelo WhatsApp: o pagamento é conferido à mão. */
function Pay({ pix }: { pix: PixCharge }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <PixCode code={pix.code} label="QR do PIX da mensalidade" />
      <p className="text-muted-foreground text-sm">
        O PIX é em nome de {pix.holder}. Confira o nome no app do seu banco antes de pagar. O pagamento é conferido à
        mão.
      </p>
      <Button asChild variant="outline">
        <a href={pix.notice} target="_blank" rel="noreferrer">
          Já paguei, avisar no WhatsApp
        </a>
      </Button>
    </div>
  );
}

interface Props {
  data: BillingPage;
  presenting?: boolean;
  /** Cada conta usa um segmento: os cartões mostram só o que ele tem. */
  segment: SegmentId;
  chosen?: PlanId;
}

export function Subscription(props: Props) {
  return (
    <div className="@container flex flex-col divide-y">
      <Content {...props} />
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
        <SettingsSection title="Como pagar" description="Por PIX, direto, sem cartão.">
          <p className="text-muted-foreground max-w-lg text-sm">
            Cada mensalidade traz o QR e o PIX copia e cola. Você paga no app do seu banco, e a próxima vence um mês
            depois.
          </p>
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

  if (data.state === "new") {
    const { pending } = data;
    const pendingPlan = findPlan(pending?.plan)?.name;
    return (
      <>
        {pending && (
          <div id="pagar" className="scroll-mt-4">
            <SettingsSection
              title="Pague para começar"
              description={`${pendingPlan ? `Plano ${pendingPlan}: ` : ""}${formatCurrency(pending.value)} por mês`}
            >
              <div className="flex max-w-lg flex-col gap-3">
                <p className="text-2xl">{formatCurrency(pending.value)}</p>
                <Pay pix={pending} />
              </div>
            </SettingsSection>
          </div>
        )}
        {data.agreed === null && !pending && (
          <div className="py-5">
            <PlanCards segments={cards} actions={data.isOwner ? chooseActions() : {}} />
          </div>
        )}
        <div id="assinar" className="scroll-mt-4">
          {data.isOwner ? (
            <SubscribeForm
              key={`${chosen ?? ""}-${pending?.plan ?? ""}`}
              initial={chosen ?? (pending?.plan && pending.plan !== CUSTOM_PLAN.id ? pending.plan : undefined)}
              agreed={data.agreed}
              pending={pending !== null}
              trialNote={data.trial ? trialNote(data.trial) : undefined}
              secondDue={data.trial && data.trial.daysLeft >= 0 ? secondDue(data.trial) : undefined}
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
          {data.open && <Pay pix={data.open.pix} />}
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
