"use client";

import { type ChangeEvent, type FormEvent, useRef, useState } from "react";

import { ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAccount } from "@/lib/account-context.client";
import { type ProfileChoice, saveProfile, useMe, useProfileChoice } from "@/lib/profile-choice.client";
import { useSave } from "@/lib/use-save.client";
import { getInitials } from "@/lib/utils";
import { saveDisplayName } from "@/server/data-actions";

const PHOTO_SIDE = 256;

/** Corta a imagem em quadrado e reduz, para caber no armazenamento do navegador. */
async function toSquarePhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = PHOTO_SIDE;
  canvas.height = PHOTO_SIDE;

  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas indisponível");

  context.fillStyle = "white";
  context.fillRect(0, 0, PHOTO_SIDE, PHOTO_SIDE);
  context.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    PHOTO_SIDE,
    PHOTO_SIDE,
  );
  bitmap.close();

  return canvas.toDataURL("image/jpeg", 0.85);
}

function ProfileForm({ saved, onDone }: { readonly saved: ProfileChoice; readonly onDone: () => void }) {
  const account = useAccount();
  const { saving, run } = useSave();
  // Com conta, o campo começa com o nome dela.
  const [draft, setDraft] = useState(() => ({ ...saved, name: account ? account.name : saved.name }));
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  // Com o campo vazio, vale o nome que já aparece quando nada foi escolhido.
  const me = useMe();
  const shownName = draft.name.trim() || me.name;

  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    try {
      const photo = await toSquarePhoto(file);
      setDraft((current) => ({ ...current, photo }));
      setError("");
    } catch {
      setError("Não consegui abrir essa imagem. Tente uma foto JPG ou PNG.");
    }
    // Permite escolher o mesmo arquivo de novo depois de remover.
    input.value = "";
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const name = draft.name.trim();
    if (account?.presentation) {
      toast.info("Na apresentação nada é salvo.");
      return onDone();
    }
    if (!saveProfile({ name: account ? "" : name, photo: draft.photo }, account?.userId)) {
      setError("O navegador não deixou salvar. Verifique se ele não está em modo anônimo ou sem espaço.");
      return;
    }
    if (account && name && name !== account.name) return run(() => saveDisplayName(name), onDone);
    onDone();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <Avatar className="size-20">
          {draft.photo ? <AvatarImage src={draft.photo} alt="Sua foto" /> : null}
          <AvatarFallback className="text-lg">{getInitials(shownName)}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-col items-start gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => fileInput.current?.click()}>
            <ImagePlus data-icon="inline-start" />
            {draft.photo ? "Trocar foto" : "Escolher foto"}
          </Button>
          {draft.photo ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setDraft((current) => ({ ...current, photo: "" }))}
            >
              <Trash2 data-icon="inline-start" />
              Remover foto
            </Button>
          ) : null}
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="sr-only"
            tabIndex={-1}
            onChange={choosePhoto}
          />
        </div>
      </div>

      <FieldGroup className="gap-3">
        <Field className="gap-1.5">
          <FieldLabel htmlFor="profile-name">Seu nome</FieldLabel>
          <Input
            id="profile-name"
            autoComplete="name"
            maxLength={60}
            placeholder={me.name}
            value={draft.name}
            onChange={(event) => {
              const name = event.target.value;
              setDraft((current) => ({ ...current, name }));
            }}
          />
        </Field>
        {error ? <FieldError>{error}</FieldError> : null}
      </FieldGroup>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" disabled={saving}>
          Salvar
        </Button>
      </DialogFooter>
    </form>
  );
}

export function ProfileEditor({
  open,
  onOpenChange,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}) {
  const saved = useProfileChoice();
  const account = useAccount();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nome e foto</DialogTitle>
          <DialogDescription>
            {account
              ? "O nome fica na sua conta. A foto fica só neste aparelho."
              : "Ficam salvos só neste aparelho. Nada é enviado."}
          </DialogDescription>
        </DialogHeader>
        <ProfileForm saved={saved} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
