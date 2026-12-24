"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { Input } from "@blocos/blocks-ui/components/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@blocos/blocks-ui/components/sheet";

export default function Example() {
  return (
    <div className="flex justify-center">
      <Sheet>
        <SheetTrigger render={<Button variant="outline" />}>Editar imóvel</SheetTrigger>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Editar imóvel</SheetTitle>
            <SheetDescription>Casa na Rua das Acácias.</SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-3 px-4">
            <Input aria-label="Aluguel" defaultValue="R$ 1.800" />
            <Input aria-label="Quartos" defaultValue="2 quartos" />
          </div>
          <SheetFooter>
            <Button>Salvar</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
