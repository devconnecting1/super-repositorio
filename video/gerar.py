#!/usr/bin/env python3
"""Gera um vídeo: python3 gerar.py sigra-apresentacao [--saida video.mp4]."""

import argparse
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
sys.path.insert(0, str(RAIZ))

from motor import render  # noqa: E402


def principal():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("video", help="nome da pasta dentro de videos/")
    ap.add_argument("--saida", type=Path, help="arquivo MP4 (padrão: saida/<video>.mp4)")
    ap.add_argument("--largura", type=int, default=1920, help="1920 (Full HD) ou 1280 para um rascunho rápido")
    ap.add_argument("--crf", type=int, default=20, help="qualidade do H.264: menor é melhor e maior o arquivo")
    ap.add_argument("--quadros", help="só salvar quadros soltos, ex.: 3,12.5,40")
    args = ap.parse_args()

    pasta = RAIZ / "videos" / args.video
    if not (pasta / "cenas.py").is_file():
        ap.error(f"não achei {pasta / 'cenas.py'}")

    if args.quadros:
        instantes = [float(x) for x in args.quadros.split(",")]
        for arquivo in render.fotografar(pasta, instantes, RAIZ / "saida" / "quadros", args.largura):
            print(arquivo)
        return

    saida = args.saida or RAIZ / "saida" / f"{args.video}.mp4"
    total = render.exportar(pasta, saida, args.largura, args.crf)
    print(f"Pronto: {saida} ({total:.0f} s, {saida.stat().st_size / 1e6:.1f} MB)")


if __name__ == "__main__":
    principal()
