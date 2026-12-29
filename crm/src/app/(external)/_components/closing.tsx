import type { ReactNode } from "react";

import Link from "next/link";

import { Download, KeyRound, Plus, ShieldCheck } from "lucide-react";

import { TRIAL_DAYS } from "@/lib/billing";
import { sigraPix } from "@/server/billing/config";

import { CallToAction } from "./call-to-action";

const DATA_FACTS = [
  {
    icon: ShieldCheck,
    title: "Separados por empresa",
    text: "Os dados da sua empresa não se misturam com os das outras.",
  },
  { icon: KeyRound, title: "Cada um com o seu acesso", text: "Cada pessoa da equipe entra com a própria senha." },
  { icon: Download, title: "Saem em planilha", text: "O dono baixa a lista de clientes quando quiser." },
];

const linkStyle = "text-foreground underline underline-offset-4";

/** As respostas repetem o que os Termos de Uso e as telas fazem hoje: mudou lá, mude aqui. */
async function questions(): Promise<{ question: string; answer: ReactNode }[]> {
  // O teste grátis só existe com a assinatura aberta.
  const open = (await sigraPix()) !== null;

  return [
    {
      question: "O preço é por pessoa?",
      answer: (
        <>
          Não. É um valor por mês para a empresa toda, e o plano diz quantas pessoas entram.{" "}
          <Link href="/precos" prefetch={false} className={linkStyle}>
            Ver os planos
          </Link>
          .
        </>
      ),
    },
    {
      question: "Preciso de cartão para criar a conta?",
      answer: open
        ? `Não. Contas novas têm ${TRIAL_DAYS} dias grátis, sem cartão.`
        : "Não. A conta é criada sem cartão.",
    },
    {
      question: "Dá para trazer os clientes que já tenho?",
      answer: "Sim, por uma planilha .xlsx ou .csv. Nada é gravado antes de você conferir.",
    },
    {
      question: "O SIGRA manda mensagem no WhatsApp sozinho?",
      answer: "Não. Ele deixa a mensagem pronta e abre a conversa no WhatsApp. Quem envia é você.",
    },
    {
      question: "Funciona no celular?",
      answer: "Sim. Abre no navegador e pode ficar na tela inicial, como um app.",
    },
    {
      question: "Posso cancelar quando quiser?",
      answer: "Sim, pelo WhatsApp. Depois do cancelamento não há novas cobranças.",
    },
  ];
}

export async function Closing() {
  const items = await questions();
  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="dados-titulo" className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <p className="text-muted-foreground text-xs font-medium">Seus dados</p>
          <h2 className="text-xl leading-7 tracking-tight text-pretty" id="dados-titulo">
            O que você registra é da sua empresa.
          </h2>
        </div>
        <ul className="grid gap-5 sm:grid-cols-3">
          {DATA_FACTS.map((fact) => (
            <li key={fact.title} className="flex flex-col gap-1.5">
              <fact.icon aria-hidden className="text-muted-foreground size-4" />
              <h3 className="text-sm font-medium">{fact.title}</h3>
              <p className="text-muted-foreground text-sm leading-6">{fact.text}</p>
            </li>
          ))}
        </ul>
        <p className="text-muted-foreground text-sm leading-6">
          Os detalhes estão na{" "}
          <Link href="/privacidade" prefetch={false} className={linkStyle}>
            Política de Privacidade
          </Link>
          .
        </p>
      </section>

      <section aria-labelledby="perguntas-titulo" className="flex flex-col gap-3">
        <h2 className="text-xl leading-7 tracking-tight" id="perguntas-titulo">
          Perguntas frequentes
        </h2>
        <div>
          {items.map((item) => (
            <details key={item.question} className="group border-b">
              <summary className="focus-visible:ring-ring/50 flex cursor-pointer list-none items-center justify-between gap-4 rounded-sm py-3 text-sm font-medium outline-none focus-visible:ring-3 [&::-webkit-details-marker]:hidden">
                {item.question}
                <Plus aria-hidden className="text-muted-foreground size-4 shrink-0 group-open:rotate-45" />
              </summary>
              <p className="text-muted-foreground pb-3 text-sm leading-6">{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section aria-labelledby="comecar-titulo" className="bg-muted/40 flex flex-col gap-4 rounded-xl border p-5">
        <h2 className="text-xl leading-7 tracking-tight text-pretty" id="comecar-titulo">
          Comece hoje pelo seu ramo.
        </h2>
        <CallToAction />
      </section>
    </div>
  );
}
