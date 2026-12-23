"use client";

import { useEffect, useRef, useState } from "react";

// Três resultados publicados pela OpenAI com prova formalizada em Lean, explicados em palavras simples.
// Os desenhos são calculados aqui: servem para entender a pergunta, não são a prova.

const PROBLEMAS = [
  { titulo: "Cores no plano", passos: 4 },
  { titulo: "Fábrica de tijolos", passos: 3 },
  { titulo: "Frações egípcias", passos: 3 },
] as const;

/* Cores no plano: com 5 cores, sempre sobram dois pontos da mesma cor a 1 de distância. */

const CORES = ["#4355ee", "#f59e0b", "#10b981", "#e11d48", "#8b5cf6"];
const RAIO = 11; // hexágono
const VARETA = 56; // o "1" de distância, no desenho

type Ponto = { x: number; y: number };

// Qual cor tem o hexágono em que o ponto cai.
function corDe({ x, y }: Ponto) {
  const q = ((Math.sqrt(3) / 3) * x - y / 3) / RAIO;
  const r = ((2 / 3) * y) / RAIO;
  let [a, b, c] = [Math.round(q), Math.round(-q - r), Math.round(r)];
  const [da, db, dc] = [Math.abs(a - q), Math.abs(b + q + r), Math.abs(c - r)];
  if (da > db && da > dc) a = -b - c;
  else if (db <= dc) c = -a - b;
  return (((a + 2 * c) % 5) + 5) % 5;
}

const centro = (q: number, r: number) => ({ x: RAIO * Math.sqrt(3) * (q + r / 2), y: RAIO * 1.5 * r });

const HEXAGONOS = Array.from({ length: 9 }, (_, i) => i - 1).flatMap((r) =>
  Array.from({ length: 15 }, (_, j) => j - 1 - Math.floor(r / 2)).map((q) => ({ ...centro(q, r), chave: `${q},${r}` })),
);

const contorno = ({ x, y }: Ponto) =>
  Array.from({ length: 6 }, (_, i) => {
    const angulo = (Math.PI / 180) * (60 * i - 30);
    return `${(x + RAIO * Math.cos(angulo)).toFixed(1)},${(y + RAIO * Math.sin(angulo)).toFixed(1)}`;
  }).join(" ");

// Para cada ponto de partida, gira a vareta até as duas pontas caírem na mesma cor.
const PARES = [
  { x: 48, y: 36 },
  { x: 118, y: 82 },
  { x: 84, y: 30 },
  { x: 62, y: 80 },
].map((inicio) => {
  for (let grau = 0; grau < 360; grau += 3) {
    const fim = {
      x: inicio.x + VARETA * Math.cos((grau * Math.PI) / 180),
      y: inicio.y + VARETA * Math.sin((grau * Math.PI) / 180),
    };
    const dentro = fim.x > 8 && fim.x < 192 && fim.y > 8 && fim.y < 102;
    if (dentro && corDe(fim) === corDe(inicio)) return { inicio, fim };
  }
  return { inicio, fim: inicio };
});

function Cores({ passo }: { passo: number }) {
  const { inicio, fim } = PARES[passo];
  return (
    <svg viewBox="0 0 200 110" className="size-full overflow-hidden rounded-md" preserveAspectRatio="xMidYMid slice">
      {HEXAGONOS.map((hexagono) => (
        <polygon
          key={hexagono.chave}
          points={contorno(hexagono)}
          fill={CORES[corDe(hexagono)]}
          fillOpacity={0.45}
          stroke="#fff"
          strokeWidth={1}
        />
      ))}
      <line x1={inicio.x} y1={inicio.y} x2={fim.x} y2={fim.y} stroke="#171717" strokeWidth={2.5} />
      {[inicio, fim].map((ponta, i) => (
        <circle key={i} cx={ponta.x} cy={ponta.y} r={5} fill={CORES[corDe(ponta)]} stroke="#171717" strokeWidth={2} />
      ))}
    </svg>
  );
}

/* Fábrica de tijolos: ligar todos os fornos a todos os depósitos obriga linhas a se cruzar. */

// O desenho com o menor número de cruzamentos: metade dos pontos de cada lado do centro.
function desenho(quantos: number) {
  const fileira = (passo: number) => {
    const meio = Math.ceil(quantos / 2);
    const lugares = Array.from({ length: quantos }, (_, i) => (i < meio ? i - meio : i - meio + 1) * passo);
    // Com quantidade ímpar sobra um lado: o desenho inteiro é deslocado para o meio do quadro.
    const sobra = (lugares[0] + lugares[quantos - 1]) / 2;
    return lugares.map((lugar) => ({ lugar: lugar - sobra, centro: -sobra }));
  };
  const fornos = fileira(32).map(({ lugar }) => lugar);
  const depositos = fileira(20).map(({ lugar }) => lugar);
  // O ponto onde as duas fileiras se cruzam.
  const eixo = { x: fileira(32)[0].centro, y: fileira(20)[0].centro };
  const base = fornos.map((x) => ({ x, y: eixo.y }));
  const topo = depositos.map((y) => ({ x: eixo.x, y }));
  const linhas = base.flatMap((de) => topo.map((para) => ({ de, para })));
  const cruzamentos: Ponto[] = [];
  linhas.forEach((a, i) => {
    for (const b of linhas.slice(i + 1)) {
      const d = (a.para.x - a.de.x) * (b.para.y - b.de.y) - (a.para.y - a.de.y) * (b.para.x - b.de.x);
      if (!d) continue;
      const t = ((b.de.x - a.de.x) * (b.para.y - b.de.y) - (b.de.y - a.de.y) * (b.para.x - b.de.x)) / d;
      const u = ((b.de.x - a.de.x) * (a.para.y - a.de.y) - (b.de.y - a.de.y) * (a.para.x - a.de.x)) / d;
      if (t > 0.001 && t < 0.999 && u > 0.001 && u < 0.999) {
        cruzamentos.push({ x: a.de.x + t * (a.para.x - a.de.x), y: a.de.y + t * (a.para.y - a.de.y) });
      }
    }
  });
  return { fornos: base, depositos: topo, linhas, cruzamentos };
}

