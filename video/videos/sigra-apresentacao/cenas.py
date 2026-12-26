"""As cenas do vídeo. Cada função recebe o quadro, o tempo dentro da cena e a duração dela.

Coordenadas "css" são as da tela capturada (1425 x 802 nas telas do computador).
"""

import math

import roteiro as r
import skia
from motor import tempo as T
from motor.quadro import (
    BORDA,
    BRANCO,
    CINZA,
    CINZA_CLARO,
    PRETO,
    VERDE,
    VERDE_BALAO,
    VERMELHO,
)
from motor.render import Cena

# Quantos pixels da imagem valem um pixel de CSS (capturas em 2x).
ESCALAS = {"inicio": 2, "clientes": 2, "ficha": 2, "funil": 2, "lembretes": 2, "cobrancas": 2}

TELA = (250, 214, 1420, 799)  # posição padrão da janela do produto
INTEIRA = (0, 0, 1425, 802)


def titulo(q, frases, t, y=132, tamanho=70, fundo=PRETO):
    """`frases` = [(texto, quando_entra)]. Cada uma sai um instante antes da próxima."""
    for i, (frase, entra) in enumerate(frases):
        fim = frases[i + 1][1] if i + 1 < len(frases) else math.inf
        if not entra - 0.01 <= t < fim:
            continue
        sai = T.passo(t, fim - 0.25, 0.25) if fim != math.inf else 0
        with q.grupo(1 - sai, dy=-18 * sai):
            q.palavras(frase, 960, y, tamanho, t, entra, fundo=fundo)


def entrada_da_janela(t, inicio=0.35):
    p = T.aparece(t, inicio, 0.8)
    return {"alfa": p, "dy": (1 - p) * 180, "escala": 0.96 + 0.04 * p}


def misturar_vista(a, b, p):
    return tuple(T.lerp(x, y, p) for x, y in zip(a, b))


def mapa(vista, destino, x, y):
    """Onde um ponto (x, y) da tela em CSS aparece no vídeo."""
    vx, vy, vw, vh = vista
    dx, dy, dw, dh = destino
    return dx + (x - vx) * dw / vw, dy + (y - vy) * dh / vh


def mapa_ret(vista, destino, ret):
    x, y, w, h = ret
    x0, y0 = mapa(vista, destino, x, y)
    x1, y1 = mapa(vista, destino, x + w, y + h)
    return x0, y0, x1 - x0, y1 - y0


def camera(t, base, movimentos):
    """Aproxima e desliza sobre a tela. `movimentos` = [(quando, duração, vista)]."""
    vista = base
    for quando, duracao, nova in movimentos:
        vista = misturar_vista(vista, nova, T.suave(T.passo(t, quando, duracao)))
    return vista


def caminho_do_cursor(t, pontos):
    """`pontos` = [(t, x, y)]; anda suave entre um e outro."""
    if t <= pontos[0][0]:
        return pontos[0][1:]
    for (t0, x0, y0), (t1, x1, y1) in zip(pontos, pontos[1:]):
        if t < t1:
            p = T.suave(T.passo(t, t0, t1 - t0))
            arco = math.sin(math.pi * p) * -40
            return T.lerp(x0, x1, p), T.lerp(y0, y1, p) + arco
    return pontos[-1][1:]


def avatar(q, cx, cy, raio, iniciais, fundo="#EFEFF2", letra=PRETO, alfa=1.0):
    q.circulo(cx, cy, raio, fundo, alfa)
    q.texto(iniciais, cx, cy + raio * 0.27, raio * 0.74, "medio", letra, alfa, ancora="centro", aperto=0)


# ---------------------------------------------------------------- 1. o problema


def _cartao_mensagem(q, x, y, w, h, quem, iniciais, texto, hora):
    q.cartao(x, y, w, h, 28)
    avatar(q, x + 62, y + h / 2, 32, iniciais, "#DCF5E3")
    q.texto(quem, x + 112, y + h / 2 - 12, 27, "semi")
    q.texto(hora, x + w - 28, y + h / 2 - 12, 21, "regular", CINZA_CLARO, ancora="direita")
    linhas = q.f.quebrar(texto, "regular", 24, w - 140)
    for i, linha in enumerate(linhas[:2]):
        q.texto(linha, x + 112, y + h / 2 + 24 + i * 32, 24, "regular", CINZA)


def _cartao_planilha(q, x, y, w, h):
    q.cartao(x, y, w, h, 24)
    q.icone("file-spreadsheet", x + 26, y + 22, 34, "#1F7A45")
    q.texto("clientes_final_v3.xlsx", x + 74, y + 48, 27, "semi")
    linhas = [("Nome", "Telefone", "Pago?"), ("Camila", "90000-0001", "??"), ("Bruno", "", "ver depois"),
              ("Larissa", "90000-0003", "sim?")]
    for i, linha in enumerate(linhas):
        yy = y + 76 + i * 44
        q.retangulo(x + 20, yy, w - 40, 44, 0, "#F4F6F8" if i == 0 else BRANCO)
        q.contorno(x + 20, yy, w - 40, 44, 0, BORDA, 1)
        for j, celula in enumerate(linha):
            q.texto(celula, x + 34 + j * 170, yy + 29, 21, "medio" if i == 0 else "regular",
                    VERMELHO if "?" in celula and i else PRETO)


def _cartao_nota(q, x, y, w, h, fundo, linhas, tamanho=38):
    q.sombra(x, y, w, h, 6, 0.18, 18, 16)
    q.retangulo(x, y, w, h, 6, fundo)
    for i, linha in enumerate(linhas):
        q.texto(linha, x + 28, y + 70 + i * tamanho * 1.3, tamanho, "medio", "#3A2F00")


def _cartao_aviso(q, x, y, w, h, icone, titulo_, sub):
    q.cartao(x, y, w, h, 28)
    q.retangulo(x + 26, y + h / 2 - 34, 68, 68, 18, "#F1EEFF")
    q.icone(icone, x + 41, y + h / 2 - 19, 38, "#4B38C9")
    q.texto(titulo_, x + 118, y + h / 2 - 4, 29, "semi")
    q.texto(sub, x + 118, y + h / 2 + 34, 23, "regular", CINZA)


