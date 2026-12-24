"""Trilha e efeitos sonoros gerados por código, sem amostras de terceiros."""

import wave

import numpy as np

TAXA = 44100
BPM = 120
BATIDA = 60 / BPM
COMPASSO = BATIDA * 4

_sorteio = np.random.default_rng(7)

# Progressão: Dó com sétima maior, Lá menor, Fá com sétima maior, Sol.
ACORDES = [
    (130.81, [261.63, 329.63, 392.00, 493.88]),
    (110.00, [261.63, 329.63, 392.00, 440.00]),
    (87.31, [261.63, 329.63, 349.23, 440.00]),
    (98.00, [246.94, 293.66, 392.00, 440.00]),
]
SUSPENSE = (110.00, [220.00, 261.63, 329.63, 493.88])


def _tempo(dur):
    return np.arange(int(dur * TAXA)) / TAXA


def _envelope(n, ataque, queda):
    a = min(int(ataque * TAXA), n)
    q = min(int(queda * TAXA), n)
    env = np.ones(n)
    if a:
        env[:a] *= np.linspace(0, 1, a)
    if q:
        env[-q:] *= np.linspace(1, 0, q)
    return env


def _filtrar(sinal, corte_baixo=None, corte_alto=None):
    """Passa-faixa suave feito no espectro."""
    espectro = np.fft.rfft(sinal)
    freq = np.fft.rfftfreq(len(sinal), 1 / TAXA)
    ganho = np.ones_like(freq)
    if corte_baixo:
        ganho *= 1 / (1 + (corte_baixo / np.maximum(freq, 1)) ** 4)
    if corte_alto:
        ganho *= 1 / (1 + (freq / corte_alto) ** 4)
    return np.fft.irfft(espectro * ganho, len(sinal))


class Pista:
    def __init__(self, duracao):
        self.n = int(duracao * TAXA)
        self.dados = np.zeros((self.n, 2))

    def somar(self, t, sinal, ganho=1.0, pan=0.0):
        i = int(t * TAXA)
        if i >= self.n or i + len(sinal) <= 0:
            return
        corte = max(0, -i)
        i = max(0, i)
        parte = sinal[corte : corte + self.n - i] * ganho
        self.dados[i : i + len(parte), 0] += parte * min(1.0, 1 - pan)
        self.dados[i : i + len(parte), 1] += parte * min(1.0, 1 + pan)


# ---------- instrumentos ----------


def cama(notas, dur):
    """Acorde longo e macio."""
    t = _tempo(dur)
    sinal = np.zeros_like(t)
    for i, f in enumerate(notas):
        for desvio in (-0.6, 0.55):
            fase = _sorteio.random() * 6.28
            sinal += np.sin(2 * np.pi * (f + desvio) * t + fase)
            sinal += 0.22 * np.sin(2 * np.pi * (f * 2 + desvio) * t + fase)
    sinal /= len(notas) * 2.4
    return sinal * _envelope(len(t), min(0.7, dur / 3), min(0.8, dur / 3))


def dedilhado(f, dur=0.5):
    t = _tempo(dur)
    sinal = np.sin(2 * np.pi * f * t) + 0.45 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 18)
    sinal += 0.2 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 30)
    return sinal * np.exp(-t * 9) * _envelope(len(t), 0.004, 0.05)


def baixo(f, dur=0.45):
    t = _tempo(dur)
    sinal = np.tanh(1.8 * np.sin(2 * np.pi * f * t))
    return sinal * np.exp(-t * 3.5) * _envelope(len(t), 0.008, 0.08)


def bumbo():
    t = _tempo(0.3)
    freq = 48 + 90 * np.exp(-t * 32)
    fase = 2 * np.pi * np.cumsum(freq) / TAXA
    return np.sin(fase) * np.exp(-t * 14) * _envelope(len(t), 0.002, 0.05)


def palma():
    t = _tempo(0.22)
    ruido = _sorteio.standard_normal(len(t))
    env = np.exp(-t * 28)
    for atraso in (0.0, 0.011, 0.023):
        i = int(atraso * TAXA)
        env[i : i + int(0.008 * TAXA)] += 0.6
    return _filtrar(ruido * env, 900, 5500) * _envelope(len(t), 0.001, 0.04) * 0.5


