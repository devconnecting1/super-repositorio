"use client";

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@blocos/blocks-ui/components/card";
import { Badge } from "@blocos/blocks-ui/components/badge";
import { Button } from "@blocos/blocks-ui/components/button";

export default function Example() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Cobranças de março</CardTitle>
        <CardDescription>3 clientes, 1 atrasado</CardDescription>
        <CardAction>
          <Badge variant="secondary">Aberto</Badge>
        </CardAction>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-light tabular-nums">R$ 1.499,70</p>
      </CardContent>
      <CardFooter className="gap-2">
        <Button size="sm">Ver cobranças</Button>
        <Button size="sm" variant="ghost">
          Exportar
        </Button>
      </CardFooter>
    </Card>
  );
}
