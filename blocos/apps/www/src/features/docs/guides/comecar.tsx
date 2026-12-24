import { CodeBlock } from "@/features/installation/code-block";
import { site } from "@/lib/site";

import { Lista, Texto, Titulo } from "../prose";

export default function Guia() {
  return (
    <>
      <Texto>
        O Blocos junta componentes (as peças), blocos (partes prontas de uma tela) e padrões (como montar telas
        inteiras). Cada peça é copiada para o seu projeto: o código passa a ser seu e você muda o que quiser.
      </Texto>
      <Titulo>Antes de começar</Titulo>
      <Lista
        itens={[
          "Um projeto com React 19 e Tailwind CSS 4, como um app Next.js ou Vite.",
          "Node 20 ou mais novo, com pnpm, npm, yarn ou bun.",
        ]}
      />
      <Titulo>1. Preparar o projeto</Titulo>
      <CodeBlock code="pnpm dlx shadcn@latest init -b base -p nova" language="bash" />
      <Titulo>2. Ligar o registro do Blocos</Titulo>
      <Texto>No arquivo components.json, uma vez só:</Texto>
      <CodeBlock code={`"registries": {\n  "@blocos": "${site.url}/r/{name}.json"\n}`} language="json" />
      <Titulo>3. Adicionar o que precisar</Titulo>
      <CodeBlock
        code={"pnpm dlx shadcn@latest add @blocos/data-table\npnpm dlx shadcn@latest add dialog"}
        language="bash"
      />
      <Texto>
        Peças do Blocos vêm com @blocos/ na frente. As do shadcn/ui vêm só pelo nome. A página de cada componente mostra
        o comando certo.
      </Texto>
    </>
  );
}