def chimbal(aberto=False):
    t = _tempo(0.18 if aberto else 0.06)
    ruido = _sorteio.standard_normal(len(t))
    return _filtrar(ruido, 7000) * np.exp(-t * (22 if aberto else 90)) * 0.35


# ---------- efeitos ----------


def varrida(dur=0.55):
    t = _tempo(dur)
    p = t / dur
    ruido = _sorteio.standard_normal(len(t))
    grave = _filtrar(ruido, 250, 1400)
    agudo = _filtrar(ruido, 1400, 6000)
    sinal = grave * (1 - p) + agudo * p
    return sinal * np.sin(np.pi * p) ** 2 * 0.55


def estalo(f=620):
    t = _tempo(0.11)
    freq = f * (1 + 0.6 * (t / 0.11))
    fase = 2 * np.pi * np.cumsum(freq) / TAXA
    return np.sin(fase) * np.exp(-t * 40) * _envelope(len(t), 0.002, 0.02)


def clique():
    t = _tempo(0.05)
    ruido = _sorteio.standard_normal(len(t))
    return (_filtrar(ruido, 1800, 7000) * 0.6 + np.sin(2 * np.pi * 1900 * t) * 0.4) * np.exp(-t * 120)


def aviso():
    t = _tempo(0.7)
    sinal = np.sin(2 * np.pi * 880 * t) * np.exp(-t * 9)
    atraso = int(0.09 * TAXA)
    segundo = np.sin(2 * np.pi * 1318.5 * t) * np.exp(-t * 7)
    sinal[atraso:] += segundo[:-atraso]
    return sinal * _envelope(len(t), 0.003, 0.1) * 0.6


def impacto():
    t = _tempo(1.6)
    freq = 40 + 70 * np.exp(-t * 9)
    fase = 2 * np.pi * np.cumsum(freq) / TAXA
    grave = np.sin(fase) * np.exp(-t * 2.6)
    ruido = _filtrar(_sorteio.standard_normal(len(t)), 200, 2500) * np.exp(-t * 12) * 0.25
    return (grave + ruido) * _envelope(len(t), 0.003, 0.2)


def subida(dur=2.0):
    t = _tempo(dur)
    p = t / dur
    ruido = _filtrar(_sorteio.standard_normal(len(t)), 2500, 9000)
    freq = 220 * 2 ** (p * 2)
    fase = 2 * np.pi * np.cumsum(freq) / TAXA
    return (ruido * 0.35 + np.sin(fase) * 0.25) * p**2 * _envelope(len(t), 0.05, 0.05)


def tecla():
    t = _tempo(0.03)
    return _filtrar(_sorteio.standard_normal(len(t)), 1500, 5000) * np.exp(-t * 180) * 0.6


EFEITOS = {
    "varrida": (varrida, 0.30),
    "estalo": (estalo, 0.22),
    "clique": (clique, 0.45),
    "aviso": (aviso, 0.22),
    "impacto": (impacto, 0.55),
    "subida": (subida, 0.22),
    "tecla": (tecla, 0.25),
}


# ---------- arranjo ----------


