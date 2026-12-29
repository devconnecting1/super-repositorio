"""As cenas do vídeo para escritórios de advocacia.

Reaproveita as peças do vídeo geral (videos/sigra-apresentacao/cenas.py) e traz as telas e os textos da
advocacia. Coordenadas "css" são as da tela capturada (1425 x 810 nas telas do computador).
"""

import math

import roteiro as r
import skia
from motor import tempo as T
from motor.quadro import BORDA, BRANCO, CINZA, CINZA_CLARO, PRETO, VERDE, VERDE_BALAO, VERMELHO
from motor.render import Cena

geral = r.carregar_geral("cenas")

titulo = geral.titulo
entrada_da_janela = geral.entrada_da_janela
camera = geral.camera
mapa = geral.mapa
mapa_ret = geral.mapa_ret
caminho_do_cursor = geral.caminho_do_cursor
avatar = geral.avatar

# Todas as capturas são em 2x.
ESCALAS = dict.fromkeys(
    ["inicio", "inicio-escuro", "celular", "clientes", "ficha", "funil", "processos", "processo", "prazos",
     "agenda", "cobrancas", "mensagens"],
    2,
)

TELA = geral.TELA  # posição padrão da janela do produto
INTEIRA = geral.INTEIRA
PAINEL = (272, 56, 1153, 649)  # a área do painel, sem o menu lateral


def _moeda(valor):
    return f"R$ {valor:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")


def _iniciais(nome):
    return "".join(p[0] for p in nome.split()[:2])


def _lista_suspensa(q, t, x, y, w, itens, atual, escolhido, quando_abre, quando_fecha, quando_marca):
    """O seletor aberto sobre a tela, como o painel mostra."""
    aberto = T.janela_de_tempo(t, quando_abre, quando_fecha, 0.2, 0.15)
    if aberto <= 0:
        return
    alto = len(itens) * 34 + 10
    with q.grupo(aberto, escala=0.94 + 0.06 * aberto, centro=(x + w / 2, y)):
        q.sombra(x, y, w, alto, 10, 0.22, 10, 8)
        q.retangulo(x, y, w, alto, 10)
        q.contorno(x, y, w, alto, 10, BORDA, 1)
        for i, nome in enumerate(itens):
            yy = y + 4 + i * 34
            if nome == escolhido and t >= quando_marca:
                q.retangulo(x + 4, yy, w - 8, 34, 6, "#F1F1F4")
            q.texto(nome, x + 16, yy + 22, 14, "regular")
            if nome == atual:
                q.icone("check", x + w - 28, yy + 9, 16)


# ---------------------------------------------------------------- 1. o problema


def _cartao_planilha(q, x, y, w, h):
    q.cartao(x, y, w, h, 24)
    q.icone("file-spreadsheet", x + 26, y + 22, 34, "#1F7A45")
    q.texto("processos_final_v3.xlsx", x + 74, y + 48, 27, "semi")
    linhas = [("Cliente", "Prazo", "Pago?"), ("Camila", "??", "??"), ("Bruno", "amanhã?", "ver depois"),
              ("Larissa", "", "sim?")]
    for i, linha in enumerate(linhas):
        yy = y + 76 + i * 44
        q.retangulo(x + 20, yy, w - 40, 44, 0, "#F4F6F8" if i == 0 else BRANCO)
        q.contorno(x + 20, yy, w - 40, 44, 0, BORDA, 1)
        for j, celula in enumerate(linha):
            q.texto(celula, x + 34 + j * 170, yy + 29, 21, "medio" if i == 0 else "regular",
                    VERMELHO if "?" in celula and i else PRETO)


_msg, _nota, _aviso = geral._cartao_mensagem, geral._cartao_nota, geral._cartao_aviso

CARTOES = [
    # inicio, x, y, w, h, giro, desenho
    (-1.0, 110, 140, 540, 160, -2, lambda q, *a: _msg(q, *a, "Camila Rocha", "CR",
                                                       "Oi! Tem novidade do meu processo?", "09:12")),
    (-0.8, 1270, 100, 540, 280, 2, _cartao_planilha),
    (-0.6, 1520, 610, 300, 290, -5, lambda q, *a: _nota(q, *a, "#FFE97A", ["Contestação", "do Bruno!!",
                                                                          "(urgente)"], 40)),
    (-0.4, 120, 770, 480, 150, 2, lambda q, *a: _aviso(q, *a, "bell", "Audiência hoje?",
                                                       "que horas era mesmo?")),
    (0.5, 720, 880, 500, 130, -1, lambda q, *a: _aviso(q, *a, "wallet", "Quem já pagou?",
                                                       "conferir o caderno...")),
    (1.3, 730, 80, 450, 140, 1, lambda q, *a: _msg(q, *a, "Bruno Teixeira", "BT",
                                                    "E a proposta de honorários?", "ontem")),
    (2.2, 80, 440, 300, 230, 4, lambda q, *a: _nota(q, *a, "#FFD3E0", ["Retornar:", "Patrícia", "(2 semanas)"], 36)),
]
geral.CARTOES_SOLTOS = CARTOES  # a cena do problema é a mesma, com os cartões do escritório


# ---------------------------------------------------------------- 3. o menu do escritório

MENU_VISTA = (0, 96, 272, 408)  # o menu lateral da tela de verdade
MENU_JANELA = (200, 236, 440, 660)


