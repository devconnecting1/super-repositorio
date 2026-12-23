import { format, subDays } from "date-fns";

import { SAMPLE_NAMES } from "@/data/sample-names";
import type { NfseNote, NfseStatus } from "@/lib/nfse";

// Situação, número, serviço e valor de cada exemplo.
const SAMPLES: [status: NfseStatus, number: string, description: string, value: number, message: string][] = [
  ["emitida", "128", "Consultoria", 500, ""],
  ["agendada", "", "Manutenção mensal", 290, ""],
  ["erro", "", "Instalação", 350, "Falta o endereço de quem recebe a nota."],
  ["cancelada", "121", "Manutenção mensal", 290, ""],
];

export const SAMPLE_NOTES: NfseNote[] = SAMPLES.map(([status, number, description, value, message], index) => ({
  id: String(index + 1),
  chargeId: null,
  person: SAMPLE_NAMES[index],
  description,
  value,
  // Datas sempre no passado recente, em qualquer dia que a tela for aberta.
  issueDate: format(subDays(new Date(), 1 + index * 3), "yyyy-MM-dd"),
  status,
  number,
  pdfUrl: "",
  xmlUrl: "",
  message,
  test: false,
}));
