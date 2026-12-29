"use client";

import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { PUBLIC_SEGMENTS, type SegmentId } from "@/data/segments";
import { PRESENTATION_EXIT_PATH, PRESENTATION_PATH } from "@/lib/presentation";

/**
 * Aviso fixo do modo apresentação, com a troca de segmento e a saída num toque.
 * Fica abaixo de janelas, painéis e menus: o fundo deles também cobre o aviso.
 */
export function PresentationBar({ segment }: { segment: SegmentId }) {
  const pathname = usePathname();

  return (
    <div className="bg-primary text-primary-foreground sticky top-0 z-40 flex h-10 shrink-0 items-center gap-2 px-4 text-sm lg:px-6">
      <p role="status" className="min-w-0 flex-1 truncate">
        <span className="font-medium">Apresentação</span>
        <span className="hidden sm:inline">: dados de exemplo, nada é salvo</span>
      </p>
      <form action={PRESENTATION_PATH} method="post">
        <input type="hidden" name="voltar" value={pathname} />
        <NativeSelect
          // A tela recarrega ao trocar; a chave mantém a lista com o segmento em uso.
          key={segment}
          name="segmento"
          size="sm"
          aria-label="Segmento apresentado"
          defaultValue={segment}
          className="bg-background text-foreground"
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
        >
          {PUBLIC_SEGMENTS.map((item) => (
            <NativeSelectOption key={item.id} value={item.id}>
              {item.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </form>
      <form action={PRESENTATION_EXIT_PATH} method="post">
        <Button type="submit" size="sm" variant="secondary">
          Sair
        </Button>
      </form>
    </div>
  );
}
