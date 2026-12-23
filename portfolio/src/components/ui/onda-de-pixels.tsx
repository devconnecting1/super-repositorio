"use client";

import { useEffect, useRef } from "react";

// Do quase preto ao cinza claro.
const TONS = [
  [11, 11, 13],
  [24, 24, 27],
  [39, 39, 42],
  [63, 63, 70],
  [82, 82, 91],
  [113, 113, 122],
  [161, 161, 170],
  [212, 212, 216],
] as const;
// Distância entre uma crista e a próxima, em quadradinhos.
const COMPRIMENTO = 17;

// Um número entre 0 e 1 que é sempre o mesmo para a mesma posição.
function sortear(x: number, y: number, z = 0) {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

// As faixas vão do canto de baixo à esquerda para o de cima à direita, e as curvas correm nesse sentido.
function tom(coluna: number, linha: number, tempo: number, centro: number) {
  const avanco = (coluna - linha) * Math.SQRT1_2;
  const lado = (coluna + linha) * Math.SQRT1_2;
  const curva = 2.6 * Math.sin(avanco * 0.28 - tempo * 2.2) + 1.1 * Math.sin(avanco * 0.11 - tempo * 1.1);
  const crista = ((Math.cos(((lado - centro + curva) / COMPRIMENTO) * Math.PI * 2) + 1) / 2) ** 4;
  const pulso = 0.8 + 0.2 * Math.sin(avanco * 0.2 - tempo * 2.6);
  const ruido = sortear(coluna, linha, Math.floor(tempo * 1.6 + sortear(coluna, linha) * 10));
  const valor = crista * pulso * 0.68 + ruido * 0.4;
  return TONS[Math.min(TONS.length - 1, Math.floor(valor * TONS.length))];
}

type OndaDePixelsProps = {
  pixel?: number;
  velocidade?: number;
  className?: string;
};

export function OndaDePixels({ pixel = 8, velocidade = 1, className = "size-full rounded-lg" }: OndaDePixelsProps) {
  const moldura = useRef<HTMLDivElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const caixa = moldura.current;
    const canvas = tela.current;
    const contexto = canvas?.getContext("2d");
    if (!caixa || !canvas || !contexto) return;

    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let quadro = 0;
    let anterior = 0;
    let tempo = 0;

    const desenhar = () => {
      const { width: colunas, height: linhas } = canvas;
      if (!colunas || !linhas) return;
      const imagem = contexto.createImageData(colunas, linhas);
      // A faixa do meio passa pelo centro do quadro.
      const centro = ((colunas + linhas - 2) / 2) * Math.SQRT1_2;
      for (let linha = 0; linha < linhas; linha++) {
        for (let coluna = 0; coluna < colunas; coluna++) {
          const o = (linha * colunas + coluna) * 4;
          imagem.data.set(tom(coluna, linha, tempo, centro), o);
          imagem.data[o + 3] = 255;
        }
      }
      contexto.putImageData(imagem, 0, 0);
    };

    // Vinte quadros por segundo dão o ritmo de pixel art e gastam menos bateria.
    const ciclo = (agora: number) => {
      quadro = requestAnimationFrame(ciclo);
      if (anterior && agora - anterior < 50) return;
      tempo += anterior ? (Math.min(agora - anterior, 100) / 1000) * velocidade : 0;
      anterior = agora;
      desenhar();
    };

    const tamanho = new ResizeObserver(() => {
      // Um ponto do canvas por quadradinho, ampliado sem borrar.
      canvas.width = Math.ceil(caixa.clientWidth / pixel);
      canvas.height = Math.ceil(caixa.clientHeight / pixel);
      canvas.style.width = `${canvas.width * pixel}px`;
      canvas.style.height = `${canvas.height * pixel}px`;
      desenhar();
    });
    tamanho.observe(caixa);

    // Só anima enquanto aparece na tela.
    const visao = new IntersectionObserver(([entrada]) => {
      cancelAnimationFrame(quadro);
      anterior = 0;
      if (entrada.isIntersecting && !calmo) quadro = requestAnimationFrame(ciclo);
    });
    visao.observe(caixa);

    return () => {
      tamanho.disconnect();
      visao.disconnect();
      cancelAnimationFrame(quadro);
    };
  }, [pixel, velocidade]);

  return (
    <div
      ref={moldura}
      role="img"
      aria-label="Onda animada em pixel art, em tons de cinza"
      className={`relative overflow-hidden bg-[#18181b] ${className}`}
    >
      <canvas ref={tela} className="absolute bottom-0 left-0 max-w-none [image-rendering:pixelated]" />
    </div>
  );
}
