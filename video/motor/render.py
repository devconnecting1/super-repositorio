"""Desenha quadro por quadro e monta o MP4 com o ffmpeg."""

import importlib
import multiprocessing
import shutil
import subprocess
import sys
import tempfile
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
import skia

from . import som, tempo
from .quadro import COMUM, Quadro, cor
from .texto import Fontes

L, A = 1920, 1080
FPS = 30


@dataclass
class Cena:
    nome: str
    duracao: float
    desenhar: object
    fundo: str = "#FCFCFC"
    saida: bool = True
    deixas: list = field(default_factory=list)


def carregar(pasta: Path):
    """Importa o `cenas.py` da pasta do vídeo."""
    sys.path.insert(0, str(pasta))
    try:
        return importlib.import_module("cenas")
    finally:
        sys.path.pop(0)


def linha_do_tempo(cenas):
    inicio, lista = 0.0, []
    for cena in cenas:
        lista.append((inicio, cena))
        inicio += cena.duracao
    return lista, inicio


def _misturar(a, b, p):
    a, b = a.lstrip("#"), b.lstrip("#")
    return "#" + "".join(
        f"{round(tempo.lerp(int(a[i:i + 2], 16), int(b[i:i + 2], 16), p)):02X}" for i in (0, 2, 4)
    )


class Desenhista:
    def __init__(self, pasta: Path, largura=L, altura=A):
        modulo = carregar(pasta)
        self.cenas, self.total = linha_do_tempo(modulo.CENAS)
        self.matriz = np.zeros((altura, largura, 4), dtype=np.uint8)
        self.superficie = skia.Surface(self.matriz, colorType=skia.kRGBA_8888_ColorType)
        self.escala = largura / L
        canvas = self.superficie.getCanvas()
        self.quadro = Quadro(canvas, Fontes(COMUM / "fontes"), pasta / "telas", modulo.ESCALAS)

    def desenhar(self, instante):
        canvas = self.quadro.c
        indice = max(i for i, (inicio, _) in enumerate(self.cenas) if inicio <= instante + 1e-9)
        inicio, cena = self.cenas[indice]
        t = instante - inicio
        fundo = cena.fundo
        if indice:
            anterior = self.cenas[indice - 1][1].fundo
            fundo = _misturar(anterior, cena.fundo, tempo.suave(tempo.passo(t, 0, 0.6)))
        canvas.save()
        canvas.clear(cor(fundo))
        canvas.scale(self.escala, self.escala)
        sai = tempo.entrando(tempo.passo(t, cena.duracao - 0.35, 0.35)) if cena.saida else 0.0
        with self.quadro.grupo(1 - sai, dy=-30 * sai):
            cena.desenhar(self.quadro, t, cena.duracao)
        canvas.restore()
        return self.matriz


def _ffmpeg_video(saida, largura, altura, crf):
    return subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{largura}x{altura}",
         "-r", str(FPS), "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
         "-c:v", "libx264", "-preset", "slow", "-crf", str(crf), "-color_primaries", "bt709", "-color_trc", "bt709",
         "-colorspace", "bt709", "-threads", "1", str(saida)],
        stdin=subprocess.PIPE,
    )


def _renderizar_trecho(args):
    pasta, primeiro, ultimo, saida, largura, altura, crf = args
    desenhista = Desenhista(Path(pasta), largura, altura)
    processo = _ffmpeg_video(saida, largura, altura, crf)
    for n in range(primeiro, ultimo):
        processo.stdin.write(desenhista.desenhar(n / FPS).tobytes())
    processo.stdin.close()
    if processo.wait() != 0:
        raise RuntimeError(f"O ffmpeg falhou no trecho {primeiro}-{ultimo}")
    return saida


def exportar(pasta: Path, saida: Path, largura=L, crf=20, processos=None):
    altura = largura * A // L
    modulo = carregar(pasta)
    cenas, total = linha_do_tempo(modulo.CENAS)
    quadros = int(round(total * FPS))
    processos = processos or max(1, multiprocessing.cpu_count())
    saida.parent.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory() as temporaria:
        temporaria = Path(temporaria)
        deixas = []
        for i, (inicio, cena) in enumerate(cenas):
            if i:
                deixas.append((inicio, "varrida", 1.0))
            deixas += [(inicio + t, nome, ganho) for t, nome, ganho in cena.deixas]
        som.compor(total, modulo.TRILHA, deixas, temporaria / "trilha.wav")

        # Vários trechos curtos em paralelo, depois colados sem recomprimir.
        pedacos = processos * 4
        cortes = [round(quadros * i / pedacos) for i in range(pedacos + 1)]
        trabalhos = [
            (str(pasta), cortes[i], cortes[i + 1], str(temporaria / f"trecho{i:02d}.mp4"), largura, altura, crf)
            for i in range(pedacos)
        ]
        contexto = multiprocessing.get_context("spawn")
        with contexto.Pool(processos) as fila:
            for n, _ in enumerate(fila.imap(_renderizar_trecho, trabalhos), 1):
                print(f"trecho {n}/{pedacos} pronto", flush=True)
        lista = temporaria / "lista.txt"
        lista.write_text("".join(f"file '{t[3]}'\n" for t in trabalhos))

        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lista),
             "-i", str(temporaria / "trilha.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "copy",
             "-af", "loudnorm=I=-16:TP=-1.5:LRA=11,aresample=44100", "-c:a", "aac", "-b:a", "160k",
             "-shortest", "-movflags", "+faststart", str(saida)],
            check=True,
        )
    return total


def fotografar(pasta: Path, instantes, destino: Path, largura=L):
    """Salva quadros soltos em PNG, para revisar sem renderizar tudo."""
    desenhista = Desenhista(pasta, largura, largura * A // L)
    destino.mkdir(parents=True, exist_ok=True)
    arquivos = []
    for instante in instantes:
        desenhista.desenhar(instante)
        arquivo = destino / f"q{instante:07.2f}.png"
        desenhista.superficie.makeImageSnapshot().save(str(arquivo), skia.kPNG)
        arquivos.append(arquivo)
    return arquivos


if shutil.which("ffmpeg") is None:  # pragma: no cover
    print("Aviso: o ffmpeg não está instalado.", file=sys.stderr)
