import { Button } from "@blocos/blocks-ui/components/button";

import { PageBreadcrumbs } from "./page-breadcrumbs";

export default function Example() {
  return (
    <div className="overflow-hidden rounded-lg border">
      <PageBreadcrumbs
        items={[{ label: "Imóveis", href: "#" }, { label: "Aluguel", href: "#" }, { label: "Rua das Acácias" }]}
        actions={<Button size="sm">Compartilhar</Button>}
      />
      <div className="h-24" />
    </div>
  );
}
