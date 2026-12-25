// Link de captação: o endereço público de cada empresa, onde o contato deixa o nome e o WhatsApp.

export const CAPTURE_PATH = "/contato";
/** Fica no campo Origem de quem chegou pelo link. */
export const CAPTURE_ORIGIN = "Link de captação";
export const CAPTURE_TOKEN = /^[0-9a-f]{32}$/;
/** Cabe no campo de interesse do cadastro. */
export const CAPTURE_MESSAGE_MAX = 200;

export interface CaptureLink {
  token: string;
  active: boolean;
}
