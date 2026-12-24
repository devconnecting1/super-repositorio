"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@blocos/blocks-ui/components/dialog";
import { Input } from "@blocos/blocks-ui/components/input";

export default function Example() {
  return (
    <div className="flex justify-center">
      <Dialog>
        <DialogTrigger render={<Button />}>Novo cliente</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo cliente</DialogTitle>
            <DialogDescription>Só o nome é obrigatório.</DialogDescription>
          </DialogHeader>
          <Input aria-label="Nome" placeholder="Nome" />
          <Input aria-label="Telefone" placeholder="Telefone" />
          <DialogFooter>
            <Button>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
