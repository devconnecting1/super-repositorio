"use client";

import type { ReactNode } from "react";

import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { SEGMENTS, type SegmentId } from "@/data/segments";
import { useAccount } from "@/lib/account-context.client";
import { saveSegment, useSegment, useTeamSize } from "@/lib/segment-choice.client";
import { useSave } from "@/lib/use-save.client";
import { saveCompany } from "@/server/data-actions";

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
  const teamSize = useTeamSize();
  const account = useAccount();
  const { saving, run } = useSave();

  function choose(id: SegmentId) {
    // Com conta, o ramo é o da empresa e precisa ser gravado nela.
    if (account) return run(() => saveCompany({ segment: id, teamSize }));
    saveSegment(id);
  }

  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-2">
        <h1 className="text-3xl leading-none font-normal tracking-tight">{title}</h1>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {/* Na apresentação o ramo é trocado no aviso do topo. */}
        {chooseSegment && !account?.presentation && (
          <>
            <Label htmlFor="ramo" className="text-muted-foreground">
              Ramo
            </Label>
            <NativeSelect
              id="ramo"
              value={segment.id}
              disabled={saving}
              onChange={(event) => choose(event.target.value as SegmentId)}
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
