// Links do WhatsApp com a mensagem pronta. Quem envia é a pessoa, no aparelho dela.

/** DDDs que existem. Os exemplos do SIGRA usam 00, que nunca abre conversa com ninguém. */
const AREA_CODES = new Set(
  "11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99".split(
    " ",
  ),
);

/** O número com 55 na frente, só se parecer um telefone brasileiro de verdade. */
export function brazilWhatsApp(phone: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("55") && digits.length >= 12) digits = digits.slice(2);
  // Celular: 9 dígitos começando com 9. Fixo (WhatsApp Business): 8 dígitos começando de 2 a 5.
  const valid = /^\d{2}(9\d{8}|[2-5]\d{7})$/.test(digits) && AREA_CODES.has(digits.slice(0, 2));
  return valid ? `55${digits}` : null;
}

/** Sem número válido, o WhatsApp abre para a pessoa escolher o contato. */
export function whatsappLink(text: string, phone?: string | null) {
  const number = phone ? brazilWhatsApp(phone) : null;
  return `https://wa.me/${number ?? ""}?text=${encodeURIComponent(text)}`;
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? "";
}
