import { Button } from "@blocos/blocks-ui/components/button";

export default function Example() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <Button>Salvar</Button>
      <Button variant="outline">Cancelar</Button>
      <Button variant="secondary">Duplicar</Button>
      <Button variant="ghost">Ajuda</Button>
      <Button variant="destructive">Excluir</Button>
    </div>
  );
}
