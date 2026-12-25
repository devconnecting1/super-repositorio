import { cn } from "cn";

import { Badge } from "@/components/ui/badge";
import { formatDay, todayInBrazil } from "@/lib/brazil-date";
import type { Situation } from "@/lib/follow-up";

/** "hoje" ou "31/01/2026". */
export function dueLabel(due: string) {
  return due === todayInBrazil() ? "hoje" : formatDay(due);
}

/** A linha que diz o que falta fazer com a pessoa. Quem já concluiu não mostra nada. */
export function FollowUpBadge({ situation, className }: { situation: Situation; className?: string }) {
  if (situation.kind === "closed") return null;
  if (situation.kind === "lost") {
    return (
      <Badge variant="outline" className={cn("text-muted-foreground max-w-full", className)}>
        <span className="truncate">Não fechou{situation.reason ? ` · ${situation.reason}` : ""}</span>
      </Badge>
    );
  }
  if (situation.kind === "late") {
    return (
      <Badge variant="destructive" className={cn("max-w-full", className)}>
        <span className="truncate">
          Atrasado: {situation.title} · {dueLabel(situation.due)}
        </span>
      </Badge>
    );
  }
  if (situation.kind === "stale") {
    return (
      <Badge variant="outline" className={cn("border-destructive/40 text-destructive max-w-full", className)}>
        <span className="truncate">Parado há {situation.days} dias</span>
      </Badge>
    );
  }
  return (
    <p className={cn("text-muted-foreground max-w-full truncate text-xs", className)}>
      {situation.kind === "next"
        ? `Próximo: ${situation.title}${situation.due ? ` · ${dueLabel(situation.due)}` : ""}`
        : "Sem próximo passo"}
    </p>
  );
}
