"use client";

import * as React from "react";

import { type ColumnDef, type SortingState, useTable } from "@tanstack/react-table";
import { cn } from "cn";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { type DataTableFeatures, dataTableFeatures } from "@/lib/data-table-features";
import { formatCurrency } from "@/lib/utils";

type LedgerPriority = "Escalar" | "Orientar" | "Refazer previsão" | null;

type LedgerRow = {
  id: number;
  account: string;
  dealId: string;
  stage: string;
  blocker: string;
  owner: string;
  idleDays: number;
  closeVariance: string;
  priority: LedgerPriority;
  nextAction: string;
  riskScore: number;
};

const LEDGER_ROWS: LedgerRow[] = [
  {
    id: 1,
    account: "Laboratórios Aroeira",
    dealId: "OPP-489",
    stage: "Jurídico",
    blocker: "Data de fechamento vencida há 35 dias",
    owner: "Leila Zanetti",
    idleDays: 36,
    closeVariance: "35 d de atraso",
    priority: "Escalar",
    nextAction: "Participar da próxima ligação e refazer o plano de fechamento.",
    riskScore: 81,
  },
  {
    id: 2,
    account: "Jacarandá IA",
    dealId: "OPP-475",
    stage: "Qualificação",
    blocker: "Data de fechamento vencida há 28 dias",
    owner: "Omar Alves",
    idleDays: 33,
    closeVariance: "28 d de atraso",
    priority: "Orientar",
    nextAction: "Revisar a estratégia do negócio e destravar a saída da etapa.",
    riskScore: 76,
  },
  {
    id: 3,
    account: "Sistemas Carcará",
    dealId: "OPP-447",
    stage: "Qualificação",
    blocker: "Data de fechamento vencida há 37 dias",
    owner: "Sofia Batista",
    idleDays: 34,
    closeVariance: "37 d de atraso",
    priority: "Orientar",
    nextAction: "Revisar a estratégia do negócio e destravar a saída da etapa.",
    riskScore: 75,
  },
  {
    id: 4,
    account: "Grupo Ipê",
    dealId: "OPP-459",
    stage: "Jurídico",
    blocker: "Data de fechamento vencida há 24 dias",
    owner: "Leila Zanetti",
    idleDays: 29,
    closeVariance: "24 d de atraso",
    priority: "Orientar",
    nextAction: "Revisar a estratégia do negócio e destravar a saída da etapa.",
    riskScore: 72,
  },
  {
    id: 5,
    account: "Indústrias Jatobá",
    dealId: "OPP-421",
    stage: "Negociação",
    blocker: "Data de fechamento vencida há 32 dias",
    owner: "Leila Zanetti",
    idleDays: 31,
    closeVariance: "32 d de atraso",
    priority: "Orientar",
    nextAction: "Revisar a estratégia do negócio e destravar a saída da etapa.",
    riskScore: 69,
  },
  {
    id: 6,
    account: "Dispositivos Cerrado",
    dealId: "OPP-471",
    stage: "Proposta",
    blocker: "Data de fechamento vencida há 22 dias",
    owner: "Sofia Batista",
    idleDays: 32,
    closeVariance: "22 d de atraso",
    priority: "Refazer previsão",
    nextAction: "Ajustar a categoria da previsão e a data esperada.",
    riskScore: 56,
  },
  {
    id: 7,
    account: "Saúde Calmaria",
    dealId: "OPP-497",
    stage: "Proposta",
    blocker: "Data de fechamento vencida há 20 dias",
    owner: "Omar Alves",
    idleDays: 30,
    closeVariance: "20 d de atraso",
    priority: "Refazer previsão",
    nextAction: "Ajustar a categoria da previsão e a data esperada.",
    riskScore: 50,
  },
  {
    id: 8,
    account: "Laboratórios Brisa",
    dealId: "OPP-438",
    stage: "Proposta",
    blocker: "Data de fechamento vencida há 14 dias",
    owner: "Juliano Siqueira",
    idleDays: 23,
    closeVariance: "14 d de atraso",
    priority: null,
    nextAction: "Nenhuma intervenção imediata.",
    riskScore: 42,
  },
  {
    id: 9,
    account: "Logística Pedra Lisa",
    dealId: "OPP-463",
    stage: "Negociação",
    blocker: "Data de fechamento vencida há 10 dias",
    owner: "Juliano Siqueira",
    idleDays: 21,
    closeVariance: "10 d de atraso",
    priority: null,
    nextAction: "Nenhuma intervenção imediata.",
    riskScore: 39,
  },
  {
    id: 10,
    account: "Alimentos Dourado",
    dealId: "OPP-482",
    stage: "Negociação",
    blocker: "Data de fechamento vencida há 5 dias",
    owner: "Juliano Siqueira",
    idleDays: 24,
    closeVariance: "5 d de atraso",
    priority: null,
    nextAction: "Nenhuma intervenção imediata.",
    riskScore: 31,
  },
];

