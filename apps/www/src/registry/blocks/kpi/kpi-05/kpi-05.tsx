import { ArrowUpRight } from "lucide-react";

import { Badge } from "@blocos/blocks-ui/components/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@blocos/blocks-ui/components/card";

export function Kpi05() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-normal">Visitantes únicos</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-2xl leading-none tracking-tight tabular-nums">213,1 mil</div>
          <Badge className="bg-green-500/10 text-green-700 dark:bg-green-500/15 dark:text-green-300">
            <ArrowUpRight />
            2,8%
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>
            de <span className="text-foreground">207,3 mil</span>
          </span>
          <span aria-hidden="true">·</span>
          <span>últimas 4 semanas</span>
        </div>
      </CardContent>
    </Card>
  );
}