def cena_menu(q, t, d):
    titulo(q, [("Feito para a advocacia.", 0.2), ("O menu fala a língua do escritório.", 3.4)], t, 146, 72)
    with q.grupo(**entrada_da_janela(t, 0.2)):
        q.tela("inicio", MENU_VISTA, MENU_JANELA)

    for i, (icone, nome, guarda, altura) in enumerate(r.MENU):
        quando = 0.9 + i * 0.75
        q.anel(*mapa_ret(MENU_VISTA, MENU_JANELA, (8, altura - 16, 255, 32)), t, quando, quando + 0.8, 12)
        p = T.aparece(t, quando, 0.45)
        if p <= 0:
            continue
        x, y = 720, 246 + i * 148
        with q.grupo(p, dx=(1 - p) * 120):
            q.cartao(x, y, 1000, 128, 30)
            q.retangulo(x + 30, y + 30, 68, 68, 18, "#F2F2F5")
            q.icone(icone, x + 45, y + 45, 38)
            q.texto(nome, x + 128, y + 60, 40, "semi")
            q.texto(guarda, x + 128, y + 100, 28, "regular", CINZA)

    q.anel(*mapa_ret(MENU_VISTA, MENU_JANELA, (8, 344, 255, 160)), t, 4.6, d, 14)
    q.palavras(r.TAMBEM_INCLUI, 1220, 900, 34, t, 4.6, peso="regular", fundo=CINZA, atraso=0.05)


# ---------------------------------------------------------------- o aviso de prazo no Início


def cena_inicio(q, t, d):
    titulo(q, [("Abriu o sistema, o prazo está ali.", 0.2), ("Vencido, de hoje e dos próximos dias.", 4.4)], t)
    vista = camera(t, INTEIRA, [(1.2, 1.0, PAINEL), (4.4, 0.9, (272, 160, 1153, 649))])
    with q.grupo(**entrada_da_janela(t)):
        q.tela("inicio", vista, TELA)

    aviso = mapa_ret(vista, TELA, (296, 154, 1105, 60))
    q.anel(*aviso, t, 2.2, 4.3, 16, VERMELHO)
    px, py = mapa(vista, TELA, 900, 185)
    q.etiqueta("Aviso de prazo no topo", px, py, t, 2.4, 4.2, fundo=VERMELHO)

    vencido = mapa_ret(vista, TELA, (306, 348, 360, 38))
    q.anel(*vencido, t, 5.2, d, 14, VERMELHO)
    q.etiqueta("O vencido aparece em vermelho", vencido[0] + vencido[2] + 30, vencido[1] + vencido[3] / 2, t, 5.4, 7.0,
               ancora="esquerda", fundo=VERMELHO)
    hoje = mapa_ret(vista, TELA, (306, 688, 360, 38))
    q.anel(*hoje, t, 6.8, d, 14)
    botao = mapa_ret(vista, TELA, (1290, 692, 98, 28))
    q.anel(*botao, t, 7.1, d, 12, VERDE)
    q.etiqueta("Cumpriu? Um clique.", botao[0] - 30, botao[1] + botao[3] / 2, t, 7.2, d, ancora="direita", fundo=VERDE)


# ---------------------------------------------------------------- 4. o funil de consultas

COLUNAS = [296, 576, 855, 1134]
FUNDO_COLUNA = "#FBFBFB"


def cena_funil(q, t, d):
    titulo(q, [("Da primeira consulta ao contrato.", 0.2)], t)
    vista = camera(t, PAINEL, [(2.6, 1.0, (284, 236, 790, 445)), (6.4, 0.9, PAINEL)])
    abre, escolhe = 3.8, 4.9
    with q.grupo(**entrada_da_janela(t)):
        q.tela("funil", vista, TELA)
        with q.dentro_da_tela(vista, TELA):
            _mover_cartao(q, t, abre, escolhe)
    for i, x in enumerate(COLUNAS):
        q.anel(*mapa_ret(vista, TELA, (x, 262, 266, 420)), t, 0.9 + i * 0.4, 1.6 + i * 0.4, 18)

    seletor = mapa(vista, TELA, 411, 390)
    item = mapa(vista, TELA, 360, 461)
    if 2.7 <= t < 6.6:
        cx, cy = caminho_do_cursor(t, [(2.8, 1600, 980), (3.65, *seletor), (4.1, *seletor), (4.75, *item),
                                       (5.4, *item), (6.2, item[0] + 420, item[1] + 260)])
        clique = T.passo(t, abre - 0.05, 0.4) if t < escolhe else T.passo(t, escolhe, 0.45)
        q.cursor(cx, cy, clique, T.janela_de_tempo(t, 2.7, 6.6, 0.3, 0.3))

    q.etiqueta("Um clique e o cliente avança", 960, 975, t, 6.1, 7.6)
    metrica = mapa_ret(vista, TELA, (855, 154, 266, 84))
    q.anel(*metrica, t, 7.6, d, 22, VERDE)
    q.etiqueta("Veja o aproveitamento do funil", metrica[0] + metrica[2] / 2, metrica[1] + metrica[3] + 56, t, 7.7,
               d, fundo=VERDE)


def _mover_cartao(q, t, abre, escolhe):
    """Camila sai de Consulta e vai para Proposta, como quando se troca a etapa no cartão."""
    voa = T.suave(T.passo(t, escolhe + 0.2, 0.9))
    fecha = T.suave(T.passo(t, escolhe + 0.55, 0.6))
    if voa > 0:
        q.retangulo(299, 296, 260, 384, 0, FUNDO_COLUNA)
        for y0, altura in ((425, 123), (556, 118)):
            q.recorte("funil", (305, y0, 249, altura), (305, y0 - 126 * fecha, 249, altura))
        x, y = T.lerp(305, 584, voa), T.lerp(299, 551, voa) - math.sin(math.pi * voa) * 40
        if voa < 1:
            q.sombra(x, y, 249, 118, 10, 0.28, 9, 12)
        q.recorte("funil", (305, 299, 249, 118), (x, y, 249, 118))
        if t >= escolhe + 0.6:
            q.retangulo(x + 20, y + 81, 90, 20, 0, BRANCO)
            q.texto("Proposta", x + 24, y + 96, 14, "regular")
    if t >= escolhe + 0.9:
        for x_num, numero in ((545, "2"), (825, "3")):
            q.retangulo(x_num - 9, 272, 18, 18, 0, FUNDO_COLUNA)
            q.texto(numero, x_num, 286, 14, "regular", CINZA, ancora="centro")

    _lista_suspensa(q, t, 318, 406, 200, ["Consulta", "Proposta", "Contrato", "Em andamento", "Não fechou…"],
                    "Consulta", "Proposta", abre, escolhe + 0.2, 4.7)


