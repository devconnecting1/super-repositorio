"use client";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@blocos/blocks-ui/components/collapsible";
import { cn } from "cn";
import { ChevronRightIcon } from "lucide-react";

export type SideMenuGroup = {
  title: string;
  defaultOpen?: boolean;
  items: { label: string; href: string; active?: boolean; count?: number }[];
};

export function InnerSideMenu({
  groups,
  label,
  className,
}: {
  groups: SideMenuGroup[];
  label: string;
  className?: string;
}) {
  return (
    <nav aria-label={label} className={cn("flex w-full flex-col divide-y text-sm", className)}>
      {groups.map((group) => (
        <Collapsible key={group.title} defaultOpen={group.defaultOpen ?? true} className="py-2">
          <CollapsibleTrigger className="group/menu flex w-full items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium tracking-wide text-muted-foreground uppercase outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
            <ChevronRightIcon
              aria-hidden="true"
              className="size-3.5 transition-transform group-data-panel-open/menu:rotate-90 motion-reduce:transition-none"
            />
            {group.title}
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ul className="mt-1 flex flex-col gap-0.5">
              {group.items.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    aria-current={item.active ? "page" : undefined}
                    className="flex items-center justify-between gap-2 rounded-md py-1.5 pr-2 pl-7 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:bg-muted aria-[current=page]:font-medium"
                  >
                    {item.label}
                    {item.count !== undefined && (
                      <span className="text-xs text-muted-foreground tabular-nums">{item.count}</span>
                    )}
                  </a>
                </li>
              ))}
            </ul>
          </CollapsibleContent>
        </Collapsible>
      ))}
    </nav>
  );
}
