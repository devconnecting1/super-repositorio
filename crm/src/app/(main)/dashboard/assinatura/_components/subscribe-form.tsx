"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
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

// As mesmas regras do servidor (server/billing-actions.ts), para o erro aparecer no campo.
const formSchema = z.object({
  plan: z.enum(PLANS.map((plan) => plan.id)),
  phone: z
    .string()
    .trim()
    .refine((text) => /^(\d{10,11})?$/.test(text.replace(/\D/g, "")), "Digite o telefone com DDD."),
});

type Values = z.infer<typeof formSchema>;

/** agreed é o valor combinado com a empresa: com ele, não há plano para escolher. */
export function SubscribeForm({
  agreed,
  afterTrial,
  trialNote,
  initial = PLANS[0].id,
}: {
  agreed: number | null;
  /** O plano já marcado, quando a pessoa veio de um cartão. */
  initial?: PlanId;
  /** Assinando durante o teste grátis, o dia do primeiro vencimento, "06/01/2027". */
  afterTrial?: string;
  /** Até quando vai o teste grátis, ou que ele terminou. */
  trialNote?: string;
}) {
  const { saving, run } = useSave();
  const form = useForm<Values>({ resolver: zodResolver(formSchema), defaultValues: { plan: initial, phone: "" } });
  const plan = useWatch({ control: form.control, name: "plan" });
  const chosen = PLANS.find((item) => item.id === plan) ?? PLANS[0];
  const label = agreed === null ? `Assinar o ${chosen.name}` : "Assinar";

  function onSubmit(values: Values) {
    run(async () => {
      const result = await subscribe(values);
      // O pagamento acontece na página da Stripe, que volta para cá no fim.
      if (result.ok && result.url) window.location.assign(result.url);
      return result;
    });
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <SettingsPanel>
        <SettingsSection title={agreed === null ? "Plano" : "Mensalidade"} description={trialNote}>
          {agreed === null ? (
            <Controller
              control={form.control}
              name="plan"
              render={({ field }) => <PlanChoice value={field.value} onChange={field.onChange} />}
            />
          ) : (
            <p className="text-sm font-medium">
              {CUSTOM_PLAN.name}: {formatCurrency(agreed)} por mês
            </p>
          )}
        </SettingsSection>

        <SettingsSection
          title="Contato"
          description="Cartão, boleto e CPF ou CNPJ são digitados na página da Stripe. O SIGRA não vê o número do cartão."
        >
          <FieldGroup>
            <Controller
              control={form.control}
              name="phone"
              render={({ field, fieldState }) => (
                <Field className="max-w-xs gap-1.5" data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="billing-phone">WhatsApp com DDD (opcional)</FieldLabel>
                  <Input
                    {...field}
                    id="billing-phone"
                    type="tel"
                    autoComplete="tel-national"
                    maxLength={16}
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldDescription>Só para lembrar do vencimento.</FieldDescription>
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
          </FieldGroup>
        </SettingsSection>

        <SettingsActions>
          <p className="text-muted-foreground mr-auto text-sm">
            {afterTrial
              ? `A primeira cobrança é em ${afterTrial}, depois do teste. Depois, uma por mês.`
              : "A primeira cobrança é agora. Depois, uma por mês."}
          </p>
          <Button type="submit" disabled={saving}>
            {saving ? "Abrindo o pagamento..." : label}
          </Button>
        </SettingsActions>
      </SettingsPanel>
    </form>
  );
}
