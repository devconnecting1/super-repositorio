"""Curvas de animação. Todo tempo é em segundos e todo progresso vai de 0 a 1."""


def limitar(x, minimo=0.0, maximo=1.0):
    return max(minimo, min(maximo, x))


def lerp(a, b, p):
    return a + (b - a) * p


def passo(t, inicio, duracao):
    """Quanto já passou da animação que começa em `inicio` e dura `duracao`."""
    if duracao <= 0:
        return 1.0 if t >= inicio else 0.0
    return limitar((t - inicio) / duracao)


def saindo(p):
    """Desacelera no fim (entradas)."""
    return 1 - (1 - p) ** 3


def entrando(p):
    """Acelera no fim (saídas)."""
    return p**3


def suave(p):
    return 4 * p**3 if p < 0.5 else 1 - (-2 * p + 2) ** 3 / 2


def mola(p, forca=1.6):
    """Passa um pouco do ponto e volta."""
    p = limitar(p)
    q = p - 1
    return 1 + (forca + 1) * q**3 + forca * q**2


def aparece(t, inicio, duracao=0.5, curva=saindo):
    return curva(passo(t, inicio, duracao))


def janela_de_tempo(t, inicio, fim, entra=0.4, sai=0.3):
    """1 entre `inicio` e `fim`, com entrada e saída suaves."""
    return min(aparece(t, inicio, entra), 1 - aparece(t, fim - sai, sai, entrando))
