"use client";

import type { ReactNode } from "react";

import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { SEGMENTS, type SegmentId } from "@/data/segments";
import { saveSegment, useSegment } from "@/lib/segment-choice.client";

/** Cabeçalho das telas de módulo, com a troca de ramo para ver como cada um fica. */
export function ModuleHeader({
  title,
  description,
  chooseSegment = true,
  children,
}: {
  title: string;
  description: string;
  /** Falso nas telas de um ramo só, onde trocar de ramo não muda nada. */
  chooseSegment?: boolean;
  children?: ReactNode;
}) {
  const segment = useSegment();

  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-2">
        <h1 className="text-3xl leading-none font-normal tracking-tight">{title}</h1>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {chooseSegment && (
          <>
            <Label htmlFor="ramo" className="text-muted-foreground">
              Ramo
            </Label>
            <NativeSelect
              id="ramo"
              value={segment.id}
              onChange={(event) => saveSegment(event.target.value as SegmentId)}
            >
              {SEGMENTS.map((item) => (
                <NativeSelectOption key={item.id} value={item.id}>
                  {item.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </>
        )}
        {children}
      </div>
    </div>
  );
}
