import { InnerSideMenu } from "./inner-side-menu";

export default function Example() {
  return (
    <div className="mx-auto max-w-60 rounded-xl border bg-card px-2">
      <InnerSideMenu
        label="Configurações"
        groups={[
          {
            title: "Empresa",
            items: [
              { label: "Dados", href: "#dados", active: true },
              { label: "Equipe", href: "#equipe", count: 3 },
              { label: "Segmento", href: "#segmento" },
            ],
          },
          {
            title: "Cobrança",
            items: [
              { label: "Plano", href: "#plano" },
              { label: "Pagamentos", href: "#pagamentos" },
            ],
          },
          { title: "Avançado", defaultOpen: false, items: [{ label: "Excluir conta", href: "#excluir" }] },
        ]}
      />
    </div>
  );
}
