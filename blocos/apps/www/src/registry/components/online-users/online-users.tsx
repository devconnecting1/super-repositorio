"use client";

import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from "@blocos/blocks-ui/components/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@blocos/blocks-ui/components/tooltip";
import { cn } from "cn";

export type OnlineUser = { id: string; name: string; avatarUrl?: string };

export type OnlineUsersProps = {
  users: OnlineUser[];
  /** Quantas fotos mostrar antes do "+N". */
  max?: number;
  className?: string;
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .filter((_, index, all) => index === 0 || index === all.length - 1)
    .join("")
    .toUpperCase();

export function OnlineUsers({ users, max = 4, className }: OnlineUsersProps) {
  const shown = users.slice(0, max);
  const hidden = users.slice(max);
  const count = users.length === 1 ? "1 pessoa online" : `${users.length} pessoas online`;

  return (
    <div data-slot="online-users" className={cn("flex items-center gap-3", className)}>
      {users.length > 0 && (
        <TooltipProvider>
          <AvatarGroup>
            {shown.map((user) => (
              <Tooltip key={user.id}>
                <TooltipTrigger
                  render={
                    <Avatar tabIndex={0} aria-label={user.name}>
                      {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
                      <AvatarFallback>{initials(user.name)}</AvatarFallback>
                    </Avatar>
                  }
                />
                <TooltipContent>{user.name}</TooltipContent>
              </Tooltip>
            ))}
            {hidden.length > 0 && (
              <AvatarGroupCount aria-label={hidden.map((user) => user.name).join(", ")} role="img">
                +{hidden.length}
              </AvatarGroupCount>
            )}
          </AvatarGroup>
        </TooltipProvider>
      )}
      <p role="status" className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <span aria-hidden="true" className={cn("size-2 rounded-full", users.length ? "bg-emerald-500" : "bg-border")} />
        {users.length ? count : "Ninguém online"}
      </p>
    </div>
  );
}
