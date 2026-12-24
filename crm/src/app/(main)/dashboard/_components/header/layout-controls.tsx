"use client";

import { useState } from "react";

import Link from "next/link";

import { Settings } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { PROFILE_PATH } from "@/lib/settings";

import { PreferencesFields } from "../preferences-fields";

export function LayoutControls() {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button size="icon" aria-label="Preferências do painel">
          <Settings />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end">
        <div className="flex flex-col gap-5">
          <div className="space-y-1.5">
            <h4 className="text-sm leading-none font-medium">Preferências</h4>
            <p className="text-muted-foreground text-xs">Personalize o layout do painel.</p>
          </div>
          <PreferencesFields />
          <Button asChild size="sm" variant="secondary" className="w-full text-xs">
            <Link href={PROFILE_PATH} prefetch={false} onClick={() => setOpen(false)}>
              Todas as configurações
            </Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
