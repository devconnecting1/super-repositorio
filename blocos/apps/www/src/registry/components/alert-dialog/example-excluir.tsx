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

export default function Example() {
  return (
    <div className="flex justify-center">
      <AlertDialog>
        <AlertDialogTrigger render={<Button variant="destructive" />}>Excluir imóvel</AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir o Apto 302?</AlertDialogTitle>
            <AlertDialogDescription>
              As fotos e o histórico de visitas saem junto. Não dá para desfazer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction variant="destructive">Excluir imóvel</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
