"use client";

import { useState } from "react";

import { Link2 } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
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
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAccount } from "@/lib/account-context.client";
import { CAPTURE_PATH, type CaptureLink } from "@/lib/capture";
import { useSave } from "@/lib/use-save.client";
import { whatsappLink } from "@/lib/whatsapp";
import { createCaptureLink, renewCaptureLink, setCaptureActive } from "@/server/capture-actions";

interface Props {
  link: CaptureLink | null;
  /** Nome das pessoas no segmento, no plural: clientes, alunos, pacientes... */
  plural: string;
  /** A primeira etapa do funil, onde quem chega pelo link entra. */
  stage: string;
}

/** O endereço que a empresa manda para os contatos se cadastrarem sozinhos. */
export function ClientLinkDialog({ link, plural, stage }: Props) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Link2 aria-hidden data-icon="inline-start" />
          Link de captação
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Link de captação</DialogTitle>
          <DialogDescription>
            Quem preencher entra em {plural}, na etapa {stage}, com a tarefa de responder.
          </DialogDescription>
        </DialogHeader>
        <CaptureContent link={link} />
      </DialogContent>
    </Dialog>
  );
}

function CaptureContent({ link }: { readonly link: CaptureLink | null }) {
  const owner = useAccount()?.role === "owner";
  const { saving, run } = useSave();
  const [confirming, setConfirming] = useState(false);

  if (!link) {
    return owner ? (
      <Button disabled={saving} onClick={() => run(createCaptureLink)}>
        {saving ? "Criando..." : "Criar o meu link"}
      </Button>
    ) : (
      <p className="text-sm">Peça ao dono da conta para criar o link.</p>
    );
  }

  const url = `${window.location.origin}${CAPTURE_PATH}/${link.token}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copiado.");
    } catch {
      toast.error("Não consegui copiar. Selecione o endereço e copie.");
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Input
        readOnly
        value={url}
        aria-label="Endereço do link"
        onFocus={(event) => event.target.select()}
        className={link.active ? undefined : "text-muted-foreground line-through"}
      />
      {link.active ? (
        <div className="flex flex-wrap gap-2">
          <Button onClick={copy}>Copiar</Button>
          <Button asChild variant="outline">
            <a href={whatsappLink(`Deixe o seu contato por aqui: ${url}`)} target="_blank" rel="noreferrer">
              Mandar no WhatsApp
            </a>
          </Button>
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">Desligado: quem abrir o endereço vê um aviso.</p>
      )}
      {owner && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
          <Field orientation="horizontal" className="w-auto gap-2">
            <Checkbox
              id="capture-active"
              checked={link.active}
              disabled={saving}
              onCheckedChange={(checked) => run(() => setCaptureActive(checked === true))}
            />
            <FieldLabel htmlFor="capture-active" className="font-normal">
              Link ligado
            </FieldLabel>
          </Field>
          <AlertDialog open={confirming} onOpenChange={setConfirming}>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="sm" disabled={saving}>
                Trocar o link
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Trocar o link?</AlertDialogTitle>
                <AlertDialogDescription>
                  O endereço atual para de funcionar, inclusive onde você já publicou.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={() => run(renewCaptureLink)}>Trocar</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}
    </div>
  );
}
