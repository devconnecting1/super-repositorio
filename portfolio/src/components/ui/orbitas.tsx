"use client";

import { type MouseEvent, useEffect, useRef, useState } from "react";

type Planeta = { x: number; y: number; vx: number; vy: number; cor: string; raio: number; rastro: number[] };

// Medidas em frações do lado do quadro. GM foi escolhido para uma volta média levar uns quatro segundos.
const GM = 0.0666;
const SOL = 0.05;
const CORES = ["#7dd3fc", "#f9a8d4", "#86efac", "#c4b5fd", "#fdba74", "#fde68a"];

function criarPlaneta(x: number, y: number, impulso: number, indice: number): Planeta {
  const raio = Math.max(Math.hypot(x, y), SOL * 2);
  const angulo = Math.atan2(y, x);
  const velocidade = Math.sqrt(GM / raio) * impulso;
  return {
    x: raio * Math.cos(angulo),
    y: raio * Math.sin(angulo),
    vx: -Math.sin(angulo) * velocidade,
    vy: Math.cos(angulo) * velocidade,
    cor: CORES[indice % CORES.length],
    raio: 3 + (indice % 3),
    rastro: [],
  };
}

function mover(planeta: Planeta, tempo: number) {
  const passo = tempo / 8;
  for (let i = 0; i < 8; i++) {
    const distancia = Math.hypot(planeta.x, planeta.y);
    if (distancia < SOL) return;
    const puxao = -GM / distancia ** 3;
    planeta.vx += puxao * planeta.x * passo;
    planeta.vy += puxao * planeta.y * passo;
    planeta.x += planeta.vx * passo;
    planeta.y += planeta.vy * passo;
  }
  planeta.rastro.push(planeta.x, planeta.y);
  if (planeta.rastro.length > 120) planeta.rastro.splice(0, 2);
}

function noCeu(planeta: Planeta) {
  const distancia = Math.hypot(planeta.x, planeta.y);
  return distancia >= SOL && distancia < 1.2;
}

function adiantar(planeta: Planeta) {
  for (let i = 0; i < 50; i++) mover(planeta, 1 / 60);
  return planeta;
}

type OrbitasProps = {
  maximo?: number;
  className?: string;
};

