"use client";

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

/** Ao continuar com a Caixa de Entrada marcada: avisa que ela ainda não funciona, e a pessoa decide se segue. */
export function InboxWarning({
  open,
  onOpenChange,
  withCrm,
  onContinue,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  withCrm: boolean;
  onContinue: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>A Caixa de Entrada ainda não está disponível</AlertDialogTitle>
          <AlertDialogDescription>
            Ela está em construção: a conexão com WhatsApp, Instagram e os outros canais ainda não funciona.{" "}
            {withCrm
              ? "Você pode continuar e usar o CRM normalmente."
              : "Para já usar o SIGRA, volte e marque também o CRM."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Voltar</AlertDialogCancel>
          <AlertDialogAction onClick={onContinue}>Continuar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
