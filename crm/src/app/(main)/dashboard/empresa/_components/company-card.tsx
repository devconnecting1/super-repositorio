"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { ProductChoice } from "@/components/product-choice";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { DEFAULT_PRODUCTS, PRODUCT_IDS } from "@/data/products";
import {
  DEVELOPER_SEGMENT,
  isSegmentFixed,
  PUBLIC_SEGMENTS,
  SEGMENT_FIXED,
  SEGMENTS,
  type SegmentId,
  TEAM_SIZES,
} from "@/data/segments";
import { type Account, useAccount, useAdminView } from "@/lib/account-context.client";
import { useSave } from "@/lib/use-save.client";
import { saveCompany, saveProducts } from "@/server/data-actions";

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
  const key = `${account.company}:${account.segment}:${account.teamSize}:${account.products?.join()}`;
  return <CompanyForm key={key} account={account} />;
}

const formSchema = z.object({
  company: z.string().trim().min(1, "Digite o nome da empresa.").max(120, "Use no máximo 120 caracteres."),
  segment: z.string(),
  team: z.string(),
  products: z.array(z.enum(PRODUCT_IDS)).min(1, "Marque pelo menos um."),
});

type Values = z.infer<typeof formSchema>;

function CompanyForm({ account }: { account: Account }) {
  const { saving, run } = useSave();
  const adminView = useAdminView();
  const fixed = isSegmentFixed(account.segment) && !adminView;
  // Na visão de administrador dá para voltar ao segmento do desenvolvedor.
  const segments = adminView || account.segment === DEVELOPER_SEGMENT ? SEGMENTS : PUBLIC_SEGMENTS;
  const form = useForm<Values>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      company: account.company,
      segment: account.segment,
      team: account.teamSize ?? "",
      products: account.products ?? DEFAULT_PRODUCTS,
    },
  });

  function onSubmit({ company, segment, team, products }: Values) {
    if (account.presentation) return void toast.info("Na apresentação nada é salvo.");
    const values = {
      name: company,
      // Campo travado fica com o que já vale.
      segment: fixed ? account.segment : (segment as SegmentId),
      teamSize: team || null,
    };
    run(
      async () => {
        const saved = await saveCompany(values);
        return saved.ok ? saveProducts(products) : saved;
      },
      () => toast.success("Dados da empresa salvos."),
    );
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <SettingsPanel>
        <SettingsSection title="Identificação" description="Como a sua empresa aparece no SIGRA.">
          <FieldGroup>
            <Controller
              control={form.control}
              name="company"
              render={({ field, fieldState }) => (
                <Field className="max-w-xl gap-1.5" data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="company-name">Nome da empresa</FieldLabel>
                  <Input
                    {...field}
                    id="company-name"
                    maxLength={120}
                    autoComplete="organization"
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
          </FieldGroup>
        </SettingsSection>

        {/* O painel do desenvolvedor não é um produto: lá não há o que escolher. */}
        {account.segment !== DEVELOPER_SEGMENT && (
          <SettingsSection title="Produtos" description="O que a sua empresa usa no SIGRA. Nenhum cadastro é apagado.">
            <Controller
              control={form.control}
              name="products"
              render={({ field, fieldState }) => (
                <Field className="gap-1.5" data-invalid={fieldState.invalid}>
                  <ProductChoice values={field.value} onChange={field.onChange} />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
          </SettingsSection>
        )}

        <SettingsSection title="Tipo de negócio" description="O segmento decide os módulos e os nomes do menu.">
          <FieldGroup>
            <div className="grid gap-4 @md/field-group:grid-cols-2 @md/field-group:items-start">
              <Controller
                control={form.control}
                name="segment"
                render={({ field }) => (
                  <Field className="gap-1.5">
                    <FieldLabel htmlFor="company-segment">Segmento</FieldLabel>
                    <NativeSelect {...field} id="company-segment" className="w-full" disabled={fixed}>
                      {segments.map((item) => (
                        <NativeSelectOption key={item.id} value={item.id}>
                          {item.name}
                        </NativeSelectOption>
                      ))}
                    </NativeSelect>
                    <FieldDescription>
                      {fixed ? SEGMENT_FIXED : "Você escolhe uma vez: cada conta usa um."}
                    </FieldDescription>
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="team"
                render={({ field }) => (
                  <Field className="gap-1.5">
                    <FieldLabel htmlFor="company-team">Quantas pessoas usam</FieldLabel>
                    <NativeSelect {...field} id="company-team" className="w-full">
                      <NativeSelectOption value="">Não informado</NativeSelectOption>
                      {TEAM_SIZES.map((size) => (
                        <NativeSelectOption key={size.id} value={size.id}>
                          {size.name}
                        </NativeSelectOption>
                      ))}
                    </NativeSelect>
                  </Field>
                )}
              />
            </div>
          </FieldGroup>
        </SettingsSection>

        <SettingsActions>
          <Button type="button" variant="outline" onClick={() => form.reset()} disabled={saving}>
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
