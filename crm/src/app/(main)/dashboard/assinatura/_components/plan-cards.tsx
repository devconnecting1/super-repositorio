import { Button } from "@/components/ui/button";
import { APP_CONFIG } from "@/config/app-config";
import { CUSTOM_PLAN, PLANS } from "@/lib/plans";
import { formatCurrency } from "@/lib/utils";

const CUSTOM_LINK = `${APP_CONFIG.whatsapp}?text=${encodeURIComponent("Olá! Quero saber do plano Empresarial do SIGRA.")}`;

/** O plano sem preço na tela: a conversa é pelo WhatsApp. */
export function CustomPlanCard() {
  return (
    <div className="flex flex-col gap-2 rounded-lg border p-3">
      <p className="text-sm font-medium">{CUSTOM_PLAN.name}</p>
      <p className="text-muted-foreground text-sm">{CUSTOM_PLAN.summary}</p>
      <Button asChild variant="outline" size="sm" className="self-start">
        <a href={CUSTOM_LINK} target="_blank" rel="noreferrer">
          Falar no WhatsApp
        </a>
      </Button>
    </div>
  );
}

export function PlanCards() {
  return (
    <ul className="flex flex-col gap-2">
      {PLANS.map((plan) => (
        <li key={plan.id} className="flex flex-col gap-1 rounded-lg border p-3">
          <div className="flex justify-between gap-3 text-sm font-medium">
            <span>{plan.name}</span>
            <span className="tabular-nums">{formatCurrency(plan.price)} por mês</span>
          </div>
          <p className="text-muted-foreground text-sm">{plan.summary}</p>
        </li>
      ))}
      <li>
        <CustomPlanCard />
      </li>
    </ul>
  );
}
