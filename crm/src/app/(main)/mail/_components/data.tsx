import { Archive, CircleHelp, File, Inbox, Keyboard, type LucideIcon, Send, Star, Trash2 } from "lucide-react";
import { siFigma, siGoogledocs, siGooglephotos } from "simple-icons";

const matheus = {
  name: "Matheus Moraes",
  email: "matheus@sigra.example",
};

const estudioIpe = {
  name: "Estúdio Ipê",
  email: "contato@estudioipe.example",
};

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const hoursAgo = (hours: number) => minutesAgo(hours * 60);
const daysAgo = (days: number) => hoursAgo(days * 24);

export type Recipient = {
  name: string;
  email: string;
};

export type Attachment = {
  id: string;
  name: string;
  size: string;
  icon: typeof siFigma;
};

export type Mail = {
  id: string;
  accountId: number;
  from: Recipient;
  to: Recipient[];
  cc?: Recipient[];
  subject: string;
  body: string;
  receivedAt: string;
  folder: "inbox" | "drafts" | "enviadas" | "archive" | "trash";
  isRead: boolean;
  isPinned: boolean;
  isPriority: boolean;
  labels: string[];
  attachments?: Attachment[];
  messageCount?: number;
};

export type MailNavItem = {
  id: string;
  title: string;
  label?: string;
  icon: LucideIcon;
  isActive: boolean;
};

type MailNavigation = {
  navMain: MailNavItem[];
  folders: MailNavItem[];
  navFooter: MailNavItem[];
};

