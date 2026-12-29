"use client";

import { toast } from "sonner";

import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { type AnyPlanId, CUSTOM_PLAN, PLANS, type PlanId } from "@/lib/plans";
import { useSave } from "@/lib/use-save.client";
import { formatCurrency } from "@/lib/utils";
import { setCompanyPlan } from "@/server/admin-billing-actions";

interface Props {
  companyId: string;
  name: string;
  plan: AnyPlanId | null;
}

/** Troca o plano de quem já assinou. O Empresarial entra pelo valor combinado, no campo ao lado. */
export function PlanSelect({ companyId, name, plan }: Props) {
  const { saving, run } = useSave();

  return (
    <NativeSelect
      aria-label={`Plano de ${name}`}
      value={plan ?? ""}
      disabled={saving}
      onChange={(event) => {
        const next = event.target.value as PlanId;
        run(
          () => setCompanyPlan({ companyId, plan: next }),
          () => toast.success("Plano trocado."),
        );
      }}
    >
      {plan === null && <NativeSelectOption value="">Sem plano</NativeSelectOption>}
      {PLANS.map((item) => (
        <NativeSelectOption key={item.id} value={item.id}>
          {item.name}: {formatCurrency(item.price)}
        </NativeSelectOption>
      ))}
      {plan === CUSTOM_PLAN.id && <NativeSelectOption value={CUSTOM_PLAN.id}>{CUSTOM_PLAN.name}</NativeSelectOption>}
    </NativeSelect>
  );
}
