"use client";

import { useState } from "react";
import { RealtimeChat, type ChatMessage } from "./realtime-chat";

const inicio: ChatMessage[] = [
  {
    id: "1",
    authorId: "marina",
    author: "Marina Duarte",
    text: "Oi! A visita de quinta está de pé?",
    sentAt: "2026-12-23T12:10:00Z",
  },
  { id: "2", authorId: "eu", author: "Estúdio Ipê", text: "Está sim, às 10h.", sentAt: "2026-12-23T12:12:00Z" },
  {
    id: "3",
    authorId: "marina",
    author: "Marina Duarte",
    text: "Perfeito. Vou levar meu documento.",
    sentAt: "2026-12-24T12:05:00Z",
  },
];

export default function Example() {
  const [mensagens, setMensagens] = useState(inicio);

  return (
    <RealtimeChat
      title="Marina Duarte"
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
  );
}
