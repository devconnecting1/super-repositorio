"use client";

import { type MouseEvent, useEffect, useRef, useState } from "react";

export type Exemplo = { x: number; y: number; cor: 0 | 1 };

const NOMES = ["Azul", "Laranja"] as const;
const CORES = ["#4355ee", "#ee7a2f"] as const;
const FUNDOS = [
  [190, 198, 250],
  [252, 208, 172],
] as const;
const NEUTRO = [250, 250, 250] as const;
const GRADE = 44;
const CAMADAS = [2, 8, 8, 1];
const PASSOS = 500;
const LIMITE = 80;

const arredondar = (valor: number) => Math.round(valor * 1000) / 1000;

function circulo(quantos: number, raio: number, cor: 0 | 1): Exemplo[] {
  return Array.from({ length: quantos }, (_, i) => ({
    x: arredondar(raio * Math.cos((i * 2 * Math.PI) / quantos)),
    y: arredondar(raio * Math.sin((i * 2 * Math.PI) / quantos)),
    cor,
  }));
}

// Um anel em volta de um miolo: um desenho que uma linha reta não consegue separar.
const exemplosIniciais: Exemplo[] = [...circulo(12, 0.74, 0), ...circulo(6, 0.24, 1), { x: 0, y: 0, cor: 1 }];

type Rede = { p: Float64Array; m: Float64Array; v: Float64Array; t: number };

function criarRede(): Rede {
  let total = 0;
  for (let l = 1; l < CAMADAS.length; l++) total += CAMADAS[l] * (CAMADAS[l - 1] + 1);
  const p = Float64Array.from({ length: total }, () => Math.random() * 2 - 1);
  return { p, m: new Float64Array(total), v: new Float64Array(total), t: 0 };
}

// Devolve as ativações de todas as camadas. A última é a chance de o ponto ser da segunda cor.
function pensar(p: Float64Array, x: number, y: number) {
  const camadas = [[x, y]];
  let k = 0;
  for (let l = 1; l < CAMADAS.length; l++) {
    const entrada = camadas[l - 1];
    const saida = new Array<number>(CAMADAS[l]);
    for (let j = 0; j < CAMADAS[l]; j++) {
      let soma = 0;
      for (let i = 0; i < entrada.length; i++) soma += p[k++] * entrada[i];
      soma += p[k++];
      saida[j] = l === CAMADAS.length - 1 ? 1 / (1 + Math.exp(-soma)) : Math.tanh(soma);
    }
    camadas.push(saida);
  }
  return camadas;
}

// Um passo de retropropagação com todos os exemplos, ajustando os pesos com Adam.
function aprender(rede: Rede, exemplos: Exemplo[]) {
  const gradiente = new Float64Array(rede.p.length);
  for (const { x, y, cor } of exemplos) {
    const camadas = pensar(rede.p, x, y);
    let erro = [camadas[CAMADAS.length - 1][0] - cor];
    let fim = rede.p.length;
    for (let l = CAMADAS.length - 1; l >= 1; l--) {
      const anterior = camadas[l - 1];
      const largura = anterior.length + 1;
      const inicio = fim - CAMADAS[l] * largura;
      const volta = new Array<number>(anterior.length).fill(0);
      for (let j = 0; j < CAMADAS[l]; j++) {
        const o = inicio + j * largura;
        for (let i = 0; i < anterior.length; i++) {
          gradiente[o + i] += erro[j] * anterior[i];
          volta[i] += erro[j] * rede.p[o + i];
        }
        gradiente[o + anterior.length] += erro[j];
      }
      erro = volta.map((valor, i) => valor * (1 - anterior[i] ** 2));
      fim = inicio;
    }
  }

  rede.t++;
  for (let i = 0; i < rede.p.length; i++) {
    const g = gradiente[i] / exemplos.length;
    rede.m[i] = 0.9 * rede.m[i] + 0.1 * g;
    rede.v[i] = 0.999 * rede.v[i] + 0.001 * g * g;
    const media = rede.m[i] / (1 - 0.9 ** rede.t);
    const variancia = rede.v[i] / (1 - 0.999 ** rede.t);
    rede.p[i] -= (0.03 * media) / (Math.sqrt(variancia) + 1e-8);
  }
}

function pintar(contexto: CanvasRenderingContext2D, rede: Rede) {
  const imagem = contexto.createImageData(GRADE, GRADE);
  for (let linha = 0; linha < GRADE; linha++) {
    for (let coluna = 0; coluna < GRADE; coluna++) {
      const chance = pensar(rede.p, ((coluna + 0.5) / GRADE) * 2 - 1, ((linha + 0.5) / GRADE) * 2 - 1)[3][0];
      const fundo = FUNDOS[chance > 0.5 ? 1 : 0];
      const forca = Math.abs(chance - 0.5) * 2;
      const o = (linha * GRADE + coluna) * 4;
      for (let c = 0; c < 3; c++) imagem.data[o + c] = NEUTRO[c] + (fundo[c] - NEUTRO[c]) * forca;
      imagem.data[o + 3] = 255;
    }
  }
  contexto.putImageData(imagem, 0, 0);
}

