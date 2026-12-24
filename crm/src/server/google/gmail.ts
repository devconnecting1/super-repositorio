// Envio de e-mail pelo Gmail de quem conectou. O SIGRA só envia: nunca lê a caixa.
import { GOOGLE_TIMEOUT_MS, GoogleError } from "./oauth";

const SEND_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send";

const base64 = (text: string) => Buffer.from(text, "utf8").toString("base64");

/** Assunto com acentos vai codificado, em pedaços de no máximo 75 caracteres (RFC 2047). */
function encodedSubject(subject: string) {
  const chunks: string[] = [];
  let chunk = "";
  // Por caractere, para não cortar um acento ou um emoji no meio.
  for (const char of subject.replace(/[\r\n]+/g, " ")) {
    if (Buffer.byteLength(chunk + char, "utf8") > 45) {
      chunks.push(chunk);
      chunk = "";
    }
    chunk += char;
  }
  chunks.push(chunk);
  return chunks.map((part) => `=?UTF-8?B?${base64(part)}?=`).join("\r\n ");
}

/** A mensagem em texto simples. O remetente é o Gmail que envia. */
function message({ to, subject, body }: { to: string; subject: string; body: string }) {
  const content = base64(body.replace(/\r?\n/g, "\r\n")).replace(/.{76}/g, "$&\r\n");
  return [
    `To: ${to}`,
    `Subject: ${encodedSubject(subject)}`,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    content,
  ].join("\r\n");
}

export async function sendGmail(token: string, email: { to: string; subject: string; body: string }) {
  const response = await fetch(SEND_URL, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ raw: Buffer.from(message(email), "utf8").toString("base64url") }),
    signal: AbortSignal.timeout(GOOGLE_TIMEOUT_MS),
    cache: "no-store",
  });
  if (!response.ok) throw new GoogleError(`gmail: ${response.status}`);
}
