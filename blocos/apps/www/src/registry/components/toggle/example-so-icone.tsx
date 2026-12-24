"use client";

import { Toggle } from "@blocos/blocks-ui/components/toggle";
import { BellIcon, HeartIcon, PinIcon } from "lucide-react";

export default function Example() {
  return (
    <div className="flex justify-center gap-2">
      <Toggle variant="outline" aria-label="Favoritar imóvel">
        <HeartIcon />
      </Toggle>
      <Toggle variant="outline" defaultPressed aria-label="Fixar conversa">
        <PinIcon />
      </Toggle>
      <Toggle variant="outline" disabled aria-label="Avisos (desativado)">
        <BellIcon />
      </Toggle>
    </div>
  );
}
