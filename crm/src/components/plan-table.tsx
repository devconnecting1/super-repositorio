import { Fragment, type ReactNode } from "react";

import { Check, Minus } from "lucide-react";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MAX_FILE_BYTES } from "@/lib/files";
import type { PlanSegment } from "@/lib/plan-segments";
import { CUSTOM_PLAN, PLAN_ADDS, PLANS, type Plan } from "@/lib/plans";
import { sizeText } from "@/lib/storage";
import { formatCurrency } from "@/lib/utils";

const COLUMNS: readonly Omit<Plan, "price">[] = [...PLANS, CUSTOM_PLAN];

/** true vira um visto, false um traço; o texto vai como está. */
type Cell = boolean | string;

interface Group {
  title: string;
  rows: { label: string; cells: Cell[] }[];
}

const each = (cell: (plan: Omit<Plan, "price">, index: number) => Cell) => COLUMNS.map(cell);

/** A partir do plano de posição `first` em diante. */
const from = (first: number) => each((_, index) => index >= first);

const amount = (value: number | null, unit = "") => (value === null ? "Sob medida" : `${value}${unit}`);

function people(plan: Omit<Plan, "price">) {
  if (plan.seats !== null) return String(plan.seats);
  return `Mais de ${PLANS[PLANS.length - 1].seats}`;
}

function groups(segment: PlanSegment): Group[] {
  const uploads = segment.files || segment.photos;
  const { profissional, avancado } = PLAN_ADDS;

  return [
    {
      title: "Equipe",
      rows: [
        { label: "Pessoas com acesso", cells: each(people) },
        { label: "Resumo do dia separado entre o seu e o da equipe", cells: from(1) },
      ],
    },
    uploads && {
      title: "Espaço",
      rows: [
        { label: "Fotos e arquivos", cells: each((plan) => amount(plan.storageGb, " GB")) },
        segment.photos && { label: "Fotos por imóvel", cells: each((plan) => amount(plan.photos)) },
        segment.photos && {
          label: "Vídeo por imóvel, pelo YouTube",
          cells: each((plan) => (plan.video ? "1" : false)),
        },
        { label: "Downloads por mês", cells: each((plan) => amount(plan.downloadGb, " GB")) },
        segment.files && { label: "Tamanho de cada arquivo", cells: each(() => `Até ${sizeText(MAX_FILE_BYTES)}`) },
      ].filter((row) => typeof row === "object"),
    },
    segment.charges && {
      title: "Cobranças",
      rows: [
        ...profissional.charges.map(({ text }) => ({ label: text, cells: from(1) })),
        ...avancado.charges.map(({ text }) => ({ label: text, cells: from(2) })),
      ],
    },
    {
      title: "Em todos os planos",
      rows: segment.included.map((label) => ({ label, cells: from(0) })),
    },
  ].filter((group) => typeof group === "object");
}

function Value({ cell }: { cell: Cell }): ReactNode {
  if (typeof cell === "string") return <span className="tabular-nums">{cell}</span>;
  const Icon = cell ? Check : Minus;
  return (
    <>
      <Icon aria-hidden className={cell ? "mx-auto size-4" : "text-muted-foreground mx-auto size-4"} />
      <span className="sr-only">{cell ? "Incluído" : "Não incluído"}</span>
    </>
  );
}

/** A comparação dos planos, linha a linha, para o segmento escolhido nos cartões. */
export function PlanTable({ segment }: { segment: PlanSegment }) {
  return (
    <section id="comparar" aria-labelledby="comparar-titulo" className="flex scroll-mt-4 flex-col gap-3 pt-4">
      <h3 id="comparar-titulo" className="text-xl font-medium tracking-tight">
        Comparar os planos
      </h3>
      <div className="bg-card overflow-hidden rounded-xl border">
        <Table className="min-w-160">
          <TableHeader>
            <TableRow>
              <TableHead className="bg-card sticky left-0 h-auto w-2/5 px-4 py-3">
                <span className="sr-only">O que entra</span>
              </TableHead>
              {COLUMNS.map((plan, index) => (
                <TableHead key={plan.id} className="h-auto px-2 py-3 text-center align-top">
                  <span className="block text-sm font-medium">{plan.name}</span>
                  <span className="text-muted-foreground block text-xs font-normal tabular-nums">
                    {index < PLANS.length ? `${formatCurrency(PLANS[index].price)}/mês` : "Sob consulta"}
                  </span>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {groups(segment).map((group) => (
              <Fragment key={group.title}>
                <TableRow className="bg-muted/60 hover:bg-muted/60">
                  <TableHead scope="colgroup" colSpan={COLUMNS.length + 1} className="h-9 px-4">
                    {group.title}
                  </TableHead>
                </TableRow>
                {group.rows.map((row) => (
                  <TableRow key={row.label}>
                    <TableHead
                      scope="row"
                      className="bg-card sticky left-0 h-auto px-4 py-2.5 font-normal whitespace-normal"
                    >
                      {row.label}
                    </TableHead>
                    {row.cells.map((cell, index) => (
                      <TableCell key={COLUMNS[index].id} className="px-2 py-2.5 text-center">
                        <Value cell={cell} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
