"use client";

import { Badge } from "@blocos/blocks-ui/components/badge";
import { CheckIcon, ClockIcon, TriangleAlertIcon } from "lucide-react";

export default function Example() {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <Badge variant="secondary">
        <CheckIcon data-icon="inline-start" /> Paga
      </Badge>
      <Badge variant="outline">
        <ClockIcon data-icon="inline-start" /> Em aberto
      </Badge>
      <Badge variant="destructive">
        <TriangleAlertIcon data-icon="inline-start" /> Vencida
      </Badge>
      <Badge>Novo</Badge>
    </div>
  );
}