# ---------------------------------------------------------------- 5. a ficha do cliente


def cena_ficha(q, t, d):
    titulo(q, [("Cada cliente com a sua ficha.", 0.2), ("Próximo passo e histórico num lugar só.", 6.2)], t)
    lista = camera(t, INTEIRA, [(1.4, 1.1, (290, 290, 905, 510))])
    ficha = camera(t, PAINEL, [(7.0, 0.8, (282, 176, 780, 439)), (8.6, 0.8, (282, 371, 780, 439)),
                               (10.2, 0.8, (640, 160, 780, 439))])
    troca = T.suave(T.passo(t, 5.85, 0.6))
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

    if t < 6.0:
        atrasado = mapa_ret(lista, TELA, (353, 442, 250, 19))
        q.anel(*atrasado, t, 2.5, 5.7, 14, VERMELHO)
        q.etiqueta("Veja quem está atrasado", atrasado[0] + atrasado[2] + 40, atrasado[1] + atrasado[3] / 2, t, 2.6,
                   5.6, ancora="esquerda", fundo=VERMELHO)
        parado = mapa_ret(lista, TELA, (353, 690, 115, 19))
        q.anel(*parado, t, 3.6, 5.7, 14, VERMELHO)
        q.etiqueta("E quem ficou parado", parado[0] + parado[2] + 40, parado[1] + parado[3] / 2, t, 3.7, 5.6,
                   ancora="esquerda", fundo=VERMELHO)
    else:
        q.anel(*mapa_ret(ficha, TELA, (296, 198, 721, 189)), t, 7.6, 8.6, 20)
        px, py = mapa(ficha, TELA, 700, 414)
        q.etiqueta("Próximo passo marcado", px, py, t, 7.7, 8.5)
        q.anel(*mapa_ret(ficha, TELA, (296, 402, 721, 408)), t, 9.2, 10.2, 20)
        px, py = mapa(ficha, TELA, 800, 440)
        q.etiqueta("Cada conversa registrada", px, py, t, 9.3, 10.1)
        q.anel(*mapa_ret(ficha, TELA, (1033, 198, 353, 346)), t, 10.9, d, 20)
        px, py = mapa(ficha, TELA, 1210, 578)
        q.etiqueta("Área, origem e responsável", px, py, t, 11.0, d)

    if 4.0 <= t < 6.5:
        alvo = mapa(lista, TELA, 420, 352)
        cx, cy = caminho_do_cursor(t, [(4.1, 1560, 960), (5.3, *alvo)])
        q.cursor(cx, cy, T.passo(t, 5.45, 0.45), T.janela_de_tempo(t, 4.0, 6.5, 0.3, 0.3))


# ---------------------------------------------------------------- 6. os processos


def cena_processos(q, t, d):
    titulo(q, [("Cada processo com número, vara e situação.", 0.2)], t, tamanho=60)
    vista = camera(t, PAINEL, [(1.0, 1.0, (284, 146, 1132, 637))])
    with q.grupo(**entrada_da_janela(t)):
        q.tela("processos", vista, TELA)
    for i, x in enumerate((296, 667, 1038)):
        q.anel(*mapa_ret(vista, TELA, (x, 154, 362, 73)), t, 1.2 + i * 0.4, 2.0 + i * 0.4, 20)

    numero = mapa_ret(vista, TELA, (305, 343, 372, 34))
    q.anel(*numero, t, 2.8, 4.7, 12)
    q.etiqueta("Número, vara e área de cada caso", numero[0] + numero[2] + 30, numero[1] + numero[3] / 2, t, 2.9, 4.6,
               ancora="esquerda")
    prazo = mapa_ret(vista, TELA, (1054, 339, 113, 20))
    q.anel(*prazo, t, 4.7, 6.6, 12)
    q.etiqueta("O próximo prazo aparece aqui", prazo[0] - 30, prazo[1] + prazo[3] / 2, t, 4.8, 6.5, ancora="direita")
    venceu = mapa_ret(vista, TELA, (1036, 582, 132, 20))
    q.anel(*venceu, t, 5.3, 6.6, 12, VERMELHO)

    nome = mapa(vista, TELA, 340, 328)
    if 6.4 <= t:
        cx, cy = caminho_do_cursor(t, [(6.5, 1500, 990), (7.5, *nome)])
        q.cursor(cx, cy, T.passo(t, 7.6, 0.45), T.janela_de_tempo(t, 6.4, d, 0.3, 0.3))


ANDAMENTO = "Cliente confirmou presença na audiência."


