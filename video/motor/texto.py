"""Texto com kerning de verdade: o HarfBuzz mede e posiciona, o Skia desenha."""

from functools import lru_cache
from pathlib import Path

import skia
import uharfbuzz as hb

PESOS = {
    "regular": "Geist-Regular.ttf",
    "medio": "Geist-Medium.ttf",
    "semi": "Geist-SemiBold.ttf",
    "negrito": "Geist-Bold.ttf",
}


class Fontes:
    def __init__(self, pasta: Path):
        self._skia = {}
        self._hb = {}
        for peso, arquivo in PESOS.items():
            caminho = str(pasta / arquivo)
            typeface = skia.Typeface.MakeFromFile(caminho)
            if typeface is None:
                raise SystemExit(f"Não consegui abrir a fonte {caminho}")
            face = hb.Face(hb.Blob.from_file_path(caminho))
            self._skia[peso] = typeface
            self._hb[peso] = (hb.Font(face), face.upem)

    @lru_cache(maxsize=8192)
    def moldar(self, texto, peso, tamanho, aperto=0.0, tabular=False):
        """Devolve (blob, largura). `aperto` é o espaçamento extra em fração do tamanho."""
        if not texto:
            return None, 0.0
        fonte_hb, upem = self._hb[peso]
        buffer = hb.Buffer()
        buffer.add_str(texto)
        buffer.guess_segment_properties()
        recursos = {"kern": True, "liga": True}
        if tabular:
            recursos["tnum"] = True
        hb.shape(fonte_hb, buffer, recursos)

        escala = tamanho / upem
        glifos, pontos, x = [], [], 0.0
        for info, posicao in zip(buffer.glyph_infos, buffer.glyph_positions):
            glifos.append(info.codepoint)
            pontos.append(skia.Point(x + posicao.x_offset * escala, -posicao.y_offset * escala))
            x += posicao.x_advance * escala + aperto * tamanho
        if not glifos:
            return None, 0.0

        fonte = skia.Font(self._skia[peso], tamanho)
        fonte.setSubpixel(True)
        fonte.setLinearMetrics(True)
        fonte.setEdging(skia.Font.Edging.kAntiAlias)
        fonte.setHinting(skia.FontHinting.kNone)
        construtor = skia.TextBlobBuilder()
        construtor.allocRunPos(fonte, glifos, pontos)
        return construtor.make(), x - aperto * tamanho

    def largura(self, texto, peso, tamanho, aperto=0.0, tabular=False):
        return self.moldar(texto, peso, tamanho, aperto, tabular)[1]

    def quebrar(self, texto, peso, tamanho, maximo, aperto=0.0):
        """Divide o texto em linhas que cabem em `maximo` pixels."""
        linhas, atual = [], ""
        for palavra in texto.split():
            tentativa = f"{atual} {palavra}".strip()
            if atual and self.largura(tentativa, peso, tamanho, aperto) > maximo:
                linhas.append(atual)
                atual = palavra
            else:
                atual = tentativa
        if atual:
            linhas.append(atual)
        return linhas
