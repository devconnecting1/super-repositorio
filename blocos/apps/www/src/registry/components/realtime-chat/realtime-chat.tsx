"use client";

import { Bubble, BubbleContent } from "@blocos/blocks-ui/components/bubble";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@blocos/blocks-ui/components/input-group";
import { Marker, MarkerContent } from "@blocos/blocks-ui/components/marker";
import { Message, MessageContent, MessageFooter, MessageHeader } from "@blocos/blocks-ui/components/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@blocos/blocks-ui/components/message-scroller";
import { cn } from "cn";
import { ArrowDownIcon, SendIcon } from "lucide-react";
import { Fragment, useState, type FormEvent, type KeyboardEvent } from "react";

export type ChatMessage = {
  id: string;
  authorId: string;
  author: string;
  text: string;
  /** Data e hora no formato ISO, como `new Date().toISOString()`. */
  sentAt: string;
};

export type ChatStatus = "conectando" | "online" | "erro";

export type RealtimeChatProps = {
  messages: ChatMessage[];
  currentUserId: string;
  onSend: (text: string) => void | Promise<void>;
  status?: ChatStatus;
  title?: string;
  /** Classe com a altura da janela. Padrão: `h-96`. */
  className?: string;
};

const statusText = { conectando: "Conectando", online: "Online", erro: "Sem conexão" };
const statusColor = { conectando: "bg-amber-500", online: "bg-emerald-500", erro: "bg-destructive" };

const day = (value: string) => new Date(value).toLocaleDateString("pt-BR", { day: "numeric", month: "long" });
const time = (value: string) => new Date(value).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

export function RealtimeChat({
  messages,
  currentUserId,
  onSend,
  status = "online",
  title = "Conversa",
  className,
}: RealtimeChatProps) {
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function send(event?: FormEvent) {
    event?.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setError("");
    try {
      await onSend(text);
      setDraft("");
    } catch {
      setError("A mensagem não foi enviada. Tente de novo.");
    } finally {
      setSending(false);
    }
  }

  function keyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send();
    }
  }

  return (
    <section
      data-slot="realtime-chat"
      aria-label={title}
      className={cn("flex h-96 w-full min-w-0 flex-col overflow-hidden rounded-xl border bg-card", className)}
    >
      <header className="flex items-center justify-between gap-3 border-b px-4 py-2.5">
        <h2 className="truncate text-sm font-medium">{title}</h2>
        <p role="status" className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
          <span aria-hidden="true" className={cn("size-2 rounded-full", statusColor[status])} />
          {statusText[status]}
        </p>
      </header>
      <div className="min-h-0 flex-1">
        <MessageScrollerProvider>
          <MessageScroller>
            <MessageScrollerViewport aria-label={`Mensagens: ${title}`}>
              <MessageScrollerContent className="gap-3 p-4">
                {messages.length === 0 && (
                  <p className="m-auto text-sm text-muted-foreground">Nenhuma mensagem ainda.</p>
                )}
                {messages.map((message, index) => {
                  const mine = message.authorId === currentUserId;
                  const newDay = index === 0 || day(messages[index - 1]!.sentAt) !== day(message.sentAt);
                  return (
                    <Fragment key={message.id}>
                      {newDay && (
                        <Marker variant="separator">
                          <MarkerContent>
                            <span suppressHydrationWarning>{day(message.sentAt)}</span>
                          </MarkerContent>
                        </Marker>
                      )}
                      <MessageScrollerItem messageId={message.id} scrollAnchor={mine}>
                        <Message align={mine ? "end" : "start"}>
                          <MessageContent>
                            {!mine && <MessageHeader>{message.author}</MessageHeader>}
                            <Bubble variant={mine ? "default" : "muted"} align={mine ? "end" : "start"}>
                              <BubbleContent className="whitespace-pre-wrap">{message.text}</BubbleContent>
                            </Bubble>
                            <MessageFooter>
                              <time dateTime={message.sentAt} suppressHydrationWarning>
                                {time(message.sentAt)}
                              </time>
                            </MessageFooter>
                          </MessageContent>
                        </Message>
                      </MessageScrollerItem>
                    </Fragment>
                  );
                })}
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton>
              <ArrowDownIcon />
              <span className="sr-only">Ir para a última mensagem</span>
            </MessageScrollerButton>
          </MessageScroller>
        </MessageScrollerProvider>
      </div>
      <form onSubmit={send} className="border-t p-2">
        {error && (
          <p role="alert" className="px-2 pb-1 text-xs text-destructive">
            {error}
          </p>
        )}
        <InputGroup>
          <InputGroupTextarea
            aria-label="Mensagem"
            placeholder="Escreva a mensagem"
            rows={1}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={keyDown}
            className="max-h-24 min-h-9"
          />
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              type="submit"
              size="icon-sm"
              variant="default"
              aria-label="Enviar"
              disabled={!draft.trim() || sending}
            >
              <SendIcon />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </form>
    </section>
  );
}
