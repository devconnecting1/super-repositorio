import { Button } from "@blocos/blocks-ui/components/button";
import { Spinner } from "@blocos/blocks-ui/components/spinner";

export default function Example() {
  return (
    <div className="flex flex-col items-center gap-4">
      <Button disabled>
        <Spinner aria-label="Salvando" /> Salvando
      </Button>
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Spinner aria-label="Carregando" /> Carregando clientes
      </p>
    </div>
  );
}
