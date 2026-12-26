"""O que dá para desenhar num quadro: textos, cartões, telas do produto, ícones, cursor e a marca."""

from contextlib import contextmanager
from functools import lru_cache
from pathlib import Path

import skia

from . import tempo
from .texto import Fontes

COMUM = Path(__file__).resolve().parent.parent / "comum"

PRETO = "#0A0A0A"
BRANCO = "#FFFFFF"
CINZA = "#6B6B70"
CINZA_CLARO = "#A1A1A8"
BORDA = "#E6E6EA"
VERMELHO = "#D3222B"
VERMELHO_CLARO = "#FDE4E4"
VERDE = "#1F9D55"
VERDE_BALAO = "#D9FDD3"


def cor(hexa, alfa=1.0):
    h = hexa.lstrip("#")
    r, g, b = (int(h[i : i + 2], 16) for i in (0, 2, 4))
    return skia.Color(r, g, b, int(round(255 * tempo.limitar(alfa))))


def tinta(hexa, alfa=1.0, **extras):
    return skia.Paint(AntiAlias=True, Color=cor(hexa, alfa), **extras)


def desfoque(sigma):
    return skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, sigma) if sigma > 0.25 else None


class Quadro:
    def __init__(self, canvas: skia.Canvas, fontes: Fontes, telas: Path, escalas: dict):
        self.c = canvas
        self.f = fontes
        self._telas = telas
        self._escalas = escalas

    # ---------- camadas ----------

    @contextmanager
    def grupo(self, alfa=1.0, dx=0.0, dy=0.0, escala=1.0, centro=(960, 540), giro=0.0):
        """Move, escala e apaga tudo o que for desenhado dentro."""
        if alfa <= 0.004:
            salvo = self.c.save()
            self.c.clipRect(skia.Rect.MakeEmpty())
        else:
            salvo = self.c.save()
            if alfa < 0.996:
                self.c.saveLayer(None, skia.Paint(Alphaf=float(alfa)))
        cx, cy = centro
        self.c.translate(dx + cx, dy + cy)
        if giro:
            self.c.rotate(giro)
        self.c.scale(escala, escala)
        self.c.translate(-cx, -cy)
        try:
            yield
        finally:
            self.c.restoreToCount(salvo)

    # ---------- formas ----------

    def retangulo(self, x, y, w, h, raio=0, fundo=BRANCO, alfa=1.0):
        rect = skia.Rect.MakeXYWH(x, y, w, h)
        self.c.drawRRect(skia.RRect.MakeRectXY(rect, raio, raio), tinta(fundo, alfa))

    def contorno(self, x, y, w, h, raio=0, traco=BORDA, espessura=1.5, alfa=1.0):
        rect = skia.Rect.MakeXYWH(x, y, w, h)
        paint = tinta(traco, alfa, Style=skia.Paint.kStroke_Style, StrokeWidth=espessura)
        self.c.drawRRect(skia.RRect.MakeRectXY(rect, raio, raio), paint)

    def sombra(self, x, y, w, h, raio=24, alfa=0.12, sigma=28, dy=18, tom="#1B1F3B"):
        rect = skia.Rect.MakeXYWH(x, y + dy, w, h)
        paint = tinta(tom, alfa, MaskFilter=desfoque(sigma))
        self.c.drawRRect(skia.RRect.MakeRectXY(rect, raio, raio), paint)

    def cartao(self, x, y, w, h, raio=24, fundo=BRANCO, sombra=True, borda=True, alfa=1.0):
        if sombra:
            self.sombra(x, y, w, h, raio, 0.12 * alfa)
        self.retangulo(x, y, w, h, raio, fundo, alfa)
        if borda:
            self.contorno(x, y, w, h, raio, BORDA, 1.5, alfa)

    def circulo(self, cx, cy, r, fundo, alfa=1.0):
        self.c.drawCircle(cx, cy, r, tinta(fundo, alfa))

    def linha(self, x0, y0, x1, y1, traco=BORDA, espessura=2, alfa=1.0):
        paint = tinta(traco, alfa, StrokeWidth=espessura, Style=skia.Paint.kStroke_Style)
        paint.setStrokeCap(skia.Paint.kRound_Cap)
        self.c.drawLine(x0, y0, x1, y1, paint)

    def gradiente(self, x, y, w, h, de, para, raio=0, alfa=1.0):
        shader = skia.GradientShader.MakeLinear(
            [skia.Point(x, y), skia.Point(x + w, y + h)], [cor(de, alfa), cor(para, alfa)]
        )
        rect = skia.Rect.MakeXYWH(x, y, w, h)
        self.c.drawRRect(skia.RRect.MakeRectXY(rect, raio, raio), skia.Paint(AntiAlias=True, Shader=shader))

    # ---------- texto ----------

    def texto(self, s, x, y, tamanho, peso="regular", fundo=PRETO, alfa=1.0, ancora="esquerda", aperto=None,
              borrao=0.0, tabular=False):
        """Escreve com a linha de base em `y`. Devolve a largura."""
        if aperto is None:
            aperto = -0.025 if tamanho >= 48 else (-0.01 if tamanho >= 30 else 0.0)
        blob, largura = self.f.moldar(s, peso, tamanho, aperto, tabular)
        if blob is None or alfa <= 0.004:
            return largura
        if ancora == "centro":
            x -= largura / 2
        elif ancora == "direita":
            x -= largura
        self.c.drawTextBlob(blob, x, y, tinta(fundo, alfa, MaskFilter=desfoque(borrao)))
        return largura

    def palavras(self, s, x, y, tamanho, t, inicio, peso="semi", fundo=PRETO, ancora="centro", atraso=0.09,
                 duracao=0.45, sobe=26, alfa=1.0):
        """Entra palavra por palavra, subindo e saindo do desfoque."""
        aperto = -0.03 if tamanho >= 60 else -0.015
        espaco = tamanho * 0.25
        partes = s.split(" ")
        larguras = [self.f.largura(p, peso, tamanho, aperto) for p in partes]
        total = sum(larguras) + espaco * (len(partes) - 1)
        if ancora == "centro":
            x -= total / 2
        elif ancora == "direita":
            x -= total
        for i, (parte, largura) in enumerate(zip(partes, larguras)):
            p = tempo.aparece(t, inicio + i * atraso, duracao)
            if p > 0:
                self.texto(parte, x, y + (1 - p) * sobe, tamanho, peso, fundo, alfa * p, aperto=aperto,
                           borrao=(1 - p) * tamanho * 0.09)
            x += largura + espaco
        return total

    def paragrafo(self, s, x, y, tamanho, maximo, peso="regular", fundo=PRETO, alfa=1.0, entrelinha=1.35,
                  ancora="esquerda"):
        linhas = self.f.quebrar(s, peso, tamanho, maximo)
        for i, linha in enumerate(linhas):
            self.texto(linha, x, y + i * tamanho * entrelinha, tamanho, peso, fundo, alfa, ancora)
        return len(linhas)

    # ---------- imagens ----------

    @lru_cache(maxsize=64)
    def imagem(self, nome):
        caminho = self._telas / f"{nome}.jpg"
        img = skia.Image.open(str(caminho))
        return img.withDefaultMipmaps()

    def recorte(self, nome, vista, destino, alfa=1.0):
        """Desenha um pedaço da tela (`vista` em pixels de CSS) dentro de `destino` (x, y, w, h)."""
        img = self.imagem(nome)
        e = self._escalas.get(nome, 1)
        vx, vy, vw, vh = vista
        src = skia.Rect.MakeXYWH(vx * e, vy * e, vw * e, vh * e)
        dst = skia.Rect.MakeXYWH(*destino)
        if dst.width() > src.width() * 1.05:
            amostra = skia.SamplingOptions(skia.CubicResampler.Mitchell())
        else:
            amostra = skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kLinear)
        self.c.drawImageRect(img, src, dst, amostra, skia.Paint(AntiAlias=True, Alphaf=float(alfa)))

    def tela(self, nome, vista, destino, raio=20, alfa=1.0, sombra=True, fundo=BRANCO):
        """Uma tela do produto numa janela com cantos redondos e sombra."""
        x, y, w, h = destino
        if sombra:
            self.sombra(x, y, w, h, raio, 0.18 * alfa, 40, 28)
        self.c.save()
        self.c.clipRRect(skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(x, y, w, h), raio, raio), True)
        self.retangulo(x, y, w, h, 0, fundo, alfa)
        self.recorte(nome, vista, destino, alfa)
        self.c.restore()
        self.contorno(x, y, w, h, raio, "#D9D9DF", 1.5, alfa)

    @contextmanager
    def dentro_da_tela(self, vista, destino, raio=20):
        """Desenha por cima da tela usando as coordenadas de CSS dela."""
        x, y, w, h = destino
        vx, vy, vw, vh = vista
        self.c.save()
        self.c.clipRRect(skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(x, y, w, h), raio, raio), True)
        self.c.translate(x, y)
        self.c.scale(w / vw, h / vh)
        self.c.translate(-vx, -vy)
        try:
            yield
        finally:
            self.c.restore()

    # ---------- ícones, marca, cursor ----------

    @lru_cache(maxsize=256)
    def _icone_imagem(self, nome, tamanho, traco, espessura):
        svg = (COMUM / "icones" / f"{nome}.svg").read_text()
        inicio = svg.index("<svg")
        svg = svg[inicio:]
        svg = svg.replace('stroke="currentColor"', f'stroke="{traco}"')
        for lado in ("width", "height"):
            svg = svg.replace(f'{lado}="24"', f'{lado}="{tamanho * 2}"', 1)
        svg = svg.replace('stroke-width="2"', f'stroke-width="{espessura}"')
        return _svg_para_imagem(svg, tamanho * 2)

    def icone(self, nome, x, y, tamanho, traco=PRETO, espessura=1.75, alfa=1.0):
        img = self._icone_imagem(nome, int(round(tamanho)), traco, espessura)
        amostra = skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kLinear)
        self.c.drawImageRect(img, skia.Rect.MakeWH(img.width(), img.height()),
                             skia.Rect.MakeXYWH(x, y, tamanho, tamanho), amostra,
                             skia.Paint(AntiAlias=True, Alphaf=float(tempo.limitar(alfa))))

    def marca(self, x, y, tamanho, fundo=PRETO, desenho=BRANCO, alfa=1.0, sombra=True):
        """O ícone do SIGRA: o mesmo desenho do site (crm/src/components/app-logo.tsx)."""
        raio = tamanho * 0.235
        if sombra:
            self.sombra(x, y, tamanho, tamanho, raio, 0.22 * alfa, tamanho * 0.12, tamanho * 0.09)
        self.retangulo(x, y, tamanho, tamanho, raio, fundo, alfa)
        lado = tamanho * 0.72
        self.c.save()
        self.c.translate(x + (tamanho - lado) / 2, y + (tamanho - lado) / 2)
        self.c.scale(lado / 308, lado / 308)
        self.c.translate(-96, -96)
        self.c.drawPath(_caminho_da_marca(), tinta(desenho, alfa))
        self.c.restore()

    def cursor(self, x, y, clique=0.0, alfa=1.0, escala=1.0):
        """Ponteiro do mouse. `clique` vai de 0 a 1 e desenha a onda do clique."""
        if alfa <= 0.004:
            return
        if 0 < clique < 1:
            r = 12 + 46 * tempo.saindo(clique)
            paint = tinta(PRETO, (1 - clique) * 0.45 * alfa, Style=skia.Paint.kStroke_Style, StrokeWidth=4)
            self.c.drawCircle(x, y, r, paint)
        aperto = 1 - 0.14 * max(0.0, 1 - abs(clique * 4 - 1)) if clique > 0 else 1.0
        s = 1.6 * escala * aperto
        pontos = [(0, 0), (0, 24), (6, 18.5), (10.5, 28), (15, 26), (10.5, 17), (18.5, 17)]
        caminho = skia.Path()
        caminho.moveTo(x + pontos[0][0] * s, y + pontos[0][1] * s)
        for px, py in pontos[1:]:
            caminho.lineTo(x + px * s, y + py * s)
        caminho.close()
        self.c.save()
        self.c.translate(0, 5)
        self.c.drawPath(caminho, tinta(PRETO, 0.22 * alfa, MaskFilter=desfoque(5)))
        self.c.restore()
        self.c.drawPath(caminho, tinta(PRETO, alfa))
        borda = tinta(BRANCO, alfa, Style=skia.Paint.kStroke_Style, StrokeWidth=2.6)
        borda.setStrokeJoin(skia.Paint.kRound_Join)
        self.c.drawPath(caminho, borda)

    def etiqueta(self, s, x, y, t, inicio, fim, tamanho=30, ancora="centro", fundo=PRETO, texto=BRANCO, icone=None):
        """Pílula que explica o que está na tela. (x, y) é o centro."""
        p = tempo.janela_de_tempo(t, inicio, fim)
        if p <= 0:
            return
        folga = tamanho * 0.85
        largura = self.f.largura(s, "medio", tamanho, -0.01) + folga * 2 + (tamanho * 1.4 if icone else 0)
        altura = tamanho * 2.1
        if ancora == "esquerda":
            x += largura / 2
        elif ancora == "direita":
            x -= largura / 2
        with self.grupo(p, dy=(1 - p) * 18, escala=0.9 + 0.1 * tempo.mola(tempo.passo(t, inicio, 0.5)), centro=(x, y)):
            x0, y0 = x - largura / 2, y - altura / 2
            self.sombra(x0, y0, largura, altura, altura / 2, 0.25, 18, 10)
            self.retangulo(x0, y0, largura, altura, altura / 2, fundo)
            tx = x0 + folga
            if icone:
                self.icone(icone, tx, y - tamanho * 0.55, tamanho * 1.1, texto, 2)
                tx += tamanho * 1.4
            self.texto(s, tx, y + tamanho * 0.34, tamanho, "medio", texto, aperto=-0.01)

    def anel(self, x, y, w, h, t, inicio, fim, raio=16, traco=PRETO, espessura=4):
        """Contorno que encolhe em volta do que está sendo mostrado."""
        p = tempo.janela_de_tempo(t, inicio, fim)
        if p <= 0:
            return
        folga = 8 + (1 - tempo.aparece(t, inicio, 0.45)) * 30
        self.contorno(x - folga, y - folga, w + folga * 2, h + folga * 2, raio + folga * 0.5, traco, espessura, p)


