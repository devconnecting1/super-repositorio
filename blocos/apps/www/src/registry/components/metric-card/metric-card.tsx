import { Card, CardContent, CardHeader, CardTitle } from "@blocos/blocks-ui/components/card";
import { Skeleton } from "@blocos/blocks-ui/components/skeleton";
import { cn } from "cn";
import { TrendingDownIcon, TrendingUpIcon } from "lucide-react";

export type MetricCardProps = {
  label: string;
  value: string;
  /** Variação em relação ao período anterior, em porcentagem. */
  change?: number;
  /** Para números em que cair é bom, como cancelamentos. */
  lowerIsBetter?: boolean;
  data?: number[];
  loading?: boolean;
  className?: string;
};

const percent = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1, signDisplay: "exceptZero" });

export function MetricCard({
  label,
  value,
  change,
  lowerIsBetter = false,
  data,
  loading = false,
  className,
}: MetricCardProps) {
  const good = change !== undefined && (lowerIsBetter ? change <= 0 : change >= 0);

  return (
    <Card className={cn("w-full", className)} aria-busy={loading}>
      <CardHeader>
        <CardTitle className="text-sm font-normal text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent className="flex items-end justify-between gap-4">
        {loading ? (
          <div role="status" className="flex flex-col gap-2" aria-label="Carregando">
            <Skeleton className="h-8 w-28" />
            <Skeleton className="h-4 w-16" />
          </div>
        ) : (
          <>
            <div className="flex min-w-0 flex-col gap-1">
              <p className="text-2xl font-light tracking-tight whitespace-nowrap tabular-nums">{value}</p>
              {change !== undefined && (
                <p
                  className={cn(
                    "flex items-center gap-1 text-sm",
                    good ? "text-emerald-700 dark:text-emerald-400" : "text-destructive",
                  )}
                >
                  {change >= 0 ? (
                    <TrendingUpIcon aria-hidden="true" className="size-4" />
                  ) : (
                    <TrendingDownIcon aria-hidden="true" className="size-4" />
                  )}
                  {percent.format(change)}%
                </p>
              )}
            </div>
            {data && data.length > 1 && <Sparkline data={data} />}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function Sparkline({ data }: { data: number[] }) {
  const min = Math.min(...data);
  const range = Math.max(...data) - min || 1;
  const points = data
    .map((item, index) => `${(index / (data.length - 1)) * 100},${30 - ((item - min) / range) * 28}`)
    .join(" ");

  return (
    <svg
      viewBox="0 0 100 32"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="h-10 w-24 min-w-12 text-muted-foreground"
    >
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
