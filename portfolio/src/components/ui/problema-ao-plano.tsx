"use client";

import { useState } from "react";

import { motion, useReducedMotion } from "motion/react";

export type Caminho = {
  id: string;
  atalho: string;
  problema: string;
  solucao: string;
};

const caminhosIniciais: Caminho[] = [
  {
    id: "sistema",
    atalho: "Um sistema",
    problema: "Preciso de um sistema no meu negócio",
    solucao: "Implanto o software, com mensalidade e suporte",
  },
  {
    id: "ia",
    atalho: "Usar IA",
    problema: "Quero usar IA no dia a dia",
    solucao: "Ensino a usar IA",
  },
  {
    id: "computador",
    atalho: "Computador",
    problema: "Meu computador está com problema",
    solucao: "Dou suporte técnico de computador",
  },
  {
    id: "ideia",
    atalho: "Uma ideia",
    problema: "Tenho uma ideia de projeto",
    solucao: "Crio o projeto, do zero ou com código aberto",
  },
];

type ProblemaAoPlanoProps = {
  caminhos?: Caminho[];
  whatsappNumber?: string;
  pergunta?: string;
  className?: string;
};

export function ProblemaAoPlano({
  caminhos = caminhosIniciais,
  whatsappNumber,
  pergunta = "Do que você precisa?",
  className = "",
}: ProblemaAoPlanoProps) {
  const [escolhido, setEscolhido] = useState(caminhos[0].id);
  const calmo = useReducedMotion();
  const caminho = caminhos.find(({ id }) => id === escolhido) ?? caminhos[0];
  const mensagem = encodeURIComponent(`Oi! ${caminho.problema}.`);

  return (
    <div className={`flex size-full flex-col justify-center gap-2 ${className}`}>
      <p className="text-center text-[13px] font-medium text-neutral-900">{pergunta}</p>
      <div role="group" aria-label={pergunta} className="grid grid-cols-2 gap-1.5">
        {caminhos.map(({ id, atalho }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === caminho.id}
            onClick={() => setEscolhido(id)}
            className="cursor-pointer rounded-md border border-neutral-200 bg-white px-1.5 py-1.5 text-xs text-neutral-600 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 aria-pressed:border-neutral-900 aria-pressed:bg-neutral-900 aria-pressed:text-white"
          >
            {atalho}
          </button>
        ))}
      </div>
      <div aria-live="polite" className="relative flex flex-col gap-3 py-1 pl-5 text-xs leading-4">
        <motion.span
          key={`fio-${caminho.id}`}
          aria-hidden="true"
          className="absolute top-3 bottom-5 left-[5px] w-0.5 origin-top bg-[#4355ee]"
          initial={calmo ? false : { scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={{ duration: 0.45, ease: "easeInOut" }}
        />
        <p className="relative text-neutral-600">
          <span
            aria-hidden="true"
            className="absolute top-0.5 -left-5 size-3 rounded-full border-2 border-[#4355ee] bg-white"
          />
          {caminho.problema}
        </p>
        <motion.p
          key={caminho.id}
          className="relative min-h-8 font-medium text-neutral-900"
          initial={calmo ? false : { opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.3 }}
        >
          <span aria-hidden="true" className="absolute top-0.5 -left-5 size-3 rounded-full bg-[#4355ee]" />
          {caminho.solucao}
        </motion.p>
      </div>
      {whatsappNumber && (
        <a
          href={`https://wa.me/${whatsappNumber}?text=${mensagem}`}
          target="_blank"
          rel="noopener"
          className="grid h-8 shrink-0 place-items-center rounded-md bg-[#4355ee] text-xs font-medium text-white hover:bg-[#3544d4] focus-visible:outline-2 focus-visible:outline-offset-2 pointer-coarse:h-9"
        >
          Mandar no WhatsApp
        </a>
      )}
    </div>
  );
}
