import { cn } from "cn";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { MODULES } from "@/data/modules";
import type { ProductId } from "@/data/products";
import { type Answers, findSegment, segmentPriorities } from "@/data/segments";
import { clientMenu } from "@/lib/access";

export function PanelPreview({ answers, products }: { answers: Answers; products: ProductId[] }) {
  const segment = findSegment(answers.segment);
  const priority = segmentPriorities(segment).find((item) => item.id === answers.priority);
  // Um canal marcado antes de trocar de segmento só aparece se o segmento novo também o tiver.
  const channels = segment.channels.filter((channel) => answers.channels.includes(channel.id));
  const menu = clientMenu(segment, answers.teamSize, [], products);
  // Só aponta para uma tela que o menu tem; o que ainda não existe vira o Início.
  const wanted = MODULES[priority?.firstView ?? ""]?.url;
  const first = [...menu.core, ...menu.extras].find((item) => MODULES[item]?.url === wanted) ?? "Início";

  return (
    <Card className="overflow-hidden py-0">
      <CardContent className="grid px-0 sm:grid-cols-[10rem_minmax(0,1fr)]">
        <div className="bg-muted/50 border-b p-3 sm:border-r sm:border-b-0">
          <p className="text-muted-foreground px-2 pb-2 text-xs font-medium">Menu</p>
          <ul className="flex flex-wrap gap-1 sm:flex-col">
            {[...menu.core, ...menu.extras].map((item, index) => (
              <li
                key={item}
                className={cn("rounded-md px-2 py-1 text-sm", index === 0 && "bg-background font-medium shadow-xs")}
              >
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-4 p-4">
          <div className="space-y-1">
            <p className="text-muted-foreground text-xs font-medium">Comece por</p>
            <p className="font-medium">{first}</p>
          </div>

          {/* As etapas são do funil, que só existe no CRM. */}
          <div className={cn("space-y-2", !products.includes("crm") && "hidden")}>
            <p className="text-muted-foreground text-xs font-medium">Etapas de cada {segment.contact}</p>
            <ol className="grid grid-cols-2 gap-2 md:grid-cols-4">
              {segment.stages.map((stage, index) => (
                <li key={stage} className="rounded-md border p-2">
                  <span className="text-muted-foreground block text-xs tabular-nums">{index + 1}</span>
                  <span className="text-sm">{stage}</span>
                </li>
              ))}
            </ol>
          </div>

          {channels.length > 0 && (
            <div className="space-y-2">
              <p className="text-muted-foreground text-xs font-medium">De onde vêm os {segment.contact}s</p>
              <ul className="flex flex-wrap gap-1.5">
                {channels.map((channel) => (
                  <li key={channel.id}>
                    <Badge variant="secondary">{channel.name}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