export function Orbitas({ maximo = 9, className = "" }: OrbitasProps) {
  const tela = useRef<HTMLCanvasElement>(null);
  const planetas = useRef<Planeta[]>([]);
  const lancados = useRef(0);
  const redesenhar = useRef(() => {});
  const [total, setTotal] = useState(3);

  useEffect(() => {
    const canvas = tela.current;
    const contexto = canvas?.getContext("2d");
    if (!canvas || !contexto) return;

    planetas.current = [
      criarPlaneta(0.13, 0.06, 1, 0),
      criarPlaneta(-0.2, 0.14, 1.04, 1),
      criarPlaneta(-0.1, -0.34, 0.96, 2),
    ].map(adiantar);
    lancados.current = 3;

    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let largura = 0;
    let altura = 0;
    let quadro = 0;
    let antes = 0;

    const desenhar = () => {
      const lado = Math.min(largura, altura);
      const cx = largura / 2;
      const cy = altura / 2;
      contexto.clearRect(0, 0, largura, altura);

      const brilho = contexto.createRadialGradient(cx, cy, 0, cx, cy, lado * 0.16);
      brilho.addColorStop(0, "rgba(253, 224, 71, 0.55)");
      brilho.addColorStop(1, "rgba(253, 224, 71, 0)");
      contexto.fillStyle = brilho;
      contexto.fillRect(0, 0, largura, altura);
      contexto.fillStyle = "#fcd34d";
      contexto.beginPath();
      contexto.arc(cx, cy, lado * SOL, 0, Math.PI * 2);
      contexto.fill();

      for (const planeta of planetas.current) {
        const { rastro } = planeta;
        contexto.strokeStyle = planeta.cor;
        contexto.lineWidth = 1.5;
        for (let i = 2; i < rastro.length; i += 2) {
          contexto.globalAlpha = (i / rastro.length) * 0.6;
          contexto.beginPath();
          contexto.moveTo(cx + rastro[i - 2] * lado, cy + rastro[i - 1] * lado);
          contexto.lineTo(cx + rastro[i] * lado, cy + rastro[i + 1] * lado);
          contexto.stroke();
        }
        contexto.globalAlpha = 1;
        contexto.fillStyle = planeta.cor;
        contexto.beginPath();
        contexto.arc(cx + planeta.x * lado, cy + planeta.y * lado, planeta.raio, 0, Math.PI * 2);
        contexto.fill();
      }
    };
    redesenhar.current = desenhar;

    const ciclo = (agora: number) => {
      const tempo = Math.min((agora - (antes || agora)) / 1000, 1 / 30);
      antes = agora;
      for (const planeta of planetas.current) mover(planeta, tempo);
      const restantes = planetas.current.filter(noCeu);
      if (restantes.length !== planetas.current.length) {
        planetas.current = restantes;
        setTotal(restantes.length);
      }
      desenhar();
      quadro = requestAnimationFrame(ciclo);
    };

    const tamanho = new ResizeObserver(() => {
      const escala = window.devicePixelRatio || 1;
      largura = canvas.clientWidth;
      altura = canvas.clientHeight;
      canvas.width = largura * escala;
      canvas.height = altura * escala;
      contexto.setTransform(escala, 0, 0, escala, 0, 0);
      desenhar();
    });
    tamanho.observe(canvas);

    // Só anima enquanto aparece na tela.
    const visao = new IntersectionObserver(([entrada]) => {
      cancelAnimationFrame(quadro);
      antes = 0;
      if (entrada.isIntersecting && !calmo) quadro = requestAnimationFrame(ciclo);
    });
    visao.observe(canvas);

    return () => {
      tamanho.disconnect();
      visao.disconnect();
      cancelAnimationFrame(quadro);
    };
  }, []);

  function atualizar(lista: Planeta[]) {
    planetas.current = lista;
    setTotal(lista.length);
    redesenhar.current();
  }

  function lancar(event: MouseEvent<HTMLButtonElement>) {
    const caixa = event.currentTarget.getBoundingClientRect();
    const lado = Math.min(caixa.width, caixa.height);
    let x = (event.clientX - caixa.left - caixa.width / 2) / lado;
    let y = (event.clientY - caixa.top - caixa.height / 2) / lado;
    // Pelo teclado não há posição do toque, então o planeta nasce em um ponto qualquer.
    if (event.detail === 0) {
      const angulo = Math.random() * Math.PI * 2;
      const raio = 0.12 + Math.random() * 0.28;
      x = raio * Math.cos(angulo);
      y = raio * Math.sin(angulo);
    }
    const novo = adiantar(criarPlaneta(x, y, 0.88 + Math.random() * 0.2, lancados.current++));
    atualizar([...planetas.current, novo].slice(-maximo));
  }

  return (
    <div className={`flex size-full flex-col gap-2 ${className}`}>
      <button
        type="button"
        onClick={lancar}
        aria-label="Lançar um planeta"
        className="relative min-h-0 w-full flex-1 cursor-crosshair overflow-hidden rounded-lg bg-[#12162e] focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <canvas ref={tela} aria-hidden="true" className="absolute inset-0 size-full" />
        <span aria-hidden="true" className="absolute inset-x-0 bottom-2 text-center text-xs text-white/70">
          Toque pra lançar um planeta
        </span>
      </button>
      <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
        <p role="status">{total === 1 ? "1 planeta em órbita" : `${total} planetas em órbita`}</p>
        <button
          type="button"
          onClick={() => atualizar([])}
          className="cursor-pointer rounded-md px-2 py-1 hover:text-neutral-900 pointer-coarse:py-2"
        >
          Limpar
        </button>
      </div>
    </div>
  );
}
