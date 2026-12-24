"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@blocos/blocks-ui/components/empty";
import { SearchXIcon } from "lucide-react";

export default function Example() {
  return (
    <Empty className="border border-dashed bg-card">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchXIcon />
        </EmptyMedia>
        <EmptyTitle>Nada com “apartamento 900”</EmptyTitle>
        <EmptyDescription>Confira o número ou limpe a busca.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline">Limpar busca</Button>
      </EmptyContent>
    </Empty>
  );
}
