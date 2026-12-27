"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

// Cada desenho é uma curva calculada na hora e traçada em SVG: a conta que aparece embaixo é a mesma que faz a linha.
// São três famílias de formas do Abztract, por isso o mesmo desenho abre lá para ajustar e baixar.

const ABZTRACT = "https://host-abztract.vercel.app/";
const VOLTA = Math.PI * 2;
const ORDEM = ["spiro", "lissajous", "rose"] as const;
// Quanto as duas ondas da figura de Lissajous começam defasadas, em graus.
const DEFASAGEM = 20;

type Familia = (typeof ORDEM)[number];
// a e b são os dois ritmos da curva; ajuste é o quanto o segundo círculo do espirógrafo se afasta.
type Desenho = { familia: Familia; a: number; b: number; ajuste: number };
type Ponto = [number, number];

const PRIMEIRO: Desenho = { familia: "spiro", a: 7, b: 3, ajuste: 0.25 };

const mdc = (a: number, b: number): number => (b ? mdc(b, a % b) : a);
const inteiro = (minimo: number, maximo: number) => minimo + Math.floor(Math.random() * (maximo - minimo + 1));
const numero = (valor: number) => String(Math.round(valor * 10) / 10).replace(".", ",");
const vezes = (n: number) => (n === 1 ? "t" : `${n}t`);
const braco = ({ b, ajuste }: Desenho) => b * (0.2 + ajuste * 2.8);

// Ritmos sem divisor comum, para a linha não passar duas vezes pelo mesmo lugar.
function ritmos(a: [number, number], b: [number, number]) {
  for (;;) {
    const par = { a: inteiro(...a), b: inteiro(...b) };
    if (par.a !== par.b && mdc(par.a, par.b) === 1) return par;
  }
}

function sortear(anterior: Desenho): Desenho {
  const familia = ORDEM[(ORDEM.indexOf(anterior.familia) + 1) % ORDEM.length];
  if (familia === "spiro") return { familia, ...ritmos([3, 11], [2, 7]), ajuste: inteiro(1, 3) / 4 };
  if (familia === "lissajous") return { familia, ...ritmos([2, 5], [3, 7]), ajuste: 0 };
  return { familia, a: inteiro(4, 11), b: 1, ajuste: 0 };
}

function pontos(desenho: Desenho): Ponto[] {
  const { familia, a, b } = desenho;
  const fim = familia === "spiro" ? VOLTA * b : VOLTA;
  const distancia = braco(desenho);
  return Array.from({ length: 1401 }, (_, i): Ponto => {
    const t = (fim * i) / 1400;
    if (familia === "lissajous") return [Math.sin(a * t + (DEFASAGEM * Math.PI) / 180), Math.sin(b * t)];
    if (familia === "rose") {
      const raio = 0.6 + 0.34 * Math.cos(a * t);
      return [raio * Math.cos(t), raio * Math.sin(t)];
    }
    return [a * Math.cos(t) + distancia * Math.cos((a / b) * t), a * Math.sin(t) - distancia * Math.sin((a / b) * t)];
  });
}

