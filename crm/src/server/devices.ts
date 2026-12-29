import { headers } from "next/headers";

import { deviceSummary } from "@/lib/errors";
import { requestDevice } from "@/lib/request-device";
import { reportWarning } from "@/server/errors/watch";

import { getSession } from "./session";

export interface Device {
  id: string;
  current: boolean;
  /** "Celular · Chrome · Android", ou vazio enquanto o aparelho não foi anotado. */
  label: string;
  ip: string | null;
  lastSeen: string;
  since: string;
}

const when = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  dateStyle: "short",
  timeStyle: "short",
});

/** Onde a conta de quem está conectado está aberta. null quando não dá para saber (apresentação ou falha). */
export async function listDevices(): Promise<Device[] | null> {
  const session = await getSession();
  if (!session) return null;

  const { data, error } = await session.supabase.rpc("list_my_sessions");
  if (error) {
    reportWarning("aparelhos: não consegui listar", error);
    return null;
  }

  // Para o aparelho em uso, vale o que chegou neste pedido.
  const here = requestDevice(await headers());
  return data.map((row) => ({
    id: row.id,
    current: row.current,
    label: deviceSummary(row.current ? here.agent : (row.user_agent ?? "")),
    ip: row.current ? here.ip : row.ip,
    lastSeen: when.format(row.current ? new Date() : new Date(row.last_seen)),
    since: when.format(new Date(row.created_at)),
  }));
}
