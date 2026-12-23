import type { ComponentType, ReactNode } from "react";

import { AcendaALampada } from "@/components/ui/acenda-a-lampada";
import { EnsineAMaquina } from "@/components/ui/ensine-a-maquina";
import { Orbitas } from "@/components/ui/orbitas";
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
    slug: "ensine-a-maquina",
    Demo: () => (
      <Quadro>
        <EnsineAMaquina />
      </Quadro>
    ),
  },
  {
    slug: "orbitas",
    Demo: () => (
      <Quadro>
        <Orbitas />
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
