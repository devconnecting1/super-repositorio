import { planSegment } from "@/lib/plan-segments";
import { getSession, requireAccount } from "@/server/session";
import { getPlanUsage } from "@/server/usage";

import { Usage } from "../../uso/_components/usage";

export default async function Page() {
  const { segment } = await requireAccount();
  const session = await getSession();
  const usage = session && (await getPlanUsage(session));
  return <Usage usage={usage} photos={planSegment(segment).photos} />;
}
