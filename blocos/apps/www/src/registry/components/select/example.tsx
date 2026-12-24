"use client";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@blocos/blocks-ui/components/select";

const situacoes = [
  { value: "aberto", label: "Em aberto" },
  { value: "pago", label: "Pago" },
  { value: "atrasado", label: "Atrasado" },
  { value: "cancelado", label: "Cancelado" },
];

export default function Example() {
  return (
    <div className="flex justify-center">
      <Select items={situacoes} defaultValue="aberto">
        <SelectTrigger className="w-48" aria-label="Situação">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {situacoes.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  );
}
