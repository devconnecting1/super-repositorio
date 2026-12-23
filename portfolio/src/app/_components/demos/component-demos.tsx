import type { ComponentType, ReactNode } from "react";

import { AcendaALampada } from "@/components/ui/acenda-a-lampada";
import { MatematicaDeMaquina } from "@/components/ui/matematica-de-maquina";
import { OndaDePixels } from "@/components/ui/onda-de-pixels";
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
    slug: "onda-de-pixels",
    // A onda cobre a moldura inteira, por cima do respiro dela.
    Demo: () => (
      <div className="flex">
        <OndaDePixels className="-m-6 h-[calc(100cqh+3rem)] w-[calc(100cqw+3rem)] rounded-[7px]" />
      </div>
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
