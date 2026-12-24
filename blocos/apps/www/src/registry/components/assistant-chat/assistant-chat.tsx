"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { Textarea } from "@blocos/blocks-ui/components/textarea";
import { cn } from "cn";
import { ArrowUpIcon, LoaderCircleIcon } from "lucide-react";
import { useId, useState } from "react";

export type AssistantCommand = { command: string; description: string };

export type AssistantChatProps = {
  onSend: (message: string) => void;
  commands?: AssistantCommand[];
  loading?: boolean;
  placeholder?: string;
  label?: string;
  className?: string;
};

export function AssistantChat({
  onSend,
  commands = [],
  loading = false,
  placeholder = "Pergunte algo ou digite / para ver os atalhos",
  label = "Mensagem para o assistente",
  className,
}: AssistantChatProps) {
  const [value, setValue] = useState("");
  const [active, setActive] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const listId = useId();
  const matches =
    value.startsWith("/") && !value.includes(" ") ? commands.filter((item) => item.command.startsWith(value)) : [];
  const open = matches.length > 0 && !dismissed;

  function send() {
    if (loading || !value.trim()) return;
    onSend(value.trim());
    setValue("");
  }

  function choose(command: AssistantCommand) {
    setValue(`${command.command} `);
    setActive(0);
  }

  return (
    <div className={cn("relative w-full", className)}>
      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Atalhos"
          className="absolute inset-x-0 bottom-full z-10 mb-2 rounded-xl border bg-popover p-1 shadow-md"
        >
          {matches.map((item, index) => (
            <li
              key={item.command}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              className="flex cursor-pointer gap-3 rounded-lg px-2.5 py-1.5 text-sm aria-selected:bg-muted"
              onPointerEnter={() => setActive(index)}
              onPointerDown={(event) => {
                event.preventDefault();
                choose(item);
              }}
            >
              <span className="font-mono">{item.command}</span>
              <span className="text-muted-foreground">{item.description}</span>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex items-end gap-2 rounded-xl border bg-card p-2 focus-within:ring-3 focus-within:ring-ring/50"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <Textarea
          rows={1}
          aria-label={label}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open ? `${listId}-${active}` : undefined}
          placeholder={placeholder}
          value={value}
          className="max-h-40 min-h-8 resize-none border-0 bg-transparent py-1 focus-visible:ring-0 dark:bg-transparent"
          onChange={(event) => {
            setValue(event.target.value);
            setActive(0);
            setDismissed(false);
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (open && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
              event.preventDefault();
              setActive((active + (event.key === "ArrowDown" ? 1 : matches.length - 1)) % matches.length);
            } else if (open && (event.key === "Enter" || event.key === "Tab") && matches[active]) {
              event.preventDefault();
              choose(matches[active]);
            } else if (open && event.key === "Escape") {
              setDismissed(true);
            } else if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              send();
            }
          }}
        />
        <Button type="submit" size="icon" aria-label="Enviar" disabled={loading || !value.trim()}>
          {loading ? <LoaderCircleIcon className="animate-spin" /> : <ArrowUpIcon />}
        </Button>
      </form>
    </div>
  );
}
