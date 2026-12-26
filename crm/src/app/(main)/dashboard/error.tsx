"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { reportBrowserError } from "@/lib/report-error.client";

export default function ErrorScreen({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => reportBrowserError(error, "tela"), [error]);

  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-lg border p-6 text-center">
      <p className="text-sm">Não consegui carregar os dados desta tela.</p>
      <Button type="button" variant="outline" onClick={() => retry()}>
        Tentar de novo
      </Button>
    </div>
  );
}
