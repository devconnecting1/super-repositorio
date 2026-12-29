// Os exemplos do segmento para as telas que somam os cadastros, no modo apresentação. Saem dos mesmos
// exemplos das listas, para a apresentação bater de uma tela para a outra. Datas contam de hoje.
import { type BoardKind, sampleTickets, type Ticket } from "@/app/(main)/dashboard/_components/board/data";
import {
  AGENDAS,
  type AgendaKind,
  type SavedEvent,
  SLOTS,
} from "@/app/(main)/dashboard/_components/module-agenda/data";
import {
  RECORDS,
  type RecordItem,
  type RecordKind,
  SAMPLE_NOTES,
} from "@/app/(main)/dashboard/_components/records/data";
import { type Client, dayFromToday, sampleClients } from "@/app/(main)/dashboard/clientes/_components/data";
import type { FichaData, PersonEvent } from "@/app/(main)/dashboard/clientes/[id]/_components/data";
import { type Charge, sampleCharges } from "@/app/(main)/dashboard/cobrancas/_components/data";
import type { CompanyFile } from "@/app/(main)/dashboard/file-manager/_components/company-data";
import type { ProcessData } from "@/app/(main)/dashboard/processos/[id]/_components/data";
import type { Task } from "@/app/(main)/dashboard/tasks/_components/company-data";
import { SAMPLE_NAMES } from "@/data/sample-names";
import { findSegment, type SegmentId, withDeveloper } from "@/data/segments";

const DAY = 86_400_000;
const ago = (days: number) => new Date(Date.now() - days * DAY).toISOString();
const two = (value: number) => String(value).padStart(2, "0");

/** Assuntos dos compromissos nos segmentos que não têm tela de visitas nem de atendimentos próprios. */
const SUBJECTS: Partial<Record<SegmentId, string[]>> = {
  loja: ["Retirada de pedido", "Reunião com fornecedor", "Orçamento"],
  escola: ["Visita à escola", "Matrícula", "Reunião com responsável"],
  advocacia: ["Consulta", "Audiência", "Reunião"],
  salao: ["Corte", "Coloração", "Barba", "Escova"],
  restaurante: ["Reserva de mesa", "Encomenda", "Reunião com fornecedor"],
  academia: ["Avaliação física", "Aula experimental"],
  oficina: ["Revisão", "Entrega do veículo", "Orçamento"],
  assistencia: ["Visita técnica", "Entrega do aparelho", "Orçamento"],
  outro: ["Reunião", "Visita", "Retorno"],
};

/** Quatro a fazer (a primeira atrasada) e a última já concluída. */
const TASKS: Record<SegmentId, [string, string, string, string, string]> = withDeveloper({
  loja: [
    "Repor o estoque das mochilas",
    "Ligar para Camila Rocha sobre o pedido",
    "Conferir o pagamento das compras parceladas",
    "Montar a vitrine do fim de semana",
    "Enviar o orçamento para Bruno Teixeira",
  ],
  escola: [
    "Confirmar os documentos de Bruno Teixeira",
    "Ligar para os interessados no inglês básico",
    "Preparar a sala de informática",
    "Enviar o calendário aos responsáveis",
    "Fechar o horário das turmas de sábado",
  ],
  advocacia: [
    "Juntar os documentos de Camila Rocha",
    "Preparar a contestação de Larissa Nogueira",
    "Retornar a consulta de Rafael Moreira",
    "Enviar a proposta de honorários",
    "Protocolar a petição de Diego Farias",
  ],
  imobiliaria: [
    "Conferir os documentos de Juliana Castro",
    "Ligar para o proprietário da casa com quintal",
    "Tirar fotos novas do apartamento de 2 quartos",
    "Enviar a proposta da sala comercial",
    "Entregar as chaves da kitnet",
  ],
  clinica: [
    "Confirmar as consultas de amanhã",
    "Ligar para Camila Rocha sobre o retorno",
    "Pedir material de coleta",
    "Conferir os convênios do mês",
    "Enviar o resultado do exame",
  ],
  salao: [
    "Comprar tintura",
    "Confirmar os horários de sábado",
    "Ligar para as clientes que sumiram",
    "Afiar as tesouras",
    "Pagar o fornecedor de produtos",
  ],
  restaurante: [
    "Fazer o pedido de verduras",
    "Confirmar a encomenda da festa",
    "Cobrar o fiado de Diego Farias",
    "Atualizar o cardápio da semana",
    "Revisar o entregador de sábado",
  ],
  academia: [
    "Ligar para os alunos com plano vencendo",
    "Marcar a avaliação de Juliana Castro",
    "Revisar as esteiras",
    "Montar o horário das aulas de janeiro",
    "Enviar o boas-vindas aos novos alunos",
  ],
  oficina: [
    "Pedir as pastilhas de freio",
    "Avisar Camila Rocha que o carro está pronto",
    "Enviar o orçamento da embreagem",
    "Agendar o guincho da picape",
    "Entregar a moto revisada",
  ],
  assistencia: [
    "Pedir a tela do celular",
    "Avisar Bruno Teixeira sobre o notebook",
    "Visitar o contrato de manutenção",
    "Enviar o orçamento da impressora",
    "Entregar o computador consertado",
  ],
  outro: [
    "Retornar o contato de Camila Rocha",
    "Enviar a proposta de consultoria",
    "Confirmar a visita de instalação",
    "Revisar os contratos de manutenção",
    "Emitir a nota do mês",
  ],
});

