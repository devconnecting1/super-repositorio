"use client";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from "@blocos/blocks-ui/components/input-group";
import { Spinner } from "@blocos/blocks-ui/components/spinner";
import { CopyIcon, CircleAlertIcon } from "lucide-react";

export default function Example() {
  return (
    <div className="flex w-full flex-col gap-3">
      <InputGroup>
        <InputGroupInput aria-label="CEP sendo buscado" defaultValue="26215-000" />
        <InputGroupAddon align="inline-end">
          <Spinner aria-label="Buscando o endereço" />
        </InputGroupAddon>
      </InputGroup>
      <InputGroup>
        <InputGroupInput aria-label="Apelido da página" defaultValue="estudio ipe" aria-invalid />
        <InputGroupAddon>
          <InputGroupText>blocos.example/</InputGroupText>
        </InputGroupAddon>
        <InputGroupAddon align="inline-end">
          <CircleAlertIcon aria-label="Não pode ter espaço" className="text-destructive" />
        </InputGroupAddon>
      </InputGroup>
      <InputGroup>
        <InputGroupInput aria-label="Link da proposta" readOnly defaultValue="proposta-1042" />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-xs"
            aria-label="Copiar link"
            onClick={() => void navigator.clipboard?.writeText("proposta-1042")}
          >
            <CopyIcon />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </div>
  );
}
