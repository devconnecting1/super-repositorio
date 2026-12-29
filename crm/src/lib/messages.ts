// Mensagens prontas de WhatsApp. Só abrem a conversa com o texto escrito: quem revisa e envia é a pessoa, no
// aparelho dela. Cada segmento tem as suas, e o dono pode trocar em Configurações > Mensagens.
import { z } from "zod";

import { type SegmentId, withDeveloper } from "@/data/segments";
import { firstName } from "@/lib/whatsapp";

export const MAX_MESSAGES = 12;

/** As mesmas regras na tela, no servidor e na leitura do que está no banco. */
export const messageSchema = z.object({
  id: z.string().min(1).max(40),
  title: z.string().trim().min(1, "Dê um nome à mensagem.").max(40, "Use no máximo 40 caracteres."),
  /** O que vem depois da saudação. */
  body: z.string().trim().min(1, "Escreva a mensagem.").max(500, "Use no máximo 500 caracteres."),
});

export const messagesSchema = z
  .array(messageSchema)
  .min(1, "Deixe pelo menos uma mensagem.")
  .max(MAX_MESSAGES, `São no máximo ${MAX_MESSAGES} mensagens.`);

export type ReadyMessage = z.infer<typeof messageSchema>;

const FIRST_CONTACT: ReadyMessage = {
  id: "primeiro-contato",
  title: "Primeiro contato",
  body: "Recebi o seu contato. Como posso ajudar?",
};

const FOLLOW_UP: ReadyMessage = {
  id: "retomar",
  title: "Retomar a conversa",
  body: "Passando para saber se ficou alguma dúvida. Posso ajudar?",
};

const BY_SEGMENT: Record<SegmentId, ReadyMessage[]> = withDeveloper({
  loja: [
    { id: "orcamento", title: "Enviar orçamento", body: "Separei o orçamento que você pediu. Posso te mandar?" },
    { id: "pedido", title: "Pedido pronto", body: "Seu pedido está pronto. Que dia você passa para retirar?" },
    { id: "pos-venda", title: "Depois da compra", body: "Deu tudo certo com a sua compra?" },
  ],
  escola: [
    { id: "visita", title: "Convidar para visita", body: "Quer conhecer a escola? Que dia e horário ficam bons?" },
    {
      id: "matricula",
      title: "Seguir com a matrícula",
      body: "Podemos seguir com a matrícula? Posso te passar a lista de documentos.",
    },
    {
      id: "mensalidade",
      title: "Lembrar mensalidade",
      body: "Passando para lembrar da mensalidade. Se você já pagou, pode desconsiderar.",
    },
  ],
  advocacia: [
    { id: "consulta", title: "Marcar consulta", body: "Que dia e horário ficam bons para a consulta?" },
    { id: "proposta", title: "Enviar proposta", body: "Preparei a proposta de honorários. Posso te enviar?" },
    {
      id: "documentos",
      title: "Pedir documentos",
      body: "Para seguir, preciso de alguns documentos. Posso te passar a lista?",
    },
  ],
  imobiliaria: [
    { id: "visita", title: "Marcar visita", body: "Que dia e horário ficam bons para a visita?" },
    {
      id: "imoveis",
      title: "Oferecer imóveis",
      body: "Separei opções de imóveis que combinam com o que você procura. Posso te mandar?",
    },
    {
      id: "documentos",
      title: "Pedir documentos",
      body: "Para seguir com a proposta, preciso de alguns documentos. Posso te passar a lista?",
    },
  ],
  clinica: [
    { id: "horario", title: "Marcar horário", body: "Que dia e horário ficam bons para o seu atendimento?" },
    { id: "retorno", title: "Marcar retorno", body: "Vamos marcar o seu retorno? Que dia fica melhor?" },
    { id: "confirmar", title: "Confirmar presença", body: "Você confirma o seu horário?" },
  ],
  salao: [
    { id: "horario", title: "Marcar horário", body: "Vamos marcar um horário? Que dia fica melhor para você?" },
    { id: "confirmar", title: "Confirmar horário", body: "Você confirma o seu horário?" },
    { id: "voltar", title: "Chamar de volta", body: "Faz um tempo que você não vem. Quer marcar um horário?" },
  ],
  restaurante: [
    { id: "reserva", title: "Confirmar reserva", body: "Posso confirmar a sua reserva?" },
    { id: "entrega", title: "Saiu para entrega", body: "Seu pedido saiu para entrega." },
    { id: "fiado", title: "Acertar valor em aberto", body: "Ficou um valor em aberto. Quando fica bom para acertar?" },
  ],
  academia: [
    {
      id: "experimental",
      title: "Aula experimental",
      body: "Quer marcar uma aula experimental? Que dia e horário ficam bons?",
    },
    { id: "plano", title: "Renovar plano", body: "Seu plano está perto de vencer. Vamos renovar?" },
    { id: "voltar", title: "Chamar de volta", body: "Sentimos sua falta. Quando você volta a treinar?" },
  ],
  oficina: [
    { id: "orcamento", title: "Enviar orçamento", body: "O orçamento do seu veículo está pronto. Posso te enviar?" },
    { id: "pronto", title: "Veículo pronto", body: "Seu veículo está pronto. Que horas você passa para retirar?" },
    { id: "revisao", title: "Lembrar revisão", body: "Está chegando a hora da revisão. Quer agendar?" },
  ],
  assistencia: [
    { id: "orcamento", title: "Enviar orçamento", body: "O orçamento do seu aparelho está pronto. Posso te enviar?" },
    { id: "pronto", title: "Aparelho pronto", body: "Seu aparelho está pronto. Que horas você passa para retirar?" },
  ],
  outro: [
    { id: "proposta", title: "Enviar proposta", body: "Preparei a sua proposta. Posso te enviar?" },
    { id: "conversa", title: "Marcar conversa", body: "Que dia e horário ficam bons para conversarmos?" },
  ],
});

/** As mensagens que vêm com o SIGRA para o segmento. */
export function defaultMessages(segment: SegmentId): ReadyMessage[] {
  return [FIRST_CONTACT, ...BY_SEGMENT[segment], FOLLOW_UP];
}

/** As da empresa, quando o dono escreveu as dele; senão, as do segmento. */
export function readyMessages(segment: SegmentId, own?: ReadyMessage[] | null): ReadyMessage[] {
  return own ?? defaultMessages(segment);
}

/** A mensagem inteira, com o primeiro nome da pessoa e o nome da empresa. */
export function messageText(message: ReadyMessage, person: string, company: string | null) {
  const name = firstName(person);
  const greeting = company ? `Oi, ${name}! ${company} por aqui.` : `Oi, ${name}! Tudo bem?`;
  return `${greeting} ${message.body}`;
}
