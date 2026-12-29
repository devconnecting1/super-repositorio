// Peças das telas do painel do desenvolvedor: o título, a trava do código, as linhas e as barras de espaço.
import type { ReactNode } from "react";

import Link from "next/link";

import { Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";
import { ADMIN_PATH } from "@/lib/admin-menu";
import { NEAR_FULL, percentOf } from "@/lib/limits";
import { sizeText } from "@/lib/storage";
import type { Panel } from "@/server/developer";

import { EmptyList, PageTitle } from "../../_components/stats";

const PROBLEMS = {
  "sem-chave": "Falta a chave secreta do Supabase neste site.",
  "sem-banco": "A migração deste painel ainda não chegou ao banco.",
  erro: "Não consegui ler os números agora. Tente de novo em instantes.",
};

export const numberText = (value: number) => value.toLocaleString("pt-BR");

const dayFormat = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const momentFormat = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

export const dayText = (value: string) => dayFormat.format(new Date(value));
export const momentText = (value: string) => momentFormat.format(new Date(value));

/** "1 conta", "3 contas". */
export const counted = (value: number, one: string, many: string) => `${numberText(value)} ${value === 1 ? one : many}`;

function CodeGate() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Lock aria-hidden />
        </EmptyMedia>
        <EmptyTitle>Confirme que é você</EmptyTitle>
        <EmptyDescription>
          Estes são os números do SIGRA inteiro. Digite o código do administrador para abrir neste navegador.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild>
          <Link href={ADMIN_PATH} prefetch={false}>
            Digitar o código
          </Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}

function body<T>(panel: Panel<T>, children: (data: T) => ReactNode) {
  if (panel.state === "ok") return children(panel.data);
  if (panel.state === "falta-codigo") return <CodeGate />;
  return <EmptyList>{PROBLEMS[panel.state]}</EmptyList>;
}

export function DevPage<T>({
  title,
  description,
  panel,
  children,
}: {
  title: string;
  description: string;
  panel: Panel<T>;
  children: (data: T) => ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle title={title} description={description} />
      {body(panel, children)}
    </div>
  );
}

export function Stats({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</div>;
}

export function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="font-medium">{title}</h2>
        {description && <p className="text-muted-foreground text-sm">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export function Rows({ children }: { children: ReactNode }) {
  return <ul className="bg-card divide-y rounded-lg border">{children}</ul>;
}

/** Uma linha: o nome e o detalhe à esquerda, o número ou os selos à direita. No celular, quebra sem cortar. */
export function Row({ title, detail, children }: { title: string; detail?: string; children?: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 p-3">
      <div className="min-w-0 flex-1 basis-48">
        <p className="text-sm font-medium break-words">{title}</p>
        {detail && <p className="text-muted-foreground text-xs break-words">{detail}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2 text-sm tabular-nums">{children}</div>}
    </li>
  );
}

interface MeterProps {
  label: string;
  used: number;
  total: number;
  /** Como o número aparece; sem ele, em MB ou GB. */
  format?: (value: number) => string;
  /** Sem vermelho perto do limite, para o que é normal estar cheio. */
  quiet?: boolean;
}

/** Quanto do limite já foi. Fica vermelha a partir de 80%. */
export function Meter({ label, used, total, format = sizeText, quiet = false }: MeterProps) {
  const percent = percentOf(used, total);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span>{label}</span>
        <span className="text-muted-foreground tabular-nums">
          {format(used)} de {format(total)} ({numberText(percent)}%)
        </span>
      </div>
      <Progress
        value={Math.min(100, percent)}
        aria-label={label}
        className={!quiet && percent >= NEAR_FULL ? "**:data-[slot=progress-indicator]:bg-destructive" : undefined}
      />
    </div>
  );
}
