"use client";

import { useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { MessageSquarePlus } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { Textarea } from "@/components/ui/textarea";
import { useAccount } from "@/lib/account-context.client";
import { FEEDBACK_MAX, FEEDBACK_MIN, FEEDBACK_TOPIC_IDS, FEEDBACK_TOPICS } from "@/lib/feedback";
import { useSave } from "@/lib/use-save.client";
import { brazilWhatsApp } from "@/lib/whatsapp";
import { sendFeedback } from "@/server/feedback-actions";

/** "Feedback", no pé do menu: o cliente conta o que falta ou o que atrapalha, e o administrador lê. */
export function FeedbackButton() {
  const [open, setOpen] = useState(false);
  const { setOpenMobile } = useSidebar();

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <SidebarMenuButton tooltip="Feedback">
              <MessageSquarePlus />
              <span>Feedback</span>
            </SidebarMenuButton>
          </DialogTrigger>
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
            <DialogHeader>
              <DialogTitle>O que ajudaria você no SIGRA?</DialogTitle>
              <DialogDescription>Marque tudo o que valer.</DialogDescription>
            </DialogHeader>
            {/* O formulário só existe com a janela aberta: cada vez começa vazio. */}
            <FeedbackForm
              onSent={() => {
                setOpen(false);
                setOpenMobile(false);
              }}
            />
          </DialogContent>
        </Dialog>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

const formSchema = z
  .object({
    topics: z.array(z.enum(FEEDBACK_TOPIC_IDS)),
    message: z.string().max(FEEDBACK_MAX),
    callMe: z.boolean(),
    whatsapp: z.string(),
  })
  .superRefine((data, context) => {
    if (data.topics.length === 0 && data.message.trim().length < FEEDBACK_MIN) {
      context.addIssue({ code: "custom", path: ["message"], message: "Marque uma opção ou escreva aqui." });
    }
    if (data.callMe && !brazilWhatsApp(data.whatsapp)) {
      context.addIssue({ code: "custom", path: ["whatsapp"], message: "Digite o DDD e o número." });
    }
  });

type Values = z.infer<typeof formSchema>;

function FeedbackForm({ onSent }: { readonly onSent: () => void }) {
  const account = useAccount();
  const { saving, run } = useSave();
  const form = useForm<Values>({
    resolver: zodResolver(formSchema),
    defaultValues: { topics: [], message: "", callMe: false, whatsapp: "" },
  });
  const callMe = useWatch({ control: form.control, name: "callMe" });

  function submit({ topics, message, whatsapp }: Values) {
    if (account?.presentation) return void toast.info("Na apresentação nada é enviado.");
    run(
      () => sendFeedback({ topics, message, whatsapp: callMe ? whatsapp : undefined }),
      () => {
        toast.success("Recebido. Obrigado!");
        onSent();
      },
    );
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-4">
      <FieldGroup className="gap-3">
        <Controller
          control={form.control}
          name="topics"
          render={({ field }) => (
            <FieldSet>
              <FieldLegend className="sr-only">O que ajudaria você</FieldLegend>
              <div className="divide-y rounded-lg border">
                {FEEDBACK_TOPICS.map((item) => (
                  <Field key={item.id} orientation="horizontal" className="gap-2 px-3">
                    <Checkbox
                      id={`feedback-${item.id}`}
                      checked={field.value.includes(item.id)}
                      onCheckedChange={(checked) => {
                        field.onChange(
                          checked === true ? [...field.value, item.id] : field.value.filter((id) => id !== item.id),
                        );
                        // O aviso de "marque ou escreva" fica no campo de texto; marcar uma opção já o resolve.
                        if (checked === true) form.clearErrors("message");
                      }}
                    />
                    <FieldLabel htmlFor={`feedback-${item.id}`} className="w-full py-2.5 font-normal">
                      {item.label}
                    </FieldLabel>
                  </Field>
                ))}
              </div>
            </FieldSet>
          )}
        />
        <Controller
          control={form.control}
          name="message"
          render={({ field, fieldState }) => (
            <Field className="gap-1.5" data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="feedback-mensagem" className="sr-only">
                Quer contar mais?
              </FieldLabel>
              <Textarea
                {...field}
                id="feedback-mensagem"
                placeholder="Quer contar mais?"
                maxLength={FEEDBACK_MAX}
                rows={3}
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="callMe"
          render={({ field }) => (
            <Field orientation="horizontal" className="gap-2">
              <Checkbox
                id="feedback-chamar"
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(checked === true)}
              />
              <FieldLabel htmlFor="feedback-chamar" className="font-normal">
                Quero que me chamem no WhatsApp
              </FieldLabel>
            </Field>
          )}
        />
        {callMe && (
          <Controller
            control={form.control}
            name="whatsapp"
            render={({ field, fieldState }) => (
              <Field className="gap-1.5" data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="feedback-whatsapp">Seu WhatsApp</FieldLabel>
                <Input
                  {...field}
                  id="feedback-whatsapp"
                  type="tel"
                  autoComplete="tel"
                  placeholder="DDD e número"
                  maxLength={20}
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        )}
      </FieldGroup>
      <p className="text-muted-foreground text-xs">
        A sua mensagem é analisada com ajuda de inteligência artificial para melhorar o SIGRA.
      </p>
      <Button type="submit" disabled={saving}>
        {saving ? "Enviando..." : "Enviar"}
      </Button>
    </form>
  );
}
