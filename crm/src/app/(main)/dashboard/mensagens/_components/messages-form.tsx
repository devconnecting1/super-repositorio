"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { type Control, Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { findSegment } from "@/data/segments";
import { type Account, useAccount } from "@/lib/account-context.client";
import { defaultMessages, MAX_MESSAGES, messagesSchema, messageText, readyMessages } from "@/lib/messages";
import { useSave } from "@/lib/use-save.client";
import { saveReadyMessages } from "@/server/message-actions";

import { SettingsActions, SettingsPanel, SettingsSection } from "../../_components/settings/settings-form";

const formSchema = z.object({ messages: messagesSchema });
type Values = z.infer<typeof formSchema>;

/** As mensagens que aparecem no botão WhatsApp de cada pessoa. */
export function MessagesForm() {
  const account = useAccount();
  if (!account) return null;
  // A chave recomeça o formulário com o que ficou salvo.
  return <Form key={JSON.stringify(account.readyMessages ?? null)} account={account} />;
}

function Form({ account }: { account: Account }) {
  const { saving, run } = useSave();
  const owner = account.role === "owner";
  const segment = findSegment(account.segment);
  const fromSigra = defaultMessages(segment.id);
  const form = useForm<Values>({
    resolver: zodResolver(formSchema),
    defaultValues: { messages: readyMessages(segment.id, account.readyMessages) },
  });
  // keyName: o "id" é da mensagem, não da lista na tela.
  const list = useFieldArray({ control: form.control, name: "messages", keyName: "key" });

  function onSubmit({ messages }: Values) {
    if (account.presentation) return void toast.info("Na apresentação nada é salvo.");
    // Iguais às do SIGRA: não guarda cópia, assim a empresa continua recebendo as melhorias.
    const same = JSON.stringify(messages) === JSON.stringify(fromSigra);
    run(
      () => saveReadyMessages(same ? null : messages),
      () => toast.success("Mensagens salvas."),
    );
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <SettingsPanel>
        <SettingsSection
          title="Mensagens prontas"
          description="O SIGRA escreve a saudação com o nome da pessoa e o da empresa. Quem envia é você, pelo seu WhatsApp."
        >
          <FieldGroup>
            {list.fields.map((item, index) => (
              <div key={item.key} className="flex flex-col gap-3 rounded-lg border p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground text-sm">Mensagem {index + 1}</span>
                  {owner && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Tirar a mensagem ${index + 1}`}
                      disabled={saving || list.fields.length === 1}
                      onClick={() => list.remove(index)}
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  )}
                </div>
                <Controller
                  control={form.control}
                  name={`messages.${index}.title`}
                  render={({ field, fieldState }) => (
                    <Field className="gap-1.5" data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={`message-title-${item.id}`}>Nome da mensagem</FieldLabel>
                      <Input
                        {...field}
                        id={`message-title-${item.id}`}
                        maxLength={40}
                        disabled={!owner || saving}
                        aria-invalid={fieldState.invalid}
                      />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
                <Controller
                  control={form.control}
                  name={`messages.${index}.body`}
                  render={({ field, fieldState }) => (
                    <Field className="gap-1.5" data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={`message-body-${item.id}`}>Texto</FieldLabel>
                      <Textarea
                        {...field}
                        id={`message-body-${item.id}`}
                        maxLength={500}
                        disabled={!owner || saving}
                        aria-invalid={fieldState.invalid}
                      />
                      <Preview control={form.control} index={index} company={account.company} />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
              </div>
            ))}
          </FieldGroup>
          {owner && (
            <Button
              type="button"
              variant="outline"
              className="mt-4"
              disabled={saving || list.fields.length >= MAX_MESSAGES}
              onClick={() => list.append({ id: crypto.randomUUID(), title: "", body: "" })}
            >
              <Plus aria-hidden data-icon="inline-start" />
              Adicionar mensagem
            </Button>
          )}
        </SettingsSection>

        <SettingsActions>
          <p className="text-muted-foreground mr-auto text-sm">
            {owner ? "Vale para a equipe toda." : "Só o dono da conta muda as mensagens."}
          </p>
          {owner && (
            <>
              <Button type="button" variant="ghost" onClick={() => list.replace(fromSigra)} disabled={saving}>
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

/** Como a mensagem chega, com um nome de exemplo. */
function Preview({ control, index, company }: { control: Control<Values>; index: number; company: string }) {
  const message = useWatch({ control, name: `messages.${index}` });
  if (!message?.body.trim()) return null;
  return <FieldDescription>Vai assim: {messageText(message, "Marina", company)}</FieldDescription>;
}
