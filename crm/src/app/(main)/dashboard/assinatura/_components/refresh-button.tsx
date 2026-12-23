"use client";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useSave } from "@/lib/use-save.client";
import { refreshInvoices } from "@/server/billing-actions";

export function RefreshButton() {
  const { saving, run } = useSave();

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="self-start"
      disabled={saving}
      onClick={() => run(refreshInvoices, () => toast.success("Faturas conferidas."))}
    >
      {saving ? "Conferindo..." : "Já paguei, conferir"}
    </Button>
  );
}
