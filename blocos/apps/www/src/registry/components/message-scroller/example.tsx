"use client";

import { Bubble, BubbleContent } from "@blocos/blocks-ui/components/bubble";
import { Button } from "@blocos/blocks-ui/components/button";
import { Message, MessageContent } from "@blocos/blocks-ui/components/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@blocos/blocks-ui/components/message-scroller";
import { ArrowDownIcon } from "lucide-react";
import { useState } from "react";

const conversa = [
  { minha: false, texto: "Bom dia! Quero marcar uma visita." },
  { minha: true, texto: "Bom dia, Marina. Qual imóvel?" },
  { minha: false, texto: "O apartamento 302 do Edifício Jatobá." },
  { minha: true, texto: "Temos quinta às 10h ou sexta às 15h." },
  { minha: false, texto: "Quinta fica melhor." },
  { minha: true, texto: "Marcado. Te espero na portaria." },
  { minha: false, texto: "Precisa levar algum documento?" },
  { minha: true, texto: "Só um documento com foto." },
];

export default function Example() {
  const [mensagens, setMensagens] = useState(conversa);

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="h-72 rounded-lg border bg-card">
        <MessageScrollerProvider>
          <MessageScroller>
            <MessageScrollerViewport aria-label="Mensagens">
              <MessageScrollerContent aria-label="Conversa com Marina Duarte" className="gap-3 p-4">
                {mensagens.map((mensagem, indice) => (
                  <MessageScrollerItem key={indice} messageId={String(indice)} scrollAnchor={mensagem.minha}>
                    <Message align={mensagem.minha ? "end" : "start"}>
                      <MessageContent>
                        <Bubble variant={mensagem.minha ? "default" : "muted"} align={mensagem.minha ? "end" : "start"}>
                          <BubbleContent>{mensagem.texto}</BubbleContent>
                        </Bubble>
                      </MessageContent>
                    </Message>
                  </MessageScrollerItem>
                ))}
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton>
              <ArrowDownIcon />
              <span className="sr-only">Ir para a última mensagem</span>
            </MessageScrollerButton>
          </MessageScroller>
        </MessageScrollerProvider>
      </div>
      <Button
        variant="outline"
        className="self-center"
        onClick={() => setMensagens((atual) => [...atual, { minha: false, texto: "Combinado, até lá!" }])}
      >
        Simular mensagem nova
      </Button>
    </div>
  );
}
