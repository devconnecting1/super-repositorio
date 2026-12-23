// Guarda cifrada a chave da conta Asaas de cada empresa. Sem SIGRA_COFRE_KEY (32 caracteres ou mais),
// a ligação com o Asaas fica fechada. Só o servidor usa.
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

const VERSION = "v1";

function masterKey() {
  const secret = process.env.SIGRA_COFRE_KEY?.trim() ?? "";
  if (secret.length < 32) return null;
  return Buffer.from(hkdfSync("sha256", secret, "sigra", "chave-asaas", 32));
}

export function isVaultReady() {
  return masterKey() !== null;
}

/** `owner` amarra o texto cifrado à empresa: copiado para outra linha, não abre. */
export function seal(text: string, owner: string) {
  const key = masterKey();
  if (!key) throw new Error("SIGRA_COFRE_KEY ausente");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(owner));
  const data = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return [VERSION, iv, cipher.getAuthTag(), data]
    .map((part) => (typeof part === "string" ? part : part.toString("base64url")))
    .join(".");
}

/** null quando a chave do cofre mudou ou o texto foi alterado. */
export function open(sealed: string, owner: string) {
  const key = masterKey();
  const [version, iv, tag, data] = sealed.split(".");
  if (!key || version !== VERSION || !iv || !tag || !data) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64url"), { authTagLength: 16 });
    decipher.setAAD(Buffer.from(owner));
    decipher.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
