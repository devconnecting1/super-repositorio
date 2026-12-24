"use client";

import { toast } from "sonner";

import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { SEGMENTS, type SegmentId } from "@/data/segments";
import { useSave } from "@/lib/use-save.client";
import { setCompanySegment } from "@/server/admin-billing-actions";

interface Props {
  companyId: string;
  name: string;
  segment: SegmentId;
}

/** O segmento da conta. O dono escolhe uma vez; depois, só muda por aqui. */
export function SegmentSelect({ companyId, name, segment }: Props) {
  const { saving, run } = useSave();

  return (
    <NativeSelect
      aria-label={`Segmento de ${name}`}
      value={segment}
      disabled={saving}
      onChange={(event) => {
        const next = event.target.value as SegmentId;
        run(
          () => setCompanySegment({ companyId, segment: next }),
          () => toast.success("Segmento trocado."),
        );
      }}
    >
      {SEGMENTS.map((item) => (
        <NativeSelectOption key={item.id} value={item.id}>
          {item.name}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
