"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { Label } from "@blocos/blocks-ui/components/label";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@blocos/blocks-ui/components/popover";
import { Switch } from "@blocos/blocks-ui/components/switch";

export default function Example() {
  return (
    <div className="flex justify-center">
      <Popover>
        <PopoverTrigger render={<Button variant="outline" />}>Colunas</PopoverTrigger>
        <PopoverContent className="w-56">
          <PopoverHeader>
            <PopoverTitle>Mostrar na tabela</PopoverTitle>
          </PopoverHeader>
          {["Telefone", "E-mail", "Cidade"].map((coluna) => (
            <Label key={coluna} className="flex items-center justify-between gap-4">
              {coluna} <Switch defaultChecked />
            </Label>
          ))}
        </PopoverContent>
      </Popover>
    </div>
  );
}
