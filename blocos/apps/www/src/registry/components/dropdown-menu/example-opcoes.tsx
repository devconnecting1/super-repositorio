"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@blocos/blocks-ui/components/dropdown-menu";
import { useState } from "react";

export default function Example() {
  const [telefone, setTelefone] = useState(true);
  const [ordem, setOrdem] = useState("nome");

  return (
    <div className="flex justify-center">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" />}>Exibição</DropdownMenuTrigger>
        <DropdownMenuContent className="w-52">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Colunas</DropdownMenuLabel>
            <DropdownMenuCheckboxItem checked={telefone} onCheckedChange={setTelefone}>
              Telefone
            </DropdownMenuCheckboxItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuRadioGroup value={ordem} onValueChange={setOrdem}>
            <DropdownMenuLabel>Ordenar por</DropdownMenuLabel>
            <DropdownMenuRadioItem value="nome">Nome</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="data">Último contato</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
