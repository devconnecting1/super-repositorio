"use client";

import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

import type { OnlineUser } from "./online-users";

/**
 * Quem está na sala agora, pela presença do Supabase.
 *
 * O canal é `presence:<sala>` e é privado por padrão: crie no Supabase a política de acesso em `realtime.messages`.
 * Com `isPrivate: false`, qualquer pessoa com a chave pública do projeto entra na sala.
 *
 * `const users = useSupabasePresence(supabase, "ficha-42", { id: user.id, name: "Marina" });`
 */
export function useSupabasePresence(
  client: SupabaseClient,
  room: string,
  me: OnlineUser,
  { isPrivate = true }: { isPrivate?: boolean } = {},
) {
  const [users, setUsers] = useState<OnlineUser[]>([]);
  const { id, name, avatarUrl } = me;

  useEffect(() => {
    const topic = `presence:${room}`;
    let channel: RealtimeChannel | null = null;
    let stopped = false;

    async function connect() {
      // Um canal com o mesmo nome que ainda está saindo seria reaproveitado e nunca conectaria.
      const old = client.getChannels().find((item) => item.topic === `realtime:${topic}`);
      if (old) await client.removeChannel(old);
      if (stopped) return;
      const next = client.channel(topic, { config: { private: isPrivate, presence: { key: id } } });
      channel = next;
      next
        .on("presence", { event: "sync" }, () => {
          const state = next.presenceState<OnlineUser>();
          setUsers(
            Object.values(state).map(([person]) => ({
              id: person!.id,
              name: person!.name,
              avatarUrl: person!.avatarUrl,
            })),
          );
        })
        .subscribe((status) => {
          if (status === "SUBSCRIBED") void next.track({ id, name, avatarUrl });
        });
    }

    // Espera um instante, para o modo estrito do React não abrir o canal duas vezes.
    const timer = setTimeout(() => void connect(), 0);
    return () => {
      stopped = true;
      clearTimeout(timer);
      if (channel) void client.removeChannel(channel);
      setUsers([]);
    };
  }, [client, room, id, name, avatarUrl, isPrivate]);

  return users;
}
