import { BellRing, Clock, ContactRound, Inbox, UserCheck, Zap } from "lucide-react";

import { Badge } from "@/components/ui/badge";

const FEATURES = [
  { icon: Inbox, title: "Uma fila só", text: "Todos os canais juntos, com busca e filtro por canal." },
  {
    icon: UserCheck,
    title: "Cada conversa com um responsável",
    text: "A equipe sabe quem está respondendo, e ninguém responde duas vezes.",
  },
  { icon: BellRing, title: "Quem está esperando", text: "As conversas sem resposta aparecem primeiro." },
  {
    icon: Zap,
    title: "Respostas prontas",
    text: "O que a equipe mais repete vai em dois toques, com o nome do cliente.",
  },
  {
    icon: ContactRound,
    title: "Ficha do cliente ao lado",
    text: "O histórico e o próximo passo, registrados no SIGRA, junto da conversa.",
  },
  {
    icon: Clock,
    title: "Prazo e custo à vista",
    text: "Quanto tempo falta para responder em cada canal e o que será cobrado antes de enviar.",
  },
];

export function Features() {
  return (
    <section aria-labelledby="recursos-titulo" className="flex scroll-mt-6 flex-col gap-5" id="recursos">
      <div className="flex flex-col gap-2">
        <p className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
          Recursos
          <Badge variant="outline">Em breve</Badge>
        </p>
        <h2 className="text-xl leading-7 tracking-tight text-pretty" id="recursos-titulo">
          Feito para a equipe não perder ninguém no meio das mensagens.
        </h2>
      </div>
      <ul className="grid gap-x-5 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature) => (
          <li key={feature.title} className="flex flex-col gap-1.5 border-t pt-4">
            <feature.icon aria-hidden className="text-muted-foreground size-4" />
            <h3 className="text-sm font-medium">{feature.title}</h3>
            <p className="text-muted-foreground text-sm leading-6">{feature.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
