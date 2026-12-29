"use client";

import { toast } from "sonner";

import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { DEVELOPER_SEGMENT, PUBLIC_SEGMENTS, SEGMENTS, type SegmentId } from "@/data/segments";
import { useSave } from "@/lib/use-save.client";
import { setCompanySegment } from "@/server/admin-billing-actions";

interface Props {
  companyId: string;
  name: string;
  segment: SegmentId;
  /** A empresa de quem está na tela: só nela entra o segmento do desenvolvedor. */
  own: boolean;
}

/** O segmento da conta. O dono escolhe uma vez; depois, só muda por aqui. */
export function SegmentSelect({ companyId, name, segment, own }: Props) {
  const { saving, run } = useSave();
  const segments = own || segment === DEVELOPER_SEGMENT ? SEGMENTS : PUBLIC_SEGMENTS;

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
      {segments.map((item) => (
        <NativeSelectOption key={item.id} value={item.id}>
          {item.name}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
