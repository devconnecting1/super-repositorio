import { Button } from "@blocos/blocks-ui/components/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@blocos/blocks-ui/components/item";
import { Building2Icon, FileTextIcon, UserRoundIcon } from "lucide-react";

const itens = [
  { titulo: "Marina Duarte", detalhe: "Visita marcada para quinta, 10h", icone: UserRoundIcon },
  { titulo: "Apartamento 302, Edifício Jatobá", detalhe: "2 quartos, à venda", icone: Building2Icon },
  { titulo: "Proposta Estúdio Ipê", detalhe: "Aguardando assinatura", icone: FileTextIcon },
];

export default function Example() {
  return (
    <ItemGroup className="w-full gap-2">
      {itens.map(({ titulo, detalhe, icone: Icone }) => (
        <Item key={titulo} variant="outline" role="listitem" className="bg-card">
          <ItemMedia variant="icon">
            <Icone />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>{titulo}</ItemTitle>
            <ItemDescription>{detalhe}</ItemDescription>
          </ItemContent>
          <ItemActions>
            <Button variant="outline" size="sm" aria-label={`Abrir ${titulo}`}>
              Abrir
            </Button>
          </ItemActions>
        </Item>
      ))}
    </ItemGroup>
  );
}
