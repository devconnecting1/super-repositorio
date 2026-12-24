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
        <AlertDialogTrigger render={<Button variant="outline" />}>Cancelar pedido</AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar o pedido 1042?</AlertDialogTitle>
            <AlertDialogDescription>O cliente será avisado.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction>Cancelar pedido</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
