import { Badge } from "@/components/ui/badge";
import type { Segment } from "@/data/segments";
import { clientMenu } from "@/lib/access";

export function SegmentModules({ segment, teamSize }: { segment?: Segment; teamSize: string | null }) {
  const menu = segment ? clientMenu(segment, teamSize) : null;

  return (
    <div aria-live="polite">
      {segment && menu ? (
        <div className="bg-muted/50 space-y-2 rounded-lg border p-3">
          <p className="text-sm font-medium">
            Módulos disponíveis para {segment.id === "outro" ? "o seu negócio" : segment.name}
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {[...menu.core.slice(1), ...menu.extras].map((item) => (
              <li key={item}>
                <Badge variant="outline" className="bg-background">
                  {item}
                </Badge>
              </li>
            ))}
          </ul>
          <p className="text-muted-foreground text-xs">
            Demonstração: são os módulos do seu ramo, com dados de exemplo.
          </p>
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">Escolha um ramo para ver os módulos dele.</p>
      )}
    </div>
  );
}
