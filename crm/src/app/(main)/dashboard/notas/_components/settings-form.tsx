"use client";

import { type FormEvent, useState } from "react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { useSave } from "@/lib/use-save.client";
import { parseAmount } from "@/lib/utils";
import type { MunicipalService } from "@/server/nfse/api";
import type { NfseSettings } from "@/server/nfse/emit";
import { saveNfseSettings } from "@/server/nfse-actions";

const REFORM = [
  ["nbsCode", "Código NBS"],
  ["taxSituationCode", "Situação tributária (CST)"],
  ["taxClassificationCode", "Classificação tributária"],
  ["operationIndicatorCode", "Indicador da operação"],
] as const;

export function SettingsForm({
  settings,
  services,
  isOwner,
}: {
  settings: NfseSettings | null;
  services: MunicipalService[];
  isOwner: boolean;
}) {
  const { saving, run } = useSave();
  const [serviceId, setServiceId] = useState(settings?.serviceId ?? "");
  const [rate, setRate] = useState(settings ? String(settings.issRate).replace(".", ",") : "");
  const [error, setError] = useState("");
  const listed = services.length > 0;

  function choose(id: string) {
    setServiceId(id);
    const tax = services.find((service) => service.id === id)?.issTax;
    if (typeof tax === "number") setRate(String(tax).replace(".", ","));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    const issRate = rate.trim() ? parseAmount(rate) : 0;
    const chosen = services.find((service) => service.id === serviceId);
    const serviceName = listed ? (chosen?.description ?? "") : text("serviceName");
    const serviceCode = listed ? "" : text("serviceCode");

    if (!serviceName || (!listed && !serviceCode)) return setError("Escolha ou preencha o serviço.");
    if (!(issRate >= 0 && issRate <= 10)) return setError("A alíquota do ISS vai de 0 a 10%.");
    setError("");

    run(
      () =>
        saveNfseSettings({
          serviceId: listed ? serviceId : "",
          serviceCode,
          serviceName,
          issRate,
          retainIss: data.get("retainIss") === "on",
          nbsCode: text("nbsCode"),
          taxSituationCode: text("taxSituationCode"),
          taxClassificationCode: text("taxClassificationCode"),
          operationIndicatorCode: text("operationIndicatorCode"),
          observations: text("observations"),
        }),
      () => toast.success("Dados da nota salvos."),
    );
  }

  return (
    <Card className="@container w-full">
      <CardHeader>
        <CardTitle>Dados que vão em toda nota</CardTitle>
        <CardDescription>A contabilidade informa o código do serviço, o ISS e os códigos da reforma.</CardDescription>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <FieldGroup className="gap-3 @3xl:grid @3xl:grid-cols-2 @3xl:items-start @3xl:gap-x-6">
            {listed ? (
              <Field className="gap-1.5">
                <FieldLabel htmlFor="note-service">Serviço (lista da prefeitura)</FieldLabel>
                <NativeSelect
                  id="note-service"
                  className="w-full"
                  value={serviceId}
                  onChange={(event) => choose(event.target.value)}
                >
                  <NativeSelectOption value="">Escolha o serviço</NativeSelectOption>
                  {services.map((service) => (
                    <NativeSelectOption key={service.id} value={service.id}>
                      {service.description}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
            ) : (
              <div className="grid gap-3 sm:grid-cols-[10rem_minmax(0,1fr)]">
                <Field className="gap-1.5">
                  <FieldLabel htmlFor="note-service-code">Código do serviço</FieldLabel>
                  <Input
                    id="note-service-code"
                    name="serviceCode"
                    defaultValue={settings?.serviceCode}
                    maxLength={30}
                    autoComplete="off"
                  />
                </Field>
                <Field className="gap-1.5">
                  <FieldLabel htmlFor="note-service-name">Nome do serviço</FieldLabel>
                  <Input
                    id="note-service-name"
                    name="serviceName"
                    defaultValue={settings?.serviceName}
                    maxLength={350}
                    autoComplete="off"
                  />
                </Field>
              </div>
            )}
            <div className="flex flex-col gap-3">
              <Field className="gap-1.5">
                <FieldLabel htmlFor="note-iss">Alíquota do ISS (%)</FieldLabel>
                <Input
                  id="note-iss"
                  className="max-w-32"
                  inputMode="decimal"
                  placeholder="0"
                  value={rate}
                  onChange={(event) => setRate(event.target.value)}
                />
              </Field>
              <Field orientation="horizontal" className="gap-2">
                <Checkbox id="note-retain" name="retainIss" defaultChecked={settings?.retainIss} />
                <FieldLabel htmlFor="note-retain">Quem recebe a nota retém o ISS</FieldLabel>
              </Field>
            </div>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="note-observations">Observação (opcional)</FieldLabel>
              <Textarea
                id="note-observations"
                name="observations"
                defaultValue={settings?.observations}
                maxLength={500}
              />
            </Field>
            <details className="rounded-lg border p-3">
              <summary className="cursor-pointer text-sm font-medium">Reforma tributária (IBS e CBS)</summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {REFORM.map(([name, label]) => (
                  <Field key={name} className="gap-1.5">
                    <FieldLabel htmlFor={`note-${name}`}>{label}</FieldLabel>
                    <Input
                      id={`note-${name}`}
                      name={name}
                      defaultValue={settings?.[name]}
                      maxLength={name === "taxSituationCode" ? 10 : 20}
                      autoComplete="off"
                    />
                  </Field>
                ))}
              </div>
              <FieldDescription className="mt-3">
                Em 2027 as empresas do Simples também informam IBS e CBS. Pergunte à contabilidade o que preencher.
              </FieldDescription>
            </details>
          </FieldGroup>
          {error && <FieldError>{error}</FieldError>}
          <Button type="submit" disabled={saving || !isOwner} className="self-start">
            {saving ? "Salvando..." : "Salvar"}
          </Button>
          {!isOwner && <p className="text-muted-foreground text-xs">Só quem criou a conta da empresa muda isto.</p>}
        </form>
      </CardContent>
    </Card>
  );
}
