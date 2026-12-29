"""Textos do vídeo do SIGRA para escritórios de advocacia. Para mudar uma frase, é só aqui.

Telefone, endereço, nome e preços vêm do vídeo geral (videos/sigra-apresentacao/roteiro.py), que lê os preços de
crm/src/lib/plans.ts. Tudo o que o vídeo mostra usa nomes e dados de exemplo.

O vídeo não promete o que o SIGRA não faz: o aviso de prazo é na tela (não há aviso por e-mail nem por WhatsApp)
e os andamentos são anotados à mão (não há consulta automática ao tribunal). O lembrete abre pronto no WhatsApp e
quem envia é o escritório.
"""

import importlib.util
from pathlib import Path


def carregar_geral(nome):
    """Importa um arquivo do vídeo geral (`roteiro` ou `cenas`) sem misturar com os deste vídeo."""
    caminho = Path(__file__).resolve().parent.parent / "sigra-apresentacao" / f"{nome}.py"
    spec = importlib.util.spec_from_file_location(f"{nome}_geral", caminho)
    modulo = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(modulo)
    return modulo


_geral = carregar_geral("roteiro")

MOSTRAR_PRECOS = _geral.MOSTRAR_PRECOS
WHATSAPP = _geral.WHATSAPP
SITE = _geral.SITE
AVISO_ASSINATURA = _geral.AVISO_ASSINATURA
NOME = _geral.NOME
NOME_COMPLETO = _geral.NOME_COMPLETO
PLANOS = _geral.PLANOS
EMPRESARIAL = _geral.EMPRESARIAL

ESCRITORIO = "Duarte & Sales Advocacia"

PROBLEMAS = ["Clientes no WhatsApp.", "Prazos na memória.", "Honorários no caderno."]
FECHO_PROBLEMA = "E alguma coisa sempre escapa."
FRASE = "Um CRM em português para o seu escritório."

# (ícone, módulo do menu de quem é de Advocacia, o que ele guarda, altura do item no menu lateral)
MENU = [
    ("users", "Clientes", "área, origem e responsável", 184),
    ("scale", "Processos", "número, vara e andamentos", 216),
    ("calendar-days", "Prazos", "aviso no Início", 248),
    ("wallet", "Honorários", "o que vence e o que atrasou", 280),
]
TAMBEM_INCLUI = "Também inclui funil de consultas, agenda, tarefas, finanças e arquivos."

# As mensagens abrem como o painel monta (dados de exemplo).
LEMBRETE_AUDIENCIA = (
    f"Oi, Bruno! Um lembrete de {ESCRITORIO}: audiência, terça-feira, 29/12, às 14:30. Você confirma?"
)
RESPOSTA_AUDIENCIA = "Confirmado!"
LEMBRETE_HONORARIOS = (
    f"Oi, Camila! Um lembrete de {ESCRITORIO}: Honorários, parcela 2 de 4, R$ 900,00, venceu em 23/12."
)
