"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { Field, FieldLabel } from "@blocos/blocks-ui/components/field";
import { NativeSelect, NativeSelectOption } from "@blocos/blocks-ui/components/native-select";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@blocos/blocks-ui/components/sheet";
import { FilterIcon } from "lucide-react";
import { useId } from "react";

export default function Example() {
  const id = useId();

  return (
    <div className="flex justify-center gap-2">
      {(["left", "bottom"] as const).map((lado) => (
        <Sheet key={lado}>
          <SheetTrigger render={<Button variant="outline" />}>
            <FilterIcon data-icon="inline-start" />
            {lado === "left" ? "Pela esquerda" : "De baixo"}
          </SheetTrigger>
          <SheetContent side={lado}>
            <SheetHeader>
              <SheetTitle>Filtrar imóveis</SheetTitle>
              <SheetDescription>Vale só para esta lista.</SheetDescription>
            </SheetHeader>
            <div className="px-4">
              <Field>
                <FieldLabel htmlFor={`${id}-${lado}`}>Quartos</FieldLabel>
                <NativeSelect id={`${id}-${lado}`} className="w-full">
                  <NativeSelectOption value="">Qualquer</NativeSelectOption>
                  <NativeSelectOption value="2">2 quartos</NativeSelectOption>
                  <NativeSelectOption value="3">3 ou mais</NativeSelectOption>
                </NativeSelect>
              </Field>
            </div>
            <SheetFooter>
              <SheetClose render={<Button />}>Aplicar</SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      ))}
    </div>
  );
}
