"""Textos e escolhas do vídeo de apresentação do SIGRA. Para mudar uma frase ou um preço, é só aqui.

Os preços são os de crm/src/lib/plans.ts e o telefone é o de crm/src/config/app-config.ts.
Tudo o que o vídeo mostra usa nomes e dados de exemplo.
"""

# Mude para False se quiser o vídeo sem a cena de planos.
MOSTRAR_PRECOS = True

WHATSAPP = "(21) 97469-9723"
SITE = "host-sigra.vercel.app"
AVISO_ASSINATURA = "A assinatura online ainda não abriu. Fale pelo WhatsApp."

PROBLEMAS = ["Clientes no WhatsApp.", "Cobranças no caderno.", "Visitas na cabeça."]
FECHO_PROBLEMA = "E alguma coisa sempre escapa."

NOME = "SIGRA"
NOME_COMPLETO = "Sistema Integrado de Gestão de Relacionamento e Atendimento"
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
    "sexta-feira, 25/12, às 10:00. Você confirma?"
)
RESPOSTA_VISITA = "Confirmado, obrigada!"
LEMBRETE_COBRANCA = "Oi, Camila! Um lembrete de Clínica Jacarandá: Consulta, R$ 220,00, venceu em 18/12."

PLANOS = [
    ("Essencial", "Para quem trabalha sozinho.", "249,90", "1 pessoa"),
    ("Profissional", "Para uma equipe pequena.", "499,90", "Até 3 pessoas"),
    ("Avançado", "Para uma equipe que está crescendo.", "749,90", "Até 6 pessoas"),
]
EMPRESARIAL = "Empresa maior? O plano Empresarial tem valor combinado no WhatsApp."
