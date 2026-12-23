import type { Metadata } from "next";

import { users } from "./_components/data";
import { Users } from "./_components/users";

export const metadata: Metadata = {
  title: "Painel de usuários com shadcn/ui",
  description: "Conheça um painel para navegar, filtrar e gerenciar contas de usuário.",
  alternates: {
    canonical: "/dashboard/users",
  },
};

export default function Page() {
  return <Users users={users} />;
}