def cena_processo(q, t, d):
    titulo(q, [("Cada processo com os seus prazos.", 0.2), ("E os andamentos que você anota.", 4.2)], t)
    vista = camera(t, PAINEL, [(3.8, 0.9, (620, 250, 805, 453))])
    anotou = 7.2
    with q.grupo(**entrada_da_janela(t)):
        q.tela("processo", vista, TELA)
        with q.dentro_da_tela(vista, TELA):
            if 4.8 <= t < anotou:
                letras = int(len(ANDAMENTO) * T.passo(t, 4.8, 1.6))
                if letras:
                    q.texto(ANDAMENTO[:letras], 887, 405, 14, "regular")
            if t >= anotou:
                p = T.aparece(t, anotou, 0.45)
                q.retangulo(866, 509, 528, 182, 0, BRANCO)
                q.recorte("processo", (873, 509, 512, 61 * 2), (873, 509 + 61 * p, 512, 61 * 2))
                q.linha(873, 508.5 + 61 * p, 1385, 508.5 + 61 * p)
                with q.grupo(p, dy=(1 - p) * -12):
                    q.texto("29/12/2026", 873, 532, 12, "regular", CINZA)
                    q.texto(ANDAMENTO, 873, 551, 14, "regular")
                    for k in range(3):
                        q.circulo(1371, 529 + k * 5.5, 1.7, PRETO)

    cartao = mapa_ret(vista, TELA, (295, 233, 547, 176))
    q.anel(*cartao, t, 1.4, 3.6, 22)
    px, py = mapa(vista, TELA, 569, 452)
    q.etiqueta("Prazos deste processo", px, py, t, 1.6, 3.5)

    botao = mapa(vista, TELA, 906, 475)
    if 5.8 <= t < 8.4:
        cx, cy = caminho_do_cursor(t, [(5.9, 1600, 990), (6.9, *botao)])
        q.cursor(cx, cy, T.passo(t, 7.05, 0.45), T.janela_de_tempo(t, 5.8, 8.4, 0.3, 0.3))
    novo = mapa_ret(vista, TELA, (866, 512, 528, 54))
    q.anel(*novo, t, 7.7, d, 10, VERDE)
    q.etiqueta("Fica registrado, com a data", novo[0] - 26, novo[1] + novo[3] / 2, t, 7.8, d, ancora="direita",
               fundo=VERDE)


# ---------------------------------------------------------------- 7. os prazos


def cena_prazos(q, t, d):
    titulo(q, [("Os prazos num lugar só.", 0.2), ("Cumpriu? Marque como cumprido.", 5.4)], t)
    vista = camera(t, PAINEL, [(1.1, 1.0, (284, 146, 1132, 637))])
    abre, escolhe = 6.5, 7.4
    with q.grupo(**entrada_da_janela(t)):
        q.tela("prazos", vista, TELA)
        with q.dentro_da_tela(vista, TELA):
            if t >= escolhe + 0.2:
                q.retangulo(1150, 424, 90, 24, 0, BRANCO)  # sai o aviso de dias
                q.retangulo(1252, 426, 72, 20, 0, BRANCO)
                q.texto("Cumprido", 1256, 441, 14, "regular")
                for x_num, numero in ((309, "4"), (866, "2")):
                    q.retangulo(x_num - 2, 185, 22, 27, 0, BRANCO)
                    q.texto(numero, x_num, 207, 25, "regular", tabular=True)
            _lista_suspensa(q, t, 1222, 452, 130, ["A cumprir", "Cumprido"], "A cumprir", "Cumprido", abre,
                            escolhe + 0.2, 7.2)

    venceu = mapa_ret(vista, TELA, (1138, 341, 99, 20))
    q.anel(*venceu, t, 2.0, 5.2, 14, VERMELHO)
    q.etiqueta("O que passou fica em vermelho", venceu[0] - 30, venceu[1] + venceu[3] / 2, t, 2.1, 3.5,
               ancora="direita", fundo=VERMELHO)
    amanha = mapa_ret(vista, TELA, (1136, 511, 101, 20))
    q.anel(*amanha, t, 3.2, 5.2, 14)
    q.etiqueta("Quantos dias faltam em cada um", amanha[0] - 30, amanha[1] + amanha[3] / 2, t, 3.3, 4.4,
               ancora="direita")
    link = mapa_ret(vista, TELA, (308, 362, 244, 18))
    q.anel(*link, t, 4.3, 5.3, 10)
    q.etiqueta("Cada prazo leva ao seu processo", link[0] + link[2] + 30, link[1] + link[3] / 2, t, 4.4, 5.3,
               ancora="esquerda")

    seletor = mapa(vista, TELA, 1298, 436)
    item = mapa(vista, TELA, 1280, 507)
    if 5.6 <= t < 8.8:
        cx, cy = caminho_do_cursor(t, [(5.7, 1600, 990), (6.35, *seletor), (6.7, *seletor), (7.25, *item),
                                       (7.8, *item), (8.6, item[0] - 500, item[1] + 300)])
        clique = T.passo(t, abre - 0.05, 0.4) if t < escolhe else T.passo(t, escolhe, 0.45)
        q.cursor(cx, cy, clique, T.janela_de_tempo(t, 5.6, 8.8, 0.3, 0.3))

    for i, x in enumerate((296, 853)):
        q.anel(*mapa_ret(vista, TELA, (x, 154, 547, 73)), t, 8.0 + i * 0.3, d, 20, VERDE)


# ---------------------------------------------------------------- 8. agenda e lembrete

LEMBRAR = [
    ("Juntar documentos", "Camila Rocha · trabalhista · vence hoje", "check", "Cumprido"),
    ("Camila Rocha", "09:00 · Consulta", "message-circle", "Lembrar"),
    ("Bruno Teixeira", "14:30 · Audiência", "message-circle", "Lembrar"),
    ("Preparar a contestação de Larissa Nogueira", "Tarefa para hoje", "check", "Feito"),
    ("Bruno Teixeira", "R$ 300,00 · Vence hoje", "message-circle", "Cobrar"),
]
DIGITA, ENVIA, RESPONDE = 9.0, 11.6, 12.9


