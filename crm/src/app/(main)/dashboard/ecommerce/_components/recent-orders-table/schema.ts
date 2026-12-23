export const orderFilters = ["Todos", "Exigem ação", "Não enviado", "Não pagos", "Devoluções"] as const;

export type OrderFilter = (typeof orderFilters)[number];

export type OrderRow = {
  id: string;
  date: string;
  customer: string;
  payment: "Pago" | "Pendente" | "Estornado";
  total: string;
  items: string;
  fulfillment: "Enviado" | "Devolvido" | "Não enviado";
};
