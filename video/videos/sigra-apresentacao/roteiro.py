"""Textos e escolhas do vídeo de apresentação do SIGRA. Para mudar uma frase, é só aqui.

Os preços e o número de pessoas saem de crm/src/lib/plans.ts, o mesmo arquivo do site. O telefone é o de
crm/src/config/app-config.ts.
Tudo o que o vídeo mostra usa nomes e dados de exemplo.
"""

import re
from pathlib import Path

# Mude para False se quiser o vídeo sem a cena de planos.
MOSTRAR_PRECOS = True

WHATSAPP = "(21) 97469-9723"
SITE = "host-sigra.vercel.app"
AVISO_ASSINATURA = "A assinatura online ainda não abriu. Fale pelo WhatsApp."

PROBLEMAS = ["Clientes no WhatsApp.", "Cobranças no caderno.", "Visitas na cabeça."]
FECHO_PROBLEMA = "E alguma coisa sempre escapa."

NOME = "SIGRA"
NOME_COMPLETO = "Sinergia entre Inteligência e Gente, com Resultados e Automação"
FRASE = "Um CRM em português para o seu negócio."

# Ramos na ordem em que o cadastro mostra (ícones do Lucide).
RAMOS = [
    ("store", "Loja"),
    ("graduation-cap", "Escola"),
    ("scale", "Advocacia"),
    ("house", "Imobiliária"),
    ("stethoscope", "Clínica"),
    ("scissors", "Salão"),
    ("utensils", "Restaurante"),
    ("dumbbell", "Academia"),
    ("wrench", "Oficina"),
    ("headset", "Assistência técnica"),
    ("ellipsis", "Outros"),
]

# (ramo, menu que o cliente vê)
MENUS = [
    ("Escola", ["Início", "Alunos", "Matrículas", "Turmas", "Mensalidades"]),
    ("Clínica", ["Início", "Pacientes", "Agenda", "Atendimentos", "Cobranças"]),
    ("Imobiliária", ["Início", "Interessados", "Imóveis", "Visitas", "Contratos"]),
    ("Advocacia", ["Início", "Clientes", "Processos", "Prazos", "Honorários"]),
]

LEMBRETE_VISITA = (
    "Oi, Larissa! Um lembrete de Imobiliária Ipê: visita (Sala comercial), "
    "segunda-feira, 28/12, às 10:00. Você confirma?"
)
RESPOSTA_VISITA = "Confirmado, obrigada!"
LEMBRETE_COBRANCA = "Oi, Camila! Um lembrete de Clínica Jacarandá: Consulta, R$ 220,00, venceu em 20/12."


def _planos_do_site():
    """(nome, frase, preço, pessoas) de cada plano, lidos do mesmo arquivo que o site usa."""
    arquivo = Path(__file__).resolve().parents[3] / "crm" / "src" / "lib" / "plans.ts"
    codigo = arquivo.read_text(encoding="utf-8")
    inicio = codigo.index("export const PLANS = [")
    bloco = codigo[inicio : codigo.index("] as const", inicio)]
    achados = re.findall(r'name: "([^"]+)",\s*price: ([\d.]+),\s*summary: "([^"]+)",\s*seats: (\d+),', bloco)
    if len(achados) != 3:
        raise SystemExit(f"Esperava 3 planos em {arquivo} e achei {len(achados)}: confira o roteiro do vídeo.")
    planos = []
    for nome, preco, frase, pessoas in achados:
        quantas = "1 pessoa" if pessoas == "1" else f"Até {pessoas} pessoas"
        planos.append((nome, frase, f"{float(preco):.2f}".replace(".", ","), quantas))
    return planos


PLANOS = _planos_do_site()

EMPRESARIAL = "Empresa maior? O plano Empresarial tem valor combinado no WhatsApp."
