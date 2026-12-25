"use client";

import Link from "next/link";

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
import { BILLING_PATH, type Trial } from "@/lib/billing";
import { formatDay } from "@/lib/brazil-date";
import { useSave } from "@/lib/use-save.client";
import { useScreenPath } from "@/lib/use-screen-path.client";
import { removeSamples } from "@/server/sample-actions";

function left({ daysLeft, endsAt }: Trial) {
  if (daysLeft === 0) return "Teste grátis: termina hoje.";
  const days = daysLeft === 1 ? "falta 1 dia" : `faltam ${daysLeft} dias`;
  return `Teste grátis: ${days}, até ${formatDay(endsAt)}. Sem cartão.`;
}

/** Os dias que faltam do teste grátis e o botão que apaga os exemplos. */
export function TrialNotice({ trial, samples }: { trial: Trial | null; samples: boolean }) {
  const pathname = useScreenPath();
  const { saving, run } = useSave();
  // Depois que termina, quem avisa é o BillingGate, e os exemplos ficam como tudo: só para ver.
  const over = trial !== null && trial.daysLeft < 0;
  const running = trial !== null && !over && pathname !== BILLING_PATH;
  const removable = samples && !over;
  if (!running && !removable) return null;

  return (
    <div className="bg-muted/50 mb-4 flex flex-col gap-2 rounded-lg border p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        {running && (
          <p>
            {left(trial)}{" "}
            <Link href={BILLING_PATH} prefetch={false} className="underline underline-offset-4">
              Ver planos
            </Link>
          </p>
        )}
        {removable && <p className="text-muted-foreground">Há cadastros de exemplo para você testar.</p>}
      </div>
      {removable && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button type="button" variant="outline" size="sm" disabled={saving} className="shrink-0 self-start">
              Apagar exemplos
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Apagar os exemplos?</AlertDialogTitle>
              <AlertDialogDescription>
                Somem os cadastros de exemplo que você não mudou. O que você criou ou mudou fica.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={() => run(removeSamples)}>
                Apagar exemplos
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
