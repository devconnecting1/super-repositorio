import type { ReactNode } from "react";

import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Account } from "@/lib/account-context.client";
import { lastMonths, monthKey } from "@/lib/brazil-date";
import { modulesOf } from "@/lib/modules-of";
import { formatCurrency } from "@/lib/utils";
import { companyData } from "@/server/company-data";

import { BOARDS, type BoardKind, type Ticket } from "../../_components/board/data";
import type { RecordItem } from "../../_components/records/data";
import { type Bar, Bars, EmptyList, PageTitle, StatCard } from "../../_components/stats";
import type { Charge } from "../../cobrancas/_components/data";

const KINDS: BoardKind[] = ["pedidos", "orcamentos", "ordens", "chamados"];

const total = (values: (number | undefined)[]) => values.reduce<number>((sum, value) => sum + (value ?? 0), 0);

const count = (items: unknown[], one: string, many: string) => `${items.length} ${items.length === 1 ? one : many}`;

/** Valor por mês nos últimos seis meses; sem nenhum, não há gráfico. */
function byMonth(entries: { when?: string; value?: number }[]): Bar[] | null {
  const bars = lastMonths(6).map(({ key, label }) => {
    const value = total(entries.filter((entry) => entry.when && monthKey(entry.when) === key).map((e) => e.value));
    return { label, value, text: formatCurrency(value) };
  });
  return bars.some((bar) => bar.value > 0) ? bars : null;
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

/** O dinheiro que dá para calcular com o que a empresa registrou. */
export async function CompanyFinance({ account }: { account: Account }) {
  const has = modulesOf(account.segment, account.teamSize);
  const board = KINDS.find((kind) => has(`/dashboard/${kind}`));

  const data = await companyData();
  const [contracts, homes, enrollments, charges, tickets] = await Promise.all([
    has("/dashboard/contratos") ? data.listRecords("contratos") : null,
    has("/dashboard/imoveis") ? data.listRecords("imoveis") : null,
    has("/dashboard/matriculas") ? data.listRecords("matriculas") : null,
    has("/dashboard/cobrancas") ? data.listCharges() : null,
    board ? data.listTickets(board) : null,
  ]);

  const empty = [contracts, enrollments, charges, tickets].every((list) => !list || list.length === 0);

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageTitle
        title="Finanças"
        description={
          account.presentation
            ? "Calculado com os cadastros de exemplo."
            : "Calculado com o que a sua empresa cadastrou no SIGRA."
        }
      />

      {contracts && contracts.length > 0 && <Contracts contracts={contracts} homes={homes ?? []} />}
      {enrollments && enrollments.length > 0 && <Enrollments items={enrollments} />}
      {charges && charges.length > 0 && <Charges charges={charges} />}
      {board && tickets && tickets.length > 0 && <Tickets kind={board} tickets={tickets} />}

      {empty && (
        <EmptyList>
          Ainda não há valores para somar.{" "}
          {has("/dashboard/contratos") ? (
            <>
              Cadastre um contrato com o valor em{" "}
              <Link href="/dashboard/contratos" prefetch={false} className="underline">
                Contratos
              </Link>{" "}
              e ele aparece aqui.
            </>
          ) : (
            "Os valores de cobranças e vendas que você cadastrar aparecem aqui."
          )}
        </EmptyList>
      )}
    </div>
  );
}

