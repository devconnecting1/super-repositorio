"use client";

import { Bubble, BubbleContent } from "@blocos/blocks-ui/components/bubble";
import { Button } from "@blocos/blocks-ui/components/button";
import { Message, MessageContent, MessageFooter, MessageGroup } from "@blocos/blocks-ui/components/message";
import { Spinner } from "@blocos/blocks-ui/components/spinner";
import { useState } from "react";

export default function Example() {
  const [enviando, setEnviando] = useState(false);

  return (
    <MessageGroup className="w-full gap-3">
      <Message align="end">
        <MessageContent>
          <Bubble align="end">
            <BubbleContent>Segue o contrato para assinar.</BubbleContent>
          </Bubble>
          <MessageFooter className="gap-1.5">
            <Spinner aria-label="Enviando" className="size-3" /> Enviando
          </MessageFooter>
        </MessageContent>
      </Message>
      <Message align="end">
        <MessageContent>
          <Bubble align="end" variant="destructive">
            <BubbleContent>Foto da fachada</BubbleContent>
          </Bubble>
          <MessageFooter className="gap-1.5">
            {enviando ? (
              "Tentando de novo"
            ) : (
              <>
                Não enviada
                <Button variant="link" size="sm" className="h-auto p-0 text-xs" onClick={() => setEnviando(true)}>
                  Reenviar
                </Button>
              </>
            )}
          </MessageFooter>
        </MessageContent>
      </Message>
    </MessageGroup>
  );
}
