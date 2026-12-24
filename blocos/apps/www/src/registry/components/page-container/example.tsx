import { PageContainer } from "./page-container";

export default function Example() {
  const larguras = [
    ["small", "Formulários e textos", "w-1/2"],
    ["default", "A maioria das telas", "w-3/4"],
    ["large", "Tabelas largas", "w-11/12"],
    ["full", "Mapas e editores", "w-full"],
  ] as const;

  return (
    <div className="flex flex-col gap-3">
      {larguras.map(([size, uso, desenho]) => (
        <PageContainer key={size} size="full" className="rounded-lg border bg-card py-3">
          <p className="mb-2 text-sm">
            <span className="font-mono">{size}</span>: {uso}
          </p>
          <div aria-hidden="true" className={`mx-auto h-3 rounded-full bg-muted-foreground/30 ${desenho}`} />
        </PageContainer>
      ))}
    </div>
  );
}
