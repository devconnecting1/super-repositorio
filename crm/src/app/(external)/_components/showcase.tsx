import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";

import panelDark from "./panel-dark.webp";
import panelLight from "./panel-light.webp";
import { PanelPicture } from "./panel-picture";

// Só imagens: o painel de verdade abre apenas para quem entra com conta.
// Telas largas mostram uma foto do painel; celulares (abaixo do `sm` do Tailwind) recebem uma cópia parada do topo.
// As fotos são capturas 1440×810 do Início (/dashboard/default) com exemplos fictícios, clara e escura:
// refaça quando o painel mudar, e junto a cópia do celular (phone-panel.tsx).
export function Showcase({ phonePanel }: { readonly phonePanel: ReactNode }) {
  return (
    <section aria-label="Prévia do SIGRA">
      <Card className="rounded-lg py-0" data-landing-dashboard-preview>
        {/* Visual only: inert and without pointer events, so clicks, keys and scrolling stay on this page. */}
        <div
          className="pointer-events-none relative h-144 w-full overflow-hidden select-none sm:aspect-video sm:h-auto"
          inert
        >
          <div className="hidden sm:block">
            <PanelPicture className="block dark:hidden" eager image={panelLight} />
            <PanelPicture className="hidden dark:block" image={panelDark} />
          </div>
          <div className="sm:hidden">{phonePanel}</div>
          {/* The phone copy is taller than the box, so it fades out instead of ending on a hard cut. */}
          <div className="from-background absolute inset-x-0 bottom-0 h-20 bg-linear-to-t to-transparent sm:hidden" />
        </div>
      </Card>
    </section>
  );
}
