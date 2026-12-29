# Vídeos

Os vídeos dos projetos feitos em código: textos, telas do produto, animações e trilha. A saída é um MP4
de 1920 x 1080 a 30 quadros por segundo.

## Como gerar

**Pelo GitHub:** em **Actions**, abra **Vídeo**, toque em **Run workflow** e, quando terminar, baixe o MP4
em **Artifacts**.

**No computador** (Linux, ou macOS com o ffmpeg instalado), dentro desta pasta:

```bash
sudo apt-get install ffmpeg libegl1 libgl1   # só no Linux
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
python3 gerar.py sigra-apresentacao                       # saida/sigra-apresentacao.mp4
python3 gerar.py sigra-apresentacao --largura 960         # rascunho mais rápido
python3 gerar.py sigra-apresentacao --quadros 5,30,62.5   # só imagens, para conferir
```

## Apresentação do SIGRA (2min13)

| Para mudar | Onde |
| --- | --- |
| Frases, telefone, endereço | `videos/sigra-apresentacao/roteiro.py` |
| Preços e pessoas por plano | saem de `crm/src/lib/plans.ts`, o mesmo do site; mudou lá, o vídeo é montado de novo |
| Tirar a cena dos preços | `MOSTRAR_PRECOS = False` no mesmo arquivo |
| Ordem, duração e animação das cenas | `videos/sigra-apresentacao/cenas.py` (lista `CENAS` no fim) |
| Telas do produto | `videos/sigra-apresentacao/telas/` |

As telas usam dados de exemplo (modo de apresentação do SIGRA). Se o painel mudar, capture de novo com a
janela em 1425 x 810 e o dobro de resolução. Na captura das cobranças, a faixa sobre o recebimento e o botão de
nota fiscal foram apagados, porque o recebimento ainda não foi testado com uma conta de verdade.

## SIGRA para advocacia (2min13)

`python3 gerar.py sigra-advocacia`. Os textos ficam em `videos/sigra-advocacia/roteiro.py`; telefone, endereço,
nome e preços vêm do vídeo geral, e as cenas reaproveitam as peças dele. Mudou o `cenas.py` geral, confira os
dois.

As telas são do ramo Advocacia, com dados de exemplo. Nas imagens, as datas dos campos foram passadas para
dd/mm/aaaa (o navegador da captura estava em inglês) e o rótulo "Em Em andamento" do funil virou "Em
andamento". O vídeo não fala em aviso automático de prazo, número de processo nem andamento, porque o painel
não tem isso.

## Um vídeo novo

Crie `videos/<nome>/` com `cenas.py` (as listas `CENAS` e `TRILHA` e o dicionário `ESCALAS`) e a pasta
`telas/`. O que é comum está em `motor/` (desenho, texto, som e montagem) e em `comum/` (fontes e ícones).

## O que é de terceiros

| Item | Licença |
| --- | --- |
| Fonte Geist, da Vercel e basement.studio | SIL OFL 1.1 (`comum/fontes/LICENSE.txt`) |
| Ícones Lucide | ISC (`comum/icones/LICENSE`) |

A trilha e os efeitos sonoros são gerados por `motor/som.py`, sem amostras de terceiros.
