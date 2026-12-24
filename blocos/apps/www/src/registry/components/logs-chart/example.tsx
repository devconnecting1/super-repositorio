import { LogsChart } from "./logs-chart";

// Dados de exemplo: envios de mensagem por hora.
const dados = Array.from({ length: 24 }, (_, hora) => ({
  time: `${String(hora).padStart(2, "0")}h`,
  ok: 20 + ((hora * 7) % 23) + (hora > 8 && hora < 19 ? 30 : 0),
  warning: (hora * 3) % 7,
  error: hora === 14 ? 18 : hora % 5 === 0 ? 3 : 0,
}));

export default function Example() {
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="mb-3 text-sm font-medium">Envios nas últimas 24 horas</p>
      <LogsChart data={dados} />
    </div>
  );
}