CARTOES_SOLTOS = [
    # inicio, x, y, w, h, giro, desenho
    (-1.0, 110, 140, 540, 160, -2, lambda q, *a: _cartao_mensagem(q, *a, "Camila Rocha", "CR",
                                                                   "Oi! O apartamento ainda está disponível?",
                                                                   "09:12")),
    (-0.8, 1270, 100, 540, 280, 2, _cartao_planilha),
    (-0.6, 1520, 610, 300, 290, -5, lambda q, *a: _cartao_nota(q, *a, "#FFE97A",
                                                               ["Ligar pro", "Bruno!!", "(urgente)"], 44)),
    (-0.4, 120, 770, 480, 150, 2, lambda q, *a: _cartao_aviso(q, *a, "bell", "Visita às 15h?",
                                                              "qual era o endereço mesmo?")),
    (0.5, 720, 880, 500, 130, -1, lambda q, *a: _cartao_aviso(q, *a, "wallet", "Quem já pagou?",
                                                              "conferir o caderno...")),
    (1.3, 730, 80, 450, 140, 1, lambda q, *a: _cartao_mensagem(q, *a, "Bruno Teixeira", "BT",
                                                               "E a proposta, saiu?", "ontem")),
    (2.2, 80, 440, 300, 230, 4, lambda q, *a: _cartao_nota(q, *a, "#FFD3E0",
                                                           ["Retornar:", "Patrícia", "(2 semanas)"], 36)),
]


def cena_problema(q, t, d):
    some = T.entrando(T.passo(t, 9.05, 0.95))
    for i, (inicio, x, y, w, h, giro, desenho) in enumerate(CARTOES_SOLTOS):
        p = T.aparece(t, inicio, 0.55)
        if p <= 0:
            continue
        cx, cy = x + w / 2, y + h / 2
        balanco = math.sin(t * 1.3 + i * 1.7) * 7
        # entra vindo de fora e, no fim, é puxado para o centro
        fora_x, fora_y = (cx - 960) * 0.25, (cy - 540) * 0.25
        dx = fora_x * (1 - p) + (960 - cx) * some
        dy = fora_y * (1 - p) + balanco * (1 - some) + (540 - cy) * some
        escala = (0.7 + 0.3 * T.mola(T.passo(t, inicio, 0.6))) * (1 - 0.92 * some)
        with q.grupo(p * (1 - some**3), dx=dx, dy=dy, escala=escala, centro=(cx, cy), giro=giro * (1 + some * 8)):
            desenho(q, x, y, w, h)

    some_texto = T.passo(t, 5.7, 0.4)
    with q.grupo(1 - some_texto, dy=-30 * some_texto):
        for i, (frase, quando) in enumerate(zip(r.PROBLEMAS, (-0.8, 1.7, 3.3))):
            q.palavras(frase, 960, 455 + i * 108, 80, t, quando)
    sai = T.passo(t, 9.1, 0.5)
    with q.grupo(1 - sai, escala=1 - 0.3 * sai):
        q.palavras(r.FECHO_PROBLEMA, 960, 565, 72, t, 6.1, atraso=0.1)


# ---------------------------------------------------------------- 2. o nome


def cena_nome(q, t, d):
    zoom = T.entrando(T.passo(t, d - 0.6, 0.6))
    with q.grupo(1 - zoom, escala=1 + zoom * 2.2, centro=(960, 500)):
        lado = 230
        largura = q.f.largura(r.NOME, "negrito", 230, -0.035)
        total = lado + 60 + largura
        anda = T.suave(T.passo(t, 0.85, 0.8))
        x = T.lerp(960 - lado / 2, 960 - total / 2, anda)
        nasce = T.mola(T.passo(t, 0.0, 0.7), 2.2)
        q.palavras("Conheça o", 960, 215, 52, t, 1.2, peso="medio", fundo=CINZA)
        with q.grupo(T.aparece(t, 0.0, 0.25), escala=max(0.05, nasce), centro=(x + lado / 2, 415)):
            q.marca(x, 300, lado)
        revela = T.aparece(t, 1.25, 0.7)
        if revela > 0:
            q.c.save()
            q.c.clipRect(skia.Rect.MakeXYWH(x + lado + 30, 260, (largura + 80) * revela, 330))
            q.texto(r.NOME, x + lado + 60 - (1 - revela) * 90, 497, 230, "negrito", aperto=-0.035)
            q.c.restore()
        q.palavras(r.NOME_COMPLETO, 960, 660, 38, t, 2.0, peso="regular", fundo=CINZA, atraso=0.07)
        q.palavras(r.FRASE, 960, 780, 56, t, 3.5, atraso=0.08)


# ---------------------------------------------------------------- 3. os ramos


def _fila_de_chips(q, indices, y, t, destaque):
    folga, vao = 30, 22
    larguras = [q.f.largura(r.RAMOS[i][1], "medio", 34, -0.01) + folga * 2 + 50 for i in indices]
    x = 960 - (sum(larguras) + vao * (len(indices) - 1)) / 2
    for i, w in zip(indices, larguras):
        icone, nome = r.RAMOS[i]
        inicio = 0.8 + i * 0.11
        p = T.aparece(t, inicio, 0.4)
        ativo = destaque == nome
        apagado = 0.4 if destaque and not ativo else 0.0
        if p > 0:
            escala = 0.6 + 0.4 * T.mola(T.passo(t, inicio, 0.55), 2.2) + (0.07 if ativo else 0)
            with q.grupo(p * (1 - apagado), escala=escala, centro=(x + w / 2, y + 44)):
                q.cartao(x, y, w, 88, 44, PRETO if ativo else BRANCO)
                traco = BRANCO if ativo else PRETO
                q.icone(icone, x + folga, y + 26, 36, traco)
                q.texto(nome, x + folga + 50, y + 56, 34, "medio", traco, aperto=-0.01)
        x += w + vao


