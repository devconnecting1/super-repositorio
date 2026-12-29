import { APP_CONFIG } from "@/config/app-config";

/** O mesmo WhatsApp do SIGRA, já com a mensagem de quem veio pela página do Balcão. */
export const NOTIFY_LINK = `${APP_CONFIG.whatsapp}?text=${encodeURIComponent(
  "Olá! Quero saber quando o SIGRA Balcão abrir.",
)}`;
