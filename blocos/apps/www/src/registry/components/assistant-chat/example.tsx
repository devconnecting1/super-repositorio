"use client";

import { useState } from "react";

import { AssistantChat } from "./assistant-chat";

export default function Example() {
  const [mensagens, setMensagens] = useState([
    { autor: "Assistente", texto: "Oi! Posso ajudar com seus clientes e cobranças." },
  ]);
  const [esperando, setEsperando] = useState(false);

  function enviar(texto: string) {
    setMensagens((atual) => [...atual, { autor: "Você", texto }]);
    setEsperando(true);
    // Resposta de exemplo: troque pela chamada ao seu serviço de IA.
    setTimeout(() => {
      setMensagens((atual) => [...atual, { autor: "Assistente", texto: "Esta é uma resposta de exemplo." }]);
      setEsperando(false);
    }, 900);
  }

  return (
    <div className="flex flex-col gap-4">
      <ul aria-live="polite" className="flex max-h-56 flex-col gap-3 overflow-y-auto text-sm">
        {mensagens.map((mensagem, indice) => (
          <li
            key={indice}
            className={mensagem.autor === "Você" ? "self-end rounded-xl bg-card px-3 py-2" : "self-start"}
          >
            <span className="sr-only">{mensagem.autor}: </span>
            {mensagem.texto}
          </li>
        ))}
      </ul>
      <AssistantChat
        loading={esperando}
        onSend={enviar}
        commands={[
          { command: "/resumo", description: "Resumo do dia" },
          { command: "/atrasados", description: "Cobranças atrasadas" },
          { command: "/agenda", description: "Próximas visitas" },
        ]}
      />
    </div>
  );
}
