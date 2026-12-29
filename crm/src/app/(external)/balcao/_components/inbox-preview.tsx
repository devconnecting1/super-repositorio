import { cn } from "cn";
import {
  Camera,
  Clock,
  type LucideIcon,
  Mail,
  MessageCircle,
  SendHorizontal,
  ShoppingBag,
  StickyNote,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

// Ilustração parada de um produto que ainda não existe: nomes e mensagens são fictícios.
type Conversation = {
  name: string;
  channel: string;
  icon: LucideIcon;
  text: string;
  time: string;
  status: string;
  waiting?: boolean;
  selected?: boolean;
};

const CONVERSATIONS: Conversation[] = [
  {
    name: "Camila Rocha",
    channel: "WhatsApp",
    icon: MessageCircle,
    text: "Pode ser às 10h, perfeito.",
    time: "agora",
    status: "Com Marina",
    selected: true,
  },
  {
    name: "Rafael Moreira",
    channel: "Instagram",
    icon: Camera,
    text: "Quanto fica um ensaio de produto?",
    time: "12 min",
    status: "Sem resposta",
    waiting: true,
  },
  {
    name: "Juliana Castro",
    channel: "E-mail",
    icon: Mail,
    text: "Segue o comprovante do sinal.",
    time: "1 h",
    status: "Resolvida",
  },
  {
    name: "Pedro Nunes",
    channel: "Mercado Livre",
    icon: ShoppingBag,
    text: "Vocês têm na cor preta?",
    time: "3 h",
    status: "Sem resposta",
    waiting: true,
  },
];

const bubble = "max-w-[85%] rounded-lg px-3 py-2 text-sm leading-6";

export function InboxPreview() {
  return (
    <figure className="flex flex-col gap-2">
      <Card className="gap-0 overflow-hidden rounded-xl py-0 select-none">
        <div className="flex h-11 items-center justify-between gap-3 border-b px-4">
          <p className="truncate text-sm font-medium">Estúdio Ipê</p>
          <p className="text-muted-foreground text-xs">2 sem resposta</p>
        </div>
        <div className="grid sm:grid-cols-[13rem_1fr]">
          <ul className="divide-y border-b sm:border-r sm:border-b-0">
            {CONVERSATIONS.map((conversation) => (
              <li
                key={conversation.name}
                className={cn("flex gap-2.5 px-3 py-2.5", conversation.selected && "bg-muted")}
              >
                <span className="bg-background flex size-7 shrink-0 items-center justify-center rounded-md border">
                  <conversation.icon aria-hidden className="size-3.5" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-sm font-medium">{conversation.name}</p>
                    <span className="text-muted-foreground shrink-0 text-xs">{conversation.time}</span>
                  </div>
                  <p className="text-muted-foreground truncate text-xs">{conversation.text}</p>
                  <div className="flex items-center gap-1.5">
                    <span className="sr-only">{conversation.channel}. </span>
                    <Badge variant={conversation.waiting ? "destructive" : "secondary"}>{conversation.status}</Badge>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex min-w-0 flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2">
              <p className="text-sm font-medium">Camila Rocha · WhatsApp</p>
              <p className="text-muted-foreground flex items-center gap-1 text-xs">
                <Clock aria-hidden className="size-3.5" />
                23 h para responder
              </p>
            </div>
            <div className="flex flex-col gap-2 p-4">
              <p className={cn(bubble, "bg-muted self-start")}>
                Oi! Vocês atendem no sábado? Queria remarcar o meu ensaio.
              </p>
              <p className={cn(bubble, "bg-primary text-primary-foreground self-end")}>
                Atendemos sim, das 9h às 13h. Pode ser às 10h?
              </p>
              <p className={cn(bubble, "bg-muted self-start")}>Pode ser às 10h, perfeito.</p>
              <p className="text-muted-foreground flex items-start gap-1.5 rounded-lg border border-dashed px-3 py-2 text-xs leading-5">
                <StickyNote aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                Nota para a equipe: cliente desde março. Ensaio anotado para sábado, 10h.
              </p>
            </div>
            <div className="mt-auto flex items-center gap-2 border-t p-3">
              <span className="text-muted-foreground bg-background flex-1 truncate rounded-md border px-3 py-1.5 text-sm">
                Escreva uma resposta
              </span>
              <span className="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-md">
                <SendHorizontal aria-hidden className="size-4" />
              </span>
            </div>
          </div>
        </div>
      </Card>
      <figcaption className="text-muted-foreground text-xs">
        Ilustração de como a caixa de entrada vai ficar. Nomes e mensagens de exemplo.
      </figcaption>
    </figure>
  );
}
