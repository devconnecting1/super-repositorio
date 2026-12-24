import type { ComponentType } from "react";

import { PreviewFrame } from "@/features/gallery/preview-frame";
import { CodeBlock } from "@/features/installation/code-block";
import { CommandCard } from "@/features/installation/command-card";

/** Um exemplo com a prévia e, se quiser, o código dele. */
export function ExampleSection({
  id,
  title,
  component: Component,
  code,
  wide = false,
  note,
  add,
}: {
  id: string;
  title: string;
  component: ComponentType;
  code: string;
  wide?: boolean;
  note?: string;
  /** Itens que o `shadcn add` instala para este exemplo: nomes ou endereços do registro. */
  add?: string[];
}) {
  return (
    <section aria-labelledby={`${id}-titulo`} className="flex min-w-0 flex-col gap-2">
      <h3 id={`${id}-titulo`} className="text-sm font-medium">
        {title}
      </h3>
      {add && add.length > 0 && (
        <>
          {note && <p className="text-sm text-muted-foreground">{note}</p>}
          <CommandCard label={`Comando do exemplo ${title}`} commands={[{ shadcn: `add ${add.join(" ")}` }]} />
        </>
      )}
      <PreviewFrame colSpan={wide ? 2 : 1} interactive className="component-preview min-h-64">
        <Component />
      </PreviewFrame>
      <details className="group min-w-0">
        <summary className="cursor-pointer py-1 text-sm text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
          Código do exemplo
        </summary>
        <div className="mt-1 max-h-96 overflow-auto">
          <CodeBlock code={code} language="tsx" />
        </div>
      </details>
    </section>
  );
}
