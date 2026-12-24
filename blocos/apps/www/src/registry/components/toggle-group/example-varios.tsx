"use client";

import { ToggleGroup, ToggleGroupItem } from "@blocos/blocks-ui/components/toggle-group";

export default function Example() {
  return (
    <div className="flex justify-center">
      <ToggleGroup multiple variant="outline" defaultValue={["seg", "qua"]} aria-label="Dias de atendimento">
        {["Seg", "Ter", "Qua", "Qui", "Sex"].map((dia) => (
          <ToggleGroupItem key={dia} value={dia.toLowerCase()}>
            {dia}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
