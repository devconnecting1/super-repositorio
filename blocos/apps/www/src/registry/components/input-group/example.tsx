import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupTextarea,
} from "@blocos/blocks-ui/components/input-group";
import { SearchIcon, SendIcon } from "lucide-react";

export default function Example() {
  return (
    <div className="flex w-full flex-col gap-3">
      <InputGroup>
        <InputGroupAddon>R$</InputGroupAddon>
        <InputGroupInput aria-label="Valor da mensalidade" inputMode="decimal" defaultValue="249,90" />
        <InputGroupAddon align="inline-end">por mês</InputGroupAddon>
      </InputGroup>
      <InputGroup>
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput type="search" aria-label="Buscar cliente" placeholder="Buscar cliente" />
        <InputGroupAddon align="inline-end">12 resultados</InputGroupAddon>
      </InputGroup>
      <InputGroup>
        <InputGroupTextarea aria-label="Mensagem para Marina" placeholder="Escreva para Marina" />
        <InputGroupAddon align="block-end">
          <InputGroupButton variant="default" size="sm" className="ml-auto">
            <SendIcon /> Enviar
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </div>
  );
}