const priorityTone: Record<Exclude<LedgerPriority, null>, string> = {
  Escalar: "border-destructive/35 bg-destructive/10 text-destructive",
  Orientar: "border-primary/35 bg-primary/10 text-primary",
  "Refazer previsão": "border-amber-500/35 bg-amber-500/10 text-amber-700",
};

const ledgerColumns: ColumnDef<DataTableFeatures, LedgerRow>[] = [
  {
    accessorKey: "account",
    header: "Conta",
    cell: ({ row }) => (
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium">{row.original.account}</p>
        <p className="text-muted-foreground text-xs">
          {row.original.dealId} · {row.original.stage}
        </p>
      </div>
    ),
  },
  {
    accessorKey: "blocker",
    header: "Impedimento",
    cell: ({ row }) => <div className="max-w-44 text-xs whitespace-normal">{row.original.blocker}</div>,
  },
  {
    accessorKey: "owner",
    header: "Responsável",
    cell: ({ row }) => <span className="text-xs">{row.original.owner}</span>,
  },
  {
    accessorKey: "idleDays",
    header: "Parado (dias)",
    cell: ({ row }) => <span className="text-xs tabular-nums">{row.original.idleDays}d</span>,
  },
  {
    accessorKey: "closeVariance",
    header: "Desvio da data",
    cell: ({ row }) => <span className="text-xs tabular-nums">{row.original.closeVariance}</span>,
  },
  {
    accessorKey: "nextAction",
    header: "Próxima ação",
    cell: ({ row }) => (
      <div className="flex max-w-64 flex-col gap-1 whitespace-normal">
        {row.original.priority ? (
          <Badge variant="outline" className={cn("text-[10px] uppercase", priorityTone[row.original.priority])}>
            {row.original.priority}
          </Badge>
        ) : null}
        <p className="text-xs">{row.original.nextAction}</p>
      </div>
    ),
  },
  {
    accessorKey: "riskScore",
    header: ({ column }) => (
      <div className="flex justify-end">
        <Button
          variant="ghost"
          size="sm"
          className="-mr-2 h-8 px-2 text-xs"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Escala de risco
        </Button>
      </div>
    ),
    cell: ({ row }) => (
      <div className="flex justify-end">
        <Badge
          variant="outline"
          className={cn(
            "min-w-12 justify-center font-medium tabular-nums",
            row.original.riskScore >= 80 && "border-destructive/35 bg-destructive/10 text-destructive",
            row.original.riskScore >= 65 &&
              row.original.riskScore < 80 &&
              "border-amber-500/35 bg-amber-500/10 text-amber-700",
          )}
        >
          {row.original.riskScore}
        </Badge>
      </div>
    ),
  },
];

export function ActionsRiskLedger() {
  const [sorting, setSorting] = React.useState<SortingState>([{ id: "riskScore", desc: true }]);

  const table = useTable({
    features: dataTableFeatures,
    data: LEDGER_ROWS,
    columns: ledgerColumns,
    getRowId: (row) => String(row.id),
    state: { sorting },
    onSortingChange: setSorting,
  });

  return (
    <Card className="min-w-0 shadow-xs">
      <CardHeader>
        <CardTitle>Registro de receita em risco</CardTitle>
        <CardDescription>Contas sob pressão com impedimento, próxima ação e responsável.</CardDescription>
        <CardAction>
          <Badge variant="outline" className="font-medium tabular-nums">
            {LEDGER_ROWS.length} Contas
          </Badge>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="bg-muted/20 sm:divide-border/60 grid gap-3 rounded-lg border p-3 text-sm sm:grid-cols-4 sm:divide-x">
          <LedgerStat label="Contas críticas" value="1" detail="Escala de risco >= 80 (período atual)" />
          <LedgerStat label="Escalonamentos a fazer" value="1" detail="Próximos 7 dias" />
          <LedgerStat label="Inatividade mediana" value="31d" detail="Período filtrado" />
          <LedgerStat
            label="Receita em atraso"
            value={formatCurrency(1084000, { noDecimals: true })}
            detail="Data de fechamento já passou"
          />
        </div>

        <div className="min-w-0 overflow-hidden rounded-lg border">
          <Table>
            <TableHeader className="bg-muted/30">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id}>
                      {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

function LedgerStat({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="flex flex-col gap-1 px-0 sm:px-3 first:sm:pl-0 last:sm:pr-0">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="text-base font-semibold tabular-nums">{value}</p>
      <p className="text-muted-foreground text-xs">{detail}</p>
    </div>
  );
}
