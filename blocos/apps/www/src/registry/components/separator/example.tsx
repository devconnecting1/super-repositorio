import { Separator } from "@blocos/blocks-ui/components/separator";

export default function Example() {
  return (
    <div className="text-sm">
      <p className="font-medium">Estúdio Ipê</p>
      <p className="text-muted-foreground">Arquitetura e interiores</p>
      <Separator className="my-3" />
      <div className="flex h-5 items-center gap-3">
        <span>Projetos</span>
        <Separator orientation="vertical" />
        <span>Clientes</span>
        <Separator orientation="vertical" />
        <span>Contato</span>
      </div>
    </div>
  );
}
