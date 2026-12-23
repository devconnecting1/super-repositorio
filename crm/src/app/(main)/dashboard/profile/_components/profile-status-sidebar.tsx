import { CalendarDays, CircleCheck, Clock3 } from "lucide-react";

import { MyName } from "@/components/me";
import { Separator } from "@/components/ui/separator";

import type { ProfileRecord } from "./profile-data";

export function ProfileStatusSidebar({ profile }: { profile: ProfileRecord }) {
  return (
    <aside>
      <div className="flex flex-col gap-4">
        <h2 className="font-heading text-sm font-medium">Status do cadastro</h2>
        <div className="flex items-start gap-2">
          <CircleCheck aria-hidden="true" className="text-muted-foreground mt-0.5 size-4" />
          <div>
            <p className="text-sm font-medium">Contrato ativo</p>
            <p className="text-muted-foreground text-xs">Contrato e acesso ativos</p>
          </div>
        </div>
        <p className="text-muted-foreground text-xs">
          Atualizado {profile.updatedAt} por <MyName />
        </p>
      </div>

      <Separator className="my-4" />

      <div className="flex flex-col gap-3">
        <h2 className="font-heading text-sm font-medium">Próximos eventos</h2>
        <div className="flex flex-col">
          <div className="flex gap-3 py-2.5">
            <CalendarDays aria-hidden="true" className="text-muted-foreground mt-0.5 size-4" />
            <div>
              <p className="text-sm font-medium">Folgas</p>
              <p className="text-muted-foreground text-xs">{profile.nextLeave}</p>
            </div>
          </div>
          <Separator />
          <div className="flex gap-3 py-2.5">
            <Clock3 aria-hidden="true" className="text-muted-foreground mt-0.5 size-4" />
            <div>
              <p className="text-sm font-medium">Último dia</p>
              <p className="text-muted-foreground text-xs">{profile.lastWorkingDay}</p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
