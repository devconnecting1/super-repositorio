"use client";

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
import { useSave } from "@/lib/use-save.client";
import { formatCurrency } from "@/lib/utils";
import { confirmPayment, endSubscription } from "@/server/admin-billing-actions";

interface Props {
  companyId: string;
  name: string;
  /** O que falta chegar: a fatura em aberto, ou o primeiro pagamento (invoice nulo). */
  due: { invoice: string | null; value: number; label: string } | null;
  /** Já assina, ou pediu para assinar. */
  contracted: boolean;
}

/** O PIX é conferido à mão, no banco de quem recebe: só depois de ver o dinheiro lá. */
export function PaymentActions({ companyId, name, due, contracted }: Props) {
  const { saving, run } = useSave();

  return (
    <>
      {due && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button size="sm" disabled={saving}>
              Recebi o PIX
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirmar o PIX de {name}?</AlertDialogTitle>
              <AlertDialogDescription>
                {formatCurrency(due.value)}, {due.label}. Confirme só depois de ver o dinheiro na sua conta. A próxima
                cobrança vence um mês depois.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Voltar</AlertDialogCancel>
              <AlertDialogAction
                onClick={() =>
                  run(
                    () => confirmPayment({ companyId, invoice: due.invoice }),
                    () => toast.success("Pagamento confirmado."),
                  )
                }
              >
                Confirmar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
      {contracted && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button size="sm" variant="ghost" disabled={saving}>
              Encerrar
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Encerrar a assinatura de {name}?</AlertDialogTitle>
              <AlertDialogDescription>
                Não há novas cobranças. A fatura que ainda não venceu é cancelada, e o que já venceu continua em aberto.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Voltar</AlertDialogCancel>
              <AlertDialogAction
                onClick={() =>
                  run(
                    () => endSubscription(companyId),
                    () => toast.success("Assinatura encerrada."),
                  )
                }
              >
                Encerrar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  );
}
