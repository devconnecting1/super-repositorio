import type { ReactNode } from "react";

export function Titulo({ children }: { children: ReactNode }) {
  return <h2 className="mt-4 text-lg font-light tracking-tight">{children}</h2>;
}

export function Texto({ children }: { children: ReactNode }) {
  return <p className="max-w-prose text-sm leading-relaxed">{children}</p>;
}

export function Lista({ itens }: { itens: ReactNode[] }) {
  return (
    <ul className="flex max-w-prose list-disc flex-col gap-1.5 pl-5 text-sm leading-relaxed">
      {itens.map((item, indice) => (
        <li key={indice}>{item}</li>
      ))}
    </ul>
  );
}

export function FacaEvite({ pares }: { pares: [string, string][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left">
            <th scope="col" className="px-4 py-2 font-medium">
              Faça
            </th>
            <th scope="col" className="px-4 py-2 font-medium">
              Evite
            </th>
          </tr>
        </thead>
        <tbody>
          {pares.map(([faca, evite]) => (
            <tr key={faca} className="border-b last:border-0">
              <td className="px-4 py-2 align-top">{faca}</td>
              <td className="px-4 py-2 align-top text-muted-foreground">{evite}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
