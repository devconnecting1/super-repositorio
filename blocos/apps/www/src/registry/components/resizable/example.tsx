"use client";

import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@blocos/blocks-ui/components/resizable";

export default function Example() {
  return (
    <ResizablePanelGroup orientation="horizontal" className="h-48! rounded-lg border bg-card text-sm">
      <ResizablePanel defaultSize="35%" minSize="20%">
        <div className="flex h-full items-center justify-center">Lista</div>
      </ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel defaultSize="65%" minSize="30%">
        <div className="flex h-full items-center justify-center">Detalhe</div>
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
