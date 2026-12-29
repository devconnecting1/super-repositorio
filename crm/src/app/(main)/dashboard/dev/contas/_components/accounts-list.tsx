"use client";

import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import type { DevAccount } from "@/lib/developer";
import { searchable } from "@/lib/utils";

import { EmptyList } from "../../../_components/stats";

export type AccountRow = DevAccount & { since: string; seen: string };

function roleText(account: AccountRow) {
  if (!account.company) return "Sem empresa";
  return `${account.role === "owner" ? "Dono" : "Da equipe"} de ${account.company}`;
}

/** As contas, com busca por nome, e-mail ou empresa. As datas já chegam escritas do servidor. */
export function AccountsList({ accounts }: { accounts: AccountRow[] }) {
  const [query, setQuery] = useState("");
  const wanted = searchable(query);
  const found = accounts.filter((account) =>
    searchable(`${account.name} ${account.email} ${account.company ?? ""}`).includes(wanted),
  );

  return (
    <div className="flex flex-col gap-3">
      <Input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Buscar por nome, e-mail ou empresa"
        aria-label="Buscar contas"
        className="max-w-md"
      />
      {found.length === 0 ? (
        <EmptyList>Nenhuma conta com essa busca.</EmptyList>
      ) : (
        <ul className="bg-card divide-y rounded-lg border">
          {found.map((account) => (
            <li key={account.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-3">
              <div className="min-w-0 flex-1 basis-56">
                <p className="truncate text-sm font-medium">{account.name || account.email}</p>
                <p className="text-muted-foreground truncate text-xs">{account.email}</p>
                <p className="text-muted-foreground text-xs">{roleText(account)}</p>
              </div>
              <div className="text-muted-foreground text-xs tabular-nums">
                <p>Criada em {account.since}</p>
                <p>Último acesso: {account.seen}</p>
              </div>
              <div className="flex flex-wrap gap-1">
                <Badge variant={account.confirmed ? "secondary" : "outline"}>
                  {account.confirmed ? "E-mail confirmado" : "E-mail não confirmado"}
                </Badge>
                {account.two_steps && <Badge variant="secondary">Duas etapas</Badge>}
                {account.sessions > 0 && (
                  <Badge variant="outline">{account.sessions === 1 ? "1 sessão" : `${account.sessions} sessões`}</Badge>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
