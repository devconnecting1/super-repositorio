"use client";

import { useState } from "react";
import { SidebarProvider, SidebarTrigger } from "@blocos/blocks-ui/components/sidebar";

import { DeveloperSidebar } from "./sidebar-02";

export default function Example() {
  const [activePath, setActivePath] = useState("/workspace/projects");

  return (
    <SidebarProvider className="relative mx-auto h-180 min-h-0 w-fit max-w-full overflow-hidden rounded-xl border contain-[layout_paint]">
      <DeveloperSidebar activePath={activePath} onNavigate={setActivePath} />
      <SidebarTrigger className="m-2 md:hidden" />
    </SidebarProvider>
  );
}
