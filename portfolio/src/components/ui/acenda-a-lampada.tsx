"use client";

import { useState } from "react";

export type Porta = "E" | "OU" | "XOU" | "NÃO";

export type Circuito = {
  chaves: { id: string; y: number }[];
  // Cada porta só pode usar chaves ou portas que aparecem antes dela. A última acende a lâmpada.
  portas: { id: string; porta: Porta; de: string[]; x: number; y: number }[];
};

const DICAS: Record<Porta, string> = {
  E: "E: precisa das duas",
  OU: "OU: basta uma",
  XOU: "XOU: só uma das duas",
  NÃO: "NÃO: inverte",
};

// Desenho em um quadro de 300 por 240.
const circuitosIniciais: Circuito[] = [
  {
    chaves: [
      { id: "A", y: 70 },
      { id: "B", y: 170 },
    ],
    portas: [{ id: "p1", porta: "E", de: ["A", "B"], x: 165, y: 120 }],
  },
  {
    chaves: [
      { id: "A", y: 45 },
      { id: "B", y: 115 },
      { id: "C", y: 195 },
    ],
    portas: [
      { id: "p1", porta: "OU", de: ["A", "B"], x: 122, y: 80 },
      { id: "p2", porta: "E", de: ["p1", "C"], x: 196, y: 140 },
    ],
  },
  {
    chaves: [
      { id: "A", y: 45 },
      { id: "B", y: 120 },
      { id: "C", y: 195 },
    ],
    portas: [
      { id: "n", porta: "NÃO", de: ["B"], x: 96, y: 120 },
      { id: "p1", porta: "E", de: ["A", "n"], x: 156, y: 82 },
      { id: "p2", porta: "E", de: ["p1", "C"], x: 210, y: 145 },
    ],
  },
  {
    chaves: [
      { id: "A", y: 45 },
      { id: "B", y: 115 },
      { id: "C", y: 195 },
    ],
    portas: [
      { id: "x", porta: "XOU", de: ["A", "B"], x: 124, y: 80 },
      { id: "n", porta: "NÃO", de: ["C"], x: 124, y: 195 },
      { id: "p", porta: "E", de: ["x", "n"], x: 198, y: 138 },
    ],
  },
  {
    chaves: [
      { id: "A", y: 45 },
      { id: "B", y: 120 },
      { id: "C", y: 195 },
    ],
    portas: [
      { id: "x1", porta: "XOU", de: ["A", "B"], x: 124, y: 82 },
      { id: "x2", porta: "XOU", de: ["B", "C"], x: 124, y: 158 },
      { id: "p", porta: "E", de: ["x1", "x2"], x: 198, y: 120 },
    ],
  },
];

function calcular({ portas }: Circuito, ligadas: Record<string, boolean>) {
  const valores = { ...ligadas };
  for (const { id, porta, de } of portas) {
    const [a, b] = de.map((origem) => Boolean(valores[origem]));
    valores[id] = porta === "E" ? a && b : porta === "OU" ? a || b : porta === "XOU" ? a !== b : !a;
  }
  return valores;
}

const fio = (aceso: boolean) => ({
  fill: "none",
  stroke: aceso ? "#4355ee" : "#d4d4d4",
  strokeWidth: 3,
  strokeLinejoin: "round" as const,
  className: "motion-safe:transition-[stroke]",
});

type AcendaALampadaProps = {
  circuitos?: Circuito[];
  className?: string;
};