def cena_ramos(q, t, d):
    titulo(q, [("Feito para o seu ramo.", 0.2), ("O menu fala a língua do seu negócio.", 4.0)], t, 170, 76)
    momentos = [4.3, 5.9, 7.5, 9.1]
    ativo = -1
    for i, quando in enumerate(momentos):
        if t >= quando:
            ativo = i
    destaque = r.MENUS[ativo][0] if ativo >= 0 else None

    sobe = T.suave(T.passo(t, 3.9, 0.7))
    with q.grupo(dy=T.lerp(60, 0, sobe)):
        for fila, y in (([0, 1, 2, 3], 270), ([4, 5, 6, 7], 384), ([8, 9, 10], 498)):
            _fila_de_chips(q, fila, y, t, destaque)

    if ativo < 0:
        return
    ramo, itens = r.MENUS[ativo]
    quando = momentos[ativo]
    p = T.aparece(t, 4.25, 0.5)
    with q.grupo(p, dy=(1 - p) * 60):
        q.cartao(140, 700, 1640, 260, 36)
        troca = T.aparece(t, quando, 0.35)
        q.texto(f"Na {ramo.lower()}, o seu menu é assim:", 960, 778, 32, "regular", CINZA, troca, ancora="centro")
        larguras = [q.f.largura(n, "medio", 36, -0.01) + 68 for n in itens]
        x = 960 - (sum(larguras) + 20 * 4) / 2
        for i, (nome, w) in enumerate(zip(itens, larguras)):
            pi = T.aparece(t, quando + i * 0.07, 0.35)
            with q.grupo(pi, dy=(1 - pi) * 34):
                q.retangulo(x, 825, w, 82, 20, PRETO if i == 1 else "#F2F2F5")
                q.texto(nome, x + w / 2, 877, 36, "medio", BRANCO if i == 1 else PRETO, ancora="centro", aperto=-0.01)
            x += w + 20


# ---------------------------------------------------------------- 4. a ficha do cliente


def cena_ficha(q, t, d):
    titulo(q, [("Cada cliente com a sua ficha.", 0.2), ("Tudo sobre a pessoa num lugar só.", 8.4)], t)
    lista = camera(t, INTEIRA, [(2.1, 1.3, (290, 290, 905, 510))])
    ficha = camera(t, (272, 60, 1153, 649), [(9.0, 0.9, (282, 176, 780, 439)), (11.1, 0.9, (282, 371, 780, 439)),
                                            (13.0, 0.9, (640, 160, 780, 439))])
    troca = T.suave(T.passo(t, 8.15, 0.6))
    x, y, w, h = TELA
    with q.grupo(**entrada_da_janela(t)):
        q.sombra(x, y, w, h, 20, 0.18, 40, 28)
        q.c.save()
        q.c.clipRRect(skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(*TELA), 20, 20), True)
        if troca < 1:
            q.tela("clientes", lista, (x - w * troca, y, w, h), sombra=False)
        if troca > 0:
            q.tela("ficha", ficha, (x + w * (1 - troca), y, w, h), sombra=False)
        q.c.restore()

    if t < 8.3:
        atrasado = mapa_ret(lista, TELA, (353, 442, 251, 20))
        q.anel(*atrasado, t, 3.8, 8.0, 14, VERMELHO)
        q.etiqueta("Veja quem está atrasado", atrasado[0] + atrasado[2] + 40, atrasado[1] + atrasado[3] / 2, t, 3.9,
                   7.9, ancora="esquerda", fundo=VERMELHO)
        parado = mapa_ret(lista, TELA, (353, 690, 115, 20))
        q.anel(*parado, t, 5.3, 8.0, 14, VERMELHO)
        q.etiqueta("E quem ficou parado", parado[0] + parado[2] + 40, parado[1] + parado[3] / 2, t, 5.4, 7.9,
                   ancora="esquerda", fundo=VERMELHO)
    else:
        q.anel(*mapa_ret(ficha, TELA, (296, 198, 731, 189)), t, 9.8, 11.0, 20)
        px, py = mapa(ficha, TELA, 700, 432)
        q.etiqueta("Próximo passo marcado", px, py, t, 9.9, 10.9)
        q.anel(*mapa_ret(ficha, TELA, (296, 402, 731, 392)), t, 11.9, 13.0, 20)
        px, py = mapa(ficha, TELA, 800, 440)
        q.etiqueta("Cada conversa registrada", px, py, t, 12.0, 12.9)
        q.anel(*mapa_ret(ficha, TELA, (1043, 198, 358, 347)), t, 13.8, 15.0, 20)
        px, py = mapa(ficha, TELA, 1222, 578)
        q.etiqueta("Origem e responsável", px, py, t, 13.9, 14.9)

    if 6.2 <= t < 8.8:
        alvo = mapa(lista, TELA, 420, 352)
        cx, cy = caminho_do_cursor(t, [(6.3, 1560, 960), (7.6, *alvo)])
        q.cursor(cx, cy, T.passo(t, 7.8, 0.45), T.janela_de_tempo(t, 6.2, 8.8, 0.3, 0.3))


# ---------------------------------------------------------------- 5. o funil

COLUNAS = [296, 579, 862, 1145]
FUNDO_COLUNA = "#FBFBFB"


def cena_funil(q, t, d):
    titulo(q, [("Do primeiro contato ao contrato.", 0.2)], t)
    vista = camera(t, (272, 48, 1168, 657), [(3.1, 1.1, (290, 240, 850, 478)), (7.4, 1.0, (272, 48, 1168, 657))])
    abre, escolhe = 4.5, 5.7
    with q.grupo(**entrada_da_janela(t)):
        q.tela("funil", vista, TELA)
        with q.dentro_da_tela(vista, TELA):
            _mover_cartao(q, t, escolhe)
    for i, x in enumerate(COLUNAS):
        q.anel(*mapa_ret(vista, TELA, (x, 262, 270, 420)), t, 1.1 + i * 0.45, 1.8 + i * 0.45, 18)

    seletor = mapa(vista, TELA, 470, 392)
    item = mapa(vista, TELA, 372, 456)
    if 3.2 <= t < 7.4:
        cx, cy = caminho_do_cursor(t, [(3.3, 1600, 980), (4.35, *seletor), (4.8, *seletor), (5.55, *item),
                                       (6.2, *item), (7.0, item[0] + 420, item[1] + 260)])
        clique = T.passo(t, abre, 0.4) if t < escolhe else T.passo(t, escolhe, 0.45)
        q.cursor(cx, cy, clique, T.janela_de_tempo(t, 3.2, 7.4, 0.3, 0.3))

    q.etiqueta("Um clique e o negócio avança", 960, 975, t, 7.0, 8.9)
    metrica = mapa_ret(vista, TELA, (1051, 154, 365, 84))
    q.anel(*metrica, t, 8.9, 11.4, 22, VERDE)
    q.etiqueta("Veja quanto já virou contrato", metrica[0] + metrica[2] / 2, metrica[1] + metrica[3] + 56, t, 9.0, 11.3,
               fundo=VERDE)


