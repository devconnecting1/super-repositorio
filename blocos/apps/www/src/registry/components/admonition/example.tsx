import { Button } from "@blocos/blocks-ui/components/button";

import { Admonition } from "./admonition";

export default function Example() {
  return (
    <div className="flex flex-col gap-3">
      <Admonition title="Importe sua planilha" layout="horizontal" actions={<Button size="sm">Importar</Button>}>
        Traga os clientes que você já tem.
      </Admonition>
      <Admonition variant="success" title="Cadastro completo">
        Sua empresa já pode emitir cobranças.
      </Admonition>
      <Admonition
        variant="warning"
        title="Falta a chave de pagamento"
        layout="horizontal"
        actions={
          <Button size="sm" variant="outline">
            Configurar
          </Button>
        }
      >
        Sem ela, o Pix não é gerado.
      </Admonition>
      <Admonition variant="destructive" title="Excluir apaga o histórico">
        Depois de excluir, não há como recuperar.
      </Admonition>
    </div>
  );
}
