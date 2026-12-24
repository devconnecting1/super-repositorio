"use client";

import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
} from "@blocos/blocks-ui/components/avatar";

export default function Example() {
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex gap-4">
        <Avatar size="lg">
          <AvatarFallback>MD</AvatarFallback>
          <AvatarBadge className="bg-emerald-500" />
        </Avatar>
        <Avatar>
          <AvatarFallback>RN</AvatarFallback>
        </Avatar>
        <Avatar size="sm">
          <AvatarFallback>JP</AvatarFallback>
        </Avatar>
      </div>
      <AvatarGroup aria-label="Equipe do Estúdio Ipê">
        {["MD", "RN", "JP"].map((iniciais) => (
          <Avatar key={iniciais}>
            <AvatarFallback>{iniciais}</AvatarFallback>
          </Avatar>
        ))}
        <AvatarGroupCount>+4</AvatarGroupCount>
      </AvatarGroup>
    </div>
  );
}
