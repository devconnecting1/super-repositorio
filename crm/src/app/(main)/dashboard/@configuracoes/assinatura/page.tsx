import { PLANS } from "@/lib/plans";
import { getBillingPage } from "@/server/billing/page-data";
import { getPresentation, getSession, requireAccount } from "@/server/session";
import { getStorageUsage } from "@/server/storage";

import { Subscription } from "../../assinatura/_components/subscription";

export default async function Page({ searchParams }: { searchParams: Promise<{ plano?: string }> }) {
  const presenting = (await getPresentation()) !== null;
  const { segment } = await requireAccount();
  // O botão "Escolher" de um cartão volta aqui com o plano no endereço.
  const { plano } = await searchParams;
  const chosen = PLANS.find((plan) => plan.id === plano)?.id;
  const session = await getSession();
  const [data, storage] = await Promise.all([getBillingPage(), session && getStorageUsage(session)]);
  return <Subscription data={data} presenting={presenting} segment={segment} chosen={chosen} storage={storage} />;
}
