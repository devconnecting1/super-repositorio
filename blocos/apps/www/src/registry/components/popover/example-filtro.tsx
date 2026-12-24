"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { Field, FieldLabel } from "@blocos/blocks-ui/components/field";
import { Input } from "@blocos/blocks-ui/components/input";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@blocos/blocks-ui/components/popover";
import { useId } from "react";

export default function Example() {
  const id = useId();

  return (
    <div className="flex justify-center">
      <Popover>
        <PopoverTrigger render={<Button variant="outline" />}>Valor mínimo</PopoverTrigger>
        <PopoverContent className="w-64">
          <PopoverHeader>
            <PopoverTitle>Aluguel a partir de</PopoverTitle>
            <PopoverDescription>Em reais, por mês.</PopoverDescription>
          </PopoverHeader>
          <Field>
            <FieldLabel htmlFor={id} className="sr-only">
              Valor mínimo
            </FieldLabel>
            <Input id={id} inputMode="numeric" defaultValue="900" />
          </Field>
        </PopoverContent>
      </Popover>
    </div>
  );
}
