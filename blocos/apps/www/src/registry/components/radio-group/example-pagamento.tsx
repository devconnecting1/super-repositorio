"use client";

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@blocos/blocks-ui/components/field";
import { RadioGroup, RadioGroupItem } from "@blocos/blocks-ui/components/radio-group";
import { useId } from "react";

const formas = [
  { valor: "pix", nome: "Pix", detalhe: "Confirma na hora." },
  { valor: "boleto", nome: "Boleto", detalhe: "Confirma em até 2 dias úteis." },
  { valor: "cartao", nome: "Cartão", detalhe: "Cobra todo mês sozinho." },
];

export default function Example() {
  const id = useId();

  return (
    <FieldSet className="rounded-xl border bg-card p-4">
      <FieldLegend variant="label">Como o cliente paga</FieldLegend>
      <RadioGroup defaultValue="pix" name="forma">
        {formas.map((forma) => (
          <Field key={forma.valor} orientation="horizontal">
            <RadioGroupItem id={`${id}-${forma.valor}`} value={forma.valor} />
            <FieldContent>
              <FieldLabel htmlFor={`${id}-${forma.valor}`}>{forma.nome}</FieldLabel>
              <FieldDescription>{forma.detalhe}</FieldDescription>
            </FieldContent>
          </Field>
        ))}
      </RadioGroup>
    </FieldSet>
  );
}
