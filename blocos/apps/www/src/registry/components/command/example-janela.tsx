"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@blocos/blocks-ui/components/command";
import { SearchIcon } from "lucide-react";
import { useState } from "react";

export default function Example() {
  const [aberto, setAberto] = useState(false);

  return (
    <div className="flex justify-center">
      <Button variant="outline" onClick={() => setAberto(true)}>
        <SearchIcon data-icon="inline-start" /> Buscar no sistema
      </Button>
      <CommandDialog open={aberto} onOpenChange={setAberto} title="Buscar" description="Clientes e telas">
        <Command>
          <CommandInput placeholder="Cliente ou tela" />
          <CommandList>
            <CommandEmpty>Nada encontrado.</CommandEmpty>
            <CommandGroup heading="Ir para">
              {["Clientes", "Cobranças", "Agenda", "Configurações"].map((tela) => (
                <CommandItem key={tela} onSelect={() => setAberto(false)}>
                  {tela}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </div>
  );
}
