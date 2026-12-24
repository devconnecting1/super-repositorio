"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@blocos/blocks-ui/components/tabs";
import { Suspense, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";

import { CodeBlock, CodeSkeleton } from "./code-block";
import { CommandCard } from "./command-card";
import { useInstallationTab } from "./use-installation-tab";

type InstallationProps = {
  registryItem: string;
  /** Sem endereço, a aba Código não aparece: é o caso dos componentes oficiais do shadcn/ui. */
  registryUrl?: string;
  usage: string;
  preview?: ReactNode;
  installationNote?: ReactNode;
  usageNote?: ReactNode;
};

const BlockSource = dynamic(() => import("./block-source"), { loading: CodeSkeleton });

export function BlockInstallation(props: InstallationProps) {
  return (
    <Suspense
      fallback={
        <Tabs value={null} className="min-w-0 flex-1 gap-6" aria-busy="true">
          <InstallationTabsList hasPreview={Boolean(props.preview)} hasCode={Boolean(props.registryUrl)} />
          <CodeSkeleton />
        </Tabs>
      }
    >
      <BlockInstallationContent {...props} />
    </Suspense>
  );
}

function BlockInstallationContent({
  registryItem,
  registryUrl,
  usage,
  preview,
  installationNote,
  usageNote,
}: InstallationProps) {
  const hasCode = Boolean(registryUrl);
  const [tab, setTab] = useInstallationTab(Boolean(preview), hasCode);
  const [hasOpenedSource, setHasOpenedSource] = useState(tab === "code");
  if (tab === "code" && !hasOpenedSource) setHasOpenedSource(true);

  return (
    <Tabs value={tab} onValueChange={(value) => setTab(String(value))} className="min-w-0 flex-1 gap-6">
      <InstallationTabsList hasPreview={Boolean(preview)} hasCode={hasCode} />
      {preview && (
        <TabsContent value="preview" className="flex min-w-0 flex-col">
          {preview}
        </TabsContent>
      )}
      <TabsContent value="installation" className="flex min-w-0 flex-col gap-4">
        {installationNote}
        <CommandCard commands={[{ shadcn: `add ${registryItem}` }]} />
      </TabsContent>
      <TabsContent value="usage" className="flex min-w-0 flex-col gap-4">
        {usageNote}
        <CodeBlock code={usage} language="tsx" lineNumbers />
      </TabsContent>
      {registryUrl && (
        <TabsContent value="code" keepMounted={hasOpenedSource} className="flex min-w-0 flex-col gap-6">
          {hasOpenedSource && <BlockSource key={registryUrl} registryUrl={registryUrl} />}
        </TabsContent>
      )}
    </Tabs>
  );
}

function InstallationTabsList({ hasPreview, hasCode }: { hasPreview: boolean; hasCode: boolean }) {
  return (
    <TabsList
      variant="line"
      aria-label="Instruções do bloco"
      className="gap-6 px-0 *:data-[slot=tabs-trigger]:flex-none *:data-[slot=tabs-trigger]:border-0 *:data-[slot=tabs-trigger]:px-0 *:data-[slot=tabs-trigger]:after:-inset-x-0.5"
    >
      {hasPreview && (
        <TabsTrigger value="preview" className="text-muted-foreground">
          Prévia
        </TabsTrigger>
      )}
      <TabsTrigger value="installation" className="text-muted-foreground">
        Instalação
      </TabsTrigger>
      <TabsTrigger value="usage" className="text-muted-foreground">
        Uso
      </TabsTrigger>
      {hasCode && (
        <TabsTrigger value="code" className="text-muted-foreground">
          Código
        </TabsTrigger>
      )}
    </TabsList>
  );
}
