"use client";

import { Trace, TraceIcon, TraceLine, TraceTitle } from "@blocos/blocks-ui/components/trace";
import { CalendarIcon, PenLineIcon, SearchIcon } from "lucide-react";
import { useState } from "react";

import { OnlineUsers } from "@/registry/components/online-users/online-users";
import { RealtimeChat, type ChatMessage } from "@/registry/components/realtime-chat/realtime-chat";

const inicio: ChatMessage[] = [
  {
    id: "1",
    authorId: "cliente",
    author: "Rafael Nunes",
    text: "Vocês têm sala comercial no Centro?",
    sentAt: "2026-12-24T12:00:00Z",
  },
  {
    id: "2",
    authorId: "eu",
    author: "Estúdio Ipê",
    text: "Temos a Loja 2. Quer visitar?",
    sentAt: "2026-12-24T12:02:00Z",
  },
  {
    id: "3",
    authorId: "cliente",
    author: "Rafael Nunes",
    text: "Quero. Pode ser quinta?",
    sentAt: "2026-12-24T12:03:00Z",
  },
];

export default function Example() {
  const [mensagens, setMensagens] = useState(inicio);

  return (
    <div className="grid w-full gap-4 lg:grid-cols-[minmax(0,1fr)_16rem]">
      <RealtimeChat
        title="Rafael Nunes"
        currentUserId="eu"
        messages={mensagens}
        onSend={(texto) => {
          setMensagens((atuais) => [
            ...atuais,
            {
              id: `${atuais.length + 1}`,
              authorId: "eu",
              author: "Estúdio Ipê",
              text: texto,
              sentAt: new Date().toISOString(),
            },
          ]);
        }}
      />
      <aside className="flex flex-col gap-4 rounded-xl border bg-card p-4">
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">Na conversa</h3>
          <OnlineUsers
            users={[
              { id: "1", name: "Marina Duarte" },
              { id: "2", name: "Caio Ferraz" },
            ]}
          />
        </div>
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">O que o assistente fez</h3>
          <Trace>
            <TraceLine>
              <TraceIcon>
                <SearchIcon />
              </TraceIcon>
              <TraceTitle>Procurou salas no Centro</TraceTitle>
            </TraceLine>
            <TraceLine>
              <TraceIcon>
                <CalendarIcon />
              </TraceIcon>
              <TraceTitle>Viu a agenda de quinta</TraceTitle>
            </TraceLine>
            <TraceLine status="running">
              <TraceIcon>
                <PenLineIcon />
              </TraceIcon>
              <TraceTitle>Sugerindo horários</TraceTitle>
            </TraceLine>
          </Trace>
        </div>
      </aside>
    </div>
  );
}
