"use client";

import { Checkbox } from "@blocos/blocks-ui/components/checkbox";
import { Field, FieldLabel, FieldLegend, FieldSet } from "@blocos/blocks-ui/components/field";
import { useId, useState } from "react";

const permissoes = ["Ver clientes", "Editar clientes", "Criar cobranças", "Ver relatórios"];

export default function Example() {
  const id = useId();
  const [marcadas, setMarcadas] = useState(["Ver clientes"]);
  const todas = marcadas.length === permissoes.length;

  return (
    <FieldSet className="rounded-xl border bg-card p-4">
      <FieldLegend variant="label">Permissões do corretor</FieldLegend>
      <Field orientation="horizontal">
        <Checkbox
          id={`${id}-todas`}
          aria-labelledby={`${id}-todas-nome`}
          checked={todas}
          onCheckedChange={(marcar) => setMarcadas(marcar ? permissoes : [])}
        />
        <FieldLabel id={`${id}-todas-nome`} htmlFor={`${id}-todas`} className="font-medium">
          Marcar todas
        </FieldLabel>
      </Field>
      {permissoes.map((permissao, indice) => (
        <Field key={permissao} orientation="horizontal" className="pl-6">
          <Checkbox
            id={`${id}-${indice}`}
            aria-labelledby={`${id}-${indice}-nome`}
            checked={marcadas.includes(permissao)}
            onCheckedChange={(marcar) =>
              setMarcadas((atuais) => (marcar ? [...atuais, permissao] : atuais.filter((item) => item !== permissao)))
            }
          />
          <FieldLabel id={`${id}-${indice}-nome`} htmlFor={`${id}-${indice}`}>
            {permissao}
          </FieldLabel>
        </Field>
      ))}
    </FieldSet>
  );
}
