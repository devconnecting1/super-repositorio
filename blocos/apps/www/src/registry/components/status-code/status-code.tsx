import { Badge } from "@blocos/blocks-ui/components/badge";
import { cn } from "cn";

const tones = {
  2: { name: "sucesso", className: "border-emerald-600/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300" },
  3: { name: "redirecionamento", className: "border-border bg-muted text-foreground" },
  4: { name: "erro no pedido", className: "border-amber-600/30 bg-amber-500/10 text-amber-800 dark:text-amber-300" },
  5: { name: "erro no servidor", className: "border-destructive/30 bg-destructive/10 text-destructive" },
} as const;

export type StatusCodeProps = { code?: number; method?: string; className?: string };

export function StatusCode({ code, method, className }: StatusCodeProps) {
  const tone = tones[Math.floor((code ?? 0) / 100) as keyof typeof tones];

  return (
    <span className={cn("inline-flex items-center gap-1.5 font-mono text-xs", className)}>
      {method && <span className="text-muted-foreground">{method}</span>}
      <Badge variant="outline" className={cn("rounded-md tabular-nums", tone?.className)}>
        {code ?? "sem resposta"}
        {tone && <span className="sr-only">, {tone.name}</span>}
      </Badge>
    </span>
  );
}