def _secao(pista, envio, inicio, fim, estilo):
    compassos = int(round((fim - inicio) / COMPASSO + 0.49))
    bumbos = []
    for c in range(compassos):
        t0 = inicio + c * COMPASSO
        dur = min(COMPASSO, fim - t0)
        if dur <= 0.05:
            break
        if estilo == "suspense":
            grave, notas = SUSPENSE
            envio.somar(t0, cama(notas, dur + 0.6), 0.14)
            pista.somar(t0, baixo(grave / 2, 1.4), 0.10)
            continue

        grave, notas = ACORDES[c % len(ACORDES)]
        if estilo == "final":
            grave, notas = ACORDES[0]
            if c == 0:
                envio.somar(t0, cama(notas, fim - inicio), 0.17)
                pista.somar(t0, baixo(grave / 2, 2.5), 0.20)
                for i, f in enumerate(notas + [notas[0] * 2]):
                    envio.somar(t0 + i * BATIDA / 2, dedilhado(f * 2, 1.2), 0.13, (-1) ** i * 0.35)
            continue

        envio.somar(t0, cama(notas, dur + 0.25), 0.12 if estilo == "cheio" else 0.14)
        ordem = [0, 2, 1, 3, 2, 3, 1, 2]
        for j in range(8):
            tj = t0 + j * BATIDA / 2
            if tj >= fim - 0.02:
                break
            forca = 0.085 if j % 2 == 0 else 0.055
            if estilo == "abertura":
                forca *= 0.8
            envio.somar(tj, dedilhado(notas[ordem[j]] * 2), forca, 0.4 if j % 2 else -0.4)

        if estilo in ("cheio", "leve"):
            for j in range(8):
                tj = t0 + j * BATIDA / 2
                if tj < fim - 0.02 and j % 2 == 1:
                    pista.somar(tj, chimbal(j == 7 and estilo == "cheio"), 0.16, 0.25)

        if estilo == "cheio":
            for b in range(4):
                tb = t0 + b * BATIDA
                if tb >= fim - 0.02:
                    break
                pista.somar(tb, bumbo(), 0.36)
                bumbos.append(tb)
                if b % 2 == 1:
                    pista.somar(tb, palma(), 0.15)
            for passo_, mult in ((0, 1), (1.5, 1), (2.5, 2)):
                tb = t0 + passo_ * BATIDA
                if tb < fim - 0.02:
                    pista.somar(tb, baixo(grave * mult / 2), 0.17)
    return bumbos


def _reverberar(dados, dur=1.3, mistura=0.22):
    n = int(dur * TAXA)
    t = np.arange(n) / TAXA
    saida = np.copy(dados)
    for canal in range(2):
        ir = _sorteio.standard_normal(n) * np.exp(-t * 5.0)
        ir = _filtrar(ir, 300, 6000)
        ir /= np.sqrt(np.sum(ir**2))
        tam = len(dados) + n
        tam = 1 << int(np.ceil(np.log2(tam)))
        conv = np.fft.irfft(np.fft.rfft(dados[:, canal], tam) * np.fft.rfft(ir, tam), tam)
        saida[:, canal] += conv[: len(dados)] * mistura
    return saida


def compor(duracao, secoes, deixas, arquivo):
    """secoes = [(inicio, fim, estilo)], deixas = [(t, efeito, ganho)]. Grava um WAV estéreo."""
    pista, envio, efeitos = Pista(duracao), Pista(duracao), Pista(duracao)
    bumbos = []
    for inicio, fim, estilo in secoes:
        bumbos += _secao(pista, envio, inicio, fim, estilo)

    # A cama abaixa um pouco a cada bumbo, para a batida respirar.
    abaixa = np.ones(envio.n)
    curva = 1 - 0.35 * np.exp(-np.arange(int(0.35 * TAXA)) / TAXA * 12)
    for tb in bumbos:
        i = int(tb * TAXA)
        trecho = abaixa[i : i + len(curva)]
        trecho[:] = np.minimum(trecho, curva[: len(trecho)])
    envio.dados *= abaixa[:, None]

    cache = {}
    for t, nome, ganho in deixas:
        fabrica, base = EFEITOS[nome]
        if nome not in cache:
            cache[nome] = fabrica()
        sinal = cache[nome]
        inicio = t - len(sinal) / TAXA if nome == "subida" else (t - 0.22 if nome == "varrida" else t)
        efeitos.somar(inicio, sinal, base * ganho, _sorteio.uniform(-0.2, 0.2))

    mistura = pista.dados + _reverberar(envio.dados, 1.4, 0.28) + _reverberar(efeitos.dados, 0.9, 0.18)
    mistura = np.tanh(mistura * 1.1)
    fim_suave = int(1.8 * TAXA)
    mistura[-fim_suave:] *= np.linspace(1, 0, fim_suave)[:, None] ** 1.5
    mistura /= max(np.abs(mistura).max(), 1e-9) / 0.89

    with wave.open(str(arquivo), "wb") as wav:
        wav.setnchannels(2)
        wav.setsampwidth(2)
        wav.setframerate(TAXA)
        wav.writeframes((mistura * 32767).astype("<i2").tobytes())