def _mover_cartao(q, t, escolhe):
    """Camila sai de Interesse e vai para Visita, como quando se troca a etapa no cartão."""
    voa = T.suave(T.passo(t, escolhe + 0.2, 0.9))
    fecha = T.suave(T.passo(t, escolhe + 0.55, 0.6))
    if voa > 0:
        q.retangulo(298, 297, 266, 383, 0, FUNDO_COLUNA)
        for y0, altura in ((425, 123), (556, 118)):
            q.recorte("funil", (305, y0, 253, altura), (305, y0 - 126 * fecha, 253, altura))
    x, y = T.lerp(305, 588, voa), T.lerp(299, 551, voa) - math.sin(math.pi * voa) * 40
    if voa > 0:
        if voa < 1:
            q.sombra(x, y, 253, 118, 10, 0.28, 9, 12)
        q.recorte("funil", (305, 299, 253, 118), (x, y, 253, 118))
        if t >= escolhe + 0.6:
            q.retangulo(x + 20, y + 81, 70, 20, 0, BRANCO)
            q.texto("Visita", x + 24, y + 96, 14, "regular")
    if t >= escolhe + 0.9:
        for x_num, numero in ((549, "2"), (832, "3")):
            q.retangulo(x_num - 9, 272, 18, 18, 0, FUNDO_COLUNA)
            q.texto(numero, x_num, 286, 14, "regular", CINZA, ancora="centro")

    aberto = T.janela_de_tempo(t, 4.55, escolhe + 0.2, 0.2, 0.15)
    if aberto > 0:
        with q.grupo(aberto, escala=0.94 + 0.06 * aberto, centro=(431, 405)):
            q.sombra(318, 406, 227, 146, 10, 0.22, 10, 8)
            q.retangulo(318, 406, 227, 146, 10)
            q.contorno(318, 406, 227, 146, 10, BORDA, 1)
            for i, nome in enumerate(["Interesse", "Visita", "Proposta", "Contrato"]):
                yy = 410 + i * 34
                if nome == "Visita" and t >= 5.45:
                    q.retangulo(322, yy, 219, 34, 6, "#F1F1F4")
                q.texto(nome, 334, yy + 22, 14, "regular")
                if nome == "Interesse":
                    q.icone("check", 516, yy + 9, 16)


# ---------------------------------------------------------------- 6. agenda e lembretes


def _telefone_conversa(q, t, x, y, w, h):
    q.sombra(x, y, w, h, 64, 0.3, 40, 34)
    q.retangulo(x, y, w, h, 64, PRETO)
    sx, sy, sw, sh = x + 14, y + 14, w - 28, h - 28
    q.c.save()
    q.c.clipRRect(skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(sx, sy, sw, sh), 52, 52), True)
    q.retangulo(sx, sy, sw, sh, 0, "#F2EDE6")
    q.retangulo(sx, sy, sw, 118, 0, BRANCO)
    avatar(q, sx + 66, sy + 68, 30, "LN", "#DCF5E3")
    q.texto("Larissa Nogueira", sx + 112, sy + 64, 27, "semi")
    q.texto("conversa de exemplo", sx + 112, sy + 94, 20, "regular", CINZA_CLARO)

    enviou, respondeu = 10.3, 11.7
    largura_balao = sw - 80
    linhas = q.f.quebrar(r.LEMBRETE_VISITA, "regular", 26, largura_balao - 44)
    if t >= enviou:
        p = T.aparece(t, enviou, 0.45)
        alto = len(linhas) * 36 + 62
        bx, by = sx + sw - largura_balao - 22, T.lerp(sy + sh - 270, sy + 150, p)
        q.sombra(bx, by, largura_balao, alto, 22, 0.1, 8, 4)
        q.retangulo(bx, by, largura_balao, alto, 22, VERDE_BALAO)
        for i, linha in enumerate(linhas):
            q.texto(linha, bx + 22, by + 44 + i * 36, 26)
        q.texto("09:15", bx + largura_balao - 62, by + alto - 14, 18, "regular", CINZA, ancora="direita")
        q.icone("check", bx + largura_balao - 54, by + alto - 32, 22, "#2E7BD6", 2.4)
        q.icone("check", bx + largura_balao - 45, by + alto - 32, 22, "#2E7BD6", 2.4)
        pr = T.aparece(t, respondeu, 0.4)
        if pr > 0:
            ry = sy + 150 + alto + 24
            with q.grupo(pr, escala=0.7 + 0.3 * T.mola(T.passo(t, respondeu, 0.5)), centro=(sx + 40, ry)):
                lw = q.f.largura(r.RESPOSTA_VISITA, "regular", 26) + 120
                q.sombra(sx + 22, ry, lw, 72, 22, 0.1, 8, 4)
                q.retangulo(sx + 22, ry, lw, 72, 22, BRANCO)
                q.texto(r.RESPOSTA_VISITA, sx + 44, ry + 46, 26)
                q.texto("09:18", sx + 22 + lw - 16, ry + 60, 18, "regular", CINZA, ancora="direita")

    # caixa de escrever, com a mensagem pronta esperando o envio
    letras = int(len(r.LEMBRETE_VISITA) * T.passo(t, 7.3, 1.3)) if t < enviou else 0
    visivel = r.LEMBRETE_VISITA[:letras]
    escritas = q.f.quebrar(visivel, "regular", 24, sw - 170) or [""]
    alto = max(76, len(escritas) * 32 + 40)
    base = sy + sh - 20
    q.retangulo(sx + 18, base - alto, sw - 120, alto, 34, BRANCO)
    for i, linha in enumerate(escritas):
        q.texto(linha or "Mensagem", sx + 42, base - alto + 47 + i * 32, 24, "regular",
                PRETO if linha else CINZA_CLARO)
    aperto = 1 - 0.12 * max(0, 1 - abs(T.passo(t, 10.1, 0.35) * 2 - 1))
    bx, by = sx + sw - 58, base - 38
    q.circulo(bx, by, 38 * aperto, VERDE)
    q.icone("arrow-right", bx - 19, by - 19, 38, BRANCO, 2.4)
    q.c.restore()


LEMBRETES = [
    ("Larissa Nogueira", "sexta, 25/12 às 10:00 · Sala comercial"),
    ("Diego Farias", "sábado, 26/12 às 08:30 · Apto de 2 quartos"),
    ("Patrícia Lemos", "sábado, 26/12 às 16:00 · Casa com quintal"),
    ("Rafael Moreira", "segunda, 28/12 às 11:00 · Sala comercial"),
]


