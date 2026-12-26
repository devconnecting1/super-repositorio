// O que cada segmento tem de verdade, tirado do mesmo menu que o cliente vê.
import { MODULES } from "@/data/modules";
import { findSegment, SEGMENTS, type Segment, type SegmentId } from "@/data/segments";
import { clientMenu } from "@/lib/access";
import { MAX_PHOTOS } from "@/lib/photos";

export interface PlanSegment {
  id: SegmentId;
  name: string;
  /** Tem a tela Cobranças, de onde saem o Pix, o boleto e a nota. */
  charges: boolean;
  /** Tem a tela Arquivos: é onde o espaço de cada plano aparece no cartão. */
  files: boolean;
  /** O que o primeiro plano já traz. */
  included: string[];
}

/** Telas que têm linha própria no cartão; o resto do menu principal são os cadastros do segmento. */
const OWN_LINE = new Set(
  ["default", "clientes", "crm", "cobrancas", "calendar", "tasks"].map((s) => `/dashboard/${s}`),
);

/** "Planos" é o que a academia vende: numa página de preços, o nome sozinho confunde. */
const RECORD_NAMES: Record<string, string> = {
  Imóveis: `imóveis com até ${MAX_PHOTOS} fotos cada`,
  Planos: "os planos que você vende",
  Serviços: "cadastro de serviços",
  Atendimentos: "registro de atendimentos",
};

const list = new Intl.ListFormat("pt-BR");
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function describe(segment: Segment): PlanSegment {
  const menu = clientMenu(segment, null);
  const urls = new Set([...menu.core, ...menu.extras].map((name) => MODULES[name]?.url));
  const has = (screen: string) => urls.has(`/dashboard/${screen}`);

  const records = menu.core
    .filter((name) => !OWN_LINE.has(MODULES[name]?.url ?? ""))
    .map((name) => RECORD_NAMES[name] ?? name.toLowerCase());
  const extras = [
    ["finance", "finanças"],
    ["file-manager", "arquivos"],
    ["analytics", "análise de onde vêm os contatos"],
  ]
    .filter(([screen]) => has(screen))
    .map(([, word]) => word);

  const included = [
    records.length > 0 && capitalize(list.format(records)),
    `${capitalize(segment.contact)}s com ficha e atalho para o WhatsApp`,
    `Link de captação para o ${segment.contact} se cadastrar sozinho`,
    has("crm") && `${segment.funnel ?? "Funil de vendas"} com as etapas do seu jeito`,
    has("calendar") && "Agenda e tarefas, com lembrete pronto para o WhatsApp",
    "Mensagens de WhatsApp com o texto da sua empresa",
    has("cobrancas") && "Controle do que vence e do que atrasou",
    "Importar e exportar planilha",
    extras.length > 0 && capitalize(list.format(extras)),
    "No celular, como um app",
    "Banco de dados só da sua empresa",
    "Cópia de segurança diária dos cadastros",
    "Suporte pelo WhatsApp",
  ];

  return {
    id: segment.id,
    name: segment.name,
    charges: has("cobrancas"),
    files: has("file-manager"),
    included: included.filter((item) => typeof item === "string"),
  };
}

export const planSegment = (id: SegmentId) => describe(findSegment(id));
export const planSegments = () => SEGMENTS.map(describe);
