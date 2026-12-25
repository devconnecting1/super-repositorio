"use client";

import { type FormEvent, useState } from "react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { isSegmentFixed, SEGMENT_FIXED, SEGMENTS, type SegmentId, TEAM_SIZES } from "@/data/segments";
import { type Account, useAccount, useAdminView } from "@/lib/account-context.client";
import { useSave } from "@/lib/use-save.client";
import { saveCompany } from "@/server/data-actions";

import { SettingsActions, SettingsPanel, SettingsSection } from "../../_components/settings/settings-form";

/** Nome, segmento e tamanho da equipe. Só o dono muda. */
export function CompanyCard() {
  const account = useAccount();
  if (!account) return null;

  if (account.role !== "owner") {
    return (
      <SettingsPanel>
        <SettingsSection title="Empresa" description="Nome e segmento são mudados pelo dono da conta.">
          <FieldGroup>
            <div className="grid gap-4 @md/field-group:grid-cols-2">
              <Field className="gap-1.5">
                <FieldLabel htmlFor="company-name">Nome da empresa</FieldLabel>
                <Input id="company-name" value={account.company} disabled />
              </Field>
              <Field className="gap-1.5">
                <FieldLabel htmlFor="company-segment">Segmento</FieldLabel>
                <Input
                  id="company-segment"
                  value={SEGMENTS.find((item) => item.id === account.segment)?.name ?? ""}
                  disabled
                />
              </Field>
            </div>
          </FieldGroup>
        </SettingsSection>
      </SettingsPanel>
    );
  }

  // A chave recomeça o formulário com o que ficou salvo.
  return <CompanyForm key={`${account.company}:${account.segment}:${account.teamSize}`} account={account} />;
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
    <form noValidate onSubmit={submit} onReset={() => setNameError(false)}>
      <SettingsPanel>
        <SettingsSection title="Identificação" description="Como a sua empresa aparece no SIGRA.">
          <FieldGroup>
            <Field className="max-w-xl gap-1.5" data-invalid={nameError}>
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
          </FieldGroup>
        </SettingsSection>

        <SettingsSection title="Tipo de negócio" description="O segmento decide os módulos e os nomes do menu.">
          <FieldGroup>
            <div className="grid gap-4 @md/field-group:grid-cols-2 @md/field-group:items-start">
              <Field className="gap-1.5">
                <FieldLabel htmlFor="company-segment">Segmento</FieldLabel>
                <NativeSelect
                  id="company-segment"
                  name="segment"
                  className="w-full"
                  defaultValue={account.segment}
                  disabled={fixed}
                >
                  {SEGMENTS.map((item) => (
                    <NativeSelectOption key={item.id} value={item.id}>
                      {item.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
                <FieldDescription>
                  {fixed ? SEGMENT_FIXED : "Você escolhe uma vez: cada conta usa um."}
                </FieldDescription>
              </Field>
              <Field className="gap-1.5">
                <FieldLabel htmlFor="company-team">Quantas pessoas usam</FieldLabel>
                <NativeSelect id="company-team" name="team" className="w-full" defaultValue={account.teamSize ?? ""}>
                  <NativeSelectOption value="">Não informado</NativeSelectOption>
                  {TEAM_SIZES.map((size) => (
                    <NativeSelectOption key={size.id} value={size.id}>
                      {size.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
            </div>
          </FieldGroup>
        </SettingsSection>

        <SettingsActions>
          <Button type="reset" variant="outline" disabled={saving}>
            Desfazer
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Salvando..." : "Salvar"}
          </Button>
        </SettingsActions>
      </SettingsPanel>
    </form>
  );
}
