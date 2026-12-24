// Em quais ramos existe a tela Cobranças, de onde saem o Pix, o boleto e a nota.
import { SEGMENTS } from "@/data/segments";
import { isClientPath } from "@/lib/access";

export function segmentsWithCharges() {
  const names = SEGMENTS.filter((segment) => isClientPath("/dashboard/cobrancas", segment.id, undefined)).map(
    (segment) => segment.name,
  );
  return new Intl.ListFormat("pt-BR").format(names.filter((name) => name !== "Outro").concat("outros ramos"));
}