def _telefone_conversa(q, t, x, y, w, h):
    q.sombra(x, y, w, h, 64, 0.3, 40, 34)
    q.retangulo(x, y, w, h, 64, PRETO)
    sx, sy, sw, sh = x + 14, y + 14, w - 28, h - 28
    q.c.save()
    q.c.clipRRect(skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(sx, sy, sw, sh), 52, 52), True)
    q.retangulo(sx, sy, sw, sh, 0, "#F2EDE6")
    q.retangulo(sx, sy, sw, 118, 0, BRANCO)
    avatar(q, sx + 66, sy + 68, 30, "BT", "#DCF5E3")
    q.texto("Bruno Teixeira", sx + 112, sy + 64, 27, "semi")
    q.texto("conversa de exemplo", sx + 112, sy + 94, 20, "regular", CINZA_CLARO)

    largura_balao = sw - 80
    linhas = q.f.quebrar(r.LEMBRETE_AUDIENCIA, "regular", 26, largura_balao - 44)
    if t >= ENVIA:
        p = T.aparece(t, ENVIA, 0.45)
        alto = len(linhas) * 36 + 62
        bx, by = sx + sw - largura_balao - 22, T.lerp(sy + sh - 270, sy + 150, p)
        q.sombra(bx, by, largura_balao, alto, 22, 0.1, 8, 4)
        q.retangulo(bx, by, largura_balao, alto, 22, VERDE_BALAO)
        for i, linha in enumerate(linhas):
            q.texto(linha, bx + 22, by + 44 + i * 36, 26)
        q.texto("09:15", bx + largura_balao - 62, by + alto - 14, 18, "regular", CINZA, ancora="direita")
        q.icone("check", bx + largura_balao - 54, by + alto - 32, 22, "#2E7BD6", 2.4)
        q.icone("check", bx + largura_balao - 45, by + alto - 32, 22, "#2E7BD6", 2.4)
        pr = T.aparece(t, RESPONDE, 0.4)
        if pr > 0:
            ry = sy + 150 + alto + 24
            with q.grupo(pr, escala=0.7 + 0.3 * T.mola(T.passo(t, RESPONDE, 0.5)), centro=(sx + 40, ry)):
                lw = q.f.largura(r.RESPOSTA_AUDIENCIA, "regular", 26) + 120
                q.sombra(sx + 22, ry, lw, 72, 22, 0.1, 8, 4)
                q.retangulo(sx + 22, ry, lw, 72, 22, BRANCO)
                q.texto(r.RESPOSTA_AUDIENCIA, sx + 44, ry + 46, 26)
                q.texto("09:18", sx + 22 + lw - 16, ry + 60, 18, "regular", CINZA, ancora="direita")

    # caixa de escrever, com a mensagem pronta esperando o envio
    letras = int(len(r.LEMBRETE_AUDIENCIA) * T.passo(t, DIGITA, 1.3)) if t < ENVIA else 0
    visivel = r.LEMBRETE_AUDIENCIA[:letras]
    escritas = q.f.quebrar(visivel, "regular", 24, sw - 170) or [""]
    alto = max(76, len(escritas) * 32 + 40)
    base = sy + sh - 20
    q.retangulo(sx + 18, base - alto, sw - 120, alto, 34, BRANCO)
    for i, linha in enumerate(escritas):
        q.texto(linha or "Mensagem", sx + 42, base - alto + 47 + i * 32, 24, "regular",
                PRETO if linha else CINZA_CLARO)
    aperto = 1 - 0.12 * max(0, 1 - abs(T.passo(t, ENVIA - 0.2, 0.35) * 2 - 1))
    bx, by = sx + sw - 58, base - 38
    q.circulo(bx, by, 38 * aperto, VERDE)
    q.icone("arrow-right", bx - 19, by - 19, 38, BRANCO, 2.4)
    q.c.restore()


LINHA_HOJE = 88


def _lista_de_hoje(q, t):
    """O quadro Hoje do Início, em tamanho que dá para ler no celular."""
    q.cartao(80, 280, 1180, 545, 30)
    q.texto("Hoje", 122, 344, 34, "semi")
    q.texto("5 para hoje", 1218, 344, 26, "regular", CINZA, ancora="direita")
    for i, (nome, sobre, icone, botao) in enumerate(LEMBRAR):
        y = 372 + i * LINHA_HOJE
        q.linha(122, y, 1218, y)
        q.texto(nome, 122, y + 40, 29, "semi")
        q.texto(sobre, 122, y + 72, 23, "regular", CINZA)
        apertado = i == 2 and 8.15 <= t < 8.45
        q.retangulo(1018, y + 16, 200, 56, 14, "#EDEDF0" if apertado else BRANCO)
        q.contorno(1018, y + 16, 200, 56, 14)
        q.icone(icone, 1046, y + 30, 28)
        q.texto(botao, 1086, y + 53, 25, "medio")


