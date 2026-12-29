"use client";

import { useEffect, useRef, useState } from "react";

// Um resultado publicado pela OpenAI com prova formalizada em Lean, explicado em palavras simples: toda fração menor
// que 1 é uma soma de pouquíssimas frações 1/n diferentes, como Erdős suspeitava.
// Os exemplos são calculados aqui: servem para entender a ideia, não são a prova.

const FRACOES = [
  { de: 5, sobre: 6, partes: [2, 3] },
  { de: 4, sobre: 5, partes: [2, 4, 20] },
  { de: 5, sobre: 7, partes: [2, 5, 70] },
  { de: 8, sobre: 11, partes: [2, 6, 22, 66] },
];

// A mesma cor liga o pedaço da barra ao número da soma. No texto ela é mais escura, para dar leitura.
const CORES = ["#4355ee", "#f59e0b", "#10b981", "#e11d48"];
const TINTAS = ["#3346d3", "#b45309", "#047857", "#be123c"];

// Depois da última parcela, a soma fica parada por mais estes passos antes de trocar de fração.
const PAUSA = 2;

function Barra({ fracao, parcelas }: { fracao: number; parcelas: number }) {
  const { de, sobre, partes } = FRACOES[fracao];
  // Onde cada parcela começa na barra.
  const inicios = partes.map((_, i) => partes.slice(0, i).reduce((soma, n) => soma + 180 / n, 10));
  const alvo = 10 + (180 * de) / sobre;
  return (
    <svg viewBox="0 0 200 116" className="size-full" aria-hidden="true">
      <text x={100} y={24} textAnchor="middle" fontSize={24} fontWeight={600} fill="#171717">
        {de}/{sobre}
      </text>
      <rect x={10} y={42} width={180} height={28} rx={4} fill="#e5e5e5" />
      {partes.map((n, i) => (
        <rect
          key={`${fracao}-${n}`}
          x={inicios[i]}
          y={42}
          width={Math.max(1.5, 180 / n - 1)}
          height={28}
          rx={1.5}
          fill={CORES[i]}
          opacity={i < parcelas ? 1 : 0}
          className="motion-safe:transition-opacity motion-safe:duration-500"
        />
      ))}
      {/* A marca mostra onde a soma precisa chegar. */}
      <line x1={alvo} y1={36} x2={alvo} y2={76} stroke="#171717" strokeWidth={1.2} strokeDasharray="3 2" />
      <text x={10} y={82} fontSize={9} fill="#737373">
        0
      </text>
      <text x={190} y={82} textAnchor="end" fontSize={9} fill="#737373">
        1
      </text>
      <text x={100} y={106} textAnchor="middle" fontSize={16} fontWeight={500} fill="#171717">
        {partes.map((n, i) => (
          <tspan key={n} opacity={i < parcelas ? 1 : 0.18}>
            {i > 0 && " + "}
            <tspan fill={TINTAS[i]}>1/{n}</tspan>
          </tspan>
        ))}
      </text>
    </svg>
  );
}

export function MatematicaDeMaquina({ className = "" }: { className?: string }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [{ fracao, passo }, setEstado] = useState({ fracao: 0, passo: FRACOES[0].partes.length, fixo: false });
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    if (!caixa.current) return;
    const visao = new IntersectionObserver((entradas) => setVisivel(entradas[entradas.length - 1].isIntersecting));
    visao.observe(caixa.current);
    return () => visao.disconnect();
  }, []);

  useEffect(() => {
    if (!visivel) return;
    // Passa sozinho pelas frações até alguém escolher uma, mais devagar para quem pede menos movimento.
    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const relogio = setInterval(
      () => {
        setEstado((atual) => {
          if (atual.passo < FRACOES[atual.fracao].partes.length + PAUSA) return { ...atual, passo: atual.passo + 1 };
          return { ...atual, passo: 1, fracao: atual.fixo ? atual.fracao : (atual.fracao + 1) % FRACOES.length };
        });
      },
      calmo ? 1600 : 900,
    );
    return () => clearInterval(relogio);
  }, [visivel]);

  const escolher = (indice: number) => setEstado({ fracao: indice, passo: 1, fixo: true });
  const { de, sobre, partes } = FRACOES[fracao];

  return (
    <div ref={caixa} className={`flex size-full min-h-0 flex-col gap-1.5 text-center ${className}`}>
      <p className="text-xs font-medium text-neutral-800">Frações egípcias</p>
      <button
        type="button"
        onClick={() => escolher((fracao + 1) % FRACOES.length)}
        aria-label={`${de}/${sobre} é igual a ${partes.map((n) => `1/${n}`).join(" mais ")}. Ver a próxima fração`}
        className="min-h-0 flex-1 cursor-pointer"
      >
        <Barra fracao={fracao} parcelas={passo} />
      </button>
      <p className="text-[11px] leading-tight text-neutral-600">
        Toda fração é uma soma de pouquíssimas 1/n diferentes, como Erdős suspeitava.
      </p>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] leading-tight text-neutral-600">OpenAI, prova em Lean</span>
        <div className="flex" role="group" aria-label="Escolher fração">
          {FRACOES.map((item, i) => (
            <button
              key={item.sobre}
              type="button"
              onClick={() => escolher(i)}
              aria-label={`${item.de}/${item.sobre}`}
              aria-pressed={i === fracao}
              className="grid size-6 cursor-pointer place-items-center"
            >
              <span className={`size-1.5 rounded-full ${i === fracao ? "bg-neutral-800" : "bg-neutral-300"}`} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