function Contracts({ contracts, homes }: { contracts: RecordItem[]; homes: RecordItem[] }) {
  const rents = contracts.filter((item) => item.deal === "aluguel" && item.status === "Ativo");
  const pending = contracts.filter((item) => item.status === "Em assinatura");
  const sales = contracts.filter((item) => item.deal === "venda" && item.status !== "Em assinatura");
  const months = new Set(lastMonths(12).map((month) => month.key));
  const recentSales = sales.filter((item) => item.createdAt && months.has(monthKey(item.createdAt)));
  const unknown = contracts.filter((item) => !item.deal);
  const available = homes.filter((item) => item.status === "Disponível");
  const bars = byMonth(sales.map((item) => ({ when: item.createdAt, value: item.value })));

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Aluguéis por mês"
          value={formatCurrency(total(rents.map((item) => item.value)))}
          hint={count(rents, "contrato ativo", "contratos ativos")}
          href="/dashboard/contratos"
        />
        <StatCard
          label="Vendas em 12 meses"
          value={formatCurrency(total(recentSales.map((item) => item.value)))}
          hint={count(recentSales, "venda", "vendas")}
          href="/dashboard/contratos"
        />
        <StatCard
          label="Aguardando assinatura"
          value={formatCurrency(total(pending.map((item) => item.value)))}
          hint={count(pending, "contrato", "contratos")}
          href="/dashboard/contratos"
        />
        <StatCard
          label="Imóveis disponíveis"
          value={String(available.length)}
          hint={`de ${count(homes, "cadastrado", "cadastrados")}`}
          href="/dashboard/imoveis"
        />
      </div>

      {unknown.length > 0 && (
        <p className="text-muted-foreground text-sm">
          {count(unknown, "contrato está", "contratos estão")} sem o tipo (venda ou aluguel) e fora das somas. Edite em
          Contratos para incluir.
        </p>
      )}

      {(bars ?? rents.length > 0) && (
        <div className="grid gap-4 lg:grid-cols-2 lg:[&>:last-child:nth-child(odd)]:col-span-2">
          {bars && (
            <Panel title="Vendas por mês">
              <Bars items={bars} />
            </Panel>
          )}
          {rents.length > 0 && (
            <Panel title="Aluguéis ativos">
              <ul className="divide-y">
                {rents.map((item) => (
                  <li key={item.id} className="flex items-baseline justify-between gap-3 py-2 text-sm">
                    <span className="min-w-0">
                      <span className="block truncate">{item.name}</span>
                      <span className="text-muted-foreground block truncate text-xs">{item.detail}</span>
                    </span>
                    <span className="shrink-0 tabular-nums">{formatCurrency(item.value ?? 0)}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      )}
    </>
  );
}

function Enrollments({ items }: { items: RecordItem[] }) {
  const confirmed = items.filter((item) => item.status === "Confirmada");
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]">
      <StatCard
        label="Mensalidades por mês"
        value={formatCurrency(total(confirmed.map((item) => item.value)))}
        hint={count(confirmed, "matrícula confirmada", "matrículas confirmadas")}
        href="/dashboard/matriculas"
      />
    </div>
  );
}

function Charges({ charges }: { charges: Charge[] }) {
  const open = charges.filter((charge) => !charge.paid && charge.dueInDays >= 0);
  const late = charges.filter((charge) => !charge.paid && charge.dueInDays < 0);
  const month = monthKey(new Date());
  const received = charges.filter((charge) => charge.paidAt && monthKey(charge.paidAt) === month);
  const bars = byMonth(charges.map((charge) => ({ when: charge.paidAt, value: charge.value })));

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]">
        <StatCard
          label="Recebido neste mês"
          value={formatCurrency(total(received.map((charge) => charge.value)))}
          hint={count(received, "cobrança", "cobranças")}
          href="/dashboard/cobrancas"
        />
        <StatCard
          label="A receber"
          value={formatCurrency(total(open.map((charge) => charge.value)))}
          hint={count(open, "cobrança", "cobranças")}
          href="/dashboard/cobrancas"
        />
        <StatCard
          label="Em atraso"
          value={formatCurrency(total(late.map((charge) => charge.value)))}
          hint={count(late, "cobrança", "cobranças")}
          href="/dashboard/cobrancas"
        />
      </div>
      {bars && (
        <Panel title="Recebido por mês">
          <Bars items={bars} />
        </Panel>
      )}
    </>
  );
}

function Tickets({ kind, tickets }: { kind: BoardKind; tickets: Ticket[] }) {
  const { done, title } = BOARDS[kind];
  const finished = tickets.filter((ticket) => ticket.stage === done);
  // "Recusado" vem depois do aprovado: não conta como em andamento.
  const open = tickets.filter((ticket) => ticket.stage < done);
  const bars = byMonth(finished.map((ticket) => ({ when: ticket.createdAt, value: ticket.value })));

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]">
        <StatCard
          label={`${title}: concluídos`}
          value={formatCurrency(total(finished.map((ticket) => ticket.value)))}
          hint={count(finished, "registro", "registros")}
          href={`/dashboard/${kind}`}
        />
        <StatCard
          label={`${title}: em andamento`}
          value={formatCurrency(total(open.map((ticket) => ticket.value)))}
          hint={count(open, "registro", "registros")}
          href={`/dashboard/${kind}`}
        />
      </div>
      {bars && (
        <Panel title="Concluídos, pelo mês em que foram abertos">
          <Bars items={bars} />
        </Panel>
      )}
    </>
  );
}
