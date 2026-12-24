"use client";

import { Bubble, BubbleContent } from "@blocos/blocks-ui/components/bubble";

const variacoes = [
  { variante: "default", texto: "Principal" },
  { variante: "secondary", texto: "Secundária" },
  { variante: "muted", texto: "Apagada" },
  { variante: "outline", texto: "Contorno" },
  { variante: "destructive", texto: "A mensagem não foi enviada." },
] as const;

export default function Example() {
  return (
    <div className="flex w-full flex-col gap-2">
      {variacoes.map((item) => (
        <Bubble key={item.variante} variant={item.variante}>
          <BubbleContent>{item.texto}</BubbleContent>
        </Bubble>
      ))}
      <Bubble variant="muted" align="end">
        <BubbleContent>
          Um texto mais longo quebra a linha sozinho e o balão não passa de 80% da largura da conversa.
        </BubbleContent>
      </Bubble>
    </div>
  );
}
