// Feedback dos clientes: o mesmo vocabulário no botão do painel e na lista do administrador.

export const FEEDBACK_KINDS = [
  { id: "sugestao", label: "Sugestão", hint: "O que ficaria melhor?" },
  { id: "funcao", label: "Função nova", hint: "O que você queria que o SIGRA fizesse?" },
  { id: "problema", label: "Problema", hint: "O que aconteceu, e em qual tela?" },
  { id: "outro", label: "Outro", hint: "O que você quer contar?" },
] as const;

export type FeedbackKind = (typeof FEEDBACK_KINDS)[number]["id"];

export const FEEDBACK_MIN = 3;
export const FEEDBACK_MAX = 2000;

export function findFeedbackKind(kind: string) {
  return FEEDBACK_KINDS.find((item) => item.id === kind) ?? FEEDBACK_KINDS[0];
}
