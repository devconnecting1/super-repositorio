"use client";

import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useRef, useState } from "react";

import type { ChatMessage, ChatStatus } from "./realtime-chat";

/**
 * Mensagens em tempo real pelo canal `chat:<sala>` do Supabase. O canal não guarda histórico: para isso, grave
 * também numa tabela. O canal é privado por padrão: crie no Supabase a política de acesso em
 * `realtime.messages`. Com `isPrivate: false`, qualquer pessoa com a chave pública entra na sala.
 *
 * `const chat = useSupabaseChat(supabase, "atendimento-42", { id: user.id, name: "Marina" });`
 * `<RealtimeChat messages={chat.messages} status={chat.status} onSend={chat.send} currentUserId={user.id} />`
 */
export function useSupabaseChat(
  client: SupabaseClient,
  room: string,
  me: { id: string; name: string },
  { isPrivate = true }: { isPrivate?: boolean } = {},
) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<ChatStatus>("conectando");
  const channelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    const topic = `chat:${room}`;
    let channel: RealtimeChannel | null = null;
    let stopped = false;

    async function connect() {
      // Um canal com o mesmo nome que ainda está saindo seria reaproveitado e nunca conectaria.
      const old = client.getChannels().find((item) => item.topic === `realtime:${topic}`);
      if (old) await client.removeChannel(old);
      if (stopped) return;
      channel = client.channel(topic, { config: { private: isPrivate, broadcast: { self: false } } });
      channelRef.current = channel;
      channel
        .on("broadcast", { event: "message" }, ({ payload }) => {
          setMessages((current) => [...current, payload as ChatMessage]);
        })
        .subscribe((state) => {
          if (stopped) return;
          setStatus(state === "SUBSCRIBED" ? "online" : state === "CLOSED" ? "conectando" : "erro");
        });
    }

    // Espera um instante, para o modo estrito do React não abrir o canal duas vezes.
    const timer = setTimeout(() => void connect(), 0);
    return () => {
      stopped = true;
      clearTimeout(timer);
      channelRef.current = null;
      if (channel) void client.removeChannel(channel);
      setMessages([]);
      setStatus("conectando");
    };
  }, [client, room, isPrivate]);

  async function send(text: string) {
    const message: ChatMessage = {
      id: crypto.randomUUID(),
      authorId: me.id,
      author: me.name,
      text,
      sentAt: new Date().toISOString(),
    };
    const result = await channelRef.current?.send({ type: "broadcast", event: "message", payload: message });
    if (result !== "ok") throw new Error("A mensagem não foi enviada.");
    setMessages((current) => [...current, message]);
  }

  return { messages, send, status };
}
