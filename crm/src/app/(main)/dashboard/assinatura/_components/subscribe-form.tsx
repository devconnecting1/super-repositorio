"use client";

import { type FormEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { CUSTOM_PLAN, PLANS, type PlanId, seatsText } from "@/lib/plans";
import { useSave } from "@/lib/use-save.client";
import { formatCurrency } from "@/lib/utils";
import { subscribe } from "@/server/billing-actions";

import { SettingsActions, SettingsPanel, SettingsSection } from "../../_components/settings/settings-form";

function PlanChoice({ value, onChange }: { value: PlanId; onChange: (value: PlanId) => void }) {
  return (
    <FieldSet className="gap-2">
      <FieldLegend className="sr-only">Plano</FieldLegend>
      <RadioGroup value={value} onValueChange={(next) => onChange(next as PlanId)}>
        {PLANS.map((plan) => (
          <FieldLabel key={plan.id} htmlFor={`plan-${plan.id}`}>
            <Field orientation="horizontal">
              <FieldContent>
                <FieldTitle>
                  {plan.name}: {formatCurrency(plan.price)} por mês
                </FieldTitle>
                <FieldDescription>
                  {seatsText(plan.seats)}. {plan.summary}
                </FieldDescription>
              </FieldContent>
              <RadioGroupItem value={plan.id} id={`plan-${plan.id}`} />
            </Field>
          </FieldLabel>
        ))}
      </RadioGroup>
    </FieldSet>
  );
}

/** agreed é o valor combinado com a empresa: com ele, não há plano para escolher. */
export function SubscribeForm({
  company,
  agreed,
  afterTrial,
  trialNote,
  initial = PLANS[0].id,
}: {
  company: string;
  agreed: number | null;
  /** O plano já marcado, quando a pessoa veio de um cartão. */
  initial?: PlanId;
  /** Assinando durante o teste grátis, o dia do primeiro vencimento, "06/01/2027". */
  afterTrial?: string;
  /** Até quando vai o teste grátis, ou que ele terminou. */
  trialNote?: string;
}) {
  const { saving, run } = useSave();
  const [plan, setPlan] = useState<PlanId>(initial);
  const chosen = PLANS.find((item) => item.id === plan) ?? PLANS[0];
  const label = agreed === null ? `Assinar o ${chosen.name}` : "Assinar";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    run(() => subscribe({ name: text("name"), document: text("document"), phone: text("phone"), plan }));
  }

  return (
    <form onSubmit={submit}>
      <SettingsPanel>
        <SettingsSection title={agreed === null ? "Plano" : "Mensalidade"} description={trialNote}>
          {agreed === null ? (
            <PlanChoice value={plan} onChange={setPlan} />
          ) : (
            <p className="text-sm font-medium">
              {CUSTOM_PLAN.name}: {formatCurrency(agreed)} por mês
            </p>
          )}
        </SettingsSection>

        <SettingsSection title="Dados para a cobrança" description="Quem aparece nas faturas.">
          <FieldGroup>
            <div className="grid gap-4 @md/field-group:grid-cols-2 @md/field-group:items-start">
              <Field className="col-span-full gap-1.5">
                <FieldLabel htmlFor="billing-name">Nome completo ou razão social</FieldLabel>
                <Input id="billing-name" name="name" defaultValue={company} required minLength={3} maxLength={120} />
              </Field>
              <Field className="gap-1.5">
                <FieldLabel htmlFor="billing-document">CPF ou CNPJ</FieldLabel>
                <Input id="billing-document" name="document" required autoComplete="off" maxLength={18} />
                <FieldDescription>Vai para o Asaas, que processa o pagamento. O SIGRA não guarda.</FieldDescription>
              </Field>
              <Field className="gap-1.5">
                <FieldLabel htmlFor="billing-phone">WhatsApp com DDD (opcional)</FieldLabel>
                <Input id="billing-phone" name="phone" type="tel" autoComplete="tel-national" maxLength={16} />
                <FieldDescription>Só para lembrar do vencimento.</FieldDescription>
              </Field>
            </div>
          </FieldGroup>
        </SettingsSection>

        <SettingsActions>
          <p className="text-muted-foreground mr-auto text-sm">
            A primeira fatura vence {afterTrial ? `em ${afterTrial}, depois do teste` : "em 3 dias"}. Depois, uma por
            mês, e você escolhe como pagar cada uma.
          </p>
          <Button type="submit" disabled={saving}>
            {saving ? "Criando..." : label}
          </Button>
        </SettingsActions>
      </SettingsPanel>
    </form>
  );
}
