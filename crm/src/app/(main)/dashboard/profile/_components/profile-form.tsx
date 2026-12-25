"use client";

import { type ChangeEvent, type FormEvent, useRef, useState } from "react";

import { ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAccount } from "@/lib/account-context.client";
import { saveProfile, useMe, useProfileChoice } from "@/lib/profile-choice.client";
import { useSave } from "@/lib/use-save.client";
import { getInitials } from "@/lib/utils";
import { saveDisplayName } from "@/server/data-actions";

import { SettingsActions, SettingsPanel, SettingsSection } from "../../_components/settings/settings-form";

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

/** Nome e foto de quem entrou. */
export function ProfileForm() {
  const account = useAccount();
  const saved = useProfileChoice();
  const me = useMe();
  const { saving, run } = useSave();
  // null é "não mexi": vale o que está salvo, que só é lido do navegador depois que a tela abre.
  const [typedName, setTypedName] = useState<string | null>(null);
  const [chosenPhoto, setChosenPhoto] = useState<string | null>(null);
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  // Com conta, o campo começa com o nome dela.
  const name = typedName ?? (account ? account.name : saved.name);
  const photo = chosenPhoto ?? saved.photo;
  // Com o campo vazio, vale o nome que já aparece quando nada foi escolhido.
  const shownName = name.trim() || me.name;

  function reset() {
    setTypedName(null);
    setChosenPhoto(null);
    setError("");
  }

  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    try {
      setChosenPhoto(await toSquarePhoto(file));
      setError("");
    } catch {
      setError("Não consegui abrir essa imagem. Tente uma foto JPG ou PNG.");
    }
    // Permite escolher o mesmo arquivo de novo depois de remover.
    input.value = "";
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const newName = name.trim();
    if (account?.presentation) {
      reset();
      return void toast.info("Na apresentação nada é salvo.");
    }
    if (!saveProfile({ name: account ? "" : newName, photo }, account?.userId)) {
      setError("O navegador não deixou salvar. Verifique se ele não está em modo anônimo ou sem espaço.");
      return;
    }
    setError("");
    const done = () => toast.success("Perfil salvo.");
    if (account && newName && newName !== account.name) return run(() => saveDisplayName(newName), done);
    // Nome apagado não é gravado: o campo volta a mostrar o que vale.
    if (!newName) setTypedName(null);
    done();
  }

  return (
    <form onSubmit={submit}>
      <SettingsPanel>
        <SettingsSection title="Foto" description="Fica só neste aparelho.">
          <div className="flex items-center gap-4">
            <Avatar className="size-20">
              {photo ? <AvatarImage src={photo} alt="Sua foto" /> : null}
              <AvatarFallback className="text-lg">{getInitials(shownName)}</AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-col items-start gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => fileInput.current?.click()}>
                <ImagePlus data-icon="inline-start" />
                {photo ? "Trocar foto" : "Escolher foto"}
              </Button>
              {photo ? (
                <Button type="button" size="sm" variant="ghost" onClick={() => setChosenPhoto("")}>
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
        </SettingsSection>

        <SettingsSection title="Seus dados" description="Como você aparece para a equipe.">
          <FieldGroup>
            <div className="grid gap-4 @md/field-group:grid-cols-2 @md/field-group:items-start">
              <Field className="gap-1.5">
                <FieldLabel htmlFor="profile-name">Seu nome</FieldLabel>
                <Input
                  id="profile-name"
                  autoComplete="name"
                  maxLength={60}
                  placeholder={me.name}
                  value={name}
                  onChange={(event) => setTypedName(event.target.value)}
                />
              </Field>
              {account && (
                <Field className="gap-1.5">
                  <FieldLabel htmlFor="profile-email">E-mail</FieldLabel>
                  <Input id="profile-email" type="email" value={account.email} disabled />
                  <FieldDescription>É com ele que você entra.</FieldDescription>
                </Field>
              )}
            </div>
            {error ? <FieldError>{error}</FieldError> : null}
          </FieldGroup>
        </SettingsSection>

        <SettingsActions>
          <Button type="button" variant="outline" onClick={reset} disabled={saving}>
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