def cena_agenda(q, t, d):
    titulo(q, [("Audiências, consultas e prazos na mesma agenda.", 0.2), ("Lembrete pronto para o WhatsApp.", 5.6)],
           t, 132, 62)
    sai = T.suave(T.passo(t, 5.3, 0.6))
    if sai < 1:
        vista = camera(t, PAINEL, [(1.1, 1.0, (286, 190, 1120, 630))])
        with q.grupo(**entrada_da_janela(t)):
            with q.grupo(1 - sai, dx=-260 * sai):
                q.tela("agenda", vista, TELA)
        for quando, ret, nome in ((2.1, (303, 418, 300, 34), "Audiência"), (2.7, (303, 262, 310, 34), "Prazo"),
                                  (3.3, (303, 366, 300, 34), "Consulta")):
            alvo = mapa_ret(vista, TELA, ret)
            q.anel(*alvo, t, quando, 5.2, 8)
            q.etiqueta(nome, alvo[0] + alvo[2] + 40, alvo[1] + alvo[3] / 2, t, quando + 0.1, 5.1, ancora="esquerda")
    if sai <= 0:
        return

    p = T.aparece(t, 5.6, 0.7)
    with q.grupo(p, dx=(1 - p) * 240):
        _lista_de_hoje(q, t)
    botao = (1118, 372 + 2 * LINHA_HOJE + 44)
    q.anel(1018, botao[1] - 28, 200, 56, t, 7.3, 9.4, 14, VERDE)
    q.palavras("A mensagem abre pronta no seu WhatsApp.", 670, 885, 42, t, 9.1, peso="medio")
    q.palavras("É você quem envia.", 670, 948, 42, t, 9.8, fundo=VERDE)

    fone = T.aparece(t, 8.3, 0.7)
    fx, fy, fw, fh = 1345, 190, 480, 850
    if fone > 0:
        with q.grupo(fone, dx=(1 - fone) * 420, giro=(1 - fone) * 8, centro=(fx + fw / 2, fy + fh / 2)):
            _telefone_conversa(q, t, fx, fy, fw, fh)

    if 6.7 <= t < 12.7:
        enviar = (fx + 14 + (fw - 28) - 52, fy + fh - 14 - 58)
        cx, cy = caminho_do_cursor(t, [(6.8, 760, 990), (7.95, *botao), (10.2, *botao), (11.3, *enviar)])
        clique = T.passo(t, 8.15, 0.45) if t < 11.2 else T.passo(t, ENVIA - 0.15, 0.45)
        q.cursor(cx, cy, clique, T.janela_de_tempo(t, 6.7, 12.7, 0.3, 0.4))


# ---------------------------------------------------------------- 9. honorários


def cena_honorarios(q, t, d):
    titulo(q, [("Honorários: o que vence e o que atrasou.", 0.2), ("Recebeu? Marque como paga.", 6.5)], t)
    vista = camera(t, PAINEL, [(2.7, 1.0, (290, 200, 760, 428)), (6.2, 0.9, (284, 146, 1132, 637)),
                               (8.6, 0.9, PAINEL)])
    pagou = 7.5
    with q.grupo(**entrada_da_janela(t)):
        q.tela("cobrancas", vista, TELA)
        with q.dentro_da_tela(vista, TELA):
            _numeros_dos_honorarios(q, t, pagou)

    for i, (x, tom) in enumerate(((296, PRETO), (662, VERMELHO), (1028, VERDE))):
        q.anel(*mapa_ret(vista, TELA, (x, 154, 358, 73)), t, 1.0 + i * 0.5, 1.9 + i * 0.5, 20, tom)
    for x, tom, quando in ((662, VERMELHO, 9.2), (1028, VERDE, 9.4)):
        q.anel(*mapa_ret(vista, TELA, (x, 154, 358, 73)), t, quando, d, 20, tom)

    botao = mapa(vista, TELA, 431, 385)
    marcar = mapa(vista, TELA, 1359, 336)
    if 2.8 <= t < 8.8:
        cx, cy = caminho_do_cursor(t, [(2.9, 1500, 990), (3.75, *botao), (6.2, *botao), (7.35, *marcar)])
        clique = T.passo(t, 3.85, 0.45) if t < pagou - 0.1 else T.passo(t, pagou, 0.45)
        q.cursor(cx, cy, clique, T.janela_de_tempo(t, 2.8, 8.8, 0.3, 0.4))

    p = T.janela_de_tempo(t, 4.0, 6.3, 0.35, 0.3)
    if p > 0:
        x, y = botao[0] + 60, botao[1] + 40
        linhas = q.f.quebrar(r.LEMBRETE_HONORARIOS, "regular", 34, 780)
        alto = len(linhas) * 48 + 84
        with q.grupo(p, escala=0.6 + 0.4 * T.mola(T.passo(t, 4.0, 0.55)), centro=(x, y)):
            q.sombra(x, y, 840, alto, 30, 0.3, 30, 22)
            q.retangulo(x, y, 840, alto, 30, VERDE_BALAO)
            for i, linha in enumerate(linhas):
                q.texto(linha, x + 30, y + 58 + i * 48, 34)
            q.texto("Pronta no seu WhatsApp. É só enviar.", x + 30, y + alto - 24, 24, "medio", "#2F6B45")


def _numeros_dos_honorarios(q, t, pagou):
    sobe = T.saindo(T.passo(t, 0.9, 1.6))
    baixa = T.suave(T.passo(t, pagou + 0.5, 0.8))
    valores = (2400 * sobe, 2400 * sobe - 900 * baixa, 1800 * sobe + 900 * baixa)
    for x, valor in zip((309, 675, 1041), valores):
        q.retangulo(x - 3, 184, 175, 31, 0, BRANCO)
        q.texto(_moeda(valor), x, 207, 25, "regular", tabular=True)
    if t < pagou:
        return
    if baixa > 0:
        for x, nome in ((675, "Em atraso (1)"), (1041, "Recebido (3)")):
            q.retangulo(x - 2, 165, 130, 19, 0, BRANCO)
            q.texto(nome, x, 179, 12.4, "regular", CINZA)
    q.retangulo(852, 326, 262, 26, 0, BRANCO)
    p = T.mola(T.passo(t, pagou, 0.5), 2.4)
    with q.grupo(escala=0.6 + 0.4 * p, centro=(880, 339)):
        q.retangulo(858, 329, 44, 20, 10, "#F1F1F4")
        q.texto("Paga", 880, 343.5, 12.4, "medio", ancora="centro")
    q.texto("Pagamento recebido", 911, 343.5, 12.6, "regular", CINZA)
    q.retangulo(1345, 321, 29, 29, 8, BRANCO, 0.65)
    q.retangulo(351, 371, 162, 28, 0, BRANCO)


# ---------------------------------------------------------------- 10. mensagens prontas