const FABRICAS = [3, 4, 5].map((quantos) => ({ quantos, ...desenho(quantos) }));

function Tijolos({ passo }: { passo: number }) {
  const { fornos, depositos, linhas, cruzamentos } = FABRICAS[passo];
  return (
    <svg viewBox="-90 -56 180 112" className="size-full">
      {linhas.map(({ de, para }, i) => (
        <line key={i} x1={de.x} y1={de.y} x2={para.x} y2={para.y} stroke="#a3a3a3" strokeWidth={1} />
      ))}
      {cruzamentos.map(({ x, y }, i) => (
        <circle key={i} cx={x} cy={y} r={2.6} fill="#e11d48" />
      ))}
      {fornos.map(({ x, y }) => (
        <rect key={x} x={x - 4} y={y - 4} width={8} height={8} rx={1} fill="#404040" />
      ))}
      {depositos.map(({ x, y }) => (
        <circle key={y} cx={x} cy={y} r={4} fill="#4355ee" />
      ))}
    </svg>
  );
}

/* Frações egípcias: toda fração é uma soma de frações 1/n diferentes. */

const FRACOES = [
  { de: 5, sobre: 6, partes: [2, 3] },
  { de: 4, sobre: 5, partes: [2, 4, 20] },
  { de: 8, sobre: 11, partes: [2, 6, 22, 66] },
];

function Fracoes({ passo }: { passo: number }) {
  const { de, sobre, partes } = FRACOES[passo];
  // Onde cada parcela começa na barra.
  const inicios = partes.map((_, i) => partes.slice(0, i).reduce((soma, n) => soma + 180 / n, 10));
  return (
    <svg viewBox="0 0 200 110" className="size-full">
      <text x={100} y={26} textAnchor="middle" fontSize={20} fontWeight={600} fill="#171717">
        {de}/{sobre}
      </text>
      <rect x={10} y={42} width={180} height={26} rx={4} fill="#e5e5e5" />
      {partes.map((n, i) => (
        <rect key={n} x={inicios[i]} y={42} width={180 / n - 1} height={26} rx={2} fill={CORES[i]} />
      ))}
      <text x={100} y={94} textAnchor="middle" fontSize={15} fill="#404040">
        {partes.map((n) => `1/${n}`).join(" + ")}
      </text>
    </svg>
  );
}

function legenda(problema: number, passo: number) {
  if (problema === 0) return "Com 5 cores não dá: sempre há dois pontos da mesma cor a 1 de distância.";
  if (problema === 2) return "Toda fração é uma soma de 1/n diferentes, com pouquíssimas parcelas.";
  const { quantos, cruzamentos } = FABRICAS[passo];
  return `${quantos} fornos e ${quantos} depósitos: não dá pra ter menos de ${cruzamentos.length} ${
    cruzamentos.length === 1 ? "cruzamento" : "cruzamentos"
  }.`;
}

export function MatematicaDeMaquina({ className = "" }: { className?: string }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [{ problema, passo, fixo }, setEstado] = useState({ problema: 0, passo: 0, fixo: false });
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    if (!caixa.current) return;
    const visao = new IntersectionObserver((entradas) => setVisivel(entradas[entradas.length - 1].isIntersecting));
    visao.observe(caixa.current);
    return () => visao.disconnect();
  }, []);

  useEffect(() => {
    if (!visivel) return;
    // Passa sozinho pelos problemas até alguém escolher um, mais devagar para quem pede menos movimento.
    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const relogio = setInterval(
      () => {
        setEstado((atual) => {
          const proximo = atual.passo + 1;
          if (proximo < PROBLEMAS[atual.problema].passos) return { ...atual, passo: proximo };
          return {
            ...atual,
            passo: 0,
            problema: atual.fixo ? atual.problema : (atual.problema + 1) % PROBLEMAS.length,
          };
        });
      },
      calmo ? 3500 : 2000,
    );
    return () => clearInterval(relogio);
  }, [visivel]);

  const escolher = (indice: number) => setEstado({ problema: indice, passo: 0, fixo: true });
  const Desenho = [Cores, Tijolos, Fracoes][problema];

  return (
    <div ref={caixa} className={`flex size-full min-h-0 flex-col gap-1.5 text-center ${className}`}>
      <p className="text-xs font-medium text-neutral-800">{PROBLEMAS[problema].titulo}</p>
      <button
        type="button"
        onClick={() => escolher((problema + 1) % PROBLEMAS.length)}
        aria-label="Próximo problema"
        className="min-h-0 flex-1 cursor-pointer"
      >
        <Desenho passo={passo} />
      </button>
      <p className="text-[11px] leading-tight text-neutral-600" aria-live={fixo ? "polite" : "off"}>
        {legenda(problema, passo)}
      </p>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] leading-tight text-neutral-600">OpenAI, prova em Lean</span>
        <div className="flex" role="group" aria-label="Escolher problema">
          {PROBLEMAS.map(({ titulo }, i) => (
            <button
              key={titulo}
              type="button"
              onClick={() => escolher(i)}
              aria-label={titulo}
              aria-pressed={i === problema}
              className="grid size-6 cursor-pointer place-items-center"
            >
              <span className={`size-1.5 rounded-full ${i === problema ? "bg-neutral-800" : "bg-neutral-300"}`} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
