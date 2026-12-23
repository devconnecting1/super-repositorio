"use client";

import { cn } from "cn";
import { format, parseISO } from "date-fns";
import { FileCode, FileText, RefreshCw, X } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { canCancelNote, NFSE_PENDING, NFSE_STATUS_LABEL, type NfseNote } from "@/lib/nfse";
import { useSave } from "@/lib/use-save.client";
import { formatCurrency } from "@/lib/utils";
import { cancelChargeNote, refreshNotes } from "@/server/nfse-actions";

export function NoteList({ notes, demo = false }: { notes: NfseNote[]; demo?: boolean }) {
  const { saving, run } = useSave();
  const pending = notes.some((note) => NFSE_PENDING.includes(note.status));

  return (
    <section className="flex flex-col gap-3">
      {pending && !demo && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="self-start"
          disabled={saving}
          onClick={() => run(refreshNotes, () => toast.success("Notas conferidas."))}
        >
          <RefreshCw aria-hidden data-icon="inline-start" />
          {saving ? "Conferindo..." : "Atualizar"}
        </Button>
      )}

      {notes.length === 0 ? (
        <p className="text-muted-foreground rounded-lg border p-6 text-center text-sm">
          Nenhuma nota ainda. Na tela de cobranças, toque em Emitir nota numa cobrança.
        </p>
      ) : (
        <ul className="bg-card divide-y rounded-lg border">
          {notes.map((note) => (
            <li key={note.id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate text-sm font-medium">{note.person}</p>
                  <p className="shrink-0 text-sm tabular-nums">{formatCurrency(note.value)}</p>
                </div>
                <p className="text-muted-foreground truncate text-xs">{note.description}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <Badge
                    variant={note.status === "erro" ? "destructive" : "secondary"}
                    // O vermelho do tema não alcança o contraste mínimo em texto pequeno.
                    className={cn(note.status === "erro" && "text-red-700 dark:text-red-400")}
                  >
                    {NFSE_STATUS_LABEL[note.status]}
                  </Badge>
                  <span className="text-muted-foreground text-xs">
                    {format(parseISO(note.issueDate), "dd/MM/yyyy")}
                    {note.number && ` · nº ${note.number}`}
                    {note.test && " · teste"}
                  </span>
                </div>
                {note.status === "cancelamento_negado" && (
                  <p className="text-muted-foreground mt-1 text-xs">O cancelamento foi negado.</p>
                )}
                {note.message && <p className="text-muted-foreground mt-1 text-xs">{note.message}</p>}
              </div>
              <NoteActions note={note} demo={demo} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function NoteActions({ note, demo }: { note: NfseNote; demo: boolean }) {
  const { saving, run } = useSave();
  const cancellable = canCancelNote(note.status);
  if (!note.pdfUrl && !note.xmlUrl && !cancellable) return null;

  return (
    <div className="flex shrink-0 gap-2">
      {note.pdfUrl && (
        <Button asChild size="sm" variant="outline">
          <a href={note.pdfUrl} target="_blank" rel="noopener noreferrer">
            <FileText aria-hidden data-icon="inline-start" />
            PDF
          </a>
        </Button>
      )}
      {note.xmlUrl && (
        <Button asChild size="sm" variant="outline">
          <a href={note.xmlUrl} target="_blank" rel="noopener noreferrer">
            <FileCode aria-hidden data-icon="inline-start" />
            XML
          </a>
        </Button>
      )}
      {cancellable && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button size="sm" variant="ghost" disabled={saving}>
              <X aria-hidden data-icon="inline-start" />
              Cancelar
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Cancelar a nota de {note.person}?</AlertDialogTitle>
              <AlertDialogDescription>
                O pedido vai para a prefeitura. Nem toda cidade aceita cancelar por aqui.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Voltar</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (demo) return toast.info("Na demonstração nada é cancelado.");
                  run(
                    () => cancelChargeNote(note.id),
                    () => toast.success("Cancelamento pedido."),
                  );
                }}
              >
                Cancelar nota
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
