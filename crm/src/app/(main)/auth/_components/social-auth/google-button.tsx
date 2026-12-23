"use client";

import { cn } from "cn";
import { siGoogle } from "simple-icons";
import { toast } from "sonner";

import { SimpleIcon } from "@/components/simple-icon";
import { Button } from "@/components/ui/button";

export function GoogleButton({ className, ...props }: React.ComponentProps<typeof Button>) {
  return (
    <Button
      type="button"
      variant="secondary"
      className={cn(className)}
      onClick={() => toast("Entrar com o Google ainda não está ligado. Use e-mail e senha.")}
      {...props}
    >
      <SimpleIcon icon={siGoogle} className="size-4" />
      Continuar com o Google
    </Button>
  );
}