def cena_mensagens(q, t, d):
    titulo(q, [("Mensagens prontas para cada momento.", 0.2)], t)
    vista = camera(t, INTEIRA, [(1.0, 1.0, (648, 300, 782, 440))])
    with q.grupo(**entrada_da_janela(t)):
        q.tela("mensagens", vista, TELA)
    for i in range(5):
        quando = 2.2 + i * 0.5
        q.anel(*mapa_ret(vista, TELA, (1049, 384 + i * 62, 280, 58)), t, quando, quando + 0.75, 12)
    q.etiqueta("Escolha e envie pelo seu WhatsApp", 620, 540, t, 3.0, d)


# ---------------------------------------------------------------- 11. planilha e equipe

PESSOAS = [
    ("Camila Rocha", "(00) 90000-0001", "Trabalhista"),
    ("Bruno Teixeira", "(00) 90000-0002", "Família"),
    ("Larissa Nogueira", "(00) 90000-0003", "Consumidor"),
    ("Diego Farias", "(00) 90000-0004", "Previdenciário"),
    ("Patrícia Lemos", "(00) 90000-0005", "Trabalhista"),
    ("Rafael Moreira", "(00) 90000-0006", "Família"),
]
EQUIPE = geral.EQUIPE


def _planilha_para_lista(q, t):
    e = T.aparece(t, 0.3, 0.6)
    with q.grupo(e, dx=-(1 - e) * 200):
        q.cartao(120, 260, 690, 560, 28)
        q.icone("file-spreadsheet", 150, 292, 40, "#1F7A45")
        q.texto("clientes.xlsx", 204, 324, 32, "semi")
        for j, nome in enumerate(("Nome", "Telefone", "Área")):
            q.texto(nome, 150 + (0, 210, 420)[j], 388, 22, "semi", CINZA)
        for i, linha in enumerate(PESSOAS):
            y = 408 + i * 64
            q.linha(140, y, 790, y)
            for j, celula in enumerate(linha):
                q.texto(celula, 150 + (0, 210, 420)[j], y + 42, 22)
    e2 = T.aparece(t, 0.5, 0.6)
    with q.grupo(e2, dx=(1 - e2) * 200):
        q.cartao(1110, 260, 690, 560, 28)
        q.marca(1140, 290, 44, sombra=False)
        q.texto("Clientes", 1200, 324, 32, "semi")
        chegaram = sum(1 for i in range(len(PESSOAS)) if t >= 1.6 + i * 0.28)
        q.texto(f"{chegaram}", 1766, 324, 32, "semi", CINZA, ancora="direita", tabular=True)
    seta = T.aparece(t, 1.0, 0.4)
    with q.grupo(seta, escala=0.6 + 0.4 * T.mola(T.passo(t, 1.0, 0.5)), centro=(960, 540)):
        q.circulo(960, 540, 62, PRETO)
        q.icone("arrow-right", 926, 506, 68, BRANCO, 2)
    for i, (nome, fone, area) in enumerate(PESSOAS):
        inicio = 1.1 + i * 0.28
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
        q.texto(area, x + 610, y + 39, 20, "regular", CINZA, ancora="direita")
    q.palavras("Envie .xlsx ou .csv. Nada é gravado antes de você confirmar.", 960, 935, 36, t, 3.0, peso="regular",
               fundo=CINZA, atraso=0.05)


def _equipe(q, t):
    for i, (nome, iniciais, tom, clientes) in enumerate(EQUIPE):
        inicio = 5.4 + i * 0.25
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
                pk = T.aparece(t, inicio + 0.6 + k * 0.2, 0.4)
                with q.grupo(pk, dy=(1 - pk) * 24):
                    yy = y + 306 + k * 86
                    q.retangulo(x + 28, yy, 364, 72, 18, "#F5F5F7")
                    avatar(q, x + 66, yy + 36, 22, _iniciais(cliente), BRANCO)
                    q.texto(cliente, x + 100, yy + 45, 25, "medio")
    q.palavras("Todo mundo vê os mesmos cadastros, com quem é responsável por cada um.", 960, 885, 36, t, 7.0,
               peso="regular", fundo=CINZA, atraso=0.05)


def cena_equipe(q, t, d):
    titulo(q, [("Clientes numa planilha? Importe.", 0.2), ("Cada pessoa do escritório com o seu acesso.", 5.2)], t,
           150, 68)
    sai = T.suave(T.passo(t, 4.8, 0.45))
    if sai < 1:
        with q.grupo(1 - sai, dy=-60 * sai):
            _planilha_para_lista(q, t)
    if t >= 5.2:
        _equipe(q, t)


# ---------------------------------------------------------------- 12. computador, celular e tema escuro

CELULAR = (1, 0, 483, 991)


def cena_dispositivos(q, t, d):
    janela = (150, 224, 1340, 754)
    botao = mapa(INTEIRA, janela, 1304, 24)
    titulo(q, [("No computador e no celular.", 0.2)], t) if t < 4.8 else None
    e = T.aparece(t, 0.35, 0.8)
    with q.grupo(e, dx=-(1 - e) * 240):
        q.tela("inicio", INTEIRA, janela)

    onda = T.suave(T.passo(t, 4.7, 1.1))
    if onda > 0:
        recorte = skia.Path()
        recorte.addCircle(botao[0], botao[1], 2100 * onda)
        q.c.save()
        q.c.clipPath(recorte, True)
        q.retangulo(0, 0, 1920, 1080, 0, "#0B0B0D")
        titulo(q, [("Claro ou escuro, como preferir.", 4.9)], t, fundo=BRANCO)
        q.tela("inicio-escuro", INTEIRA, janela, fundo="#0A0A0A")
        q.c.restore()

    # o celular por cima, com os prazos, saindo antes da troca de tema
    fica = T.aparece(t, 1.1, 0.8) * (1 - T.suave(T.passo(t, 3.5, 0.5)))
    if fica > 0:
        x, y = 1400, 270
        with q.grupo(min(1, fica * 1.4), dx=(1 - fica) * 560):
            q.sombra(x, y, 376, 744, 58, 0.3, 36, 30)
            q.retangulo(x, y, 376, 744, 58, PRETO)
            q.tela("celular", CELULAR, (x + 13, y + 13, 350, 718), 46, sombra=False)

    if 3.6 <= t < 6.0:
        cx, cy = caminho_do_cursor(t, [(3.7, 1100, 700), (4.55, *botao)])
        q.cursor(cx, cy, T.passo(t, 4.65, 0.45), T.janela_de_tempo(t, 3.6, 6.0, 0.3, 0.4))


