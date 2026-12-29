import { Plus } from "lucide-react";

const QUESTIONS = [
  { question: "Já dá para usar?", answer: "Ainda não. O Balcão está sendo construído, e o que está aqui é o plano." },
  {
    question: "O WhatsApp é conectado de que jeito?",
    answer:
      "Pela conexão oficial da Meta. Programas não oficiais vão contra os termos do WhatsApp e podem fazer o número ser banido.",
  },
  {
    question: "Vou precisar trocar de número?",
    answer: "Antes de conectar, explicamos o que muda no seu número e no aplicativo do WhatsApp.",
  },
  {
    question: "As mensagens do WhatsApp são cobradas?",
    answer:
      "Sim, a Meta cobra pelas mensagens enviadas pela conexão oficial. Hoje, cada número tem 1.000 respostas de atendimento grátis por mês. Acima disso, e nas campanhas, há cobrança por mensagem.",
  },
  {
    question: "Quanto vai custar o Balcão?",
    answer: "O preço ainda não está definido.",
  },
];

export function Questions() {
  return (
    <section aria-labelledby="perguntas-titulo" className="flex scroll-mt-6 flex-col gap-3" id="perguntas">
      <h2 className="text-xl leading-7 tracking-tight" id="perguntas-titulo">
        Perguntas frequentes
      </h2>
      <div>
        {QUESTIONS.map((item) => (
          <details key={item.question} className="group border-b">
            <summary className="focus-visible:ring-ring/50 flex cursor-pointer list-none items-center justify-between gap-4 rounded-sm py-3 text-sm font-medium outline-none focus-visible:ring-3 [&::-webkit-details-marker]:hidden">
              {item.question}
              <Plus aria-hidden className="text-muted-foreground size-4 shrink-0 group-open:rotate-45" />
            </summary>
            <p className="text-muted-foreground max-w-2xl pb-3 text-sm leading-6">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
