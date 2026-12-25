"use client";

import { useState } from "react";

import { MessageSquarePlus } from "lucide-react";
import { toast } from "sonner";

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
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useAccount } from "@/lib/account-context.client";
import { FEEDBACK_KINDS, FEEDBACK_MAX, FEEDBACK_MIN, type FeedbackKind, findFeedbackKind } from "@/lib/feedback";
import { useSave } from "@/lib/use-save.client";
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
              <DialogTitle>Feedback</DialogTitle>
              <DialogDescription>Conte o que falta, o que atrapalha ou o que você quer no SIGRA.</DialogDescription>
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

function FeedbackForm({ onSent }: { readonly onSent: () => void }) {
  const account = useAccount();
  const { saving, run } = useSave();
  const [kind, setKind] = useState<FeedbackKind>("sugestao");
  const [message, setMessage] = useState("");
  const [callMe, setCallMe] = useState(false);
  const [whatsapp, setWhatsapp] = useState("");

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (account?.presentation) return void toast.info("Na apresentação nada é enviado.");
    run(
      () => sendFeedback({ kind, message, whatsapp: callMe ? whatsapp : undefined }),
      () => {
        toast.success("Recebido. Obrigado!");
        onSent();
      },
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <FieldGroup className="gap-3">
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={kind}
          // Tocar no tipo já marcado não deixa o formulário sem tipo.
          onValueChange={(value) => value && setKind(value as FeedbackKind)}
          aria-label="Sobre o quê"
          className="w-full flex-wrap"
        >
          {FEEDBACK_KINDS.map((item) => (
            <ToggleGroupItem key={item.id} value={item.id}>
              {item.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Field className="gap-1.5">
          <FieldLabel htmlFor="feedback-mensagem">Mensagem</FieldLabel>
          <Textarea
            id="feedback-mensagem"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder={findFeedbackKind(kind).hint}
            minLength={FEEDBACK_MIN}
            maxLength={FEEDBACK_MAX}
            rows={4}
            required
          />
        </Field>
        <Field orientation="horizontal" className="gap-2">
          <Checkbox id="feedback-chamar" checked={callMe} onCheckedChange={(value) => setCallMe(value === true)} />
          <FieldLabel htmlFor="feedback-chamar" className="font-normal">
            Quero que me chamem no WhatsApp
          </FieldLabel>
        </Field>
        {callMe && (
          <Field className="gap-1.5">
            <FieldLabel htmlFor="feedback-whatsapp">Seu WhatsApp</FieldLabel>
            <Input
              id="feedback-whatsapp"
              type="tel"
              autoComplete="tel"
              placeholder="DDD e número"
              value={whatsapp}
              onChange={(event) => setWhatsapp(event.target.value)}
              maxLength={20}
              required
            />
          </Field>
        )}
      </FieldGroup>
      <Button type="submit" disabled={saving}>
        {saving ? "Enviando..." : "Enviar"}
      </Button>
    </form>
  );
}
