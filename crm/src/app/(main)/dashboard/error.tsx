"use client";

import { Button } from "@/components/ui/button";

export default function ErrorScreen({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-lg border p-6 text-center">
      <p className="text-sm">Não consegui carregar os dados desta tela.</p>
      <Button type="button" variant="outline" onClick={() => retry()}>
        Tentar de novo
      </Button>
    </div>
  );
}
