import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { APP_CONFIG } from "@/config/app-config";
import { segmentsWithCharges } from "@/lib/plan-segments";
import { type AnyPlanId, CUSTOM_PLAN, PLANS, planItems } from "@/lib/plans";
import { formatCurrency } from "@/lib/utils";

const CUSTOM_LINK = `${APP_CONFIG.whatsapp}?text=${encodeURIComponent("Olá! Quero saber do plano Empresarial do SIGRA.")}`;

function Items({ plan }: { plan: AnyPlanId }) {
  const { after, items } = planItems(plan);
  return (
    <div className="flex flex-col gap-2 border-t pt-3">
      {after && <p className="text-sm font-medium">Tudo do {after}, e mais:</p>}
      <ul className="flex flex-col gap-2">
        {items.map((item) => (
          <li key={item} className="flex gap-2 text-sm">
            <Check aria-hidden className="text-muted-foreground mt-0.5 size-4 shrink-0" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PlanCard({ name, price, summary, children }: PlanCardProps) {
  return (
    <li className="bg-card flex flex-col gap-3 rounded-lg border p-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-base font-medium">{name}</h3>
        <p className="text-muted-foreground text-sm">{summary}</p>
      </div>
      <p className="text-xl font-medium tracking-tight tabular-nums">{price}</p>
      {children}
    </li>
  );
}

interface PlanCardProps {
  name: string;
  price: string;
  summary: string;
  children: React.ReactNode;
}

/** Os quatro planos lado a lado, com o que cada um inclui. O pai precisa ser um @container. */
export function PlanCards() {
  return (
    <div className="flex flex-col gap-3">
      <ul className="grid gap-3 @xl:grid-cols-2 @4xl:grid-cols-4">
        {PLANS.map((plan) => (
          <PlanCard
            key={plan.id}
            name={plan.name}
            price={`${formatCurrency(plan.price)} por mês`}
            summary={plan.summary}
          >
            <Items plan={plan.id} />
          </PlanCard>
        ))}
        <PlanCard name={CUSTOM_PLAN.name} price="Sob consulta" summary={CUSTOM_PLAN.summary}>
          <Items plan={CUSTOM_PLAN.id} />
          <Button asChild variant="outline" size="sm" className="mt-auto self-start">
            <a href={CUSTOM_LINK} target="_blank" rel="noreferrer">
              Falar no WhatsApp
            </a>
          </Button>
        </PlanCard>
      </ul>
      <p className="text-muted-foreground text-xs">
        * Saem da tela Cobranças, que existe em {segmentsWithCharges()}. O Asaas cobra à parte as taxas dele.
      </p>
    </div>
  );
}
