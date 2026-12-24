"use client";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@blocos/blocks-ui/components/collapsible";
import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";
import type { ReactNode } from "react";

export type CollapsibleCardSectionProps = {
  title: string;
  description?: string;
  defaultOpen?: boolean;
  children: ReactNode;
  className?: string;
};

export function CollapsibleCardSection({
  title,
  description,
  defaultOpen = false,
  children,
  className,
}: CollapsibleCardSectionProps) {
  return (
    <Collapsible defaultOpen={defaultOpen} className={cn("border-t", className)}>
      <CollapsibleTrigger className="group/section flex w-full items-center justify-between gap-4 px-4 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
        <span className="flex flex-col gap-0.5">
          <span className="text-sm font-medium">{title}</span>
          {description && <span className="text-sm text-muted-foreground">{description}</span>}
        </span>
        <ChevronDownIcon
          aria-hidden="true"
          className="size-4 shrink-0 transition-transform group-data-panel-open/section:rotate-180 motion-reduce:transition-none"
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="px-4 pb-4">{children}</CollapsibleContent>
    </Collapsible>
  );
}
