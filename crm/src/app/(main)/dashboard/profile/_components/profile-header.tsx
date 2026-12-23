"use client";

import { useState } from "react";

import { BadgeCheck, Camera, Ellipsis, Eye, Mail, Pencil, UserRoundX } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useMe } from "@/lib/profile-choice.client";
import { getInitials } from "@/lib/utils";

import type { ProfileRecord } from "./profile-data";
import { ProfileEditor } from "./profile-editor";

interface ProfileHeaderProps {
  profile: ProfileRecord;
}

export function ProfileHeader({ profile }: ProfileHeaderProps) {
  const me = useMe();
  const [editing, setEditing] = useState(false);

  return (
    <div className="flex flex-col gap-5 px-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        <div className="grid size-18 shrink-0 place-items-center sm:size-23">
          <span className="sr-only">Perfil 92% completo</span>
          <svg aria-hidden="true" className="col-start-1 row-start-1 size-full -rotate-90" viewBox="0 0 100 100">
            <circle
              className="fill-none stroke-green-500 dark:stroke-green-600"
              cx="50"
              cy="50"
              pathLength="100"
              r="46"
              strokeDasharray="92 100"
              strokeLinecap="round"
              strokeWidth="2.5"
            />
          </svg>
          <button
            type="button"
            className="group focus-visible:ring-ring relative col-start-1 row-start-1 place-self-center rounded-full outline-none focus-visible:ring-2"
            aria-label="Mudar nome e foto"
            onClick={() => setEditing(true)}
          >
            <Avatar className="size-16 after:border-0 sm:size-20">
              <AvatarImage alt={me.name} src={me.avatar || undefined} />
              <AvatarFallback>{getInitials(me.name)}</AvatarFallback>
            </Avatar>
            <span className="bg-primary text-primary-foreground ring-background absolute right-0 bottom-0 grid size-6 place-items-center rounded-full ring-2">
              <Camera aria-hidden="true" className="size-3.5" />
            </span>
          </button>
        </div>

        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-col gap-0.5">
            <h1 className="font-heading truncate text-xl leading-6 font-semibold tracking-tight sm:text-2xl sm:leading-7">
              {me.name}
            </h1>
            <p className="text-muted-foreground truncate text-sm leading-5">
              {me.email} · {profile.jobTitle}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge
              className="rounded-sm border-amber-600/20 bg-amber-500/10 text-amber-700 dark:text-amber-300"
              variant="secondary"
            >
              92% completo
            </Badge>
            <Badge className="rounded-sm bg-green-600 text-white" variant="default">
              <BadgeCheck data-icon="inline-start" />
              Verificado
            </Badge>
            <Badge className="rounded-sm" variant="outline">
              {profile.employmentType}
            </Badge>
            <Badge className="rounded-sm" variant="outline">
              {profile.workplace}
            </Badge>
            <Badge className="rounded-sm" variant="outline">
              {profile.timeZone}
            </Badge>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button size="sm" asChild variant="outline">
          <a href={`mailto:${me.email}`}>
            <Mail data-icon="inline-start" />
            E-mail
          </a>
        </Button>
        <Button size="sm" onClick={() => setEditing(true)}>
          <Pencil data-icon="inline-start" />
          Editar perfil
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button aria-label="Mais ações do perfil" size="icon-sm" variant="outline">
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuGroup>
              <DropdownMenuItem>
                <Eye />
                Ver como colaborador
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem variant="destructive">
                <UserRoundX />
                Desativar perfil
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <ProfileEditor open={editing} onOpenChange={setEditing} />
    </div>
  );
}
