"use client";

import { type FormEvent, useState } from "react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { isSegmentFixed, SEGMENT_FIXED, SEGMENTS, type SegmentId, TEAM_SIZES } from "@/data/segments";
import { type Account, useAccount, useAdminView } from "@/lib/account-context.client";
import { useSave } from "@/lib/use-save.client";
import { saveCompany } from "@/server/data-actions";

/** Nome, segmento e tamanho da equipe. Só o dono muda. */
export function CompanyCard() {
  const account = useAccount();
  if (!account) return null;

  return (
    <div className="@container">
      <Card>
        <CardHeader>
          <CardTitle>Dados da empresa</CardTitle>
          <CardDescription>
            {account.role === "owner"
              ? "O segmento decide os módulos e os nomes que aparecem no menu."
              : "Nome, segmento e tamanho da equipe são mudados pelo dono da conta."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {account.role === "owner" ? (
            // A chave recomeça o formulário com o que ficou salvo.
            <CompanyForm key={`${account.company}:${account.segment}:${account.teamSize}`} account={account} />
          ) : (
            <p className="text-sm">
              {account.company} · {SEGMENTS.find((item) => item.id === account.segment)?.name}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function CompanyForm({ account }: { account: Account }) {
  const { saving, run } = useSave();
  const [nameError, setNameError] = useState(false);
  const adminView = useAdminView();
  const fixed = isSegmentFixed(account.segment) && !adminView;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    if (!text("company")) {
      setNameError(true);
      return;
    }
    setNameError(false);
    if (account.presentation) return void toast.info("Na apresentação nada é salvo.");
    const values = {
      name: text("company"),
      // O campo travado não vai no formulário.
      segment: fixed ? account.segment : (text("segment") as SegmentId),
      teamSize: text("team") || null,
    };
    run(
      () => saveCompany(values),
      () => toast.success("Dados da empresa salvos."),
    );
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <FieldGroup className="gap-3 @3xl:grid @3xl:grid-cols-3 @3xl:items-start">
        <Field className="gap-1.5" data-invalid={nameError}>
          <FieldLabel htmlFor="company-name">Nome da empresa</FieldLabel>
          <Input
            id="company-name"
            name="company"
            maxLength={120}
            defaultValue={account.company}
            autoComplete="organization"
            aria-invalid={nameError}
          />
          {nameError && <FieldError>Digite o nome da empresa.</FieldError>}
        </Field>
        <Field className="gap-1.5">
          <FieldLabel htmlFor="company-segment">Segmento</FieldLabel>
          <NativeSelect id="company-segment" name="segment" defaultValue={account.segment} disabled={fixed}>
            {SEGMENTS.map((item) => (
              <NativeSelectOption key={item.id} value={item.id}>
                {item.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <FieldDescription>{fixed ? SEGMENT_FIXED : "Você escolhe uma vez: cada conta usa um."}</FieldDescription>
        </Field>
        <Field className="gap-1.5">
          <FieldLabel htmlFor="company-team">Quantas pessoas usam</FieldLabel>
          <NativeSelect id="company-team" name="team" defaultValue={account.teamSize ?? ""}>
            <NativeSelectOption value="">Não informado</NativeSelectOption>
            {TEAM_SIZES.map((size) => (
              <NativeSelectOption key={size.id} value={size.id}>
                {size.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
      </FieldGroup>
      <Button type="submit" className="self-start" disabled={saving}>
        {saving ? "Salvando..." : "Salvar"}
      </Button>
    </form>
  );
}
