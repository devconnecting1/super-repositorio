import type { ReactNode } from "react";

import { CodeBlock } from "./code-block";
import { DocsSection } from "./docs-section";

type UsageProps = {
  example: string;
  children: ReactNode;
};

export function Usage({ example, children }: UsageProps) {
  return (
    <DocsSection>
      <h2 className="font-[450]">Como usar</h2>
      {children}
      <CodeBlock code={example} />
    </DocsSection>
  );
}