type EnsineAMaquinaProps = {
  exemplos?: Exemplo[];
  className?: string;
};

export function EnsineAMaquina({ exemplos: iniciais = exemplosIniciais, className = "" }: EnsineAMaquinaProps) {
  const [exemplos, setExemplos] = useState(iniciais);
  const [cor, setCor] = useState<0 | 1>(0);
  const [acertos, setAcertos] = useState<number | null>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const rede = useRef<Rede | null>(null);

  useEffect(() => {
    const canvas = tela.current;
    const contexto = canvas?.getContext("2d");
    if (!canvas || !contexto) return;
    if (!exemplos.length) {
      contexto.clearRect(0, 0, GRADE, GRADE);
      return;
    }

    const atual = (rede.current ??= criarRede());
    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let faltam = PASSOS;
    let quadro = 0;
    let visivel = false;

    const estudar = (passos: number) => {
      for (let i = 0; i < passos; i++) aprender(atual, exemplos);
      faltam -= passos;
      pintar(contexto, atual);
      setAcertos(exemplos.filter((e) => Number(pensar(atual.p, e.x, e.y)[3][0] > 0.5) === e.cor).length);
    };
    const ciclo = () => {
      quadro = 0;
      if (!visivel) return;
      estudar(Math.min(5, faltam));
      if (faltam > 0) quadro = requestAnimationFrame(ciclo);
    };

    // Só estuda enquanto aparece na tela.
    const observador = new IntersectionObserver(([entrada]) => {
      visivel = entrada.isIntersecting;
      if (!visivel || quadro || faltam <= 0) return;
      if (calmo) estudar(faltam);
      else quadro = requestAnimationFrame(ciclo);
    });
    observador.observe(canvas);

    return () => {
      observador.disconnect();
      cancelAnimationFrame(quadro);
    };
  }, [exemplos]);

  function ensinar(event: MouseEvent<HTMLButtonElement>) {
    const caixa = event.currentTarget.getBoundingClientRect();
    // Pelo teclado não há posição do toque, então o exemplo cai em um lugar qualquer.
    const teclado = event.detail === 0;
    const x = teclado ? Math.random() * 1.8 - 0.9 : ((event.clientX - caixa.left) / caixa.width) * 2 - 1;
    const y = teclado ? Math.random() * 1.8 - 0.9 : ((event.clientY - caixa.top) / caixa.height) * 2 - 1;
    setExemplos((lista) => [...lista, { x, y, cor }].slice(-LIMITE));
  }

  function limparOuRecomecar() {
    rede.current = null;
    setAcertos(null);
    setExemplos(exemplos.length ? [] : iniciais);
  }

  return (
    <div className={`flex size-full flex-col gap-2 ${className}`}>
      <button
        type="button"
        onClick={ensinar}
        aria-label={`Dar um exemplo ${NOMES[cor].toLowerCase()} à máquina`}
        className="relative min-h-0 w-full flex-1 cursor-crosshair overflow-hidden rounded-lg border border-neutral-200 bg-white focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <canvas ref={tela} width={GRADE} height={GRADE} aria-hidden="true" className="absolute inset-0 size-full" />
        {exemplos.map((exemplo, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="absolute size-2.5 -translate-1/2 rounded-full border-[1.5px] border-white shadow-xs"
            style={{
              left: `${(exemplo.x + 1) * 50}%`,
              top: `${(exemplo.y + 1) * 50}%`,
              background: CORES[exemplo.cor],
            }}
          />
        ))}
        {exemplos.length === 0 && (
          <span className="absolute inset-0 grid place-items-center px-4 text-center text-sm text-neutral-600">
            Toque aqui pra dar um exemplo
          </span>
        )}
      </button>
      <p role="status" className="text-center text-xs leading-4 text-neutral-500">
        {exemplos.length === 0 || acertos === null
          ? "Toque no quadro e veja a máquina aprender"
          : `A máquina acertou ${Math.min(acertos, exemplos.length)} de ${exemplos.length} exemplos`}
      </p>
      <div className="flex items-center justify-between gap-2 text-xs">
        <div
          role="group"
          aria-label="Cor do próximo exemplo"
          className="flex gap-0.5 rounded-md bg-neutral-200/70 p-0.5"
        >
          {([0, 1] as const).map((opcao) => (
            <button
              key={opcao}
              type="button"
              aria-pressed={cor === opcao}
              onClick={() => setCor(opcao)}
              className="flex cursor-pointer items-center gap-1.5 rounded px-2 py-1 text-neutral-600 aria-pressed:bg-white aria-pressed:text-neutral-900 aria-pressed:shadow-xs pointer-coarse:py-1.5"
            >
              <span aria-hidden="true" className="size-2 rounded-full" style={{ background: CORES[opcao] }} />
              {NOMES[opcao]}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={limparOuRecomecar}
          className="cursor-pointer rounded-md px-2 py-1 text-neutral-500 hover:text-neutral-900 pointer-coarse:py-2"
        >
          {exemplos.length ? "Limpar" : "Recomeçar"}
        </button>
      </div>
    </div>
  );
}
