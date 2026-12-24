"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@blocos/blocks-ui/components/card";
import { cn } from "cn";
import { CheckIcon, CircleAlertIcon, CopyIcon } from "lucide-react";
import { useState } from "react";

export type ErrorDisplayProps = {
  title: string;
  message: string;
  /** Texto técnico do erro. Não coloque senhas nem dados de clientes aqui. */
  details?: string;
  steps?: string[];
  onRetry?: () => void;
  supportHref?: string;
  className?: string;
};

export function ErrorDisplay({ title, message, details, steps, onRetry, supportHref, className }: ErrorDisplayProps) {
  const [copied, setCopied] = useState(false);

  return (
    <Card role="alert" className={cn("w-full ring-destructive/30", className)}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CircleAlertIcon aria-hidden="true" className="size-4 text-destructive" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        <p>{message}</p>
        {steps && (
          <ol className="list-decimal pl-5 text-muted-foreground">
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        )}
        {details && (
          <div className="flex items-start gap-2 rounded-lg bg-muted p-3">
            <pre className="min-w-0 flex-1 font-mono text-xs break-words whitespace-pre-wrap">{details}</pre>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label="Copiar detalhe do erro"
              onClick={() => {
                void navigator.clipboard.writeText(details).then(() => setCopied(true));
              }}
            >
              {copied ? <CheckIcon /> : <CopyIcon />}
            </Button>
          </div>
        )}
      </CardContent>
      {(onRetry || supportHref) && (
        <CardFooter className="flex-wrap justify-end gap-2">
          {supportHref && (
            <Button variant="ghost" nativeButton={false} render={<a href={supportHref} />}>
              Falar com o suporte
            </Button>
          )}
          {onRetry && <Button onClick={onRetry}>Tentar de novo</Button>}
        </CardFooter>
      )}
    </Card>
  );
}