export const mails: Mail[] = [
  {
    id: "6c84fb90-12c4-11e1-840d-7b25c5ee775a",
    accountId: 1,
    from: {
      name: "Guilherme Sampaio",
      email: "guilherme.sampaio@correio.example",
    },
    to: [matheus],
    cc: [estudioIpe],
    subject: "Reunião amanhã",
    body: "Oi, vamos marcar uma reunião amanhã para falar do projeto? Revi os detalhes e tenho algumas ideias para mostrar. É importante alinharmos os próximos passos.\n\nVenha com as dúvidas e sugestões que tiver. Até amanhã!\n\nAbraço, Guilherme",
    receivedAt: minutesAgo(24),
    folder: "inbox",
    isRead: true,
    isPinned: true,
    isPriority: true,
    labels: ["meeting", "work", "important"],
    attachments: [
      {
        id: "crm-fig",
        name: "crm.fig",
        size: "21 MB",
        icon: siFigma,
      },
      {
        id: "funcionalidades-docx",
        name: "funcionalidades.docx",
        size: "3,7 MB",
        icon: siGoogledocs,
      },
      {
        id: "previa-png",
        name: "previa.png",
        size: "2,3 MB",
        icon: siGooglephotos,
      },
    ],
  },
  {
    id: "110e8400-e29b-11d4-a716-446655440000",
    accountId: 2,
    from: {
      name: "Alice Sampaio",
      email: "alice.sampaio@correio.example",
    },
    to: [estudioIpe],
    subject: "Re: Atualização do projeto",
    body: "Obrigado pela atualização. Está ótimo! Li o relatório e o avanço impressiona. A equipe fez um trabalho excelente, e agradeço o esforço de todos.\n\nTenho algumas sugestões pequenas, que vão no documento anexo.\n\nVamos conversar sobre elas na próxima reunião. Continuem assim!\n\nAbraço, Alice",
    receivedAt: hoursAgo(2),
    folder: "inbox",
    isRead: true,
    isPinned: true,
    isPriority: false,
    labels: ["work", "important"],
    attachments: [
      {
        id: "notas-do-projeto-docx",
        name: "notas-do-projeto.docx",
        size: "1,8 MB",
        icon: siGoogledocs,
      },
    ],
    messageCount: 3,
  },
  {
    id: "3e7c3f6d-bdf5-46ae-8d90-171300f27ae2",
    accountId: 1,
    from: {
      name: "Beto Junqueira",
      email: "beto.junqueira@correio.example",
    },
    to: [matheus],
    subject: "Planos para o fim de semana",
    body: "Algum plano para o fim de semana? Pensei em fazer uma trilha na serra. Faz tempo que a gente não passa um dia ao ar livre.\n\nSe animar, avisa, que a gente combina os detalhes. Vai ser ótimo para descansar.\n\nFico no aguardo!\n\nAbraço, Beto",
    receivedAt: daysAgo(1),
    folder: "inbox",
    isRead: true,
    isPinned: true,
    isPriority: false,
    labels: ["personal"],
  },
  {
    id: "61c35085-72d7-42b4-8d62-738f700d4b92",
    accountId: 1,
    from: {
      name: "Emília Duarte",
      email: "emilia.duarte@correio.example",
    },
    to: [matheus],
    subject: "Re: Dúvida sobre o orçamento",
    body: "Tenho uma dúvida sobre o orçamento do próximo projeto. Parece haver uma diferença na divisão dos recursos.\n\nRevisei o relatório e achei alguns pontos em que dá para economizar sem perder qualidade.\n\nAnexei uma análise detalhada. Vamos ver isso na próxima reunião.\n\nObrigada, Emília",
    receivedAt: daysAgo(2),
    folder: "inbox",
    isRead: false,
    isPinned: true,
    isPriority: true,
    labels: ["work", "budget"],
    attachments: [
      {
        id: "analise-do-orcamento-docx",
        name: "analise-do-orcamento.docx",
        size: "2,1 MB",
        icon: siGoogledocs,
      },
    ],
    messageCount: 2,
  },
  {
    id: "8f7b5db9-d935-4e42-8e05-1f1d0a3dfb97",
    accountId: 2,
    from: {
      name: "Miguel Vilela",
      email: "miguel.vilela@correio.example",
    },
    to: [estudioIpe],
    subject: "Aviso importante",
    body: "Tenho um aviso importante para a reunião da equipe. É uma mudança de estratégia no próximo lançamento. Recebemos retornos valiosos dos testadores, e acho que é hora de ajustar para atender melhor os clientes.\n\nA mudança é importante e quero discutir com todos. Venham com as suas opiniões.\n\nAbraço, Miguel",
    receivedAt: daysAgo(3),
    folder: "inbox",
    isRead: false,
    isPinned: false,
    isPriority: true,
    labels: ["meeting", "work", "important"],
  },
  {
    id: "1f0f2c02-e299-40de-9b1d-86ef9e42126b",
    accountId: 1,
    from: {
      name: "Sara Brandão",
      email: "sara.brandao@correio.example",
    },
    to: [matheus],
    subject: "Re: Retorno sobre a proposta",
    body: "Obrigada pelo retorno sobre a proposta. Que bom que você gostou! A equipe tratou todos os pontos que você levantou, e agora temos uma base firme para o projeto.\n\nAnexei a proposta revisada.\n\nSe tiver mais comentários, é só dizer. Fico no aguardo.\n\nAbraço, Sara",
    receivedAt: daysAgo(5),
    folder: "inbox",
    isRead: true,
    isPinned: false,
    isPriority: false,
    labels: ["work"],
    attachments: [
      {
        id: "layout-da-proposta-fig",
        name: "layout-da-proposta.fig",
        size: "14 MB",
        icon: siFigma,
      },
    ],
  },
  {
    id: "17c0a96d-4415-42b1-8b4f-764efab57f66",
    accountId: 2,
    from: {
      name: "Davi Leite",
      email: "davi.leite@correio.example",
    },
    to: [estudioIpe],
    cc: [matheus],
    subject: "Ideia de projeto",
    body: "Tenho uma ideia de projeto que quero discutir com você: ampliar os serviços para um nicho que cresceu bastante nos últimos meses.\n\nPreparei uma proposta com os benefícios e a estratégia de execução.\n\nO projeto pode ter um impacto muito positivo no negócio. Vamos marcar uma conversa para ver se ele combina com as metas atuais.\n\nAbraço, Davi",
    receivedAt: daysAgo(8),
    folder: "inbox",
    isRead: false,
    isPinned: false,
    isPriority: false,
    labels: ["meeting", "work", "important"],
  },
  {
    id: "2f0130cb-39fc-44c4-bb3c-0a4337edaaab",
    accountId: 1,
    from: {
      name: "Olívia Vilela",
      email: "olivia.vilela@correio.example",
    },
    to: [matheus],
    subject: "Planos de férias",
    body: "Vamos planejar as férias do mês que vem? Pensei numa praia do Nordeste e juntei algumas opções.\n\nAcho que está na hora de descansar. Dá uma olhada e me diz o que prefere.\n\nA gente já pode começar a organizar para a viagem sair tranquila.\n\nMe conta o que achou! Olívia",
    receivedAt: daysAgo(12),
    folder: "inbox",
    isRead: true,
    isPinned: false,
    isPriority: false,
    labels: ["personal"],
  },
  {
    id: "de305d54-75b4-431b-adb2-eb6b9e546014",
    accountId: 2,
    from: {
      name: "Jaime Martins",
      email: "jaime.martins@correio.example",
    },
    to: [estudioIpe],
    subject: "Re: Inscrição no congresso",
    body: "Fiz a inscrição no congresso do mês que vem. Promete ser uma boa chance de fazer contatos, e quero assistir às palestras e conversar com especialistas da área.\n\nAnexei a programação.\n\nSe quiser que eu acompanhe algum tema específico, me avise. Vou aproveitar ao máximo.\n\nAbraço, Jaime",
    receivedAt: daysAgo(18),
    folder: "inbox",
    isRead: true,
    isPinned: false,
    isPriority: false,
    labels: ["work", "conference"],
    attachments: [
      {
        id: "agenda-do-evento-png",
        name: "agenda-do-evento.png",
        size: "860 KB",
        icon: siGooglephotos,
      },
    ],
  },
  {
    id: "7dd90c63-00f6-40f3-bd87-5060a24e8ee7",
    accountId: 1,
    from: {
      name: "Sofia Branco",
      email: "sofia.branco@correio.example",
    },
    to: [matheus],
    subject: "Jantar da equipe",
    body: "Vamos marcar um jantar da equipe na semana que vem para comemorar? Atingimos marcos importantes e é hora de reconhecer o esforço de todos.\n\nReservei um restaurante ótimo, vai ser uma noite agradável.\n\nConfirme se pode ir e se tem alguma restrição alimentar. Até lá!\n\nAbraço, Sofia",
    receivedAt: daysAgo(24),
    folder: "inbox",
    isRead: false,
    isPinned: false,
    isPriority: false,
    labels: ["meeting", "work"],
  },
  {
    id: "99a88f78-3eb4-4d87-87b7-7b15a49a0a05",
    accountId: 2,
    from: {
      name: "Daniel Junqueira",
      email: "daniel.junqueira@correio.example",
    },
    to: [estudioIpe],
    subject: "Pedido de opinião",
    body: "Queria sua opinião sobre as últimas entregas do projeto. Avançamos bastante, e seu olhar ajuda a garantir que estamos no caminho certo.\n\nAnexei as entregas. Quero saber principalmente onde dá para melhorar a qualidade ou a eficiência.\n\nAgradeço seu tempo. Vamos fazer esse projeto dar certo.\n\nAbraço, Daniel",
    receivedAt: daysAgo(31),
    folder: "inbox",
    isRead: false,
    isPinned: false,
    isPriority: false,
    labels: ["work"],
  },
  {
    id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    accountId: 1,
    from: {
      name: "Ava Toledo",
      email: "ava.toledo@correio.example",
    },
    to: [matheus],
    subject: "Re: Pauta da reunião",
    body: "Segue a pauta da reunião da semana que vem, com todos os temas e o tempo de cada um.\n\nSe tiver mais algum item ou ponto, me avise que eu incluo.\n\nÉ importante a reunião render e tratar de tudo o que interessa.\n\nAté lá! Ava",
    receivedAt: daysAgo(45),
    folder: "inbox",
    isRead: true,
    isPinned: false,
    isPriority: false,
    labels: ["meeting", "work"],
  },
  {
    id: "c1a0ecb4-2540-49c5-86f8-21e5ce79e4e6",
    accountId: 2,
    from: {
      name: "Guilherme Andrade",
      email: "guilherme.andrade@correio.example",
    },
    to: [estudioIpe],
    subject: "Andamento do lançamento",
    body: "O lançamento está no prazo. Passo os detalhes na ligação. Avançamos bastante no desenvolvimento e na divulgação do novo produto.\n\nQuero mostrar as novidades na nossa conversa. É importante alinharmos os esforços. Venha com as dúvidas e ideias.\n\nVamos fazer desse lançamento um sucesso!\n\nAbraço, Guilherme",
    receivedAt: daysAgo(62),
    folder: "inbox",
    isRead: false,
    isPinned: false,
    isPriority: false,
    labels: ["meeting", "work", "important"],
  },
  {
    id: "ba54eefd-4097-4949-99f2-2a9ae4d1a836",
    accountId: 1,
    from: {
      name: "Mia Heringer",
      email: "mia.heringer@correio.example",
    },
    to: [matheus],
    subject: "Re: Roteiro da viagem",
    body: "Recebi o roteiro. Ficou ótimo! Obrigada pela ajuda rápida. Revisei horários e hospedagem, e está tudo certo. Estou animada e acho que vai ser uma viagem tranquila.\n\nSe tiver passeios para indicar no destino, me conta.\n\nAté a viagem! Mia",
    receivedAt: daysAgo(75),
    folder: "inbox",
    isRead: true,
    isPinned: false,
    isPriority: false,
    labels: ["personal", "travel"],
  },
  {
    id: "df09b6ed-28bd-4e0c-85a9-9320ec5179aa",
    accountId: 2,
    from: {
      name: "Enzo Clemente",
      email: "enzo.clemente@correio.example",
    },
    to: [estudioIpe],
    subject: "Integração da equipe",
    body: "Vamos planejar uma atividade de integração do departamento? União e ânimo são essenciais, e um bom encontro ajuda muito. Pesquisei e tenho algumas ideias divertidas.\n\nMe diga o que acha e quando pode. Queremos que seja leve e proveitoso.\n\nJuntos a equipe fica mais forte.\n\nAbraço, Enzo",
    receivedAt: daysAgo(92),
    folder: "inbox",
    isRead: false,
    isPinned: false,
    isPriority: false,
    labels: ["meeting", "work"],
  },
  {
    id: "d67c1842-7f8b-4b4b-9be1-1b3b1ab4611d",
    accountId: 1,
    from: {
      name: "Clara Holanda",
      email: "clara.holanda@correio.example",
    },
    to: [matheus],
    subject: "Re: Aprovação do orçamento",
    body: "O orçamento foi aprovado e podemos começar o projeto. O financeiro deu sinal verde à proposta. É um marco importante: dá para seguir como planejado.\n\nAnexei o orçamento final. Vamos cuidar do prazo e do custo.\n\nÉ um momento animador! Clara",
    receivedAt: daysAgo(118),
    folder: "inbox",
    isRead: true,
    isPinned: false,
    isPriority: false,
    labels: ["work", "budget"],
  },
  {
    id: "6c9a7f94-8329-4d70-95d3-51f68c186ae1",
    accountId: 2,
    from: {
      name: "Samuel Teixeira",
      email: "samuel.teixeira@correio.example",
    },
    to: [estudioIpe],
    subject: "Trilha no fim de semana",
    body: "Quem topa uma trilha na serra no fim de semana? Estou com vontade de uma aventura ao ar livre. Se você animar, dá para explorar trilhas bonitas.\n\nPesquisei e tenho alguns caminhos em mente.\n\nSe quiser, combinamos os detalhes.\n\nVai ser memorável! Samuel",
    receivedAt: daysAgo(145),
    folder: "inbox",
    isRead: false,
    isPinned: false,
    isPriority: false,
    labels: ["personal"],
  },
];

