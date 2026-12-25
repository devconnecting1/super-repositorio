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
  name: z.string().trim().min(3, "Digite o nome completo ou a razão social.").max(120, "Use no máximo 120 caracteres."),
  document: z
    .string()
    .trim()
    .refine(
      (text) => /^(\d{11}|[0-9A-Z]{12}\d{2})$/.test(text.replace(/[.\-/\s]/g, "").toUpperCase()),
      "Confira o CPF ou CNPJ.",
    ),
  phone: z
    .string()
    .trim()
    .refine((text) => /^(\d{10,11})?$/.test(text.replace(/\D/g, "")), "Digite o telefone com DDD."),
});

type Values = z.infer<typeof formSchema>;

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
  const form = useForm<Values>({
    resolver: zodResolver(formSchema),
    defaultValues: { plan: initial, name: company, document: "", phone: "" },
  });
  const plan = useWatch({ control: form.control, name: "plan" });
  const chosen = PLANS.find((item) => item.id === plan) ?? PLANS[0];
  const label = agreed === null ? `Assinar o ${chosen.name}` : "Assinar";

  function onSubmit(values: Values) {
    run(() => subscribe(values));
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

        <SettingsSection title="Dados para a cobrança" description="Quem aparece nas faturas.">
          <FieldGroup>
            <div className="grid gap-4 @md/field-group:grid-cols-2 @md/field-group:items-start">
              <Controller
                control={form.control}
                name="name"
                render={({ field, fieldState }) => (
                  <Field className="col-span-full gap-1.5" data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="billing-name">Nome completo ou razão social</FieldLabel>
                    <Input {...field} id="billing-name" maxLength={120} aria-invalid={fieldState.invalid} />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="document"
                render={({ field, fieldState }) => (
                  <Field className="gap-1.5" data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="billing-document">CPF ou CNPJ</FieldLabel>
                    <Input
                      {...field}
                      id="billing-document"
                      autoComplete="off"
                      maxLength={18}
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldDescription>Vai para o Asaas, que processa o pagamento. O SIGRA não guarda.</FieldDescription>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="phone"
                render={({ field, fieldState }) => (
                  <Field className="gap-1.5" data-invalid={fieldState.invalid}>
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
