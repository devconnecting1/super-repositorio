import { Badge } from "@blocos/blocks-ui/components/badge";
import { Button } from "@blocos/blocks-ui/components/button";
import { Input } from "@blocos/blocks-ui/components/input";

import { CodeBlock } from "@/features/installation/code-block";

import { Lista, Texto, Titulo } from "../prose";

function Amostra({ titulo, escuro }: { titulo: string; escuro?: boolean }) {
  return (
    <div className={escuro ? "dark" : undefined}>
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground">
        <p className="text-sm font-medium">{titulo}</p>
        <Input aria-label={`Nome no tema ${titulo.toLowerCase()}`} defaultValue="Estúdio Ipê" />
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm">Salvar</Button>
          <Button size="sm" variant="outline">
            Cancelar
          </Button>
          <Badge variant="secondary">Rascunho</Badge>
        </div>
      </div>
    </div>
  );
}

const exemplo = `:root {
  --radius: 0.625rem;
  --primary: oklch(0.45 0.12 160);
  --primary-foreground: oklch(0.98 0 0);
}

.dark {
  --primary: oklch(0.75 0.12 160);
  --primary-foreground: oklch(0.2 0 0);
}`;

export default function Guia() {
  return (
    <>
      <Texto>
        O tema é um conjunto de variáveis no CSS do projeto. A classe dark troca para o escuro sem mudar o código das
        telas.
      </Texto>
      <div className="grid gap-3 sm:grid-cols-2">
        <Amostra titulo="Claro" />
        <Amostra titulo="Escuro" escuro />
      </div>
      <Titulo>Deixar com a sua marca</Titulo>
      <Texto>Mude os valores no globals.css. Exemplo com verde como cor principal e cantos um pouco menores:</Texto>
      <CodeBlock code={exemplo} language="css" />
      <Titulo>Recomendações</Titulo>
      <Lista
        itens={[
          "Troque primeiro só primary e radius; o resto costuma se ajustar.",
          "Confira o contraste do texto sobre a cor principal nos dois temas.",
          "Use as classes com nomes de função (bg-card, text-muted-foreground) em vez de cores fixas.",
        ]}
      />
    </>
  );
}
