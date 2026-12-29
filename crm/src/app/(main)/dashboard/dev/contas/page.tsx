import type { Metadata } from "next";

import type { DevAccount } from "@/lib/developer";
import { readPanel } from "@/server/developer";

import { StatCard } from "../../_components/stats";
import { DevPage, momentText, numberText, Stats } from "../_components/panel";
import { AccountsList } from "./_components/accounts-list";

export const metadata: Metadata = {
  title: "Contas",
  robots: { index: false, follow: false },
};

const MONTH_MS = 30 * 24 * 60 * 60 * 1000;

function Accounts({ accounts }: { accounts: DevAccount[] }) {
  const month = Date.now() - MONTH_MS;
  const rows = accounts.map((account) => ({
    ...account,
    since: momentText(account.created_at),
    seen: account.last_seen ? momentText(account.last_seen) : "nunca",
  }));
  return (
    <>
      <Stats>
        <StatCard label="Contas" value={numberText(accounts.length)} />
        <StatCard
          label="Entraram em 30 dias"
          value={numberText(accounts.filter((a) => a.last_seen && Date.parse(a.last_seen) >= month).length)}
        />
        <StatCard label="E-mail confirmado" value={numberText(accounts.filter((a) => a.confirmed).length)} />
        <StatCard label="Com duas etapas" value={numberText(accounts.filter((a) => a.two_steps).length)} />
      </Stats>
      <AccountsList accounts={rows} />
    </>
  );
}

export default async function Page() {
  return (
    <DevPage
      title="Contas"
      description="Quem tem acesso ao SIGRA. Senhas não aparecem: o banco nem as guarda em texto."
      panel={await readPanel("dev_accounts")}
    >
      {(accounts) => <Accounts accounts={accounts} />}
    </DevPage>
  );
}
