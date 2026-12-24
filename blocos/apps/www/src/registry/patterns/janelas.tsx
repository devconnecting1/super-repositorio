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
  AlertDialogTrigger,
} from "@blocos/blocks-ui/components/alert-dialog";
import { Button } from "@blocos/blocks-ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@blocos/blocks-ui/components/dialog";
import { Input } from "@blocos/blocks-ui/components/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@blocos/blocks-ui/components/sheet";

export default function Example() {
  return (
    <div className="grid w-full gap-3 sm:grid-cols-3">
      <div className="flex flex-col items-start gap-2 rounded-xl border bg-card p-4">
        <p className="text-sm font-medium">Criar algo curto</p>
        <Dialog>
          <DialogTrigger render={<Button variant="outline" />}>Janela</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nova etiqueta</DialogTitle>
              <DialogDescription>Para organizar os clientes.</DialogDescription>
            </DialogHeader>
            <Input aria-label="Nome da etiqueta" placeholder="Prioridade" />
            <DialogFooter>
              <DialogClose render={<Button />}>Criar etiqueta</DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <div className="flex flex-col items-start gap-2 rounded-xl border bg-card p-4">
        <p className="text-sm font-medium">Ver detalhes sem sair</p>
        <Sheet>
          <SheetTrigger render={<Button variant="outline" />}>Painel lateral</SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>Marina Duarte</SheetTitle>
              <SheetDescription>Visita quinta às 10h. Procura 2 quartos até R$ 1.800.</SheetDescription>
            </SheetHeader>
          </SheetContent>
        </Sheet>
      </div>
      <div className="flex flex-col items-start gap-2 rounded-xl border bg-card p-4">
        <p className="text-sm font-medium">Confirmar um risco</p>
        <AlertDialog>
          <AlertDialogTrigger render={<Button variant="destructive" />}>Excluir cliente</AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir Marina Duarte?</AlertDialogTitle>
              <AlertDialogDescription>O histórico de visitas sai junto. Não dá para desfazer.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Voltar</AlertDialogCancel>
              <AlertDialogAction variant="destructive">Excluir cliente</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