// Encaixa a curva no quadro de 500 por 500 e mede o comprimento até cada ponto, para a caneta acompanhar o traço.
function tracar(desenho: Desenho) {
  const originais = pontos(desenho);
  const xs = originais.map(([x]) => x);
  const ys = originais.map(([, y]) => y);
  const [menorX, maiorX, menorY, maiorY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const escala = 450 / Math.max(maiorX - menorX, maiorY - menorY);
  const encaixados = originais.map(([x, y]): Ponto => [
    250 + (x - (menorX + maiorX) / 2) * escala,
    250 + (y - (menorY + maiorY) / 2) * escala,
  ]);
  const comprimentos = [0];
  for (let i = 1; i < encaixados.length; i++) {
    const [[x0, y0], [x1, y1]] = [encaixados[i - 1], encaixados[i]];
    comprimentos.push(comprimentos[i - 1] + Math.hypot(x1 - x0, y1 - y0));
  }
  const linha = encaixados.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
  return { encaixados, comprimentos, linha };
}

function nome({ familia, a }: Desenho) {
  if (familia === "spiro") return "Espirógrafo · dois giros";
  if (familia === "lissajous") return "Lissajous · duas ondas";
  return `Roseta · ${a} pétalas`;
}

function conta(desenho: Desenho): [string, string] {
  const { familia, a, b } = desenho;
  if (familia === "lissajous") return [`x = sen(${vezes(a)} + ${DEFASAGEM}°)`, `y = sen(${vezes(b)})`];
  if (familia === "rose") return [`r = 0,6 + 0,34·cos(${a}θ)`, "θ vai de 0° a 360°"];
  const distancia = numero(braco(desenho));
  const angulo = `${vezes(a)}${b === 1 ? "" : `/${b}`}`;
  return [`x = ${a}·cos t + ${distancia}·cos(${angulo})`, `y = ${a}·sen t − ${distancia}·sen(${angulo})`];
}

// O Abztract guarda o desenho no endereço, então os mesmos números abrem a mesma forma lá.
function endereco({ familia, a, b, ajuste }: Desenho) {
  const busca = new URLSearchParams({
    seed: "portfolio",
    family: familia,
    style: "outline",
    frequency: String(a),
    detail: String(b),
    phase: String(familia === "lissajous" ? DEFASAGEM : 0),
    warp: String(ajuste),
    stroke: "2.5",
    rotation: "0",
  });
  return `${ABZTRACT}?${busca}`;
}

export function DaEquacaoAoDesenho({ className = "" }: { className?: string }) {
  const caixa = useRef<HTMLDivElement>(null);
  const traco = useRef<SVGPathElement>(null);
  const caneta = useRef<SVGCircleElement>(null);
  const [desenho, setDesenho] = useState(PRIMEIRO);
  const [visivel, setVisivel] = useState(false);
  const { encaixados, comprimentos, linha } = useMemo(() => tracar(desenho), [desenho]);

  useEffect(() => {
    if (!caixa.current) return;
    const visao = new IntersectionObserver((entradas) => setVisivel(entradas[entradas.length - 1].isIntersecting));
    visao.observe(caixa.current);
    return () => visao.disconnect();
  }, []);

  // Roda antes da pintura para o desenho novo não aparecer inteiro por um instante.
  useLayoutEffect(() => {
    const curva = traco.current;
    const ponta = caneta.current;
    if (!visivel || !curva || !ponta) return;
    // Quem pede menos movimento no aparelho vê a linha crescer mais devagar.
    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duracao = calmo ? 10000 : 5000;
    const pausa = 2500;
    let inicio = 0;
    let quadro = 0;
    let indice = 0;

    const mostrar = (parte: number) => {
      const alvo = parte * comprimentos[comprimentos.length - 1];
      while (indice < comprimentos.length - 1 && comprimentos[indice] < alvo) indice++;
      curva.style.strokeDashoffset = String(1 - parte);
      ponta.setAttribute("cx", String(encaixados[indice][0]));
      ponta.setAttribute("cy", String(encaixados[indice][1]));
      ponta.style.opacity = parte < 1 ? "1" : "0";
    };

    const ciclo = (agora: number) => {
      inicio ||= agora;
      mostrar(Math.min((agora - inicio) / duracao, 1));
      if (agora - inicio < duracao + pausa) quadro = requestAnimationFrame(ciclo);
      else setDesenho(sortear);
    };

    mostrar(0);
    quadro = requestAnimationFrame(ciclo);
    return () => cancelAnimationFrame(quadro);
  }, [visivel, encaixados, comprimentos]);

  const [linhaX, linhaY] = conta(desenho);

  return (
    <div ref={caixa} className={`flex size-full min-h-0 flex-col gap-1.5 text-center ${className}`}>
      <p className="text-xs font-medium text-neutral-800">{nome(desenho)}</p>
      <button
        type="button"
        onClick={() => setDesenho(sortear)}
        aria-label="Sortear outro desenho"
        className="min-h-0 flex-1 cursor-pointer"
      >
        <svg viewBox="0 0 500 500" className="size-full" aria-hidden="true">
          <path
            ref={traco}
            d={linha}
            pathLength={1}
            strokeDasharray={1}
            fill="none"
            stroke="#171717"
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle ref={caneta} r={11} fill="#4355ee" style={{ opacity: 0 }} />
        </svg>
      </button>
      <p className="font-mono text-[10px] leading-tight whitespace-nowrap text-neutral-700">
        {linhaX}
        <br />
        {linhaY}
      </p>
      <div className="flex items-center justify-between gap-2 text-[11px] leading-6 text-neutral-600">
        <a
          href={endereco(desenho)}
          target="_blank"
          rel="noopener"
          className="underline underline-offset-2 hover:text-neutral-900"
        >
          Abrir no Abztract
        </a>
        <button type="button" onClick={() => setDesenho(sortear)} className="cursor-pointer hover:text-neutral-900">
          Outro desenho
        </button>
      </div>
    </div>
  );
}
