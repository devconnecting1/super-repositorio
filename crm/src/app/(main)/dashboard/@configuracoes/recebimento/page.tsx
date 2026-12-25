import { getGateway } from "@/server/cobranca/page-data";
import { getNfseSetup } from "@/server/nfse/page-data";
import { requireAccount } from "@/server/session";

import { Receiving } from "../../recebimento/_components/receiving";

export default async function Page() {
  await requireAccount();
  const [gateway, note] = await Promise.all([getGateway(), getNfseSetup()]);
  return <Receiving gateway={gateway} note={note} />;
}
