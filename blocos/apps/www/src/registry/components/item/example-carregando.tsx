"use client";

import { Avatar, AvatarFallback } from "@blocos/blocks-ui/components/avatar";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@blocos/blocks-ui/components/item";
import { Skeleton } from "@blocos/blocks-ui/components/skeleton";

export default function Example() {
  return (
    <ItemGroup className="w-full gap-2">
      <Item variant="muted" role="listitem">
        <ItemMedia>
          <Avatar>
            <AvatarFallback>JP</AvatarFallback>
          </Avatar>
        </ItemMedia>
        <ItemContent>
          <ItemTitle>Juliana Peçanha</ItemTitle>
          <ItemDescription>Última conversa há 2 dias</ItemDescription>
        </ItemContent>
      </Item>
      {[0, 1].map((linha) => (
        <Item key={linha} variant="outline" role="listitem" aria-busy="true">
          <ItemMedia>
            <Skeleton className="size-8 rounded-full" />
          </ItemMedia>
          <ItemContent>
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-48" />
          </ItemContent>
        </Item>
      ))}
    </ItemGroup>
  );
}
