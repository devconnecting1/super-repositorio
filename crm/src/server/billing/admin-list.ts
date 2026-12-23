// Quem pagou e quem deve. Só a visão de administrador chama: lê todas as empresas com a chave secreta.
export interface CompanyBilling {
  id: string;
  name: string;
  /** null quando a empresa não assinou. */
  value: number | null;
  phone: string;
  open: { value: number; due: string } | null;
  lastPaid: string | null;
}

// PRÉVIA: empresas inventadas. Nunca juntar esta branch.
export async function listCompanyBilling(): Promise<CompanyBilling[] | null> {
  const phone = "00000000000";
  return [
    { id: "1", name: "Estúdio Ipê", value: 99.9, phone, open: { value: 99.9, due: "2027-01-05" }, lastPaid: "2026-12-04" },
    { id: "2", name: "Padaria Sabiá", value: 99.9, phone, open: { value: 99.9, due: "2026-12-14" }, lastPaid: "2026-11-14" },
    { id: "3", name: "Oficina Jacarandá", value: 99.9, phone, open: null, lastPaid: "2026-12-20" },
    { id: "4", name: "Clínica Aurora", value: null, phone: "", open: null, lastPaid: null },
  ];
}
