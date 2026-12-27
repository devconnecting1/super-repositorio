import type { ComponentType, ReactNode } from "react";

import { AcendaALampada } from "@/components/ui/acenda-a-lampada";
import { DaEquacaoAoDesenho } from "@/components/ui/da-equacao-ao-desenho";
import { MatematicaDeMaquina } from "@/components/ui/matematica-de-maquina";
import { ProblemaAoPlano } from "@/components/ui/problema-ao-plano";
import { whatsappNumber } from "@/config/contact";

export type ComponentDemo = {
  slug: string;
  Demo: ComponentType;
};

// Cada demo ocupa o maior quadrado que cabe na moldura.
function Quadro({ children }: { children: ReactNode }) {
  return <div className="size-[min(20rem,100cqmin)]">{children}</div>;
}

export const componentDemos: ComponentDemo[] = [
  {
    slug: "matematica-de-maquina",
    Demo: () => (
      <Quadro>
        <MatematicaDeMaquina />
      </Quadro>
    ),
  },
  {
    slug: "da-equacao-ao-desenho",
    Demo: () => (
      <Quadro>
        <DaEquacaoAoDesenho />
      </Quadro>
    ),
  },
  {
    slug: "acenda-a-lampada",
    Demo: () => (
      <Quadro>
        <AcendaALampada />
      </Quadro>
    ),
  },
  {
    slug: "problema-ao-plano",
    Demo: () => (
      <Quadro>
        <ProblemaAoPlano whatsappNumber={whatsappNumber} />
      </Quadro>
    ),
  },
];
