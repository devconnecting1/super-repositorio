import { getReceiving } from "@/server/cobranca/page-data";

import { Receiving } from "../../recebimento/_components/receiving";

export default async function Page() {
  return <Receiving receiving={await getReceiving()} />;
}
