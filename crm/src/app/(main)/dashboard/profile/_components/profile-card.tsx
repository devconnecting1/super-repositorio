"use client";

import { useState } from "react";

import { Pencil } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAccount } from "@/lib/account-context.client";
import { useMe } from "@/lib/profile-choice.client";
import { getInitials } from "@/lib/utils";

import { ProfileEditor } from "./profile-editor";

/** Nome, e-mail e foto de quem entrou. */
export function ProfileCard() {
  const account = useAccount();
  const me = useMe();
  const [editing, setEditing] = useState(false);
  if (!account) return null;

  return (
    <>
      <Card>
        <CardContent className="flex flex-wrap items-center gap-4">
          <Avatar className="size-14">
            <AvatarImage src={me.avatar || undefined} alt="" />
            <AvatarFallback>{getInitials(me.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{me.name}</p>
            <p className="text-muted-foreground truncate text-sm">{me.email}</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
            <Pencil aria-hidden data-icon="inline-start" />
            Nome e foto
          </Button>
        </CardContent>
      </Card>
      <ProfileEditor open={editing} onOpenChange={setEditing} />
    </>
  );
}
