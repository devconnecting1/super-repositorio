// Guarda cifradas a chave da conta Stripe de cada empresa e o acesso à conta Google de cada pessoa. Sem
// SIGRA_COFRE_KEY (32 caracteres ou mais), as duas ligações ficam fechadas. Só o servidor usa.
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

const VERSION = "v1";

/** Cada uso tem a própria chave, derivada do mesmo segredo. */
type Purpose = "chave-stripe" | "aviso-stripe" | "token-google" | "senha-banco" | "chave-secreta" | "chave-crachas";

function masterKey(purpose: Purpose) {
  const secret = process.env.SIGRA_COFRE_KEY?.trim() ?? "";
  if (secret.length < 32) return null;
  return Buffer.from(hkdfSync("sha256", secret, "sigra", purpose, 32));
}

export function isVaultReady() {
  return masterKey("chave-stripe") !== null;
}

/** `owner` amarra o texto cifrado ao dono: copiado para outra linha, não abre. */
export function seal(text: string, owner: string, purpose: Purpose = "chave-stripe") {
  const key = masterKey(purpose);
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
export function open(sealed: string, owner: string, purpose: Purpose = "chave-stripe") {
  const key = masterKey(purpose);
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
