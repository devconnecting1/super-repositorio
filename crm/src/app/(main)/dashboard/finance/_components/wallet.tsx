import { Landmark } from "lucide-react";
import { siBitcoin, siEthereum, siNubank } from "simple-icons";

import { SimpleIcon } from "@/components/simple-icon";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const walletCards = [
  {
    id: 1,
    bank: "Nubank Ultravioleta",
    last4: "4182",
    balance: "R$ 12.450,60",
    icon: siNubank,
    iconColor: "fill-foreground",
  },
  {
    id: 2,
    bank: "Banco Itaú",
    last4: "1004",
    balance: "R$ 3.200,11",
    icon: null,
    iconColor: "fill-foreground",
  },

  {
    id: 4,
    bank: "Banco Inter",
    last4: "9912",
    balance: "R$ 1.450,00",
    icon: null,
    iconColor: "fill-foreground",
  },
];

const cryptoAssets = [
  {
    id: 1,
    name: "Bitcoin",
    vault: "Binance",
    balance: "0,42 BTC",
    usdValue: "R$ 24.150,00",
    icon: siBitcoin,
  },
  {
    id: 2,
    name: "Ethereum",
    vault: "MetaMask",
    balance: "4,85 ETH",
    usdValue: "R$ 12.420,10",
    icon: siEthereum,
  },
];

export function Wallet() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-normal">Carteira</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-4">
          {walletCards.map((card) => (
            <div key={card.id} className="flex items-center justify-between">
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-foreground text-sm leading-none font-medium">
                    {card.bank} • **** {card.last4}
                  </span>
                </div>
                <span className="text-muted-foreground text-xs font-normal">{card.balance}</span>
              </div>
              <div className="bg-background flex size-9 shrink-0 items-center justify-center rounded-md border">
                {card.icon ? <SimpleIcon icon={card.icon} /> : <Landmark aria-hidden="true" className="size-4" />}
              </div>
            </div>
          ))}
        </div>

        <Separator />

        <div className="flex flex-col gap-4">
          {cryptoAssets.map((asset) => (
            <div key={asset.id} className="flex items-center justify-between">
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-foreground text-sm leading-none font-medium">
                    {asset.name} • {asset.vault}
                  </span>
                </div>
                <span className="text-muted-foreground text-xs font-normal">
                  {asset.balance} • {asset.usdValue}
                </span>
              </div>
              <div className="bg-background flex size-9 shrink-0 items-center justify-center rounded-md border">
                <SimpleIcon icon={asset.icon} />
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground text-[10px] font-medium">
              Cofre físico: <span className="text-foreground">Ledger Nano X</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="size-1 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" />
            <span className="text-[9px] font-bold tracking-widest text-green-500 uppercase">Desconectado da rede</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
