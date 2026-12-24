"use client";

import type { ReactNode } from "react";

import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { SEGMENTS, type SegmentId } from "@/data/segments";
import { useAccount, useAdminView } from "@/lib/account-context.client";
import { saveSegment, useSegment, useTeamSize } from "@/lib/segment-choice.client";
import { useSave } from "@/lib/use-save.client";
import { saveCompany } from "@/server/data-actions";

/** Cabeçalho das telas de módulo. O administrador troca de segmento aqui; o cliente, em Configurações > Empresa. */
export function ModuleHeader({
  title,
  description,
  chooseSegment = true,
  children,
}: {
  title: string;
  description: string;
  /** Falso nas telas de um segmento só, onde trocar de segmento não muda nada. */
  chooseSegment?: boolean;
  children?: ReactNode;
}) {
  const segment = useSegment();
  const teamSize = useTeamSize();
  const account = useAccount();
  const adminView = useAdminView();
  const { saving, run } = useSave();

  function choose(id: SegmentId) {
    // Com conta, o segmento é o da empresa e precisa ser gravado nela.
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
        {chooseSegment && adminView && (
          <>
            <Label htmlFor="segmento" className="text-muted-foreground">
              Segmento
            </Label>
            <NativeSelect
              id="segmento"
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
