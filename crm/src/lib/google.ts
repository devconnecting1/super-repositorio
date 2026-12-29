// Conexão de cada pessoa com a própria conta Google (Agenda e Gmail). Nomes e textos que a tela e o
// servidor usam; nada aqui é segredo.

export type GoogleService = "agenda" | "gmail";

export const INTEGRATIONS_PATH = "/dashboard/integracoes";
export const GOOGLE_CONNECT_PATH = "/api/google/conectar";
/** O endereço de retorno cadastrado no Google Cloud. Mudou aqui, precisa mudar lá. */
export const GOOGLE_CALLBACK_PATH = "/api/google/callback";
/** Cookie do pedido em andamento, conferido na volta do Google. */
export const GOOGLE_STATE_COOKIE = "sigra-google";

interface GoogleServiceInfo {
  name: string;
  /** A permissão pedida ao Google. Cada serviço pede só a dele. */
  scope: string;
  description: string;
  /** Os acessos em palavras simples, como aparecem na tela. */
  access: string[];
  /** O que o SIGRA guarda do que passa pelo Google, dito na tela antes de a pessoa conectar. */
  keeps: string;
}

export const GOOGLE_SERVICES: Record<GoogleService, GoogleServiceInfo> = {
  agenda: {
    name: "Google Agenda",
    scope: "https://www.googleapis.com/auth/calendar.events.owned",
    description:
      "Os compromissos da sua empresa no SIGRA vão para a sua Google Agenda, e os eventos dela aparecem na Agenda do SIGRA. Tarefas e prazos ficam só no SIGRA.",
    access: [
      "Ver o endereço de e-mail da conta, para mostrar qual está conectada.",
      "Ver, criar, alterar e excluir eventos das suas agendas. O SIGRA só altera e exclui os compromissos que ele mesmo criou.",
    ],
    keeps: "Os eventos da sua agenda são lidos na hora, aparecem só para você e não são guardados.",
  },
  gmail: {
    name: "Gmail",
    scope: "https://www.googleapis.com/auth/gmail.send",
    description: "Os e-mails que você escreve no SIGRA saem pelo seu Gmail, com o registro do que foi enviado.",
    access: [
      "Ver o endereço de e-mail da conta, para mostrar qual está conectada.",
      "Enviar e-mails em seu nome. O SIGRA não lê, não apaga e não vê a sua caixa de entrada.",
    ],
    keeps: "O destinatário, o assunto, o texto e a data do que sai pelo SIGRA ficam no registro da sua empresa.",
  },
};

export function isGoogleService(value: unknown): value is GoogleService {
  return value === "agenda" || value === "gmail";
}
