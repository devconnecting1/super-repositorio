import { planSegment } from "@/lib/plan-segments";
import { getSession, requireAccount } from "@/server/session";
import { getPlanLabel, getPlanUsage } from "@/server/usage";

import { Usage } from "../../uso/_components/usage";

export default async function Page() {
  const { segment } = await requireAccount();
  const session = await getSession();
  const [usage, plan] = session ? await Promise.all([getPlanUsage(session), getPlanLabel(session)]) : [null, null];
  const { files, photos } = planSegment(segment);
  return <Usage usage={usage} plan={plan} files={files} photos={photos} />;
}
