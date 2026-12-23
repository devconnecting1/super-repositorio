import { Moon, PanelLeftIcon, Search, Settings, Sun } from "lucide-react";
import { siWhatsapp } from "simple-icons";

import { KpiCards } from "@/app/(main)/dashboard/crm/_components/kpi-cards";
import { PersonFace } from "@/components/me";
import { Avatar } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { rootUser } from "@/data/users";

/** Cópia parada do topo do painel no celular. Os cartões são os mesmos do painel; a barra só imita os botões. */
export function PhonePanel() {
  const button = buttonVariants({ size: "icon" });

  return (
    <>
      <div className="flex h-12 items-center justify-between border-b px-4">
        <div className="flex items-center gap-1">
          <span className="-ml-1 flex size-7 items-center justify-center">
            <PanelLeftIcon className="size-4" />
          </span>
          <Separator
            orientation="vertical"
            className="mx-2 data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center"
          />
          <span className="text-muted-foreground flex items-center gap-1.5 text-sm">
            <Search className="size-4" />
            Buscar
            <kbd className="bg-muted inline-flex h-5 items-center gap-1 rounded border px-1.5 text-[10px] font-medium">
              <span className="text-xs">⌘</span>J
            </kbd>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className={button}>
            <Settings className="size-4" />
          </span>
          <span className={button}>
            <Sun className="hidden size-4 dark:block" />
            <Moon className="size-4 dark:hidden" />
          </span>
          <span className={button}>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="fill-primary-foreground size-4">
              <path d={siWhatsapp.path} />
            </svg>
          </span>
          <Avatar>
            <PersonFace name={rootUser.name} />
          </Avatar>
        </div>
      </div>
      <div className="p-4">
        <KpiCards />
      </div>
    </>
  );
}
