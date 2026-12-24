"use client";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@blocos/blocks-ui/components/combobox";

const clientes = ["Marina Duarte", "Rafael Nogueira", "Padaria Jatobá", "Clínica Aroeira", "Estúdio Ipê"];

export default function Example() {
  return (
    <Combobox items={clientes}>
      <ComboboxInput aria-label="Cliente" placeholder="Buscar cliente" showTrigger={false} />
      <ComboboxContent>
        <ComboboxEmpty>Nenhum cliente encontrado.</ComboboxEmpty>
        <ComboboxList>
          {(cliente: string) => (
            <ComboboxItem key={cliente} value={cliente}>
              {cliente}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
