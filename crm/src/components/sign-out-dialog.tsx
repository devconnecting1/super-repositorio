"use client";

import { useTransition } from "react";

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
import { signOut } from "@/server/auth-actions";

/** Confirma antes de sair. Fica fora do menu, que se fecha quando "Sair" é escolhido. */
export function SignOutDialog({
  open,
  onOpenChange,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}) {
  const [leaving, startLeaving] = useTransition();

  return (
    <AlertDialog open={open} onOpenChange={(next) => !leaving && onOpenChange(next)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Sair da conta?</AlertDialogTitle>
          <AlertDialogDescription>
            Você sai só neste aparelho. Para voltar, entre com seu e-mail e senha.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={leaving}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            disabled={leaving}
            onClick={(event) => {
              // A janela fica aberta até a tela de entrar chegar, sem aceitar um segundo toque.
              event.preventDefault();
              startLeaving(signOut);
            }}
          >
            {leaving ? "Saindo..." : "Sair"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