const FILES: Record<SegmentId, string[]> = withDeveloper({
  loja: ["Catálogo de verão.pdf", "Pedido do fornecedor.pdf", "Fotos da vitrine.zip"],
  escola: ["Calendário letivo.pdf", "Ficha de matrícula.pdf", "Fotos da formatura.zip"],
  advocacia: ["Procuração - Camila Rocha.pdf", "Contrato de honorários.pdf", "Documentos - Diego Farias.pdf"],
  imobiliaria: [
    "Contrato de locação - Sala comercial.pdf",
    "Fotos - Casa com quintal.zip",
    "Proposta - Terreno.pdf",
    "Documentos - Juliana Castro.pdf",
  ],
  clinica: ["Tabela de convênios.pdf", "Ficha do paciente.pdf", "Laudo - exame.pdf"],
  salao: ["Tabela de preços.pdf", "Fotos dos cortes.zip", "Contrato do aluguel.pdf"],
  restaurante: ["Cardápio da semana.pdf", "Alvará.pdf", "Fotos dos pratos.zip"],
  academia: ["Ficha de avaliação.pdf", "Horário das aulas.pdf", "Contrato do plano.pdf"],
  oficina: ["Orçamento - picape.pdf", "Fotos da entrada.zip", "Garantia das peças.pdf"],
  assistencia: ["Laudo - notebook.pdf", "Ordem de serviço.pdf", "Fotos do aparelho.zip"],
  outro: ["Proposta comercial.pdf", "Contrato de serviço.pdf", "Portfólio.pdf"],
});

const TASK_DUE = [-1, 0, 2, 5, -3];
const FILE_SIZES = [248_000, 3_400_000, 96_000, 1_800_000];

function events(segment: SegmentId, kind: AgendaKind): SavedEvent[] {
  const subjects = kind === "visitas" ? AGENDAS.visitas.subjects : (SUBJECTS[segment] ?? AGENDAS.atendimentos.subjects);
  return SLOTS.map(([day, hour, minute], index) => ({
    id: String(index + 1),
    subject: subjects[index % subjects.length],
    person: SAMPLE_NAMES[index],
    // O horário é o do Brasil, onde quer que o servidor esteja.
    start: new Date(`${dayFromToday(day)}T${two(hour)}:${two(minute)}:00-03:00`).toISOString(),
  }));
}

/** A ficha de uma pessoa de exemplo, coerente com a linha dela na lista. */
function ficha(people: Client[], id: string): FichaData | null {
  const person = people.find((item) => item.id === id);
  if (!person) return null;
  const contactDay = person.lastContactDay ?? dayFromToday(0);
  const events: PersonEvent[] = [];
  return {
    // Cadastrado antes dos contatos de exemplo, para o histórico fazer sentido.
    person: { ...person, createdAt: ago(20) },
    notes: [
      { id: "n1", kind: "whatsapp", body: "Respondeu e pediu mais opções.", day: contactDay, createdAt: ago(0) },
      { id: "n2", kind: "anotacao", body: "Prefere ser chamado no fim da tarde.", day: contactDay, createdAt: ago(0) },
    ],
    tasks: person.next ? [{ id: "t1", title: person.next.title, due: person.next.due, clientId: id }] : [],
    events,
    sharedName: false,
  };
}

/** As mesmas leituras de server/data.ts, respondidas com os exemplos do segmento. */
export function demoData(segmentId: SegmentId) {
  const segment = findSegment(segmentId);
  const people = async (): Promise<Client[]> =>
    sampleClients(segment).map((client, index) => ({ ...client, createdAt: ago(index * 13 + 1) }));

  const records = async (kind: RecordKind): Promise<RecordItem[]> =>
    RECORDS[kind].items.map((item, index) => ({
      ...item,
      id: String(index + 1),
      createdAt: ago(index * 23 + 3),
      due: item.dueInDays === undefined ? undefined : dayFromToday(item.dueInDays),
    }));

  return {
    listClients: people,
    listPeople: people,
    getFicha: async (id: string): Promise<FichaData | null> => ficha(await people(), id),

    listCharges: async (): Promise<Charge[]> =>
      sampleCharges(segmentId).map((charge) => ({
        ...charge,
        due: dayFromToday(charge.dueInDays),
        paidAt: charge.paid ? ago(2) : undefined,
      })),

    listRecords: records,

    getProcess: async (id: string): Promise<ProcessData | null> => {
      const process = (await records("processos")).find((item) => item.id === id);
      if (!process) return null;
      return {
        process,
        deadlines: (await records("prazos")).filter((item) => item.processId === id),
        notes: (SAMPLE_NOTES[id] ?? []).map((note, index) => ({
          id: `${id}-${index}`,
          day: dayFromToday(-note.daysAgo),
          body: note.body,
          createdAt: ago(note.daysAgo),
        })),
      };
    },

    listEvents: async (kind: AgendaKind): Promise<SavedEvent[]> => events(segmentId, kind),

    listTickets: async (kind: BoardKind): Promise<Ticket[]> =>
      sampleTickets(kind).map((ticket, index) => ({ ...ticket, createdAt: ago(index * 9 + 1) })),

    listTasks: async (): Promise<Task[]> =>
      TASKS[segmentId].map((title, index) => ({
        id: String(index + 1),
        title,
        due: dayFromToday(TASK_DUE[index]),
        doneAt: index === TASKS[segmentId].length - 1 ? ago(1) : undefined,
      })),

    listFiles: async (): Promise<CompanyFile[]> =>
      FILES[segmentId].map((name, index) => ({
        path: `apresentacao/${index}`,
        name,
        size: FILE_SIZES[index % FILE_SIZES.length],
        createdAt: ago(index * 4 + 1),
      })),
  };
}
