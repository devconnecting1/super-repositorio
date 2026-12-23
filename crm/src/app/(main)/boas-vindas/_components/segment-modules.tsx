import { Badge } from "@/components/ui/badge";
import { type Segment, teamModules } from "@/data/segments";

export function SegmentModules({ segment, teamSize }: { segment?: Segment; teamSize: string | null }) {
  return (
    <div aria-live="polite">
      {segment ? (
        <div className="bg-muted/50 space-y-2 rounded-lg border p-3">
          <p className="text-sm font-medium">
            Módulos disponíveis para {segment.id === "outro" ? "o seu negócio" : segment.name}
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {[...segment.menu.slice(1), ...teamModules(teamSize)].map((item) => (
              <li key={item}>
                <Badge variant="outline" className="bg-background">
                  {item}
                </Badge>
              </li>
            ))}
          </ul>
          <p className="text-muted-foreground text-xs">
            Demonstração: a lista mostra o que o seu negócio teria. Nem todas essas telas existem ainda.
          </p>
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">Escolha um ramo para ver os módulos dele.</p>
      )}
    </div>
  );
}
