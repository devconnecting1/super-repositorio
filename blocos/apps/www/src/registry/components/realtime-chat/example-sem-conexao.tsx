"use client";

import { RealtimeChat } from "./realtime-chat";

export default function Example() {
  return (
    <RealtimeChat
      title="Atendimento novo"
      currentUserId="eu"
      messages={[]}
      status="erro"
      className="h-72"
      onSend={() => Promise.reject(new Error("sem conexão"))}
    />
  );
}