export const mailNavigation: MailNavigation = {
  navMain: [
    {
      id: "inbox",
      title: "Caixa de entrada",
      label: "18",
      icon: Inbox,
      isActive: true,
    },
    {
      id: "priority",
      title: "Prioridade",
      label: "3",
      icon: Star,
      isActive: false,
    },
  ],
  folders: [
    {
      id: "drafts",
      title: "Rascunhos",
      label: "9",
      icon: File,
      isActive: false,
    },
    {
      id: "sent",
      title: "Enviadas",
      icon: Send,
      isActive: false,
    },
    {
      id: "archive",
      title: "Arquivar",
      icon: Archive,
      isActive: false,
    },
    {
      id: "trash",
      title: "Lixeira",
      icon: Trash2,
      isActive: false,
    },
  ],
  navFooter: [
    {
      id: "help-feedback",
      title: "Ajuda e opiniões",
      icon: CircleHelp,
      isActive: false,
    },
    {
      id: "keyboard-shortcuts",
      title: "Atalhos do teclado",
      icon: Keyboard,
      isActive: false,
    },
  ],
};

export const accounts = [
  {
    id: 1,
    label: "Matheus Moraes",
    email: "matheus@sigra.example",
  },
  {
    id: 2,
    label: "Estúdio Ipê",
    email: "contato@estudioipe.example",
  },
];
