"use client";

import { Skeleton } from "@blocos/blocks-ui/components/skeleton";

export default function Example() {
  return (
    <div
      role="status"
      aria-label="Carregando a ficha"
      className="flex w-full flex-col gap-3 rounded-xl border bg-card p-4"
    >
      <div className="flex items-center gap-3">
        <Skeleton className="size-10 rounded-full" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
      <Skeleton className="h-24 w-full" />
    </div>
  );
}
