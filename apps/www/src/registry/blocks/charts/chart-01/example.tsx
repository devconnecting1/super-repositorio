import { Chart01, type IncomeItem } from "./chart-01";

const defaultItems: IncomeItem[] = [
  { label: "Salário principal", amount: 4560, color: "violet" },
  { label: "Projetos freelance", amount: 1412, color: "blue" },
  { label: "Dividendos e juros", amount: 765, color: "emerald" },
];

export default function Example() {
  return <Chart01 items={defaultItems} />;
}
