"use client";

import { useEffect, useState } from "react";
import { Button } from "@blocos/blocks-ui/components/button";
import { CodeBlock, CodeSkeleton } from "./code-block";

type RegistrySource = {
  files: { path: string; target?: string; content: string }[];
  dependencies?: string[];
  registryDependencies?: string[];
};

type SourceState = { status: "loading" } | { status: "error" } | { status: "ready"; item: RegistrySource };

type BlockSourceProps = {
  registryUrl: string;
  packageManager: string;
  componentCommand: string;
};

const sourceLanguages: Record<string, string> = {
  tsx: "tsx",
  ts: "typescript",
  jsx: "jsx",
  js: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  json: "json",
  css: "css",
  html: "html",
  md: "markdown",
  yaml: "yaml",
  yml: "yaml",
  sh: "bash",
};

export default function BlockSource({ registryUrl, packageManager, componentCommand }: BlockSourceProps) {
  const [state, setState] = useState<SourceState>({ status: "loading" });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadSource() {
      try {
        const response = await fetch(registryUrl, { signal: controller.signal });
        if (!response.ok) throw new Error("Could not load source");
        const item: RegistrySource = await response.json();
        if (!Array.isArray(item.files) || item.files.some((file) => typeof file.content !== "string")) {
          throw new Error("Invalid registry source");
        }
        if (!controller.signal.aborted) setState({ status: "ready", item });
      } catch {
        if (!controller.signal.aborted) setState({ status: "error" });
      }
    }

    void loadSource();
    return () => controller.abort();
  }, [registryUrl, retry]);

  if (state.status === "loading") return <CodeSkeleton />;
  if (state.status === "error") {
    return (
      <div className="flex flex-col items-start gap-3" role="alert">
        <p className="text-sm text-muted-foreground">Não foi possível carregar o código. Tente novamente.</p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setState({ status: "loading" });
            setRetry((value) => value + 1);
          }}
        >
          Tentar de novo
        </Button>
      </div>
    );
  }

  const { files, dependencies = [], registryDependencies = [] } = state.item;

  return (
    <>
      {registryDependencies.length > 0 && (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">Adicione os componentes shadcn/ui necessários.</p>
          <CodeBlock code={`${componentCommand} ${registryDependencies.join(" ")}`} title="Terminal" />
        </div>
      )}
      {dependencies.length > 0 && (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">Instale as dependências.</p>
          <CodeBlock
            code={`${packageManager} ${packageManager === "npm" ? "install" : "add"} ${dependencies.join(" ")}`}
            title="Terminal"
          />
        </div>
      )}
      <p className="text-sm text-muted-foreground">Copie o código abaixo para o seu projeto.</p>
      {files.map((file) => (
        <CodeBlock
          key={file.path}
          title={(file.target ?? file.path).replace(/^@components\//, "components/")}
          code={file.content}
          language={sourceLanguages[file.path.split(".").pop() ?? ""]}
          lineNumbers
        />
      ))}
    </>
  );
}
