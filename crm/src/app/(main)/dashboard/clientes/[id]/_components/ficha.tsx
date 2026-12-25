"use client";

import { useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { ChevronLeft, CircleX, Pencil, RotateCcw } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { SegmentId } from "@/data/segments";
import { useAccount } from "@/lib/account-context.client";
import { brazilDay, daysBetween, formatDay, todayInBrazil } from "@/lib/brazil-date";
import { firstStep, latestDay, situation } from "@/lib/follow-up";
import { lostNote } from "@/lib/lost";
import { companySegment } from "@/lib/pipeline";
import { responsibleName, type TeamMember } from "@/lib/team";
import { useSave } from "@/lib/use-save.client";
import { getInitials } from "@/lib/utils";
import {
  addEvent,
  addNote,
  addTask,
  deleteNote,
  deleteTask,
  markLost,
  moveClient,
  reopenClient,
  setTaskDone,
  updateClient,
} from "@/server/data-actions";

import { LostDialog, type LostValues } from "../../../_components/lost-dialog";
import type { AgendaKind } from "../../../_components/module-agenda/data";
import { WhatsAppMenu } from "../../../_components/whatsapp-menu";
import type { Task } from "../../../tasks/_components/company-data";
import { ClientDialog } from "../../_components/client-dialog";
import { DETAILS } from "../../_components/data";
import { FollowUpBadge } from "../../_components/follow-up-badge";
import { eventStep, type FichaData, type Note } from "./data";
import { History } from "./history";
import { NextStepCard } from "./next-step";

/** "31/01/2026 · há 12 dias", com o número exato, igual ao aviso de parado. */
function contactLabel(day: string) {
  const days = daysBetween(day, todayInBrazil());
  if (days <= 0) return `${formatDay(day)} · hoje`;
  return `${formatDay(day)} · ${days === 1 ? "ontem" : `há ${days} dias`}`;
}

export interface Agenda {
  kind: AgendaKind;
  add: string;
  what: string;
  options?: string[];
  /** Imóveis que ainda recebem visita. */
  subjects: string[];
}

export function Ficha({
  data: saved,
  segmentId,
  agenda,
  team,
  demo,
}: {
  data: FichaData;
  segmentId: SegmentId;
  agenda: Agenda;
  team: TeamMember[];
  /** Modo apresentação: as mudanças ficam só na tela. */
  demo: boolean;
}) {
  const segment = companySegment(segmentId, useAccount());
  const router = useRouter();
  const { saving, run } = useSave();
  const [local, setLocal] = useState(saved);
  const [editing, setEditing] = useState(false);
  const [losing, setLosing] = useState(false);
  const [askNext, setAskNext] = useState(false);
  const data = demo ? local : saved;
  const { person, notes, tasks, events } = data;

  const now = Date.now();
  const open = tasks.filter((task) => !task.doneAt);
  const upcoming = events
    .filter((event) => new Date(event.start).getTime() >= now)
    .sort((a, b) => a.start.localeCompare(b.start));
  const next = firstStep([...open.map(({ title, due }) => ({ title, due })), ...upcoming.map(eventStep)]);
  const lastStepDay = latestDay(...tasks.map((task) => (task.doneAt ? brazilDay(task.doneAt) : undefined)));
  const status = situation({ ...person, next, lastStepDay }, segment.stages.at(-1), todayInBrazil());
  const stages = segment.stages.includes(person.stage) ? segment.stages : [person.stage, ...segment.stages];
  const lastDay = person.lastContactDay;
  const registered = person.createdAt ? formatDay(brazilDay(person.createdAt)) : "Não informado";

  /** Na demonstração, um contato novo também move o último contato. */
  function addLocalNote(note: Omit<Note, "id" | "createdAt">) {
    setLocal((current) => {
      const added = { ...note, id: `novo-${current.notes.length + 1}`, createdAt: new Date().toISOString() };
      const moved = note.kind !== "anotacao" && note.day > (current.person.lastContactDay ?? "");
      return {
        ...current,
        person: moved ? { ...current.person, lastContactDay: note.day } : current.person,
        notes: [added, ...current.notes],
      };
    });
  }

  function addStep(title: string, due: string | undefined, done: () => void) {
    const finish = () => {
      setAskNext(false);
      done();
    };
    if (!demo) return run(() => addTask({ title, due, clientId: person.id }), finish);
    setLocal((current) => ({
      ...current,
      tasks: [...current.tasks, { id: `novo-${current.tasks.length + 1}`, title, due, clientId: person.id }],
    }));
    finish();
  }

  function completeStep(task: Task) {
    // Só pergunta o próximo quando este era o único que faltava.
    const ask = () => setAskNext(open.length === 1 && upcoming.length === 0);
    if (!demo) return run(() => setTaskDone({ id: task.id, done: true }), ask);
    const doneAt = new Date().toISOString();
    setLocal((current) => ({
      ...current,
      tasks: current.tasks.map((item) => (item.id === task.id ? { ...item, doneAt } : item)),
    }));
    ask();
  }

  function removeStep(task: Task) {
    if (!demo) return run(() => deleteTask(task.id));
    setLocal((current) => ({ ...current, tasks: current.tasks.filter((item) => item.id !== task.id) }));
  }

  function removeNote(note: Note) {
    if (!demo) return run(() => deleteNote(note.id));
    setLocal((current) => ({ ...current, notes: current.notes.filter((item) => item.id !== note.id) }));
  }

  function lose({ reason, detail, closeSteps }: LostValues) {
    if (!demo) {
      return run(
        () => markLost({ id: person.id, reason, detail, closeSteps }),
        () => {
          setLosing(false);
          setAskNext(false);
          router.refresh();
        },
      );
    }
    const day = todayInBrazil();
    const doneAt = new Date().toISOString();
    addLocalNote({ kind: "anotacao", body: lostNote(reason, detail), day });
    setLocal((current) => ({
      ...current,
      person: { ...current.person, lostOn: day, lostReason: reason },
      tasks: closeSteps ? current.tasks.map((task) => ({ ...task, doneAt: task.doneAt ?? doneAt })) : current.tasks,
    }));
    setLosing(false);
    setAskNext(false);
  }

  function reopen() {
    if (!demo) {
      return run(
        () => reopenClient(person.id),
        () => router.refresh(),
      );
    }
    addLocalNote({ kind: "anotacao", body: "Voltou para o funil.", day: todayInBrazil() });
    setLocal((current) => ({ ...current, person: { ...current.person, lostOn: undefined, lostReason: undefined } }));
  }

  function schedule(subject: string, name: string, start: Date, done: () => void) {
    const startsAt = start.toISOString();
    const finish = () => {
      setAskNext(false);
      done();
    };
    if (!demo) {
      return run(
        () => addEvent({ kind: agenda.kind, subject, person: name, startsAt }),
        () => {
          finish();
          router.refresh();
        },
      );
    }
    setLocal((current) => ({
      ...current,
      events: [
        ...current.events,
        { id: `novo-${current.events.length + 1}`, subject, person: name, start: startsAt, agenda: agenda.kind },
      ],
    }));
    finish();
  }

  const details = [
    ["WhatsApp", person.phone || "Não informado"],
    [DETAILS[segment.id].label, person.detail || "Não informado"],
    ["Origem", person.origin || "Não informada"],
    ...(team.length > 1 ? [["Responsável", responsibleName(team, person.responsibleId)]] : []),
    ...(person.lostOn ? [["Não fechou em", `${formatDay(person.lostOn)} · ${person.lostReason ?? ""}`]] : []),
    ["Último contato", lastDay ? contactLabel(lastDay) : person.lastContact],
    ["Cadastrado em", registered],
  ];

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <Link
        href="/dashboard/clientes"
        prefetch={false}
        className="text-muted-foreground hover:text-foreground flex w-fit items-center gap-1 text-sm"
      >
        <ChevronLeft aria-hidden className="size-4" />
        {segment.menu[1]}
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar size="lg">
            <AvatarFallback>{getInitials(person.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <h1 className="text-2xl leading-tight font-normal tracking-tight break-words md:text-3xl">{person.name}</h1>
            <FollowUpBadge situation={status} className="mt-1" />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <NativeSelect
            aria-label="Etapa"
            value={person.stage}
            disabled={saving || Boolean(person.lostOn)}
            onChange={(event) => {
              const stage = event.target.value;
              if (demo) return setLocal((current) => ({ ...current, person: { ...current.person, stage } }));
              run(() => moveClient({ id: person.id, stage }));
            }}
          >
            {stages.map((item) => (
              <NativeSelectOption key={item} value={item}>
                {item}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <WhatsAppMenu name={person.name} phone={person.phone} segmentId={segment.id} size="default" />
          <Button variant="outline" onClick={() => setEditing(true)}>
            <Pencil aria-hidden data-icon="inline-start" />
            Editar
          </Button>
          {person.lostOn ? (
            <Button disabled={saving} onClick={reopen}>
              <RotateCcw aria-hidden data-icon="inline-start" />
              Reabrir
            </Button>
          ) : (
            person.stage !== segment.stages.at(-1) && (
              <Button variant="ghost" onClick={() => setLosing(true)}>
                <CircleX aria-hidden data-icon="inline-start" />
                Não fechou
              </Button>
            )
          )}
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
          {/* Quem não fechou só mostra o próximo passo se ainda sobrou algum marcado. */}
          {(!person.lostOn || open.length + upcoming.length > 0) && (
            <NextStepCard
              person={person}
              segmentId={segment.id}
              agenda={agenda}
              tasks={open}
              events={upcoming}
              sharedName={data.sharedName}
              askNext={askNext}
              demo={demo}
              saving={saving}
              onAdd={addStep}
              onComplete={completeStep}
              onRemove={removeStep}
              onSchedule={schedule}
            />
          )}
          <History
            data={{ person, notes, tasks, events: events.filter((event) => new Date(event.start).getTime() < now) }}
            saving={saving}
            onAdd={(note, done) => {
              if (!demo) return run(() => addNote({ ...note, clientId: person.id }), done);
              addLocalNote(note);
              done();
            }}
            onRemove={removeNote}
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Dados</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="flex flex-col gap-3">
              {details.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-muted-foreground text-xs">{label}</dt>
                  <dd className="text-sm break-words">{value}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      </div>

      {losing && (
        <LostDialog
          name={person.name}
          segmentId={segment.id}
          hasSteps={open.length > 0}
          saving={saving}
          demo={demo}
          onOpenChange={setLosing}
          onConfirm={lose}
        />
      )}

      {editing && (
        <ClientDialog
          open
          onOpenChange={setEditing}
          title={`Editar ${segment.contact}`}
          client={person}
          segment={segment}
          team={team}
          saved={!demo}
          saving={saving}
          onSubmit={(values) => {
            if (!demo) {
              return run(
                () => updateClient({ ...values, id: person.id }),
                () => setEditing(false),
              );
            }
            const { responsibleId, ...changed } = values;
            const patch =
              responsibleId === undefined ? changed : { ...changed, responsibleId: responsibleId ?? undefined };
            setLocal((current) => ({ ...current, person: { ...current.person, ...patch } }));
            setEditing(false);
          }}
        />
      )}
    </div>
  );
}
