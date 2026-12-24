import { SkipToContent } from "./skip-to-content";

export default function Example() {
  return (
    <div className="flex flex-col gap-3">
      <div className="relative overflow-hidden rounded-lg border bg-card">
        <SkipToContent href="#exemplo-conteudo" />
        <div className="flex gap-4 border-b px-4 py-3 text-sm text-muted-foreground">
          <span>Início</span>
          <span>Clientes</span>
          <span>Agenda</span>
        </div>
        <div id="exemplo-conteudo" tabIndex={-1} className="p-4 text-sm outline-none">
          Conteúdo da página.
        </div>
      </div>
      <p className="text-sm text-muted-foreground">Clique dentro do exemplo e aperte Tab para o link aparecer.</p>
    </div>
  );
}
