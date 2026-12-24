import { MetricCard } from "./metric-card";

export default function Example() {
  return (
    <div className="flex flex-col gap-3">
      <MetricCard label="Recebido no mês" value="R$ 18.420" change={12.5} data={[8, 9, 7, 11, 12, 11, 15]} />
      <MetricCard label="Cobranças atrasadas" value="7" change={-22} lowerIsBetter data={[14, 12, 13, 10, 9, 9, 7]} />
      <MetricCard label="Carregando" value="" loading />
    </div>
  );
}
