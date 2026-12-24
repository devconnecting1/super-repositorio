"use client";

import { type FormEvent, useState, useTransition } from "react";

import { Copy, MessageCircle, UserPlus } from "lucide-react";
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
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { Account } from "@/lib/account-context.client";
import { brazilDay, formatDay } from "@/lib/brazil-date";
import { type Invite, roleName, type TeamMember } from "@/lib/team";
import { useWhatsAppGuard } from "@/lib/use-presentation.client";
import { useSave } from "@/lib/use-save.client";
import { getInitials } from "@/lib/utils";
import { firstName, whatsappLink } from "@/lib/whatsapp";
import { cancelInvite, createInvite, removeMember } from "@/server/team-actions";

/** Quem usa o SIGRA nesta empresa. Só o dono convida e remove. */
export function TeamCard({ account, team, invites }: { account: Account; team: TeamMember[]; invites: Invite[] }) {
  const { saving, run } = useSave();
  const [inviting, setInviting] = useState(false);
  const [removing, setRemoving] = useState<TeamMember | null>(null);
  const isOwner = account.role === "owner";
  const invited = account.segment === "imobiliaria" ? "corretor" : "pessoa";

  return (
    <Card>
      <CardHeader>
        <CardTitle>Pessoas com acesso</CardTitle>
        <CardDescription>
          {isOwner
            ? "Cada pessoa entra com o próprio e-mail e senha. Quem você convida vê os cadastros da empresa."
            : "Quem usa o SIGRA nesta empresa. O dono da conta convida e remove."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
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

        {isOwner && invites.length > 0 && (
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
        )}

        {isOwner && (
          <Button variant="outline" className="self-start" onClick={() => setInviting(true)}>
            <UserPlus aria-hidden data-icon="inline-start" />
            Convidar {invited}
          </Button>
        )}
      </CardContent>

      {/* Montado só quando abre, para o link de um convite não reaparecer no próximo. */}
      {inviting && <InviteDialog account={account} invited={invited} onClose={() => setInviting(false)} />}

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
    </Card>
  );
}

function InviteDialog({ account, invited, onClose }: { account: Account; invited: string; onClose: () => void }) {
  const [creating, startTransition] = useTransition();
  const guard = useWhatsAppGuard();
  const [nameError, setNameError] = useState(false);
  const [invite, setInvite] = useState<{ name: string; link: string } | null>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name") ?? "").trim();
    if (!name) {
      setNameError(true);
      return;
    }
    setNameError(false);
    if (account.presentation) return void toast.info("Na apresentação nada é salvo.");
    startTransition(async () => {
      try {
        const result = await createInvite(name);
        if (result.ok) setInvite({ name, link: result.link });
        else toast.error(result.error);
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
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Convidar {invited}</DialogTitle>
          <DialogDescription>
            {invite
              ? "Mande este link só para essa pessoa. Ele serve uma vez, vale 7 dias e não aparece de novo."
              : "Você recebe um link para mandar pelo WhatsApp. A pessoa cria o e-mail e a senha dela."}
          </DialogDescription>
        </DialogHeader>
        {invite ? (
          <div className="flex flex-col gap-3">
            <Input
              readOnly
              aria-label="Link do convite"
              value={invite.link}
              onFocus={(event) => event.target.select()}
            />
            <DialogFooter>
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
            </DialogFooter>
          </div>
        ) : (
          <form noValidate onSubmit={submit} className="flex flex-col gap-4">
            <Field className="gap-1.5" data-invalid={nameError}>
              <FieldLabel htmlFor="invite-name">Nome de quem vai entrar</FieldLabel>
              <Input id="invite-name" name="name" maxLength={60} autoComplete="off" aria-invalid={nameError} />
              {nameError && <FieldError>Digite o nome.</FieldError>}
            </Field>
            <DialogFooter>
              <Button type="submit" disabled={creating}>
                {creating ? "Criando..." : "Criar link"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
