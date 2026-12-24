import { PageNav } from "./page-nav";

export default function Example() {
  return (
    <div className="overflow-hidden rounded-lg border">
      <PageNav
        items={[
          { label: "Resumo", href: "#resumo", active: true },
          { label: "Visitas", href: "#visitas" },
          { label: "Contratos", href: "#contratos" },
          { label: "Cobranças", href: "#cobrancas" },
        ]}
      />
      <div className="h-24" />
    </div>
  );
}
