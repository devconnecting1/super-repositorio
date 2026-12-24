"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@blocos/blocks-ui/components/combobox";
import { useState, type FormEvent } from "react";

const clientes = ["Marina Duarte", "Rafael Nunes", "Juliana Peçanha", "Café da Enseada", "Manacá Criativo"];

export default function Example() {
  const [escolhido, setEscolhido] = useState("");

  function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEscolhido(String(new FormData(event.currentTarget).get("cliente") || ""));
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-3">
      <Combobox items={clientes} name="cliente">
        <ComboboxInput placeholder="Para qual cliente?" aria-label="Cliente" showTrigger={false} />
        <ComboboxContent>
          <ComboboxEmpty>Ninguém com esse nome.</ComboboxEmpty>
          <ComboboxList>
            {(cliente: string) => (
              <ComboboxItem key={cliente} value={cliente}>
                {cliente}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <Button type="submit">Gerar cobrança</Button>
      {escolhido && (
        <p role="status" className="text-center text-sm">
          Cobrança para {escolhido}.
        </p>
      )}
    </form>
  );
}
