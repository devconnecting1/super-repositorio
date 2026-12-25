// Feedback dos clientes: o mesmo vocabulário no botão do painel e na lista do administrador.

/** As opções que a pessoa marca. Os mesmos códigos estão na migração do feedback. */
export const FEEDBACK_TOPICS = [
  { id: "funcao", label: "Falta uma função ou integração" },
  { id: "problema", label: "Algo não funcionou" },
  { id: "importar", label: "Preciso trazer os meus cadastros" },
  { id: "equipe", label: "A equipe ainda não está usando" },
  { id: "preco", label: "O preço não está claro" },
  { id: "sugestao", label: "Tenho uma sugestão" },
] as const;

export type FeedbackTopic = (typeof FEEDBACK_TOPICS)[number]["id"];

export const FEEDBACK_TOPIC_IDS = FEEDBACK_TOPICS.map((item) => item.id) as [FeedbackTopic, ...FeedbackTopic[]];

export const FEEDBACK_MIN = 3;
export const FEEDBACK_MAX = 2000;

export function feedbackTopicLabel(topic: string) {
  return FEEDBACK_TOPICS.find((item) => item.id === topic)?.label ?? topic;
}
