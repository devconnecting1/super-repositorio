import { Chart07, type TokenUsagePoint } from "./chart-07";

const data: TokenUsagePoint[] = [
  { label: "há 24 h", tokens: 150000 },
  { label: "há 23 h", tokens: 380000 },
  { label: "há 22 h", tokens: 720000 },
  { label: "há 21 h", tokens: 640000 },
  { label: "há 20 h", tokens: 850000 },
  { label: "há 19 h", tokens: 1200000 },
  { label: "há 18 h", tokens: 1650000 },
  { label: "há 17 h", tokens: 2400000 },
  { label: "há 16 h", tokens: 2100000 },
  { label: "há 15 h", tokens: 2250000 },
  { label: "há 14 h", tokens: 1480000 },
  { label: "há 13 h", tokens: 2300000 },
  { label: "há 12 h", tokens: 1350000 },
  { label: "há 11 h", tokens: 1580000 },
  { label: "há 10 h", tokens: 920000 },
  { label: "há 9 h", tokens: 1050000 },
  { label: "há 8 h", tokens: 780000 },
  { label: "há 7 h", tokens: 1750000 },
  { label: "há 6 h", tokens: 2350000 },
  { label: "há 5 h", tokens: 1450000 },
  { label: "há 4 h", tokens: 980000 },
  { label: "há 3 h", tokens: 820000 },
  { label: "há 2 h", tokens: 650000 },
  { label: "há 1 h", tokens: 480000 },
];

export default function Example() {
  return <Chart07 data={data} />;
}
