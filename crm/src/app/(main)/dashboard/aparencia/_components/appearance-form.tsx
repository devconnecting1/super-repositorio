"use client";

import { useShallow } from "zustand/react/shallow";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldTitle } from "@/components/ui/field";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { fontOptions } from "@/lib/fonts/registry";
import { PREFERENCE_REGISTRY, type PreferenceKey } from "@/lib/preferences/preferences-config";
import { THEME_PRESET_OPTIONS } from "@/lib/preferences/theme";
import { usePreferencesStore } from "@/stores/preferences/preferences-provider";

import { SettingsActions, SettingsPanel, SettingsSection } from "../../_components/settings/settings-form";

/** As opções de um campo de escolha rápida, na ordem em que aparecem. */
const TOGGLES = {
  theme_mode: [
    ["light", "Claro"],
    ["dark", "Escuro"],
    ["system", "Sistema"],
  ],
  content_layout: [
    ["centered", "Centralizado"],
    ["full-width", "Largura total"],
  ],
  navbar_style: [
    ["sticky", "Fixa"],
    ["scroll", "Rolável"],
  ],
  sidebar_variant: [
    ["inset", "Embutida"],
    ["sidebar", "Lateral"],
    ["floating", "Flutuante"],
  ],
  sidebar_collapsible: [
    ["icon", "Ícones"],
    ["offcanvas", "Esconder"],
  ],
} as const;

/** Tema, fonte e disposição do painel. Cada mudança vale na hora e fica neste aparelho. */
export function AppearanceForm() {
  // As escolhas ficam no navegador: até serem lidas, a tela não mostra as padrão como se fossem as dele.
  const { ready, values, resolvedThemeMode, setPreference, resetPreferences } = usePreferencesStore(
    useShallow((state) => ({
      ready: state.isSynced,
      values: state.values,
      resolvedThemeMode: state.resolvedThemeMode,
      setPreference: state.setPreference,
      resetPreferences: state.resetPreferences,
    })),
  );

  if (!ready) return <Skeleton className="my-5 h-96 w-full rounded-xl" />;

  const onThemePresetChange = (value: string) => {
    const preset = PREFERENCE_REGISTRY.theme_preset.values.find((preset) => preset === value);
    if (preset) setPreference("theme_preset", preset);
  };

  const onFontChange = (value: string) => {
    const font = PREFERENCE_REGISTRY.font.values.find((font) => font === value);
    if (font) setPreference("font", font);
  };

  const toggle = (key: keyof typeof TOGGLES & PreferenceKey, label: string, hint?: string) => (
    <Field className="gap-1.5">
      <FieldTitle id={`appearance-${key}`}>{label}</FieldTitle>
      <ToggleGroup
        aria-labelledby={`appearance-${key}`}
        spacing={0}
        variant="outline"
        type="single"
        className="w-full **:data-[slot=toggle-group-item]:flex-1"
        value={values[key]}
        onValueChange={(value: string) => {
          // Tocar na opção marcada não desmarca: o campo sempre tem um valor.
          const chosen = PREFERENCE_REGISTRY[key].values.find((option) => option === value);
          if (chosen) setPreference(key, chosen);
        }}
      >
        {TOGGLES[key].map(([value, text]) => (
          <ToggleGroupItem key={value} value={value}>
            {text}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {hint && <FieldDescription>{hint}</FieldDescription>}
    </Field>
  );

  return (
    <SettingsPanel>
      <SettingsSection title="Tema" description="Cores, letra e claro ou escuro.">
        <FieldGroup>
          <div className="grid gap-4 @md/field-group:grid-cols-2">
            <Field className="gap-1.5">
              <FieldLabel htmlFor="appearance-preset">Tema de cores</FieldLabel>
              <Select value={values.theme_preset} onValueChange={onThemePresetChange}>
                <SelectTrigger id="appearance-preset" className="w-full">
                  <SelectValue placeholder="Tema" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {THEME_PRESET_OPTIONS.map((preset) => (
                      <SelectItem key={preset.value} value={preset.value}>
                        <span
                          className="size-2.5 rounded-full"
                          style={{
                            backgroundColor: resolvedThemeMode === "dark" ? preset.primary.dark : preset.primary.light,
                          }}
                        />
                        {preset.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="appearance-font">Fonte</FieldLabel>
              <Select value={values.font} onValueChange={onFontChange}>
                <SelectTrigger id="appearance-font" className="w-full">
                  <SelectValue placeholder="Escolha a fonte" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {fontOptions.map((font) => (
                      <SelectItem key={font.key} value={font.key}>
                        {font.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            {toggle("theme_mode", "Modo do tema")}
          </div>
        </FieldGroup>
      </SettingsSection>

      <SettingsSection title="Página" description="Como o conteúdo ocupa a tela.">
        <FieldGroup>
          <div className="grid gap-4 @md/field-group:grid-cols-2">
            {toggle("content_layout", "Layout da página", "Só muda em telas largas, como a de um monitor grande.")}
            {toggle("navbar_style", "Barra superior")}
          </div>
        </FieldGroup>
      </SettingsSection>

      <SettingsSection title="Barra lateral" description="O menu do lado esquerdo, no computador.">
        <FieldGroup>
          <div className="grid gap-4 @md/field-group:grid-cols-2">
            {toggle("sidebar_variant", "Estilo")}
            {toggle("sidebar_collapsible", "Como recolher")}
          </div>
        </FieldGroup>
      </SettingsSection>

      <SettingsActions>
        <p className="text-muted-foreground mr-auto text-sm">Cada mudança vale na hora.</p>
        <Button type="button" variant="outline" onClick={resetPreferences}>
          Restaurar padrão
        </Button>
      </SettingsActions>
    </SettingsPanel>
  );
}
