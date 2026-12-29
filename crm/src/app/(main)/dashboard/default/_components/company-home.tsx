import Link from "next/link";

import { Circle, CircleCheck, HardDrive, TriangleAlert } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Account } from "@/lib/account-context.client";
import { brazilDay, formatDay, formatWhen, todayInBrazil } from "@/lib/brazil-date";
import { nearFull } from "@/lib/limits";
import { modulesOf } from "@/lib/modules-of";
import { companySegment, stageBars } from "@/lib/pipeline";
import { USAGE_PATH } from "@/lib/settings";
import { sizeText } from "@/lib/storage";
import { todayItems } from "@/lib/today";
import { formatCurrency } from "@/lib/utils";
import { companyData } from "@/server/company-data";
import { getSession } from "@/server/session";
import { listTeam } from "@/server/team";
import { getPlanUsage, type PlanUsage } from "@/server/usage";

import type { BoardKind } from "../../_components/board/data";
import type { RecordItem } from "../../_components/records/data";
import { Bars, PageTitle, StatCard } from "../../_components/stats";
import { TodayCard } from "./today-card";

const BOARDS: BoardKind[] = ["pedidos", "orcamentos", "ordens", "chamados"];
const BOARD_NAMES: Record<BoardKind, string> = {
  pedidos: "Pedidos em aberto",
  orcamentos: "Orçamentos em aberto",
  ordens: "Ordens em aberto",
  chamados: "Chamados em aberto",
};