def _lista_de_lembretes(q, t):
    """A mesma lista da tela Visitas, em tamanho que dá para ler no celular."""
    q.cartao(80, 280, 1180, 510, 30)
    q.texto("Lembretes dos próximos 7 dias", 122, 344, 34, "semi")
    for i, (nome, quando) in enumerate(LEMBRETES):
        y = 372 + i * 100
        q.linha(122, y, 1218, y)
        q.texto(nome, 122, y + 46, 30, "semi")
        q.texto(quando, 122, y + 82, 24, "regular", CINZA)
        apertado = i == 0 and 6.45 <= t < 6.75
        q.retangulo(876, y + 22, 342, 58, 14, "#EDEDF0" if apertado else BRANCO)
        q.contorno(876, y + 22, 342, 58, 14)
        q.icone("message-circle", 902, y + 37, 28)
        q.texto("Lembrar no WhatsApp", 942, y + 60, 25, "medio")


def cena_agenda(q, t, d):
    titulo(q, [("A semana inteira à vista.", 0.2), ("Lembrete pronto para o WhatsApp.", 4.7)], t)
    sai_a = T.suave(T.passo(t, 4.3, 0.6))
    if sai_a < 1:
        desce = T.suave(T.passo(t, 1.6, 2.4))
        with q.grupo(**entrada_da_janela(t)):
            with q.grupo(1 - sai_a, dx=-260 * sai_a):
                q.tela("visitas", (272, T.lerp(56, 160, desce), 1153, 649), TELA)
    if sai_a <= 0:
        return

    p = T.aparece(t, 4.6, 0.7)
    with q.grupo(p, dx=(1 - p) * 240):
        _lista_de_lembretes(q, t)
    botao = (1110, 423)
    q.anel(876, 394, 342, 58, t, 6.0, 8.0, 14, VERDE)
    q.palavras("A mensagem abre pronta no seu WhatsApp.", 670, 885, 42, t, 7.6, peso="medio")
    q.palavras("É você quem envia.", 670, 948, 42, t, 8.3, fundo=VERDE)

    fone = T.aparece(t, 6.7, 0.7)
    fx, fy, fw, fh = 1345, 190, 480, 850
    if fone > 0:
        with q.grupo(fone, dx=(1 - fone) * 420, giro=(1 - fone) * 8, centro=(fx + fw / 2, fy + fh / 2)):
            _telefone_conversa(q, t, fx, fy, fw, fh)

    if 5.3 <= t < 11.4:
        enviar = (fx + 14 + (fw - 28) - 52, fy + fh - 14 - 58)
        cx, cy = caminho_do_cursor(t, [(5.4, 760, 990), (6.35, *botao), (8.9, *botao), (10.0, *enviar)])
        clique = T.passo(t, 6.5, 0.45) if t < 10 else T.passo(t, 10.15, 0.45)
        q.cursor(cx, cy, clique, T.janela_de_tempo(t, 5.3, 11.4, 0.3, 0.4))


# ---------------------------------------------------------------- 7. cobranças


def cena_cobrancas(q, t, d):
    titulo(q, [("O que vence e o que atrasou.", 0.2), ("Recebeu? Marque como paga.", 6.9)], t)
    inteira = (272, 56, 1153, 649)
    vista = camera(t, inteira, [(2.9, 1.0, (290, 236, 760, 428)), (6.6, 0.9, (284, 232, 1130, 636)),
                                (8.7, 0.9, inteira)])
    pagou = 7.9
    with q.grupo(**entrada_da_janela(t)):
        q.tela("cobrancas", vista, TELA)
        with q.dentro_da_tela(vista, TELA):
            _numeros_da_cobranca(q, t, pagou)

    for i, (x, tom) in enumerate(((296, PRETO), (668, VERMELHO), (1038, VERDE))):
        q.anel(*mapa_ret(vista, TELA, (x, 155, 362, 72)), t, 1.0 + i * 0.5, 1.9 + i * 0.5, 20, tom)
    for x, tom, quando in ((668, VERMELHO, 9.7), (1038, VERDE, 9.9)):
        q.anel(*mapa_ret(vista, TELA, (x, 155, 362, 72)), t, quando, 11.6, 20, tom)

    botao = mapa(vista, TELA, 470, 390)
    marcar = mapa(vista, TELA, 1376, 338)
    if 3.0 <= t < 9.2:
        cx, cy = caminho_do_cursor(t, [(3.1, 1500, 990), (3.95, *botao), (6.6, *botao), (7.75, *marcar)])
        clique = T.passo(t, 4.05, 0.45) if t < pagou - 0.1 else T.passo(t, pagou, 0.45)
        q.cursor(cx, cy, clique, T.janela_de_tempo(t, 3.0, 9.2, 0.3, 0.4))

    p = T.janela_de_tempo(t, 4.2, 6.6, 0.35, 0.3)
    if p > 0:
        x, y = botao[0] + 70, botao[1] + 40
        linhas = q.f.quebrar(r.LEMBRETE_COBRANCA, "regular", 34, 720)
        alto = len(linhas) * 48 + 84
        with q.grupo(p, escala=0.6 + 0.4 * T.mola(T.passo(t, 4.2, 0.55)), centro=(x, y)):
            q.sombra(x, y, 780, alto, 30, 0.3, 30, 22)
            q.retangulo(x, y, 780, alto, 30, VERDE_BALAO)
            for i, linha in enumerate(linhas):
                q.texto(linha, x + 30, y + 58 + i * 48, 34)
            q.texto("Pronta no seu WhatsApp. É só enviar.", x + 30, y + alto - 24, 24, "medio", "#2F6B45")


def _numeros_da_cobranca(q, t, pagou):
    sobe = T.saindo(T.passo(t, 0.9, 1.6))
    baixa = T.suave(T.passo(t, pagou + 1.6, 0.8))
    valores = (570 * sobe, 340 * sobe - 220 * baixa, 440 * sobe + 220 * baixa)
    for x, valor in zip((307, 678, 1048), valores):
        q.retangulo(x, 184, 150, 31, 0, BRANCO)
        q.texto(f"R$ {valor:,.2f}".replace(",", "X").replace(".", ",").replace("X", "."), x + 2, 208, 25, "regular",
                tabular=True)
    if t < pagou:
        return
    if baixa > 0:
        for x, nome in ((678, "Em atraso (1)"), (1048, "Recebido (3)")):
            q.retangulo(x, 164, 130, 18, 0, BRANCO)
            q.texto(nome, x + 2, 178, 12.6, "regular", CINZA)
    q.retangulo(860, 325, 240, 29, 0, BRANCO)
    p = T.mola(T.passo(t, pagou, 0.5), 2.4)
    with q.grupo(escala=0.6 + 0.4 * p, centro=(888, 340)):
        q.retangulo(865, 329, 47, 21, 10, "#DDF5E6")
        q.texto("Paga", 888.5, 344, 12.6, "medio", "#14703B", ancora="centro")
    q.texto("Pagamento recebido", 920, 344, 12.6, "regular", CINZA)
    q.retangulo(1360, 322, 30, 30, 8, BRANCO, 0.65)
    q.retangulo(350, 371, 165, 28, 0, BRANCO)


