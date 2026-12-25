"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { useSave } from "@/lib/use-save.client";
import { parseAmount } from "@/lib/utils";
import type { NfseSetup } from "@/server/nfse/page-data";
import { saveNfseSettings } from "@/server/nfse-actions";

import { SettingsSection } from "../../_components/settings/settings-form";

const REFORM = [
  ["nbsCode", "Código NBS"],
  ["taxSituationCode", "Situação tributária (CST)"],
  ["taxClassificationCode", "Classificação tributária"],
  ["operationIndicatorCode", "Indicador da operação"],
] as const;

const rateOf = (text: string) => (text.trim() ? parseAmount(text) : 0);

/** Com a lista da prefeitura, escolhe-se o serviço; sem ela, escrevem-se o código e o nome. */
function formSchema(listed: boolean) {
  return z
    .object({
      serviceId: z.string(),
      serviceCode: z.string().trim(),
      serviceName: z.string().trim(),
      issRate: z
        .string()
        .refine((text) => rateOf(text) >= 0 && rateOf(text) <= 10, "A alíquota do ISS vai de 0 a 10%."),
      retainIss: z.boolean(),
      nbsCode: z.string().trim(),
      taxSituationCode: z.string().trim(),
      taxClassificationCode: z.string().trim(),
      operationIndicatorCode: z.string().trim(),
      observations: z.string().trim(),
    })
    .superRefine((values, ctx) => {
      const required = (path: keyof typeof values, message: string) => {
        if (!values[path]) ctx.addIssue({ code: "custom", path: [path], message });
      };
      if (listed) required("serviceId", "Escolha o serviço.");
      else {
        required("serviceCode", "Informe o código do serviço.");
        required("serviceName", "Informe o nome do serviço.");
      }
    });
}
type Values = z.infer<ReturnType<typeof formSchema>>;

/** O que vai em toda nota fiscal de serviço. */
export function NoteDataSection({ setup }: { setup: NfseSetup | null }) {
  return (
    <SettingsSection
      title="Nota fiscal de serviço"
      description="O que vai em toda nota. A contabilidade informa o código do serviço, o ISS e os códigos da reforma."
    >
      <Content setup={setup} />
    </SettingsSection>
  );
}

const WARNINGS = {
  "no-fiscal-info": [
    "Falta preencher os dados fiscais no Asaas",
    "No painel do Asaas, preencha as informações de nota fiscal: inscrição municipal e certificado digital ou a senha da prefeitura. O SIGRA não pede nem guarda essas senhas.",
  ],
  unreachable: ["O Asaas não respondeu", "Tente de novo em instantes."],
} as const;

function Content({ setup }: { setup: NfseSetup | null }) {
  const note = (text: string) => <p className="text-muted-foreground text-sm">{text}</p>;
  if (!setup) return note("Com conta, os dados que vão em toda nota ficam aqui.");
  if (setup.locked) return note(setup.locked);
  if (setup.connection === "none") {
    return note(
      "A nota sai pela conta Asaas da sua empresa, que precisa ter CNPJ. Ligue a conta acima. O Asaas cobra cada nota.",
    );
  }

  const warning =
    setup.connection === "ready"
      ? setup.test && ["Conta Asaas de teste", "As notas emitidas agora não valem de verdade."]
      : WARNINGS[setup.connection];

  return (
    <div className="flex flex-col gap-4">
      {warning && (
        <Alert>
          <AlertTitle>{warning[0]}</AlertTitle>
          <AlertDescription>{warning[1]}</AlertDescription>
        </Alert>
      )}
      <NoteForm setup={setup} />
    </div>
  );
}

