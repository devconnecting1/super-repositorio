import { Button } from "@blocos/blocks-ui/components/button";
import { Input } from "@blocos/blocks-ui/components/input";

import { PageSection } from "./page-section";

export default function Example() {
  return (
    <div className="divide-y">
      <PageSection orientation="horizontal" title="Dados da empresa" description="Aparecem nas cobranças.">
        <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
          <Input aria-label="Nome" defaultValue="Estúdio Ipê" />
          <Input aria-label="Cidade" defaultValue="Nova Iguaçu" />
        </div>
      </PageSection>
      <PageSection
        orientation="horizontal"
        title="Equipe"
        description="Quem pode entrar."
        actions={
          <Button size="sm" variant="outline">
            Convidar
          </Button>
        }
      >
        <p className="rounded-xl border bg-card p-4 text-sm">Marina Duarte e Rafael Nogueira.</p>
      </PageSection>
    </div>
  );
}
