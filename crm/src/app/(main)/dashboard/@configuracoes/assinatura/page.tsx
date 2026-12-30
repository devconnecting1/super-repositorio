import { PLANS } from "@/lib/plans";
import { getBillingPage } from "@/server/billing/page-data";
import { getPresentation, requireAccount } from "@/server/session";
import { isSettingsLocked } from "@/server/settings-lock";

import { SettingsLock } from "../../_components/settings/settings-lock";
import { Subscription } from "../../assinatura/_components/subscription";

export default async function Page({ searchParams }: { searchParams: Promise<{ plano?: string }> }) {
  if (await isSettingsLocked()) return <SettingsLock />;

  const presenting = (await getPresentation()) !== null;
  const { segment } = await requireAccount();
  // O botão "Escolher" de um cartão volta aqui com o plano no endereço.
  const { plano } = await searchParams;
  const chosen = PLANS.find((plan) => plan.id === plano)?.id;
  const data = await getBillingPage();
  return <Subscription data={data} presenting={presenting} segment={segment} chosen={chosen} />;
}