function NoteForm({ setup }: { setup: NfseSetup }) {
  const { settings, services, isOwner } = setup;
  const listed = services.length > 0;
  const { saving, run } = useSave();
  const form = useForm<Values>({
    resolver: zodResolver(formSchema(listed)),
    defaultValues: {
      serviceId: settings?.serviceId ?? "",
      serviceCode: settings?.serviceCode ?? "",
      serviceName: settings?.serviceName ?? "",
      issRate: settings ? String(settings.issRate).replace(".", ",") : "",
      retainIss: settings?.retainIss ?? false,
      nbsCode: settings?.nbsCode ?? "",
      taxSituationCode: settings?.taxSituationCode ?? "",
      taxClassificationCode: settings?.taxClassificationCode ?? "",
      operationIndicatorCode: settings?.operationIndicatorCode ?? "",
      observations: settings?.observations ?? "",
    },
  });

  /** A lista da prefeitura já traz a alíquota de alguns serviços. */
  function fillRate(id: string) {
    const tax = services.find((service) => service.id === id)?.issTax;
    if (typeof tax === "number") form.setValue("issRate", String(tax).replace(".", ","), { shouldDirty: true });
  }

  function onSubmit(values: Values) {
    const chosen = services.find((service) => service.id === values.serviceId);
    if (listed && !chosen) return void form.setError("serviceId", { message: "Escolha o serviço." });
    run(
      () =>
        saveNfseSettings({
          ...values,
          serviceId: chosen?.id ?? "",
          serviceCode: listed ? "" : values.serviceCode,
          serviceName: chosen?.description ?? values.serviceName,
          issRate: rateOf(values.issRate),
        }),
      () => toast.success("Dados da nota salvos."),
    );
  }

  const text = (name: keyof Omit<Values, "retainIss" | "serviceId">, label: string, max: number, className = "") => (
    <Controller
      control={form.control}
      name={name}
      render={({ field, fieldState }) => (
        <Field className={`gap-1.5 ${className}`} data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={`note-${name}`}>{label}</FieldLabel>
          <Input
            {...field}
            id={`note-${name}`}
            maxLength={max}
            autoComplete="off"
            disabled={!isOwner}
            aria-invalid={fieldState.invalid}
          />
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <FieldGroup className="max-w-xl gap-4">
        {listed ? (
          <Controller
            control={form.control}
            name="serviceId"
            render={({ field, fieldState }) => (
              <Field className="gap-1.5" data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="note-service">Serviço (lista da prefeitura)</FieldLabel>
                <NativeSelect
                  {...field}
                  id="note-service"
                  className="w-full"
                  disabled={!isOwner}
                  aria-invalid={fieldState.invalid}
                  onChange={(event) => {
                    field.onChange(event);
                    fillRate(event.target.value);
                  }}
                >
                  <NativeSelectOption value="">Escolha o serviço</NativeSelectOption>
                  {services.map((service) => (
                    <NativeSelectOption key={service.id} value={service.id}>
                      {service.description}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        ) : (
          <div className="grid gap-4 @md/field-group:grid-cols-[10rem_minmax(0,1fr)] @md/field-group:items-start">
            {text("serviceCode", "Código do serviço", 30)}
            {text("serviceName", "Nome do serviço", 350)}
          </div>
        )}
        {text("issRate", "Alíquota do ISS (%)", 5, "max-w-40")}
        <Controller
          control={form.control}
          name="retainIss"
          render={({ field }) => (
            <Field orientation="horizontal" className="gap-2">
              <Checkbox id="note-retain" checked={field.value} onCheckedChange={field.onChange} disabled={!isOwner} />
              <FieldLabel htmlFor="note-retain">Quem recebe a nota retém o ISS</FieldLabel>
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="observations"
          render={({ field }) => (
            <Field className="gap-1.5">
              <FieldLabel htmlFor="note-observations">Observação (opcional)</FieldLabel>
              <Textarea {...field} id="note-observations" maxLength={500} disabled={!isOwner} />
            </Field>
          )}
        />
        <details className="rounded-lg border p-3">
          <summary className="cursor-pointer text-sm font-medium">Reforma tributária (IBS e CBS)</summary>
          <div className="mt-3 grid gap-4 @md/field-group:grid-cols-2 @md/field-group:items-start">
            {REFORM.map(([name, label]) => (
              <div key={name}>{text(name, label, name === "taxSituationCode" ? 10 : 20)}</div>
            ))}
          </div>
          <p className="text-muted-foreground mt-3 text-sm">
            Em 2027 as empresas do Simples também informam IBS e CBS. Pergunte à contabilidade o que preencher.
          </p>
        </details>
      </FieldGroup>
      {isOwner ? (
        <Button type="submit" disabled={saving} className="self-end">
          {saving ? "Salvando..." : "Salvar"}
        </Button>
      ) : (
        <FieldDescription>Só quem criou a conta da empresa muda isto.</FieldDescription>
      )}
    </form>
  );
}
