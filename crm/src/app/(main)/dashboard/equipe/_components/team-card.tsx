"use client";

import { useState, useTransition } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { Copy, MessageCircle, UserPlus } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { Account } from "@/lib/account-context.client";
import { brazilDay, formatDay } from "@/lib/brazil-date";
import { type Invite, roleName, type TeamMember } from "@/lib/team";
import { useWhatsAppGuard } from "@/lib/use-presentation.client";
import { useSave } from "@/lib/use-save.client";
import { getInitials } from "@/lib/utils";
import { firstName, whatsappLink } from "@/lib/whatsapp";
import { cancelInvite, createInvite, removeMember } from "@/server/team-actions";

import { SettingsPanel, SettingsSection } from "../../_components/settings/settings-form";

/** Quem usa o SIGRA nesta empresa. Só o dono convida e remove. */
export function TeamCard({
  account,
  team,
  invites,
  seats,
}: {
  account: Account;
  team: TeamMember[];
  invites: Invite[];
  /** "Plano Equipe: até 3 pessoas." */
  seats?: string;
}) {
  const { saving, run } = useSave();
  const [removing, setRemoving] = useState<TeamMember | null>(null);
  const isOwner = account.role === "owner";
  const invited = account.segment === "imobiliaria" ? "corretor" : "pessoa";

  return (
    <SettingsPanel>
      <SettingsSection
        title="Pessoas com acesso"
        description={
          isOwner
            ? "Cada pessoa entra com o próprio e-mail e senha. Quem você convida vê os cadastros da empresa."
            : "Quem usa o SIGRA nesta empresa. O dono da conta convida e remove."
        }
      >
        <div className="flex flex-col gap-3">
          {seats && <p className="text-muted-foreground text-sm">{seats}</p>}
          <ul className="divide-y rounded-lg border">
            {team.map((member) => (
              <li key={member.id} className="flex flex-wrap items-center gap-3 p-3">
                <Avatar>
                  <AvatarFallback>{getInitials(member.name)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {member.name}
                    {member.id === account.userId && " (você)"}
                  </p>
                  <p className="text-muted-foreground truncate text-xs">{member.email}</p>
                  {/* No celular o papel vai para baixo do e-mail, para o nome não cortar. */}
                  <Badge variant="secondary" className="mt-1 sm:hidden">
                    {roleName(member.role, account.segment)}
                  </Badge>
                </div>
                <Badge variant="secondary" className="hidden sm:inline-flex">
                  {roleName(member.role, account.segment)}
                </Badge>
                {isOwner && member.role === "member" && (
                  <Button variant="ghost" size="sm" disabled={saving} onClick={() => setRemoving(member)}>
                    Remover
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </div>
      </SettingsSection>

      {isOwner && <InviteSection account={account} invited={invited} />}

      {isOwner && invites.length > 0 && (
        <SettingsSection title="Convites abertos" description="Links que ainda não foram usados.">
          <ul className="flex flex-col gap-2">
            {invites.map((invite) => (
              <li key={invite.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="text-muted-foreground min-w-0">
                  Convite para {invite.name}, ainda não usado. Vale até {formatDay(brazilDay(invite.expiresAt))}.
                </span>
                <Button variant="ghost" size="sm" disabled={saving} onClick={() => run(() => cancelInvite(invite.id))}>
                  Cancelar convite
                </Button>
              </li>
            ))}
          </ul>
        </SettingsSection>
      )}

      <AlertDialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover {removing?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              O acesso termina agora e a conta dessa pessoa é apagada. Os cadastros sob responsabilidade dela passam
              para você.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                const target = removing;
                if (!target) return;
                if (account.presentation) return void toast.info("Na apresentação nada é salvo.");
                run(
                  () => removeMember(target.id),
                  () => toast.success(`${target.name} saiu da equipe.`),
                );
              }}
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SettingsPanel>
  );
}

const inviteSchema = z.object({
  name: z.string().trim().min(1, "Digite o nome.").max(60, "Use no máximo 60 caracteres."),
});

function InviteSection({ account, invited }: { account: Account; invited: string }) {
  const [creating, startTransition] = useTransition();
  const guard = useWhatsAppGuard();
  const [invite, setInvite] = useState<{ name: string; link: string } | null>(null);
  const form = useForm<z.infer<typeof inviteSchema>>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { name: "" },
  });

  function onSubmit({ name }: z.infer<typeof inviteSchema>) {
    if (account.presentation) return void toast.info("Na apresentação nada é salvo.");
    // O link de um convite não fica na tela enquanto o próximo é criado.
    setInvite(null);
    startTransition(async () => {
      try {
        const result = await createInvite(name);
        if (result.ok) {
          setInvite({ name, link: result.link });
          form.reset();
        } else toast.error(result.error);
      } catch {
        toast.error("Sem conexão com o servidor. Tente de novo.");
      }
    });
  }

  function copy(link: string) {
    navigator.clipboard.writeText(link).then(
      () => toast.success("Link copiado."),
      () => toast.error("Não consegui copiar. Selecione o link e copie."),
    );
  }

  return (
    <SettingsSection
      title={`Convidar ${invited}`}
      description="Você recebe um link para mandar pelo WhatsApp. A pessoa cria o e-mail e a senha dela."
    >
      <div className="flex flex-col gap-4">
        <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup className="gap-3">
            <Controller
              control={form.control}
              name="name"
              render={({ field, fieldState }) => (
                <Field className="max-w-xl gap-1.5" data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="invite-name">Nome de quem vai entrar</FieldLabel>
                  <Input
                    {...field}
                    id="invite-name"
                    maxLength={60}
                    autoComplete="off"
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <Field orientation="horizontal">
              <Button type="submit" disabled={creating}>
                <UserPlus aria-hidden data-icon="inline-start" />
                {creating ? "Criando..." : "Criar link"}
              </Button>
            </Field>
          </FieldGroup>
        </form>

        {invite && (
          <div role="status" className="bg-muted/50 flex flex-col gap-3 rounded-lg border p-3">
            <Field className="gap-1.5">
              <FieldLabel htmlFor="invite-link">Link do convite</FieldLabel>
              <Input id="invite-link" readOnly value={invite.link} onFocus={(event) => event.target.select()} />
              <FieldDescription>
                Mande este link só para {invite.name}. Ele serve uma vez, vale 7 dias e não aparece de novo.
              </FieldDescription>
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => copy(invite.link)}>
                <Copy aria-hidden data-icon="inline-start" />
                Copiar link
              </Button>
              <Button asChild>
                <a
                  href={whatsappLink(
                    `Oi, ${firstName(invite.name)}! Este é o seu acesso ao SIGRA, na equipe ${account.company}: ${invite.link}`,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  onClick={guard}
                >
                  <MessageCircle aria-hidden data-icon="inline-start" />
                  Enviar no WhatsApp
                </a>
              </Button>
            </div>
          </div>
        )}
      </div>
    </SettingsSection>
  );
}
