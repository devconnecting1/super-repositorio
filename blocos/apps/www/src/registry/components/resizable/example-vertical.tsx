"use client";

import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@blocos/blocks-ui/components/resizable";

export default function Example() {
  return (
    <ResizablePanelGroup orientation="vertical" className="h-72! rounded-lg border bg-card text-sm">
      <ResizablePanel defaultSize="60%" minSize="25%">
        <div className="flex h-full items-center justify-center">Mapa dos imóveis</div>
      </ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel defaultSize="40%" minSize="20%">
        <div className="flex h-full items-center justify-center">Lista</div>
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
