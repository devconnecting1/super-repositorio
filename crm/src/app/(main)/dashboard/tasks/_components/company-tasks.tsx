"use client";

import { type FormEvent, useRef, useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { cn } from "cn";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { daysBetween, formatDay } from "@/lib/brazil-date";
import { useQuickCreate } from "@/lib/use-quick-create.client";
import { useSave } from "@/lib/use-save.client";
import { addTask, deleteTask, setTaskDone } from "@/server/data-actions";

import { RowActions } from "../../_components/row-actions";
import { EmptyList, PageTitle } from "../../_components/stats";
import type { Task } from "./company-data";

const FILTERS = [
  { id: "open", name: "Pendentes" },
  { id: "done", name: "Concluídas" },
] as const;

type Filter = (typeof FILTERS)[number]["id"];

/** As pendentes primeiro pelo prazo; as concluídas, pelas mais recentes. */
function sorted(tasks: Task[], filter: Filter) {
  if (filter === "done") {
    return tasks.filter((task) => task.doneAt).sort((a, b) => (b.doneAt ?? "").localeCompare(a.doneAt ?? ""));
  }
  return tasks.filter((task) => !task.doneAt).sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999"));
}

export function CompanyTasks({
  tasks: saved,
  people = {},
  today,
  demo = false,
}: {
  tasks: Task[];
  /** Nome de cada pessoa, para as tarefas que são o próximo passo de alguém. */
  people?: Record<string, string>;
  today: string;
  /** Modo apresentação: as mudanças ficam só na tela. */
  demo?: boolean;
}) {
  const [filter, setFilter] = useState<Filter>("open");
  const { saving, run } = useSave();
  const [samples, setSamples] = useState(saved);
  const tasks = demo ? samples : saved;
  const visible = sorted(tasks, filter);
  const router = useRouter();

  /** Concluiu o passo de alguém: é a hora de marcar o seguinte. */
  function askNext(task: Task) {
    const name = task.clientId ? people[task.clientId] : undefined;
    if (!name) return;
    toast.success(`Feito. Qual é o próximo passo com ${name}?`, {
      action: { label: "Abrir ficha", onClick: () => router.push(`/dashboard/clientes/${task.clientId}`) },
    });
  }

  function toggle(task: Task, done: boolean) {
    if (!demo) {
      return run(
        () => setTaskDone({ id: task.id, done }),
        () => done && askNext(task),
      );
    }
    const doneAt = done ? new Date().toISOString() : undefined;
    setSamples((list) => list.map((item) => (item.id === task.id ? { ...item, doneAt } : item)));
  }

  function remove(task: Task) {
    if (!demo) return run(() => deleteTask(task.id));
    setSamples((list) => list.filter((item) => item.id !== task.id));
  }

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageTitle
        title="Tarefas"
        description={`O que precisa ser feito, com prazo. ${demo ? "Nada é salvo." : "Salvo na conta da sua empresa."}`}
      />
      <NewTask
        onDemo={
          demo ? (task) => setSamples((list) => [{ ...task, id: `nova-${list.length + 1}` }, ...list]) : undefined
        }
      />

      <div className="flex gap-2">
        {FILTERS.map((item) => (
          <Button
            key={item.id}
            size="sm"
            variant={filter === item.id ? "default" : "outline"}
            aria-pressed={filter === item.id}
            onClick={() => setFilter(item.id)}
          >
            {item.name}
            <span className="tabular-nums">{sorted(tasks, item.id).length}</span>
          </Button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyList>
          {filter === "open" ? "Nada pendente. Anote a próxima tarefa acima." : "Nenhuma tarefa concluída ainda."}
        </EmptyList>
      ) : (
        <ul className="bg-card divide-y rounded-lg border">
          {visible.map((task) => (
            <li key={task.id} className="flex items-center gap-3 p-3">
              <Checkbox
                checked={Boolean(task.doneAt)}
                disabled={saving}
                aria-label={task.doneAt ? `Reabrir ${task.title}` : `Concluir ${task.title}`}
                onCheckedChange={(checked) => toggle(task, checked === true)}
              />
              <div className="min-w-0 flex-1">
                <p className={cn("text-sm", task.doneAt && "text-muted-foreground line-through")}>{task.title}</p>
                {task.clientId && people[task.clientId] && (
                  <Link
                    href={`/dashboard/clientes/${task.clientId}`}
                    prefetch={false}
                    className="text-muted-foreground text-xs underline underline-offset-4"
                  >
                    {people[task.clientId]}
                  </Link>
                )}
              </div>
              {task.due && <Due due={task.due} today={today} done={Boolean(task.doneAt)} />}
              <RowActions label={task.title} disabled={saving} onDelete={() => remove(task)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Due({ due, today, done }: { due: string; today: string; done: boolean }) {
  const days = daysBetween(today, due);
  if (done) return <span className="text-muted-foreground text-xs">{formatDay(due)}</span>;
  if (days < 0) return <Badge variant="destructive">Atrasada · {formatDay(due)}</Badge>;
  return <Badge variant="secondary">{days === 0 ? "Hoje" : formatDay(due)}</Badge>;
}

function NewTask({ onDemo }: { onDemo?: (task: { title: string; due?: string }) => void }) {
  const [titleError, setTitleError] = useState(false);
  const title = useRef<HTMLInputElement>(null);
  const { saving, run } = useSave();
  useQuickCreate(() => title.current?.focus());

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const text = String(data.get("title") ?? "").trim();
    const due = String(data.get("due") ?? "");
    if (!text) {
      setTitleError(true);
      return;
    }
    setTitleError(false);
    if (onDemo) {
      onDemo({ title: text, due: due || undefined });
      return form.reset();
    }
    run(
      () => addTask({ title: text, due: due || undefined }),
      () => form.reset(),
    );
  }

  return (
    <form noValidate onSubmit={submit}>
      <FieldGroup className="gap-3 sm:flex-row sm:items-end">
        <Field className="gap-1.5 sm:flex-1" data-invalid={titleError}>
          <FieldLabel htmlFor="task-title">Nova tarefa</FieldLabel>
          <Input
            ref={title}
            id="task-title"
            name="title"
            maxLength={160}
            autoComplete="off"
            placeholder="Ligar para o proprietário"
            aria-invalid={titleError}
          />
          {titleError && <FieldError>Escreva a tarefa.</FieldError>}
        </Field>
        <Field className="gap-1.5 sm:w-44">
          <FieldLabel htmlFor="task-due">Prazo (opcional)</FieldLabel>
          <Input id="task-due" name="due" type="date" />
        </Field>
        <Button type="submit" className="self-start sm:self-end" disabled={saving}>
          <Plus aria-hidden data-icon="inline-start" />
          {saving ? "Salvando..." : "Adicionar"}
        </Button>
      </FieldGroup>
    </form>
  );
}