/** O resumo do dia com o que a empresa cadastrou. */
export async function CompanyHome({ account }: { account: Account }) {
  const segment = companySegment(account.segment, account);
  // inSegment é o que o ramo tem; has, o que a empresa deixou ligado. Módulo desligado não aparece aqui.
  const inSegment = modulesOf(account.segment, account.teamSize);
  const has = modulesOf(account.segment, account.teamSize, account.hiddenModules, account.products);
  const agenda = inSegment("/dashboard/visitas") ? "visitas" : "atendimentos";
  const agendaOn = !inSegment(`/dashboard/${agenda}`) || has(`/dashboard/${agenda}`);
  const tasksOn = has("/dashboard/tasks");
  const funnelOn = has("/dashboard/crm");
  const calendarOn = has("/dashboard/calendar");
  const deadlinesOn = has("/dashboard/prazos");
  const appointmentsOn = agendaOn && (calendarOn || has(`/dashboard/${agenda}`));
  const board = BOARDS.find((kind) => has(`/dashboard/${kind}`));

  const [data, session] = await Promise.all([companyData(), getSession()]);
  const [clients, events, tasks, homes, contracts, charges, tickets, team, deadlines, usage] = await Promise.all([
    data.listPeople(),
    agendaOn ? data.listEvents(agenda) : null,
    data.listTasks(),
    has("/dashboard/imoveis") ? data.listRecords("imoveis") : null,
    has("/dashboard/contratos") ? data.listRecords("contratos") : null,
    has("/dashboard/cobrancas") ? data.listCharges() : null,
    board ? data.listTickets(board) : null,
    listTeam(),
    deadlinesOn ? data.listRecords("prazos") : null,
    session ? getPlanUsage(session) : null,
  ]);

  const today = todayInBrazil();
  const now = Date.now();
  const people = clients ?? [];
  const upcoming = (events ?? [])
    .filter((event) => new Date(event.start).getTime() >= now)
    .sort((a, b) => a.start.localeCompare(b.start));
  const nextWeek = upcoming.filter((event) => new Date(event.start).getTime() <= now + 7 * 86_400_000);
  const openTasks = (tasks ?? [])
    .filter((task) => !task.doneAt)
    .sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999"));
  // O que é de hoje ou atrasou fica no resumo; os cartões de baixo mostram o que vem depois.
  const later = upcoming.filter((event) => brazilDay(event.start) > today);
  const laterTasks = openTasks.filter((task) => !task.due || task.due > today);
  // Quem não fechou não conta como em andamento.
  const active = people.filter((person) => !person.lostOn);
  const firstStage = segment.stages[0];
  const last = segment.stages.at(-1);
  const agendaPath = has(`/dashboard/${agenda}`) ? `/dashboard/${agenda}` : "/dashboard/calendar";
  const todo = todayItems({
    people,
    // Sem o módulo Tarefas, fica só o próximo passo de cada pessoa, que é da ficha dela.
    tasks: (tasks ?? []).filter((task) => tasksOn || task.clientId),
    events: events ?? [],
    agenda,
    charges: charges ?? [],
    finalStage: last,
    today,
    deadlines: deadlines ?? [],
  });
  const openDeadlines = (deadlines ?? []).filter((item) => item.status !== "Cumprido");

  const startHere = [
    ...(homes
      ? [{ done: homes.length > 0, text: "Cadastre o primeiro imóvel", href: "/dashboard/imoveis?novo=1" }]
      : []),
    {
      done: people.length > 0,
      text: `Cadastre o primeiro ${segment.contact}`,
      href: "/dashboard/clientes?novo=1",
    },
    ...(has("/dashboard/visitas")
      ? [{ done: (events ?? []).length > 0, text: "Marque a primeira visita", href: "/dashboard/visitas?novo=1" }]
      : []),
    ...(tasksOn ? [{ done: (tasks ?? []).length > 0, text: "Anote uma tarefa", href: "/dashboard/tasks?novo=1" }] : []),
  ];

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageTitle
        title={account.company}
        description={`Hoje é ${formatDay(today)}. ${account.presentation ? "Dados de exemplo." : "Tudo aqui vem dos seus cadastros."}`}
      />

      <DeadlineAlert deadlines={openDeadlines} />

      <StorageAlert usage={usage} />

      {startHere.some((step) => !step.done) && (
        <Card>
          <CardHeader>
            <CardTitle>Comece por aqui</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-2">
              {startHere.map((step) => (
                <li key={step.href} className="flex items-center gap-2 text-sm">
                  {step.done ? (
                    <CircleCheck aria-label="Feito" className="text-primary size-4 shrink-0" />
                  ) : (
                    <Circle aria-label="A fazer" className="text-muted-foreground size-4 shrink-0" />
                  )}
                  {step.done ? (
                    <span className="text-muted-foreground line-through">{step.text}</span>
                  ) : (
                    <Link href={step.href} prefetch={false} className="underline underline-offset-4">
                      {step.text}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {(people.length > 0 || todo.length > 0) && (
        <TodayCard
          items={todo}
          team={team}
          segmentId={segment.id}
          agendaPath={agendaPath}
          demo={Boolean(account.presentation)}
        />
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]">
        <StatCard
          label={`${segment.contact[0].toUpperCase()}${segment.contact.slice(1)}s em andamento`}
          value={String(active.filter((person) => person.stage !== last).length)}
          hint={`${active.filter((person) => person.stage === firstStage).length} em ${firstStage}`}
          href={funnelOn ? "/dashboard/crm" : "/dashboard/clientes"}
        />
        {homes && (
          <StatCard
            label="Imóveis disponíveis"
            value={String(homes.filter((home) => home.status === "Disponível").length)}
            hint={`de ${homes.length} cadastrados`}
            href="/dashboard/imoveis"
          />
        )}
        {agendaOn && has(`/dashboard/${agenda}`) && (
          <StatCard
            label={agenda === "visitas" ? "Visitas em 7 dias" : "Atendimentos em 7 dias"}
            value={String(nextWeek.length)}
            hint={upcoming[0] ? `A seguir: ${formatWhen(upcoming[0].start)}` : "Nada marcado"}
            href={`/dashboard/${agenda}`}
          />
        )}
        {contracts && (
          <StatCard
            label="Contratos ativos"
            value={String(contracts.filter((item) => item.status === "Ativo").length)}
            hint={`${formatCurrency(sum(contracts.filter((item) => item.status === "Ativo" && item.deal === "aluguel")))} de aluguel por mês`}
            href="/dashboard/contratos"
          />
        )}
        {charges && (
          <StatCard
            label="A receber"
            value={formatCurrency(charges.filter((charge) => !charge.paid).reduce((total, c) => total + c.value, 0))}
            hint={`${charges.filter((charge) => !charge.paid && charge.dueInDays < 0).length} em atraso`}
            href="/dashboard/cobrancas"
          />
        )}
        {board && tickets && (
          <StatCard
            label={BOARD_NAMES[board]}
            value={String(tickets.filter((ticket) => ticket.stage < 3).length)}
            href={`/dashboard/${board}`}
          />
        )}
        {deadlinesOn && (
          <StatCard
            label="Prazos a cumprir"
            value={String(openDeadlines.length)}
            hint={lateText(openDeadlines.filter((item) => (item.dueInDays ?? 0) < 0).length, "vencido", "vencidos")}
            href="/dashboard/prazos"
          />
        )}
        {tasksOn && (
          <StatCard
            label="Tarefas pendentes"
            value={String(openTasks.length)}
            hint={lateText(openTasks.filter((task) => task.due && task.due < today).length, "atrasada", "atrasadas")}
            href="/dashboard/tasks"
          />
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {appointmentsOn && (
          <Card>
            <CardHeader>
              <CardTitle>Próximos compromissos</CardTitle>
              <CardAction>
                <Button asChild size="sm" variant="ghost">
                  <Link href={calendarOn ? "/dashboard/calendar" : agendaPath} prefetch={false}>
                    Ver agenda
                  </Link>
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              {later.length === 0 ? (
                <p className="text-muted-foreground text-sm">Nada marcado para os próximos dias.</p>
              ) : (
                <ul className="divide-y">
                  {later.slice(0, 5).map((event) => (
                    <li key={event.id} className="flex flex-col py-2 first:pt-0 last:pb-0">
                      <span className="text-sm">
                        {event.person} · {event.subject}
                      </span>
                      <span className="text-muted-foreground text-xs">{formatWhen(event.start)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        )}

        {tasksOn && (
          <Card>
            <CardHeader>
              <CardTitle>Próximas tarefas</CardTitle>
              <CardAction>
                <Button asChild size="sm" variant="ghost">
                  <Link href="/dashboard/tasks" prefetch={false}>
                    Ver todas
                  </Link>
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              {laterTasks.length === 0 ? (
                <p className="text-muted-foreground text-sm">Nada para os próximos dias.</p>
              ) : (
                <ul className="divide-y">
                  {laterTasks.slice(0, 5).map((task) => (
                    <li key={task.id} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                      <span className="min-w-0 truncate text-sm">{task.title}</span>
                      {task.due && <span className="text-muted-foreground text-xs">{formatDay(task.due)}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {funnelOn && people.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>{segment.funnel ?? "Funil de vendas"}</CardTitle>
            <CardAction>
              <Button asChild size="sm" variant="ghost">
                <Link href="/dashboard/crm" prefetch={false}>
                  Abrir funil
                </Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            <Bars items={stageBars(segment.stages, active)} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

/** O aviso no alto da tela quando há prazo vencido, vencendo hoje ou amanhã. */
function DeadlineAlert({ deadlines }: { deadlines: RecordItem[] }) {
  const count = (match: (days: number) => boolean) =>
    deadlines.filter((item) => item.dueInDays !== undefined && match(item.dueInDays)).length;
  const late = count((days) => days < 0);
  const today = count((days) => days === 0);
  const tomorrow = count((days) => days === 1);
  const parts = [
    late > 0 && `${late} ${late > 1 ? "prazos vencidos" : "prazo vencido"}`,
    today > 0 && `${today} ${today > 1 ? "vencem" : "vence"} hoje`,
    tomorrow > 0 && `${tomorrow} ${tomorrow > 1 ? "vencem" : "vence"} amanhã`,
  ].filter(Boolean);
  if (parts.length === 0) return null;

  return (
    <Alert variant={late > 0 || today > 0 ? "destructive" : "default"}>
      <TriangleAlert aria-hidden />
      <AlertTitle>Atenção aos prazos</AlertTitle>
      <AlertDescription>
        {parts.join(" · ")}.{" "}
        <Link href="/dashboard/prazos" prefetch={false}>
          Ver os prazos
        </Link>
      </AlertDescription>
    </Alert>
  );
}

/** Aparece a partir de 80% do espaço do plano; antes disso, o número fica só em Uso do plano. */
function StorageAlert({ usage }: { usage: PlanUsage | null }) {
  if (!usage || usage.storage_total === null || !nearFull(usage.storage_used, usage.storage_total)) return null;
  const full = usage.storage_used >= usage.storage_total;

  return (
    <Alert variant={full ? "destructive" : "default"}>
      <HardDrive aria-hidden />
      <AlertTitle>{full ? "O espaço do seu plano encheu" : "O espaço do seu plano está quase cheio"}</AlertTitle>
      <AlertDescription>
        {sizeText(usage.storage_used)} de {sizeText(usage.storage_total)} em fotos e arquivos
        {full ? ", e novos envios ficam bloqueados" : ""}.{" "}
        <Link href={USAGE_PATH} prefetch={false}>
          Ver o uso do plano
        </Link>
      </AlertDescription>
    </Alert>
  );
}

function lateText(late: number, one: string, many: string) {
  return `${late} ${late === 1 ? one : many}`;
}

function sum(items: { value?: number }[]) {
  return items.reduce((total, item) => total + (item.value ?? 0), 0);
}
