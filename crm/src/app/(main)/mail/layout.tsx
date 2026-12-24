import type { ReactNode } from "react";

import { SidebarProvider } from "@/components/ui/sidebar";
import { requireAccount } from "@/server/session";

import { MailSidebar } from "./_components/mail-sidebar";

export default async function Layout({ children }: Readonly<{ children: ReactNode }>) {
  await requireAccount();

  return (
    <div className="relative h-full">
      <SidebarProvider className="h-full min-h-0">
        <MailSidebar />
        <div className="size-full">{children}</div>
      </SidebarProvider>
    </div>
  );
}