# ---------------------------------------------------------------- 8. o resto do dia a dia

PAINEIS = [
    ("imoveis", "house", "Imobiliária · Imóveis"),
    ("matriculas", "graduation-cap", "Escola · Matrículas"),
    ("processos", "scale", "Advocacia · Processos"),
    ("pedidos", "utensils", "Restaurante · Pedidos"),
    ("ordens", "wrench", "Oficina · Ordens de serviço"),
]
TROCAS = [2.7, 5.2, 7.7, 10.2]


def cena_paineis(q, t, d):
    titulo(q, [("E o que o seu dia pede.", 0.2)], t, 128, 72)
    pos = sum(T.suave(T.passo(t, quando, 0.65)) for quando in TROCAS)
    entra = T.aparece(t, 0.45, 0.8)
    for i, (tela, _, _) in enumerate(PAINEIS):
        longe = i - pos
        if abs(longe) > 1.6:
            continue
        perto = min(1.0, abs(longe))
        x = 960 - 660 + longe * 1400 + (1 - entra) * 700
        escala = 1 - 0.13 * perto
        with q.grupo(entra * (1 - 0.6 * perto), escala=escala, centro=(x + 660, 570)):
            q.tela(tela, (272, 56, 1153, 649), (x, 198, 1320, 743))
    atual = min(len(PAINEIS) - 1, int(pos + 0.5))
    quando = 0.7 if atual == 0 else TROCAS[atual - 1] + 0.3
    _, icone, nome = PAINEIS[atual]
    q.etiqueta(nome, 960, 1002, t, quando, d if atual == 4 else TROCAS[atual] + 0.35, 36, icone=icone)


# ---------------------------------------------------------------- 9. planilha e equipe

PESSOAS = [
    ("Camila Rocha", "(00) 90000-0001", "Apartamento de 2 quartos"),
    ("Bruno Teixeira", "(00) 90000-0002", "Casa com quintal"),
    ("Larissa Nogueira", "(00) 90000-0003", "Sala comercial"),
    ("Diego Farias", "(00) 90000-0004", "Apartamento de 2 quartos"),
    ("Patrícia Lemos", "(00) 90000-0005", "Casa com quintal"),
    ("Rafael Moreira", "(00) 90000-0006", "Sala comercial"),
]
EQUIPE = [
    ("Marina", "MD", "#E8E3FF", ["Camila Rocha", "Diego Farias"]),
    ("Renata", "RS", "#FFE3EC", ["Bruno Teixeira", "Patrícia Lemos"]),
    ("Caio", "CA", "#DDF3E6", ["Larissa Nogueira", "Rafael Moreira"]),
]


def _iniciais(nome):
    return "".join(p[0] for p in nome.split()[:2])


def _planilha_para_lista(q, t):
    e = T.aparece(t, 0.35, 0.6)
    with q.grupo(e, dx=-(1 - e) * 200):
        q.cartao(120, 260, 690, 560, 28)
        q.icone("file-spreadsheet", 150, 292, 40, "#1F7A45")
        q.texto("clientes.xlsx", 204, 324, 32, "semi")
        for j, nome in enumerate(("Nome", "Telefone", "Procura")):
            q.texto(nome, 150 + (0, 210, 420)[j], 388, 22, "semi", CINZA)
        for i, linha in enumerate(PESSOAS):
            y = 408 + i * 64
            q.linha(140, y, 790, y)
            for j, celula in enumerate(linha):
                corte = celula if j < 2 or len(celula) <= 18 else celula[:17] + "…"
                q.texto(corte, 150 + (0, 210, 420)[j], y + 42, 22)
    e2 = T.aparece(t, 0.6, 0.6)
    with q.grupo(e2, dx=(1 - e2) * 200):
        q.cartao(1110, 260, 690, 560, 28)
        q.marca(1140, 290, 44, sombra=False)
        q.texto("Interessados", 1200, 324, 32, "semi")
        chegaram = sum(1 for i in range(len(PESSOAS)) if t >= 1.9 + i * 0.32)
        q.texto(f"{chegaram}", 1766, 324, 32, "semi", CINZA, ancora="direita", tabular=True)
    seta = T.aparece(t, 1.2, 0.4)
    with q.grupo(seta, escala=0.6 + 0.4 * T.mola(T.passo(t, 1.2, 0.5)), centro=(960, 540)):
        q.circulo(960, 540, 62, PRETO)
        q.icone("arrow-right", 926, 506, 68, BRANCO, 2)
    for i, (nome, fone, procura) in enumerate(PESSOAS):
        inicio = 1.4 + i * 0.32
        p = T.suave(T.passo(t, inicio, 0.7))
        if p <= 0:
            continue
        x = T.lerp(140, 1140, p)
        y = T.lerp(408 + i * 64, 356 + i * 72, p) - math.sin(math.pi * p) * 90
        if p < 1:
            q.sombra(x, y, 630, 62, 16, 0.2, 14, 12)
        q.retangulo(x, y, 630, 62, 16, BRANCO)
        q.contorno(x, y, 630, 62, 16)
        avatar(q, x + 36, y + 31, 21, _iniciais(nome))
        q.texto(nome, x + 72, y + 29, 23, "medio")
        q.texto(fone, x + 72, y + 52, 18, "regular", CINZA)
        q.texto(procura, x + 610, y + 39, 20, "regular", CINZA, ancora="direita")
    q.palavras("Envie .xlsx ou .csv. Nada é gravado antes de você confirmar.", 960, 935, 36, t, 3.6, peso="regular",
               fundo=CINZA, atraso=0.06)


