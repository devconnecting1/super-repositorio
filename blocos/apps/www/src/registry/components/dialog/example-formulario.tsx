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
import { Field, FieldLabel } from "@blocos/blocks-ui/components/field";
import { Input } from "@blocos/blocks-ui/components/input";
import { useId, useState, type FormEvent } from "react";

export default function Example() {
  const id = useId();
  const [aberto, setAberto] = useState(false);
  const [salvo, setSalvo] = useState("");

  function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSalvo(String(new FormData(event.currentTarget).get("titulo")));
    setAberto(false);
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogTrigger render={<Button />}>Nova tarefa</DialogTrigger>
        <DialogContent>
          <form onSubmit={salvar} className="contents">
            <DialogHeader>
              <DialogTitle>Nova tarefa</DialogTitle>
              <DialogDescription>Ela aparece na sua lista de hoje.</DialogDescription>
            </DialogHeader>
            <Field>
              <FieldLabel htmlFor={id}>O que fazer</FieldLabel>
              <Input id={id} name="titulo" required placeholder="Ligar para Marina" />
            </Field>
            <DialogFooter>
              <Button type="submit">Salvar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {salvo && (
        <p role="status" className="text-sm">
          Criada: {salvo}
        </p>
      )}
    </div>
  );
}
