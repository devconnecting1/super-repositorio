import { ScrollArea } from "@blocos/blocks-ui/components/scroll-area";

const cidades = [
  "Belford Roxo",
  "Duque de Caxias",
  "Itaguaí",
  "Japeri",
  "Magé",
  "Mesquita",
  "Nilópolis",
  "Niterói",
  "Nova Iguaçu",
  "Paracambi",
  "Queimados",
  "São João de Meriti",
  "Seropédica",
];

export default function Example() {
  return (
    <ScrollArea className="mx-auto h-48 w-56 rounded-lg border bg-card">
      <ul className="p-3 text-sm">
        {cidades.map((cidade) => (
          <li key={cidade} className="border-b py-2 last:border-b-0">
            {cidade}
          </li>
        ))}
      </ul>
    </ScrollArea>
  );
}
