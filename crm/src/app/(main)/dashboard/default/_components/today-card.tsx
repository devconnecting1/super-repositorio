"use client";

import { useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  CalendarDays,
  Check,
  CircleCheck,
  Clock,
  ListTodo,
  type LucideIcon,
  MessageCircle,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { SegmentId } from "@/data/segments";
import { useAccount } from "@/lib/account-context.client";
import { brazilClock, formatDay, todayInBrazil } from "@/lib/brazil-date";
import type { TodayGroup, TodayItem } from "@/lib/today";
import { useWhatsAppGuard } from "@/lib/use-presentation.client";
import { useSave } from "@/lib/use-save.client";
import { formatCurrency } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";
import { addNote, setTaskDone } from "@/server/data-actions";

import { agendaEvent, reminderText as eventReminder } from "../../_components/module-agenda/data";
import { WhatsAppMenu } from "../../_components/whatsapp-menu";
import { reminderText as chargeReminder, dueLabel } from "../../cobrancas/_components/data";

const GROUPS: { id: TodayGroup; title: string; summary: (count: number) => string }[] = [
  { id: "atrasado", title: "Atrasado", summary: (count) => `${count} atrasado${count > 1 ? "s" : ""}` },
  { id: "hoje", title: "Para hoje", summary: (count) => `${count} para hoje` },
  { id: "parado", title: "Sem retorno", summary: (count) => `${count} sem retorno` },
];

/** Quantos aparecem em cada grupo antes do "Mostrar mais". */
const VISIBLE = 5;

const CONTACTS = [
  { kind: "whatsapp", name: "Por WhatsApp" },
  { kind: "ligacao", name: "Por ligação" },
  { kind: "pessoalmente", name: "Pessoalmente" },
] as const;

const ICONS: Record<TodayItem["kind"], LucideIcon> = {
  step: ListTodo,
  event: CalendarDays,
  charge: Wallet,
  stale: Clock,
};

const hour = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

/** A lista de quem precisa de atenção hoje, com o que dá para resolver ali mesmo. */
export function TodayCard({
  items,
  segmentId,
  agendaPath,
  demo,
}: {
  items: TodayItem[];
  segmentId: SegmentId;
  agendaPath: string;
  demo: boolean;
}) {
  const [hidden, setHidden] = useState<string[]>([]);
  const [open, setOpen] = useState<TodayGroup[]>([]);
  const pending = items.filter((item) => !hidden.includes(item.key));
  const groups = GROUPS.map((group) => ({ ...group, items: pending.filter((item) => item.group === group.id) })).filter(
    (group) => group.items.length > 0,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Hoje</CardTitle>
        <CardDescription>
          {groups.length > 0
            ? groups.map((group) => group.summary(group.items.length)).join(" · ")
            : "Quem precisa de atenção aparece aqui."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {groups.length === 0 && (
          <p className="text-muted-foreground flex items-center gap-2 text-sm">
            <CircleCheck aria-hidden className="text-primary size-4 shrink-0" />
            Nada pendente para hoje.
          </p>
        )}
        {groups.map((group) => {
          const all = open.includes(group.id);
          const shown = all ? group.items : group.items.slice(0, VISIBLE);
          const rest = group.items.length - shown.length;
          return (
            <section key={group.id} aria-label={group.title}>
              <h3 className="flex items-center gap-2 text-sm font-medium">
                {group.title}
                <Badge variant={group.id === "atrasado" ? "destructive" : "secondary"}>{group.items.length}</Badge>
              </h3>
              <ul className="divide-y">
                {shown.map((item) => (
                  <Row
                    key={item.key}
                    item={item}
                    segmentId={segmentId}
                    agendaPath={agendaPath}
                    demo={demo}
                    onDone={() => setHidden((current) => [...current, item.key])}
                  />
                ))}
              </ul>
              {rest > 0 && (
                <Button variant="link" size="sm" className="px-0" onClick={() => setOpen([...open, group.id])}>
                  Mostrar mais {rest}
                </Button>
              )}
            </section>
          );
        })}
      </CardContent>
    </Card>
  );
}

function Row({
  item,
  segmentId,
  agendaPath,
  demo,
  onDone,
}: {
  item: TodayItem;
  segmentId: SegmentId;
  agendaPath: string;
  demo: boolean;
  onDone: () => void;
}) {
  const account = useAccount();
  const guard = useWhatsAppGuard();
  const router = useRouter();
  const { saving, run } = useSave();
  const Icon = ICONS[item.kind];
  const href = item.personId ? `/dashboard/clientes/${item.personId}` : fallbackPath(item, agendaPath);

  function complete() {
    if (demo || item.kind !== "step" || !item.taskId) return onDone();
    const id = item.taskId;
    run(
      () => setTaskDone({ id, done: true }),
      () => {
        onDone();
        router.refresh();
        const person = item.personId;
        if (!person) return toast.success("Feito.");
        toast.success("Feito.", {
          action: { label: "Próximo passo", onClick: () => router.push(`/dashboard/clientes/${person}`) },
        });
      },
    );
  }

  function contacted(kind: (typeof CONTACTS)[number]["kind"]) {
    if (demo || !item.personId) return onDone();
    const clientId = item.personId;
    run(
      () => addNote({ clientId, kind, body: "Marcado no resumo Hoje.", day: todayInBrazil() }),
      () => {
        onDone();
        router.refresh();
        toast.success("Contato anotado no histórico.");
      },
    );
  }

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
      <Icon aria-hidden className="text-muted-foreground size-4 shrink-0" />
      {/* No celular os botões descem, em vez de espremer o nome. */}
      <div className="min-w-0 grow basis-52">
        <Link href={href} prefetch={false} className="block truncate text-sm font-medium hover:underline">
          {item.name}
        </Link>
        <p
          className={
            item.group === "atrasado" ? "text-destructive text-xs" : "text-muted-foreground text-xs break-words"
          }
        >
          {detail(item)}
        </p>
      </div>
      <div className="ml-7 flex items-center gap-2 sm:ml-0">
        {/* Compromisso e cobrança já têm o texto certo; para o resto a pessoa escolhe a mensagem. */}
        {(item.kind === "event" || item.kind === "charge") && (
          <Button asChild size="sm" variant="outline">
            <a
              href={whatsappLink(reminder(item, account?.company ?? null), item.phone)}
              target="_blank"
              rel="noreferrer"
              onClick={guard}
              aria-label={`${item.kind === "event" ? "Lembrar" : "Cobrar"} ${item.name} no WhatsApp`}
            >
              <MessageCircle aria-hidden data-icon="inline-start" />
              {item.kind === "event" ? "Lembrar" : "Cobrar"}
            </a>
          </Button>
        )}
        {(item.kind === "step" || item.kind === "stale") && item.personId && (
          <WhatsAppMenu name={item.name} phone={item.phone} segmentId={segmentId} />
        )}
        {item.kind === "step" && (demo || item.taskId !== undefined) && (
          <Button size="sm" variant="secondary" disabled={saving} onClick={complete}>
            <Check aria-hidden data-icon="inline-start" />
            Feito
          </Button>
        )}
        {item.kind === "stale" && (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="secondary" disabled={saving}>
                <Check aria-hidden data-icon="inline-start" />
                Já falei
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel>Como foi o contato?</DropdownMenuLabel>
              {CONTACTS.map((contact) => (
                <DropdownMenuItem key={contact.kind} onSelect={() => contacted(contact.kind)}>
                  {contact.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </li>
  );
}

function fallbackPath(item: TodayItem, agendaPath: string) {
  if (item.kind === "event") return agendaPath;
  if (item.kind === "charge") return "/dashboard/cobrancas";
  return "/dashboard/tasks";
}

/** A linha de baixo de cada item: o que é e para quando. */
function detail(item: TodayItem) {
  if (item.kind === "event") return `${hour.format(new Date(item.start))} · ${item.subject}`;
  if (item.kind === "charge") return `${formatCurrency(item.charge.value)} · ${dueLabel(item.charge)}`;
  if (item.kind === "stale") return `Parado há ${item.days} dias · ${item.stage}`;
  const when = item.due === todayInBrazil() ? "para hoje" : `era para ${formatDay(item.due)}`;
  // Tarefa sem pessoa já tem o título em cima.
  return item.name === item.title ? `Tarefa ${when}` : `${item.title} · ${when}`;
}

/** O lembrete que já vai escrito. */
function reminder(item: Extract<TodayItem, { kind: "event" | "charge" }>, company: string | null) {
  if (item.kind === "charge") return chargeReminder(item.charge, company, new Date());
  const event = agendaEvent(item.key, item.subject, item.name, brazilClock(item.start));
  return eventReminder(item.agenda, event, company);
}
