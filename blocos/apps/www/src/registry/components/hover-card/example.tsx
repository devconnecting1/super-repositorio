"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@blocos/blocks-ui/components/hover-card";

export default function Example() {
  return (
    <div className="flex justify-center">
      <HoverCard>
        <HoverCardTrigger render={<Button variant="link" />}>Marina Duarte</HoverCardTrigger>
        <HoverCardContent>
          <p className="text-sm font-medium">Marina Duarte</p>
          <p className="text-sm text-muted-foreground">Cliente desde 2025. Último contato ontem.</p>
        </HoverCardContent>
      </HoverCard>
    </div>
  );
}
