"use client";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@blocos/blocks-ui/components/command";
import { CalendarIcon, UserPlusIcon, WalletIcon } from "lucide-react";

export default function Example() {
  return (
    <Command className="mx-auto max-w-sm border">
      <CommandInput placeholder="O que você quer fazer?" />
      <CommandList>
        <CommandEmpty>Nada encontrado.</CommandEmpty>
        <CommandGroup heading="Ações">
          <CommandItem>
            <UserPlusIcon /> Novo cliente <CommandShortcut>Ctrl N</CommandShortcut>
          </CommandItem>
          <CommandItem>
            <CalendarIcon /> Marcar visita
          </CommandItem>
          <CommandItem>
            <WalletIcon /> Registrar pagamento
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </Command>
  );
}
