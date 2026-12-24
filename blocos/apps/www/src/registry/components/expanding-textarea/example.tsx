"use client";

import { ExpandingTextarea } from "./expanding-textarea";

export default function Example() {
  return (
    <ExpandingTextarea
      aria-label="Mensagem para o cliente"
      placeholder="Escreva a mensagem"
      maxLength={300}
      maxRows={6}
      defaultValue="Oi, Marina! Separei três horários para a visita. Qual fica melhor para você?"
    />
  );
}
