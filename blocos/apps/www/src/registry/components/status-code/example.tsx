import { StatusCode } from "./status-code";

const chamadas = [
  { method: "GET", path: "/clientes", code: 200 },
  { method: "POST", path: "/cobrancas", code: 201 },
  { method: "GET", path: "/imoveis", code: 304 },
  { method: "PUT", path: "/agenda", code: 422 },
  { method: "POST", path: "/envios", code: 503 },
  { method: "GET", path: "/relatorio" },
];

export default function Example() {
  return (
    <ul className="divide-y rounded-lg border bg-card">
      {chamadas.map((chamada) => (
        <li key={chamada.path} className="flex items-center justify-between gap-4 px-3 py-2">
          <span className="font-mono text-xs">{chamada.path}</span>
          <StatusCode method={chamada.method} code={chamada.code} />
        </li>
      ))}
    </ul>
  );
}
