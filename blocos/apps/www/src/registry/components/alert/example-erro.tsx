"use client";

import { Alert, AlertDescription, AlertTitle } from "@blocos/blocks-ui/components/alert";
import { CircleAlertIcon, InfoIcon } from "lucide-react";

export default function Example() {
  return (
    <div className="flex w-full flex-col gap-3">
      <Alert variant="destructive">
        <CircleAlertIcon />
        <AlertTitle>A cobrança não saiu</AlertTitle>
        <AlertDescription>Confira o CPF do cliente e tente de novo.</AlertDescription>
      </Alert>
      <Alert>
        <InfoIcon />
        <AlertTitle>Feriado na quinta</AlertTitle>
        <AlertDescription>Os boletos vencem no dia útil seguinte.</AlertDescription>
      </Alert>
    </div>
  );
}
