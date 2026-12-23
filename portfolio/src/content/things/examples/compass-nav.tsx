"use client";

import { Bookmark, LayoutGrid, User } from "lucide-react";

import { CompassNav } from "@/components/ui/compass-nav";

const ITEMS = [
  { id: 1, icon: LayoutGrid, label: "Projetos", angle: 0 },
  { id: 2, icon: Bookmark, label: "Favoritos", angle: -115 },
  { id: 3, icon: User, label: "Sobre", angle: 115 },
];

export function Example() {
  return <CompassNav items={ITEMS} defaultActiveId={1} />;
}