# ---------------------------------------------------------------- 14. o convite


def cena_convite(q, t, d):
    q.palavras("Quer ver o SIGRA no seu escritório?", 960, 300, 86, t, 0.2)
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

_teclas = geral._teclas

CENAS = [
    Cena("problema", 10.0, geral.cena_problema, saida=False,
         deixas=[(c[0], "aviso" if i in (0, 5) else "estalo", 0.9) for i, c in enumerate(CARTOES) if c[0] >= 0]
         + [(0.05, "aviso", 1.0), (1.7, "estalo", 0.6), (3.3, "estalo", 0.6), (6.1, "estalo", 0.5)]
         + [(10.0, "subida", 1.0)]),
    Cena("nome", 6.5, geral.cena_nome, saida=False,
         deixas=[(0.0, "impacto", 1.0), (0.9, "varrida", 0.6), (5.9, "varrida", 0.9)]),
    Cena("menu", 7.5, cena_menu, "#F4F2FF",
         deixas=[(0.9 + i * 0.75, "estalo", 0.7) for i in range(4)] + [(4.6, "estalo", 0.5)]),
    Cena("inicio", 9.0, cena_inicio, "#FDEFF3",
         deixas=[(2.2, "aviso", 1.0), (5.2, "estalo", 0.8), (6.8, "estalo", 0.7), (7.1, "estalo", 0.6)]),
    Cena("funil", 10.0, cena_funil, "#FFF3EA",
         deixas=[(0.9 + i * 0.4, "estalo", 0.5) for i in range(4)]
         + [(3.8, "clique", 1.0), (4.9, "clique", 1.0), (5.15, "varrida", 0.6), (6.0, "estalo", 1.0),
            (7.7, "aviso", 0.6)]),
    Cena("ficha", 12.5, cena_ficha, "#EDF3FF",
         deixas=[(2.5, "estalo", 0.8), (3.6, "estalo", 0.8), (5.55, "clique", 1.0), (5.9, "varrida", 0.7),
                 (7.7, "estalo", 0.6), (9.3, "estalo", 0.6), (11.0, "estalo", 0.6)]),
    Cena("processos", 8.0, cena_processos, "#F3F3F6",
         deixas=[(1.2 + i * 0.4, "estalo", 0.6) for i in range(3)]
         + [(2.8, "estalo", 0.6), (4.7, "estalo", 0.6), (5.3, "estalo", 0.6), (7.6, "clique", 1.0),
            (7.75, "varrida", 0.6)]),
    Cena("processo", 10.0, cena_processo, "#EDF3FF",
         deixas=[(1.4, "estalo", 0.6)] + _teclas(4.8, 6.4) + [(7.05, "clique", 1.0), (7.2, "aviso", 0.8)]),
    Cena("prazos", 10.0, cena_prazos, "#FDEFF3",
         deixas=[(2.0, "estalo", 0.8), (3.2, "estalo", 0.7), (4.3, "estalo", 0.6), (6.45, "clique", 1.0), (7.45, "clique", 1.0),
                 (7.65, "aviso", 0.8)]),
    Cena("agenda", 15.0, cena_agenda, "#EAF7F0",
         deixas=[(2.1 + i * 0.6, "estalo", 0.6) for i in range(3)]
         + [(5.3, "varrida", 0.8), (8.15, "clique", 1.0), (8.3, "varrida", 0.5)] + _teclas(DIGITA, DIGITA + 1.3)
         + [(ENVIA - 0.15, "clique", 1.0), (ENVIA, "estalo", 1.0), (RESPONDE, "aviso", 1.0)]),
    Cena("honorarios", 11.0, cena_honorarios, "#EEF5FF",
         deixas=[(1.0 + i * 0.5, "estalo", 0.7) for i in range(3)]
         + [(3.85, "clique", 1.0), (4.0, "aviso", 0.8), (7.5, "clique", 1.0), (7.65, "aviso", 0.8)]),
    Cena("mensagens", 6.5, cena_mensagens, "#F4F2FF",
         deixas=[(2.2 + i * 0.5, "estalo", 0.45) for i in range(5)]),
    Cena("equipe", 9.5, cena_equipe, "#F3F3F6",
         deixas=[(1.1 + i * 0.28 + 0.65, "estalo", 0.6) for i in range(6)]
         + [(4.8, "varrida", 0.8)] + [(5.4 + i * 0.25, "estalo", 0.8) for i in range(3)]),
    Cena("dispositivos", 9.0, cena_dispositivos,
         deixas=[(1.1, "varrida", 0.5), (4.65, "clique", 1.0), (4.9, "varrida", 1.0), (6.0, "estalo", 0.7)]),
    Cena("planos", 9.5, geral.cena_planos,
         deixas=[(0.7 + i * 0.3, "estalo", 0.9) for i in range(3)] + [(2.6, "estalo", 0.6)]),
    Cena("convite", 8.5, cena_convite, saida=False,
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
        (quando["menu"][0], quando["equipe"][1], "cheio"),
        (*quando["dispositivos"], "leve"),
        (quando["dispositivos"][1], quando["convite"][0], "cheio"),
        (*quando["convite"], "final"),
    ]


TRILHA = [s for s in _trilha() if s[1] - s[0] > 0.05]
