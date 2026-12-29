"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { MODULES } from "@/data/modules";
import { findSegment } from "@/data/segments";
import { ALWAYS_ON, clientMenu } from "@/lib/access";
import { type Account, useAccount } from "@/lib/account-context.client";
import { useSave } from "@/lib/use-save.client";
import { saveHiddenModules } from "@/server/module-actions";

import { SettingsActions, SettingsPanel, SettingsSection } from "../../_components/settings/settings-form";

const formSchema = z.object({ shown: z.array(z.string()) });
type Values = z.infer<typeof formSchema>;

/** Liga e desliga os itens do menu da empresa inteira. */
export function ModulesForm() {
  const account = useAccount();
  if (!account) return null;
  // A chave recomeça o formulário com o que ficou salvo.
  return <Form key={(account.hiddenModules ?? []).join()} account={account} />;
}

function Form({ account }: { account: Account }) {
  const { saving, run } = useSave();
  const owner = account.role === "owner";
  const hidden = account.hiddenModules ?? [];
  // O menu inteiro do segmento, também o que está desligado.
  const menu = clientMenu(findSegment(account.segment), account.teamSize, [], account.products);
  const toOptions = (names: string[]) =>
    names.flatMap((name) => {
      const { url, icon } = MODULES[name] ?? {};
      return url ? [{ name, url, icon }] : [];
    });
  const groups = [
    { title: "Seu segmento", description: "Desligue o que a sua empresa não usa.", options: toOptions(menu.core) },
    { title: "Também inclui", description: "O que vem junto com o segmento.", options: toOptions(menu.extras) },
  ].filter((group) => group.options.length > 0);
  const urls = groups.flatMap((group) => group.options.map((option) => option.url));

  const form = useForm<Values>({
    resolver: zodResolver(formSchema),
    defaultValues: { shown: urls.filter((url) => ALWAYS_ON.has(url) || !hidden.includes(url)) },
  });

  function onSubmit({ shown }: Values) {
    if (account.presentation) return void toast.info("Na apresentação nada é salvo.");
    // O que foi desligado e não aparece nesta lista continua desligado.
    const off = [...hidden.filter((url) => !urls.includes(url)), ...urls.filter((url) => !shown.includes(url))];
    run(
      () => saveHiddenModules(off),
      () => toast.success("Menu salvo."),
    );
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <SettingsPanel>
        <Controller
          control={form.control}
          name="shown"
          render={({ field }) => (
            <div className="divide-y">
              {groups.map((group) => (
                <SettingsSection key={group.title} title={group.title} description={group.description}>
                  <FieldGroup>
                    <div className="grid gap-x-10 gap-y-4 @md/field-group:grid-cols-2">
                      {group.options.map(({ name, url, icon: Icon }) => {
                        const locked = ALWAYS_ON.has(url);
                        const id = `module-${url.split("/").at(-1)}`;
                        return (
                          <Field key={url} orientation="horizontal" data-disabled={locked || !owner}>
                            <FieldContent>
                              <FieldLabel htmlFor={id}>
                                <Icon aria-hidden className="size-4 shrink-0" />
                                {name}
                              </FieldLabel>
                              {locked && <FieldDescription>Sempre ligado.</FieldDescription>}
                            </FieldContent>
                            <Switch
                              id={id}
                              checked={field.value.includes(url)}
                              disabled={locked || !owner || saving}
                              onCheckedChange={(on) =>
                                field.onChange(on ? [...field.value, url] : field.value.filter((item) => item !== url))
                              }
                            />
                          </Field>
                        );
                      })}
                    </div>
                  </FieldGroup>
                </SettingsSection>
              ))}
            </div>
          )}
        />

        <SettingsActions>
          <p className="text-muted-foreground mr-auto text-sm">
            {owner ? "Vale para a equipe toda. Nada é apagado." : "Só o dono da conta muda os módulos."}
          </p>
          {owner && (
            <>
              <Button type="button" variant="outline" onClick={() => form.reset()} disabled={saving}>
                Desfazer
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Salvando..." : "Salvar"}
              </Button>
            </>
          )}
        </SettingsActions>
      </SettingsPanel>
    </form>
  );
}