def _svg_para_imagem(svg, lado):
    dom = skia.SVGDOM.MakeFromStream(skia.MemoryStream(svg.encode()))
    dom.setContainerSize(skia.Size(lado, lado))
    superficie = skia.Surface(lado, lado)
    with superficie as canvas:
        canvas.clear(skia.ColorTRANSPARENT)
        dom.render(canvas)
    return superficie.makeImageSnapshot().withDefaultMipmaps()


@lru_cache(maxsize=1)
def _caminho_da_marca():
    """Losango arredondado com um furo redondo no meio, em um quadro de 500 por 500."""
    contorno = (
        "200.26 97.87|208.55 90.27|216.84 84.05|225.13 79.22|233.42 75.76|241.71 73.69|250 73|258.29 73.69|"
        "266.58 75.76|274.87 79.22|283.16 84.05|291.45 90.27|299.74 97.87|402.13 200.26|409.73 208.55|"
        "415.95 216.84|420.78 225.13|424.24 233.42|426.31 241.71|427 250|426.31 258.29|424.24 266.58|"
        "420.78 274.87|415.95 283.16|409.73 291.45|402.13 299.74|299.74 402.13|291.45 409.73|283.16 415.95|"
        "274.87 420.78|266.58 424.24|258.29 426.31|250 427|241.71 426.31|233.42 424.24|225.13 420.78|"
        "216.84 415.95|208.55 409.73|200.26 402.13|97.87 299.74|90.27 291.45|84.05 283.16|79.22 274.87|"
        "75.76 266.58|73.69 258.29|73 250|73.69 241.71|75.76 233.42|79.22 225.13|84.05 216.84|90.27 208.55|"
        "97.87 200.26"
    )
    pontos = [tuple(map(float, p.split())) for p in contorno.split("|")]
    caminho = skia.Path()
    caminho.moveTo(*pontos[0])
    for p in pontos[1:]:
        caminho.lineTo(*p)
    caminho.close()
    caminho.addCircle(250, 250, 95.634)
    caminho.setFillType(skia.PathFillType.kEvenOdd)
    return caminho