def _equipe(q, t):
    for i, (nome, iniciais, tom, clientes) in enumerate(EQUIPE):
        inicio = 6.6 + i * 0.25
        p = T.aparece(t, inicio, 0.5)
        if p <= 0:
            continue
        x, y = 270 + i * 480, 270
        with q.grupo(p, dy=(1 - p) * 140, escala=0.85 + 0.15 * T.mola(T.passo(t, inicio, 0.6)),
                     centro=(x + 210, y + 250)):
            q.cartao(x, y, 420, 500, 32)
            avatar(q, x + 210, y + 108, 62, iniciais, tom)
            q.texto(nome, x + 210, y + 226, 40, "semi", ancora="centro")
            q.texto("entra com o próprio acesso", x + 210, y + 266, 23, "regular", CINZA, ancora="centro")
            for k, cliente in enumerate(clientes):
                pk = T.aparece(t, inicio + 0.8 + k * 0.2, 0.4)
                with q.grupo(pk, dy=(1 - pk) * 24):
                    yy = y + 306 + k * 86
                    q.retangulo(x + 28, yy, 364, 72, 18, "#F5F5F7")
                    avatar(q, x + 66, yy + 36, 22, _iniciais(cliente), BRANCO)
                    q.texto(cliente, x + 100, yy + 45, 25, "medio")
    q.palavras("Todo mundo vê os mesmos cadastros, com quem é responsável por cada um.", 960, 885, 36, t, 8.4,
               peso="regular", fundo=CINZA, atraso=0.05)


def cena_planilha_e_equipe(q, t, d):
    titulo(q, [("Já tem tudo numa planilha? Importe.", 0.2), ("Cada pessoa da equipe com o seu acesso.", 6.4)], t,
           150, 68)
    sai = T.suave(T.passo(t, 6.0, 0.45))
    if sai < 1:
        with q.grupo(1 - sai, dy=-60 * sai):
            _planilha_para_lista(q, t)
    if t >= 6.4:
        _equipe(q, t)


# ---------------------------------------------------------------- 10. computador, celular e tema escuro


def cena_dispositivos(q, t, d):
    janela = (150, 224, 1340, 754)
    botao = mapa(INTEIRA, janela, 1304, 24)
    titulo(q, [("No computador e no celular.", 0.2)], t) if t < 5.2 else None
    e = T.aparece(t, 0.35, 0.8)
    with q.grupo(e, dx=-(1 - e) * 240):
        q.tela("inicio", INTEIRA, janela)

    onda = T.suave(T.passo(t, 5.1, 1.1))
    if onda > 0:
        recorte = skia.Path()
        recorte.addCircle(botao[0], botao[1], 2100 * onda)
        q.c.save()
        q.c.clipPath(recorte, True)
        q.retangulo(0, 0, 1920, 1080, 0, "#0B0B0D")
        titulo(q, [("Claro ou escuro, como preferir.", 5.3)], t, fundo=BRANCO)
        q.tela("inicio-escuro", INTEIRA, janela, fundo="#0A0A0A")
        q.c.restore()

    # celular por cima, saindo antes da troca de tema e voltando depois
    fica = T.aparece(t, 1.3, 0.8) * (1 - T.suave(T.passo(t, 3.8, 0.5)))
    if fica > 0:
        x, y = 1400, 270
        with q.grupo(min(1, fica * 1.4), dx=(1 - fica) * 560):
            q.sombra(x, y, 376, 744, 58, 0.3, 36, 30)
            q.retangulo(x, y, 376, 744, 58, PRETO)
            q.tela("celular", (0, 0, 485, 934), (x + 13, y + 13, 350, 718), 46, sombra=False)

    if 3.9 <= t < 6.4:
        cx, cy = caminho_do_cursor(t, [(4.0, 1100, 700), (4.95, *botao)])
        q.cursor(cx, cy, T.passo(t, 5.05, 0.45), T.janela_de_tempo(t, 3.9, 6.4, 0.3, 0.4))


# ---------------------------------------------------------------- 11. planos


def cena_planos(q, t, d):
    titulo(q, [("Planos do tamanho da sua equipe.", 0.2)], t, 150, 72)
    for i, (nome, resumo, preco, pessoas) in enumerate(r.PLANOS):
        inicio = 0.7 + i * 0.3
        p = T.aparece(t, inicio, 0.6)
        if p <= 0:
            continue
        x, y = 260 + i * 480, 240
        escuro = i == 1
        tinta_ = BRANCO if escuro else PRETO
        suave_ = "#B9B9C0" if escuro else CINZA
        with q.grupo(p, dy=(1 - p) * 160, escala=0.88 + 0.12 * T.mola(T.passo(t, inicio, 0.7)),
                     centro=(x + 220, y + 250)):
            q.cartao(x, y, 440, 500, 36, PRETO if escuro else BRANCO)
            q.texto(nome, x + 40, y + 82, 42, "semi", tinta_)
            q.paragrafo(resumo, x + 40, y + 128, 26, 360, "regular", suave_)
            valor = float(preco.replace(",", "."))
            conta = valor * (0.7 + 0.3 * T.saindo(T.passo(t, inicio, 0.9)))
            q.texto("R$", x + 40, y + 292, 34, "medio", suave_)
            q.texto(f"{conta:.2f}".replace(".", ","), x + 100, y + 292, 78, "semi", tinta_, tabular=True)
            q.texto("por mês", x + 40, y + 340, 28, "regular", suave_)
            q.linha(x + 40, y + 388, x + 400, y + 388, "#3A3A40" if escuro else BORDA)
            q.icone("users", x + 40, y + 420, 38, tinta_)
            q.texto(pessoas, x + 96, y + 450, 32, "medio", tinta_)
    p = T.aparece(t, 2.6, 0.5)
    with q.grupo(p, dy=(1 - p) * 40):
        largura = q.f.largura(r.EMPRESARIAL, "medio", 30, -0.01) + 90
        q.cartao(960 - largura / 2, 800, largura, 84, 42)
        q.texto(r.EMPRESARIAL, 960, 852, 30, "medio", ancora="centro", aperto=-0.01)
    q.palavras(r.AVISO_ASSINATURA, 960, 960, 28, t, 3.4, peso="regular", fundo=CINZA, atraso=0.05)


# ---------------------------------------------------------------- 12. o convite