export function AcendaALampada({ circuitos = circuitosIniciais, className = "" }: AcendaALampadaProps) {
  const [fase, setFase] = useState(0);
  const [ligadas, setLigadas] = useState<Record<string, boolean>>({});
  const circuito = circuitos[fase];
  const valores = calcular(circuito, ligadas);
  const saida = circuito.portas[circuito.portas.length - 1];
  const acesa = valores[saida.id];
  const ultima = fase === circuitos.length - 1;

  const posicao = (id: string) => {
    const porta = circuito.portas.find((item) => item.id === id);
    if (porta) return { x: porta.x + 21, y: porta.y };
    return { x: 30, y: circuito.chaves.find((item) => item.id === id)?.y ?? 0 };
  };

  return (
    <div className={`flex size-full flex-col gap-2 ${className}`}>
      <p className="text-center text-xs text-neutral-500">
        Circuito {fase + 1} de {circuitos.length}: acenda a lâmpada
      </p>
      <div className="@container-size grid min-h-0 flex-1 place-items-center">
        <div className="relative aspect-5/4 w-[min(100cqw,125cqh)]">
          <svg viewBox="0 0 300 240" aria-hidden="true" className="absolute inset-0 size-full">
            {circuito.portas.flatMap((porta) =>
              porta.de.map((origem, i) => {
                const de = posicao(origem);
                const y = porta.de.length === 1 ? porta.y : porta.y + (i === 0 ? -8 : 8);
                const x = porta.x - 21;
                const dobra = de.x + (x - de.x) * (i === 0 ? 0.6 : 0.75);
                return (
                  <path
                    key={`${porta.id}-${origem}`}
                    d={`M${de.x} ${de.y}H${dobra}V${y}H${x}`}
                    {...fio(valores[origem])}
                  />
                );
              }),
            )}
            <path d={`M${saida.x + 21} ${saida.y}H258`} {...fio(acesa)} />
            {circuito.portas.map(({ id, porta, x, y }) => (
              <g key={id}>
                <rect
                  x={x - 21}
                  y={y - 17}
                  width={42}
                  height={34}
                  rx={8}
                  fill="#fff"
                  stroke={valores[id] ? "#4355ee" : "#d4d4d4"}
                  strokeWidth={2}
                />
                <text x={x} y={y + 5} textAnchor="middle" fontSize={porta.length > 2 ? 13 : 15} fill="#262626">
                  {porta}
                </text>
              </g>
            ))}
            <g transform={`translate(275 ${saida.y})`}>
              {acesa && (
                <>
                  <circle r={25} fill="#fde047" opacity={0.3} />
                  <path
                    d="M0 -24V-31M17 -17L22 -22M-17 -17L-22 -22M17 17L22 22M-17 17L-22 22M0 24V31"
                    stroke="#eab308"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                  />
                </>
              )}
              <circle r={17} fill={acesa ? "#fde047" : "#fff"} stroke={acesa ? "#eab308" : "#d4d4d4"} strokeWidth={2} />
              {/* Bulbo e rosca da lâmpada. */}
              <path
                d="M-3.5 4C-3.5 1 -7 0 -7 -4A7 7 0 0 1 7 -4C7 0 3.5 1 3.5 4ZM-3 7.5H3M-1.5 10.5H1.5"
                fill="none"
                stroke={acesa ? "#854d0e" : "#a3a3a3"}
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </svg>
          {circuito.chaves.map(({ id, y }) => (
            <button
              key={id}
              type="button"
              role="switch"
              aria-checked={Boolean(ligadas[id])}
              aria-label={`Chave ${id}`}
              onClick={() => setLigadas((atual) => ({ ...atual, [id]: !atual[id] }))}
              className="absolute left-[10%] grid size-9 -translate-1/2 cursor-pointer place-items-center rounded-lg border-2 border-neutral-300 bg-white text-sm font-medium text-neutral-600 after:absolute after:-inset-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 aria-checked:border-[#4355ee] aria-checked:bg-[#4355ee] aria-checked:text-white motion-safe:transition-colors"
              style={{ top: `${(y / 240) * 100}%` }}
            >
              {id}
            </button>
          ))}
        </div>
      </div>
      <div
        role="status"
        className="flex min-h-8 items-center justify-center gap-2 text-center text-xs text-neutral-500"
      >
        {acesa ? (
          <>
            <span className="font-medium text-neutral-900">Acendeu!</span>
            <button
              type="button"
              onClick={() => {
                setFase(ultima ? 0 : fase + 1);
                setLigadas({});
              }}
              className="cursor-pointer rounded-md bg-neutral-900 px-2.5 py-1.5 text-white focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              {ultima ? "Jogar de novo" : "Próximo circuito"}
            </button>
          </>
        ) : (
          <span>{[...new Set(circuito.portas.map(({ porta }) => DICAS[porta]))].join(" · ")}</span>
        )}
      </div>
    </div>
  );
}
