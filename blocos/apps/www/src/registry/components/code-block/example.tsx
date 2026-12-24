"use client";

import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@blocos/blocks-ui/components/code-block";

const codigo = `const total = pedidos.reduce((soma, pedido) => soma + pedido.valor, 0);`;

export default function Example() {
  return (
    <CodeBlock className="bg-card">
      <CodeBlockHeader>
        <CodeBlockTitle>total.ts</CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton value={codigo} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent wrap aria-label="Cálculo do total">
        {codigo}
      </CodeBlockContent>
    </CodeBlock>
  );
}
