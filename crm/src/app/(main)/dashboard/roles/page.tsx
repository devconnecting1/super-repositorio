import type { Metadata } from "next";

import { Roles } from "./_components/roles";
import { roles } from "./_components/roles-table/data";

export const metadata: Metadata = {
  title: "Tela de papéis e permissões",
  description: "Conheça uma tela para revisar níveis de acesso e gerenciar papéis.",
  alternates: {
    canonical: "/dashboard/roles",
  },
};

export default function Page() {
  return <Roles roles={roles} />;
}
