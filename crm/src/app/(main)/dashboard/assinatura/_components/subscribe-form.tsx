"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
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
  pending,
  secondDue,
  trialNote,
  initial = PLANS[0].id,
}: {
  agreed: number | null;
  /** Já há um pedido à espera do PIX: aqui dá para trocar o plano. */
  pending: boolean;
  /** O plano já marcado, quando a pessoa veio de um cartão. */
  initial?: PlanId;
  /** Assinando durante o teste grátis, o dia do segundo vencimento, "06/02/2027". */
  secondDue?: string;
  /** Até quando vai o teste grátis, ou que ele terminou. */
  trialNote?: string;
}) {
  const { saving, run } = useSave();
  const form = useForm<Values>({ resolver: zodResolver(formSchema), defaultValues: { plan: initial, phone: "" } });
  const plan = useWatch({ control: form.control, name: "plan" });
  const chosen = PLANS.find((item) => item.id === plan) ?? PLANS[0];
  const subscribeLabel = agreed === null ? `Assinar o ${chosen.name}` : "Assinar";
  const label = pending ? "Atualizar o pedido" : subscribeLabel;
  const planTitle = agreed === null ? "Plano" : "Mensalidade";
  const whenPix = pending ? "Ao atualizar, o PIX no alto passa para o novo valor." : "O PIX aparece depois do pedido.";
  const whenNext = secondDue
    ? `A segunda cobrança vence em ${secondDue}, depois do teste.`
    : "Depois, uma cobrança por mês.";

  function onSubmit(values: Values) {
    run(
      () => subscribe(values),
      () => {
        toast.success("Pedido feito. O PIX está no alto da tela.");
        document.getElementById("pagar")?.scrollIntoView({ behavior: "smooth" });
      },
    );
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <SettingsPanel>
        <SettingsSection title={pending ? "Mudar o pedido" : planTitle} description={trialNote}>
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
          description="O pagamento é por PIX, no app do seu banco. O SIGRA não pede cartão nem dados da conta."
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
            {whenPix} {whenNext}
          </p>
          <Button type="submit" disabled={saving}>
            {saving ? "Enviando..." : label}
          </Button>
        </SettingsActions>
      </SettingsPanel>
    </form>
  );
}
