// A chave PIX da empresa, que as telas Cobranças e Recebimento usam.
import { DEVELOPER_SEGMENT } from "@/data/segments";
import type { PixAccount } from "@/lib/pix";
import { isOwner } from "@/server/billing/page-data";
import { planRefusal } from "@/server/billing/plan";
import { getSession } from "@/server/session";

export type SavedPixKey = PixAccount & { updatedAt: string };

export type Receiving =
  | { state: "demo" }
  /** O banco ainda sem a tabela da chave. */
  | { state: "closed" }
  /**
   * locked: a frase de quando o plano da empresa não tem PIX nas cobranças.
   * developer: a chave desta conta recebe as mensalidades do SIGRA.
   */
  | { state: "ready"; isOwner: boolean; locked: string | null; developer: boolean; account: SavedPixKey | null };

export async function getReceiving(): Promise<Receiving> {
  const session = await getSession();
  if (!session) return { state: "demo" };

  const found = await session.db.from("pix_keys").select("kind, key, holder, city, updated_at").maybeSingle();
  if (found.error) return { state: "closed" };
  const [owner, locked] = await Promise.all([isOwner(session), planRefusal("cobranca")]);
  const account = found.data && {
    kind: found.data.kind,
    key: found.data.key,
    holder: found.data.holder,
    city: found.data.city,
    updatedAt: found.data.updated_at,
  };
  const developer = session.account.segment === DEVELOPER_SEGMENT;
  return { state: "ready", isOwner: owner, locked, developer, account };
}
