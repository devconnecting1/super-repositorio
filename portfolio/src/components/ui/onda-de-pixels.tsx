"use client";

import { useEffect, useRef } from "react";

// Do quase preto ao cinza quase branco.
const TONS = [
  [9, 9, 11],
  [24, 24, 27],
  [39, 39, 42],
  [63, 63, 70],
  [82, 82, 91],
  [113, 113, 122],
  [161, 161, 170],
  [212, 212, 216],
  [244, 244, 245],
] as const;
// A cor do vão entre os quadradinhos.
const FUNDO = "#09090b";
// Distância entre uma crista e a próxima, em quadradinhos.
const COMPRIMENTO = 19;

// Resto da divisão que nunca é negativo.
function resto(n: number, divisor: number) {
  return ((n % divisor) + divisor) % divisor;
}

// Um número entre 0 e 1 que é sempre o mesmo para a mesma posição.
function sortear(x: number, y: number) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

// O tom de um quadradinho vem só da posição e do tempo. Não há imagem nem vídeo, por isso a onda não tem fim.
function tom(coluna: number, linha: number, tempo: number, centro: number) {
  // avanco cresce rumo ao canto superior direito, e lado vai de uma faixa para a outra.
  const avanco = (coluna - linha) * Math.SQRT1_2;
  const lado = (coluna + linha) * Math.SQRT1_2;
  const curva = 2.6 * Math.sin(avanco * 0.17 - tempo * 1.7) + 0.9 * Math.sin(avanco * 0.41 - tempo * 2.9);
  const posicao = lado - centro + curva;

  // Borda curta na frente e rastro longo atrás desenham a onda sem serrilhado.
  const distancia = resto(posicao + COMPRIMENTO / 2, COMPRIMENTO) - COMPRIMENTO / 2;
  const borda = distancia > 0 ? Math.exp(-((distancia / 1.15) ** 2)) : Math.exp(distancia / 4.2);
  // Um lampejo sobe pela crista e deixa claro para onde a onda vai.
  const crista = borda * (0.82 + 0.18 * Math.sin(avanco * 0.16 - tempo * 3.4));

  // Uma linha fraca entre duas cristas dá profundidade.
  const meio = resto(posicao, COMPRIMENTO) - COMPRIMENTO / 2 + 1.2 * Math.sin(avanco * 0.23 - tempo * 2.1);
  const fraca = 0.26 * Math.exp(-((meio / 1.1) ** 2));

  const sorte = sortear(coluna, linha);
  const cintilar = 0.055 * Math.sin(tempo * 2.2 + sorte * Math.PI * 2) + (sorte - 0.5) * 0.07;
  const valor = 0.09 + 0.92 * Math.max(crista, fraca) + cintilar;
  return TONS[Math.max(0, Math.min(TONS.length - 1, Math.floor(valor * 8.4)))];
}

type OndaDePixelsProps = {
  pixel?: number;
  velocidade?: number;
  className?: string;
};

export function OndaDePixels({ pixel = 5, velocidade = 1, className = "size-full rounded-lg" }: OndaDePixelsProps) {
  const moldura = useRef<HTMLDivElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const caixa = moldura.current;
    const canvas = tela.current;
    const contexto = canvas?.getContext("2d");
    // Cada quadradinho é calculado como um ponto e depois ampliado sem borrar.
    const miniatura = document.createElement("canvas");
    const rascunho = miniatura.getContext("2d");
    if (!caixa || !canvas || !contexto || !rascunho) return;

    // Quem pede menos movimento no aparelho vê a onda andar mais devagar, sem parar.
    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ritmo = calmo ? velocidade * 0.5 : velocidade;
    let quadro = 0;
    let anterior = 0;
    let tempo = 0;
    let lado = pixel;
    let vao = 1;
    let imagem: ImageData | null = null;

    const desenhar = () => {
      if (!imagem) return;
      const { width: colunas, height: linhas } = miniatura;
      // A faixa do meio passa pelo centro do quadro.
      const centro = ((colunas + linhas - 2) / 2) * Math.SQRT1_2;
      for (let linha = 0; linha < linhas; linha++) {
        for (let coluna = 0; coluna < colunas; coluna++) {
          const o = (linha * colunas + coluna) * 4;
          imagem.data.set(tom(coluna, linha, tempo, centro), o);
          imagem.data[o + 3] = 255;
        }
      }
      rascunho.putImageData(imagem, 0, 0);

      // A grade encosta embaixo à esquerda, onde a onda começa.
      const topo = canvas.height - linhas * lado;
      contexto.imageSmoothingEnabled = false;
      contexto.drawImage(miniatura, 0, topo, colunas * lado, linhas * lado);
      contexto.fillStyle = FUNDO;
      for (let coluna = 1; coluna <= colunas; coluna++) {
        contexto.fillRect(coluna * lado - vao, 0, vao, canvas.height);
      }
      for (let linha = 1; linha <= linhas; linha++) {
        contexto.fillRect(0, topo + linha * lado - vao, canvas.width, vao);
      }
    };

    // Vinte quadros por segundo dão o ritmo de pixel art e gastam menos bateria.
    const ciclo = (agora: number) => {
      quadro = requestAnimationFrame(ciclo);
      if (anterior && agora - anterior < 50) return;
      tempo += anterior ? (Math.min(agora - anterior, 100) / 1000) * ritmo : 0;
      anterior = agora;
      desenhar();
    };

    const tamanho = new ResizeObserver(() => {
      // Quadradinhos com um número inteiro de pontos da tela ficam nítidos também no celular.
      const densidade = window.devicePixelRatio || 1;
      lado = Math.max(2, Math.round(pixel * densidade));
      vao = Math.max(1, Math.round(lado * 0.18));
      canvas.width = Math.round(caixa.clientWidth * densidade);
      canvas.height = Math.round(caixa.clientHeight * densidade);
      if (!canvas.width || !canvas.height) return;
      miniatura.width = Math.ceil(canvas.width / lado);
      miniatura.height = Math.ceil(canvas.height / lado);
      imagem = rascunho.createImageData(miniatura.width, miniatura.height);
      desenhar();
    });
    tamanho.observe(caixa);

    // Só anima enquanto aparece na tela.
    // Com a página ocupada podem chegar vários avisos de uma vez. Vale o último.
    const visao = new IntersectionObserver((entradas) => {
      cancelAnimationFrame(quadro);
      anterior = 0;
      if (entradas[entradas.length - 1].isIntersecting) quadro = requestAnimationFrame(ciclo);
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
      className={`relative overflow-hidden bg-[#09090b] ${className}`}
    >
      <canvas ref={tela} className="absolute inset-0 size-full" />
    </div>
  );
}
