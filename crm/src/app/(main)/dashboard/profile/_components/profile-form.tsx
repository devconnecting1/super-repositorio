"use client";

import { type ChangeEvent, useRef } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, Trash2 } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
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

const formSchema = z.object({
  name: z.string().max(60, "Use no máximo 60 caracteres."),
  photo: z.string(),
});

type Values = z.infer<typeof formSchema>;

/** Nome e foto de quem entrou. */
export function ProfileForm() {
  const account = useAccount();
  const saved = useProfileChoice();
  const me = useMe();
  const { saving, run } = useSave();
  const fileInput = useRef<HTMLInputElement>(null);
  const form = useForm<Values>({
    resolver: zodResolver(formSchema),
    // Com conta, o campo começa com o nome dela. O que está salvo no navegador só é lido depois que a
    // tela abre: quando chega, não apaga o que a pessoa já mudou.
    values: { name: account ? account.name : saved.name, photo: saved.photo },
    resetOptions: { keepDirtyValues: true },
  });
  const name = useWatch({ control: form.control, name: "name" });
  // Com o campo vazio, vale o nome que já aparece quando nada foi escolhido.
  const shownName = name?.trim() || me.name;

  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    try {
      const photo = await toSquarePhoto(file);
      form.clearErrors("photo");
      form.setValue("photo", photo, { shouldDirty: true });
    } catch {
      form.setError("photo", { message: "Não consegui abrir essa imagem. Tente uma foto JPG ou PNG." });
    }
    // Permite escolher o mesmo arquivo de novo depois de remover.
    input.value = "";
  }

  function onSubmit({ name, photo }: Values) {
    const newName = name.trim();
    if (account?.presentation) {
      form.reset();
      return void toast.info("Na apresentação nada é salvo.");
    }
    if (!saveProfile({ name: account ? "" : newName, photo }, account?.userId)) {
      form.setError("root", {
        message: "O navegador não deixou salvar. Verifique se ele não está em modo anônimo ou sem espaço.",
      });
      return;
    }
    const done = () => {
      // Nome apagado não é gravado na conta: o campo volta a mostrar o que vale.
      form.reset({ name: newName || (account ? account.name : ""), photo });
      toast.success("Perfil salvo.");
    };
    if (account && newName && newName !== account.name) return run(() => saveDisplayName(newName), done);
    done();
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <SettingsPanel>
        <SettingsSection title="Foto" description="Fica só neste aparelho.">
          <Controller
            control={form.control}
            name="photo"
            render={({ field, fieldState }) => (
              <Field
                orientation="horizontal"
                className="gap-4 has-[>[data-slot=field-content]]:items-center"
                data-invalid={fieldState.invalid}
              >
                <Avatar className="size-20">
                  {field.value ? <AvatarImage src={field.value} alt="Sua foto" /> : null}
                  <AvatarFallback className="text-lg">{getInitials(shownName)}</AvatarFallback>
                </Avatar>
                <FieldContent className="items-start gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => fileInput.current?.click()}>
                    <ImagePlus data-icon="inline-start" />
                    {field.value ? "Trocar foto" : "Escolher foto"}
                  </Button>
                  {field.value ? (
                    <Button type="button" size="sm" variant="ghost" onClick={() => field.onChange("")}>
                      <Trash2 data-icon="inline-start" />
                      Remover foto
                    </Button>
                  ) : null}
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </FieldContent>
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  tabIndex={-1}
                  onChange={choosePhoto}
                />
              </Field>
            )}
          />
        </SettingsSection>

        <SettingsSection title="Seus dados" description="Como você aparece para a equipe.">
          <FieldGroup>
            <div className="grid gap-4 @md/field-group:grid-cols-2 @md/field-group:items-start">
              <Controller
                control={form.control}
                name="name"
                render={({ field, fieldState }) => (
                  <Field className="gap-1.5" data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="profile-name">Seu nome</FieldLabel>
                    <Input
                      {...field}
                      id="profile-name"
                      autoComplete="name"
                      maxLength={60}
                      placeholder={me.name}
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              {account && (
                <Field className="gap-1.5">
                  <FieldLabel htmlFor="profile-email">E-mail</FieldLabel>
                  <Input id="profile-email" type="email" value={account.email} disabled />
                  <FieldDescription>É com ele que você entra.</FieldDescription>
                </Field>
              )}
            </div>
            <FieldError errors={[form.formState.errors.root]} />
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
