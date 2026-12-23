import { Chart08, type StorageUsage } from "./chart-08";

const data: StorageUsage = {
  capacity: 1000,
  categories: [
    { label: "Documentos", used: 248.6 },
    { label: "Aplicativos", used: 126.4 },
    { label: "Fotos", used: 96.8 },
    { label: "Outros usuários e compartilhados", used: 42.5 },
    { label: "macOS", used: 24.7 },
    { label: "Dados do sistema", used: 145 },
  ],
};

export default function Example() {
  return <Chart08 data={data} />;
}
