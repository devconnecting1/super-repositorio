"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { type Control, Controller, useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { findSegment } from "@/data/segments";
import { type Account, useAccount } from "@/lib/account-context.client";
import { type Limits, ORIGIN_LIMITS, rowsSchema, STAGE_LIMITS } from "@/lib/pipeline";
import { useSave } from "@/lib/use-save.client";
import { savePipeline } from "@/server/pipeline-actions";

import { SettingsActions, SettingsPanel, SettingsSection } from "../../_components/settings/settings-form";

const formSchema = z.object({ stages: rowsSchema(STAGE_LIMITS), origins: rowsSchema(ORIGIN_LIMITS) });
type Values = z.infer<typeof formSchema>;
type ListName = keyof Values;

/** Uma lista na tela: os nomes, o "was" marcando os que já estão salvos. */
function rows(names: string[], saved: string[]) {
  return names.map((name) => ({ was: saved.includes(name) ? name : null, name }));
}

/** As etapas do funil e as origens de quem chega. */
export function PipelineForm() {
  const account = useAccount();
  if (!account) return null;
  // A chave recomeça o formulário com o que ficou salvo.
  return <Form key={JSON.stringify([account.stages ?? null, account.origins ?? null])} account={account} />;
}

function Form({ account }: { account: Account }) {
  const { saving, run } = useSave();
  const owner = account.role === "owner";
  const segment = findSegment(account.segment);
  const fromSigra = { stages: segment.stages, origins: segment.channels.map((channel) => channel.name) };
  const saved = { stages: account.stages ?? fromSigra.stages, origins: account.origins ?? fromSigra.origins };
  const form = useForm<Values>({
    resolver: zodResolver(formSchema),
    defaultValues: { stages: rows(saved.stages, saved.stages), origins: rows(saved.origins, saved.origins) },
  });
  // keyName: não colidir com os campos das linhas.
  const stages = useFieldArray({ control: form.control, name: "stages", keyName: "key" });
  const origins = useFieldArray({ control: form.control, name: "origins", keyName: "key" });

  function onSubmit(values: Values) {
    if (account.presentation) return void toast.info("Na apresentação nada é salvo.");
    run(
      () => savePipeline(values),
      () => toast.success("Etapas e origens salvas."),
    );
  }

  function restoreSigra() {
    stages.replace(rows(fromSigra.stages, saved.stages));
    origins.replace(rows(fromSigra.origins, saved.origins));
  }

  const shared = { control: form.control, owner, saving };

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <SettingsPanel>
        <SettingsSection
          title="Etapas"
          description={`O caminho de cada ${segment.contact} no funil, na ordem. A última é o negócio fechado.`}
        >
          <NameList
            {...shared}
            name="stages"
            fields={stages.fields}
            onMove={stages.move}
            onRemove={stages.remove}
            onAdd={() => stages.append({ was: null, name: "" })}
            limits={STAGE_LIMITS}
            noun="Etapa"
            add="Adicionar etapa"
          />
          <FieldDescription className="mt-3">
            Renomear leva junto quem já está na etapa. Quem estava numa etapa apagada aparece em Outras etapas, no
            funil. Quem chega pelo link de captação entra na primeira.
          </FieldDescription>
        </SettingsSection>

        <SettingsSection title="Origens" description="De onde as pessoas chegam. Aparece no cadastro e nas Análises.">
          <NameList
            {...shared}
            name="origins"
            fields={origins.fields}
            onMove={origins.move}
            onRemove={origins.remove}
            onAdd={() => origins.append({ was: null, name: "" })}
            limits={ORIGIN_LIMITS}
            noun="Origem"
            add="Adicionar origem"
          />
          <FieldDescription className="mt-3">
            Renomear leva junto quem veio dela. Apagar não muda o cadastro de ninguém.
          </FieldDescription>
        </SettingsSection>

        <SettingsActions>
          <p className="text-muted-foreground mr-auto text-sm">
            {owner ? "Vale para a equipe toda." : "Só o dono da conta muda as etapas."}
          </p>
          {owner && (
            <>
              <Button type="button" variant="ghost" onClick={restoreSigra} disabled={saving}>
                Usar as do SIGRA
              </Button>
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

interface NameListProps {
  control: Control<Values>;
  name: ListName;
  /** As linhas de useFieldArray; "key" identifica cada uma na tela. */
  fields: { key: string }[];
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
  onAdd: () => void;
  limits: Limits;
  noun: string;
  add: string;
  owner: boolean;
  saving: boolean;
}

/** Uma linha por nome, com subir, descer e apagar. */
function NameList({ control, name, fields, onMove, onRemove, onAdd, limits, noun, add, owner, saving }: NameListProps) {
  const error = control.getFieldState(name).error?.root?.message;
  return (
    <FieldGroup className="gap-2">
      {fields.map((item, index) => (
        <div key={item.key} className="flex items-start gap-1">
          <Controller
            control={control}
            name={`${name}.${index}.name`}
            render={({ field, fieldState }) => (
              <Field className="flex-1 gap-1.5" data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={`${name}-${item.key}`} className="sr-only">
                  {noun} {index + 1}
                </FieldLabel>
                <Input
                  {...field}
                  id={`${name}-${item.key}`}
                  maxLength={limits.name}
                  disabled={!owner || saving}
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          {owner && (
            <>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Subir ${noun.toLowerCase()} ${index + 1}`}
                disabled={saving || index === 0}
                onClick={() => onMove(index, index - 1)}
              >
                <ArrowUp aria-hidden />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Descer ${noun.toLowerCase()} ${index + 1}`}
                disabled={saving || index === fields.length - 1}
                onClick={() => onMove(index, index + 1)}
              >
                <ArrowDown aria-hidden />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Tirar ${noun.toLowerCase()} ${index + 1}`}
                disabled={saving || fields.length <= limits.min}
                onClick={() => onRemove(index)}
              >
                <Trash2 aria-hidden />
              </Button>
            </>
          )}
        </div>
      ))}
      {error && <FieldError>{error}</FieldError>}
      {owner && (
        <Button
          type="button"
          variant="outline"
          className="self-start"
          disabled={saving || fields.length >= limits.max}
          onClick={onAdd}
        >
          <Plus aria-hidden data-icon="inline-start" />
          {add}
        </Button>
      )}
    </FieldGroup>
  );
}