def cena_convite(q, t, d):
    q.palavras("Quer ver o SIGRA no seu negócio?", 960, 300, 86, t, 0.2)
    texto_botao = f"Chame no WhatsApp  {r.WHATSAPP}"
    largura = q.f.largura(texto_botao, "semi", 48, -0.01) + 190
    x, y = 960 - largura / 2, 420
    p = T.aparece(t, 1.3, 0.5)
    aperto = 1 - 0.05 * max(0, 1 - abs(T.passo(t, 3.3, 0.35) * 2 - 1))
    if p > 0:
        escala = (0.7 + 0.3 * T.mola(T.passo(t, 1.3, 0.65), 2.2)) * aperto
        with q.grupo(p, escala=escala, centro=(960, y + 70)):
            q.sombra(x, y, largura, 140, 70, 0.35, 30, 22)
            q.retangulo(x, y, largura, 140, 70, PRETO)
            q.icone("message-circle", x + 62, y + 44, 52, BRANCO, 2)
            q.texto(texto_botao, x + 134, y + 87, 48, "semi", BRANCO, aperto=-0.01)
    q.palavras(r.SITE, 960, 650, 44, t, 2.2, peso="medio", fundo=CINZA)
    if 2.4 <= t < 4.6:
        cx, cy = caminho_do_cursor(t, [(2.5, 1600, 900), (3.25, x + largura * 0.72, y + 96)])
        q.cursor(cx, cy, T.passo(t, 3.3, 0.5), T.janela_de_tempo(t, 2.4, 4.6, 0.3, 0.4))

    fim = T.aparece(t, 4.4, 0.6)
    if fim > 0:
        lw = q.f.largura(r.NOME, "negrito", 110, -0.035)
        total = 130 + 36 + lw
        x0 = 960 - total / 2
        with q.grupo(fim, dy=(1 - fim) * 50):
            q.marca(x0, 770, 130)
            q.texto(r.NOME, x0 + 166, 874, 110, "negrito", aperto=-0.035)
    q.texto("Telas com dados de exemplo.", 960, 1040, 22, "regular", CINZA_CLARO, T.aparece(t, 4.8, 0.6),
            ancora="centro")


# ---------------------------------------------------------------- montagem


def _teclas(de, ate, cada=0.07, ganho=0.5):
    return [(de + i * cada, "tecla", ganho) for i in range(int((ate - de) / cada))]


CENAS = [
    Cena("problema", 10.0, cena_problema, saida=False,
         deixas=[(c[0], "aviso" if i in (0, 5) else "estalo", 0.9) for i, c in enumerate(CARTOES_SOLTOS) if c[0] >= 0]
         + [(0.05, "aviso", 1.0), (1.7, "estalo", 0.6), (3.3, "estalo", 0.6), (6.1, "estalo", 0.5)]
         + [(10.0, "subida", 1.0)]),
    Cena("nome", 6.5, cena_nome, saida=False,
         deixas=[(0.0, "impacto", 1.0), (0.9, "varrida", 0.6), (5.9, "varrida", 0.9)]),
    Cena("ramos", 11.0, cena_ramos, "#F4F2FF",
         deixas=[(0.8 + i * 0.11, "estalo", 0.45) for i in range(11)]
         + [(x, "clique", 0.9) for x in (4.3, 5.9, 7.5, 9.1)]),
    Cena("ficha", 15.0, cena_ficha, "#EDF3FF",
         deixas=[(3.8, "estalo", 0.8), (5.3, "estalo", 0.8), (7.8, "clique", 1.0), (8.2, "varrida", 0.7),
                 (9.3, "estalo", 0.6), (11.6, "estalo", 0.6), (13.3, "estalo", 0.6)]),
    Cena("funil", 11.5, cena_funil, "#FFF3EA",
         deixas=[(1.2 + i * 0.45, "estalo", 0.5) for i in range(4)]
         + [(4.5, "clique", 1.0), (5.7, "clique", 1.0), (5.95, "varrida", 0.6), (6.8, "estalo", 1.0),
            (7.0, "estalo", 0.6), (9.0, "aviso", 0.6)]),
    Cena("agenda", 14.0, cena_agenda, "#EAF7F0",
         deixas=[(4.3, "varrida", 0.8), (6.5, "clique", 1.0), (6.75, "varrida", 0.5)] + _teclas(7.3, 8.6)
         + [(10.15, "clique", 1.0), (10.3, "estalo", 1.0), (11.7, "aviso", 1.0)]),
    Cena("cobrancas", 12.0, cena_cobrancas, "#FDEFF3",
         deixas=[(1.1 + i * 0.6, "estalo", 0.7) for i in range(3)]
         + [(4.05, "clique", 1.0), (4.2, "aviso", 0.8), (7.9, "clique", 1.0), (8.05, "aviso", 0.8)]),
    Cena("paineis", 13.0, cena_paineis, "#F3F3F6", deixas=[(x, "varrida", 0.6) for x in TROCAS]),
    Cena("planilha", 11.0, cena_planilha_e_equipe, "#EEF5FF",
         deixas=[(1.4 + i * 0.32 + 0.65, "estalo", 0.6) for i in range(6)]
         + [(6.0, "varrida", 0.8)] + [(6.6 + i * 0.25, "estalo", 0.8) for i in range(3)]),
    Cena("dispositivos", 10.0, cena_dispositivos,
         deixas=[(1.3, "varrida", 0.5), (5.05, "clique", 1.0), (5.3, "varrida", 1.0), (6.4, "estalo", 0.7)]),
    Cena("planos", 10.0, cena_planos,
         deixas=[(0.7 + i * 0.3, "estalo", 0.9) for i in range(3)] + [(2.6, "estalo", 0.6)]),
    Cena("convite", 9.0, cena_convite, saida=False,
         deixas=[(0.0, "impacto", 0.7), (1.3, "estalo", 1.0), (3.3, "clique", 1.0), (3.4, "aviso", 1.0),
                 (4.4, "estalo", 0.8)]),
]

if not r.MOSTRAR_PRECOS:
    CENAS = [c for c in CENAS if c.nome != "planos"]


def _trilha():
    """Cada trecho da música acompanha as cenas, mesmo se a duração delas mudar."""
    inicio, quando = 0.0, {}
    for cena in CENAS:
        quando[cena.nome] = (inicio, inicio + cena.duracao)
        inicio += cena.duracao
    return [
        (*quando["problema"], "suspense"),
        (*quando["nome"], "abertura"),
        (quando["ramos"][0], quando["planilha"][1], "cheio"),
        (*quando["dispositivos"], "leve"),
        (quando["dispositivos"][1], quando["convite"][0], "cheio"),
        (*quando["convite"], "final"),
    ]


TRILHA = [s for s in _trilha() if s[1] - s[0] > 0.05]
