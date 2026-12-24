import { Button } from "@blocos/blocks-ui/components/button";
import { UsersIcon } from "lucide-react";

import { PageHeader } from "./page-header";

export default function Example() {
  return (
    <PageHeader
      icon={<UsersIcon />}
      title="Clientes"
      description="128 cadastros, 12 novos neste mês."
      actions={
        <>
          <Button variant="outline">Importar</Button>
          <Button>Novo cliente</Button>
        </>
      }
    />
  );
}
