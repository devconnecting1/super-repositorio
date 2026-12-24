import { Badge } from "@blocos/blocks-ui/components/badge";

export default function Example() {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <Badge>Novo</Badge>
      <Badge variant="secondary">Em andamento</Badge>
      <Badge variant="outline">Rascunho</Badge>
      <Badge variant="destructive">Atrasado</Badge>
    </div>
  );
}
