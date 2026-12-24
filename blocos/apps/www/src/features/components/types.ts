import type { ComponentType } from "react";

import type { ComponentGroup } from "@/features/components/groups";

export type CatalogComponent = {
  id: string;
  title: string;
  english: string;
  description: string;
  when: string;
  group: ComponentGroup;
  origin: "shadcn" | "blocos";
  width: 1 | 2;
  level: "basico" | "composto";
  component: ComponentType;
  examples: { id: string; title: string; component: ComponentType }[];
};
