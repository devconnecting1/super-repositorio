"use client";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@blocos/blocks-ui/components/select";

const imoveis = [
  { value: "apto-302", label: "Apto 302, Jatobá" },
  { value: "casa-7", label: "Casa 7, Acácias" },
  { value: "loja-2", label: "Loja 2, Centro" },
];

export default function Example() {
  return (
    <div className="flex flex-col items-center gap-3">
      <Select items={imoveis} defaultValue="apto-302">
        <SelectTrigger className="w-56" aria-label="Imóvel da visita">
          <SelectValue />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          <SelectGroup>
            <SelectLabel>Residenciais</SelectLabel>
            <SelectItem value="apto-302">Apto 302, Jatobá</SelectItem>
            <SelectItem value="casa-7">Casa 7, Acácias</SelectItem>
          </SelectGroup>
          <SelectSeparator />
          <SelectGroup>
            <SelectLabel>Comerciais</SelectLabel>
            <SelectItem value="loja-2">Loja 2, Centro</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
      <Select items={imoveis} disabled>
        <SelectTrigger className="w-56" aria-label="Corretor (desativado)">
          <SelectValue placeholder="Sem corretor disponível" />
        </SelectTrigger>
      </Select>
    </div>
  );
}
